/**
 * Wheel maths: where a word sits, how a drag turns into rotation, where a throw lands.
 * Angles are in degrees. The wheel repeats every 180 degrees, so `count` words fill half a turn.
 * Every number is his.
 */

export const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
export const smooth = (t: number) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c) }
const rad = (deg: number) => (deg * Math.PI) / 180

/* ------------------------------------------------------------------ easings */

/** Snapping and taps: 0.4s, very fast start, long soft landing. */
export const expoOut = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t))
/** Throws. */
export const quintOut = (t: number) => 1 - (1 - t) ** 5
export type Transition = { duration: number; ease: (t: number) => number }
export const SNAP: Transition = { duration: 0.4, ease: expoOut }

/* ----------------------------------------------------------------- geometry */

/** Which word is in the brackets. */
export const selectedIndex = (rotation: number, count: number) => (((-Math.round(rotation / (180 / count))) % count) + count) % count
/** A word's angle from the selected position, wrapped to -90..90. */
export const wordAngle = (rotation: number, index: number, count: number) => ((((rotation + (180 * index) / count + 90) % 180) + 180) % 180) - 90
export const snap = (rotation: number, step: number) => Math.round(rotation / step) * step

/** Words far from the middle shrink a little (5% here). */
export const falloff = (angle: number, radius: number, amount: number) => 1 - clamp(amount, 0, 0.8) * (1 - Math.exp(-0.5 * ((rad(angle) * radius) / 140) ** 2))

/**
 * A point on the wheel. `straightness` 0 is a circle, 1 is a straight vertical list, and everything in
 * between is a wider or tighter arc: the same formula covers the desktop wheel and the phone list.
 */
export function place(angle: number, radius: number, straightness: number, along = 0) {
  const bend = 1 - clamp(straightness, -1, 3)
  const a = rad(angle)
  const p = bend === 0 ? { x: radius, y: radius * a, tilt: 0 } : { x: radius - (2 * radius * Math.sin((a * bend) / 2) ** 2) / bend, y: (radius * Math.sin(a * bend)) / bend, tilt: angle * bend }
  return { x: p.x + along * Math.cos(rad(p.tilt)), y: p.y + along * Math.sin(rad(p.tilt)), tilt: p.tilt }
}

/* --------------------------------------------------------------------- drag */

/** While dragging, the wheel is pulled towards the nearest word: fully when close, half way when exactly between two. */
export function magnet(raw: number, step: number) {
  const nearest = snap(raw, step)
  return raw + (nearest - raw) * (1 - Math.min(Math.abs(raw - nearest) / (2 * step), 1)) ** 2
}

export type Sample = { time: number; angle: number }

/** Release speed in degrees per second: the last 100ms of the drag, ignored if the finger had stopped. */
export function releaseSpeed(samples: Sample[], now: number, minimum = 15) {
  if (samples.length < 2) return 0
  const angles = samples.map((s) => s.angle)
  if (Math.max(...angles) - Math.min(...angles) < 0.25) return 0
  let last = samples.length - 1
  while (last > 0 && Math.abs(samples[last].angle - samples[last - 1].angle) < 0.01) last--
  if (last <= 0) return 0
  const end = samples[last]
  const idle = Math.max(0, now - end.time)
  if (idle >= 200) return 0
  let direction = 0
  for (let i = last - 1; i >= 0; i--) {
    const moved = end.angle - samples[i].angle
    if (Math.abs(moved) >= 0.25) { direction = Math.sign(moved); break }
  }
  if (direction === 0) return 0
  const windowStart = end.time - 100
  let travelled = 0, time = 0
  for (let i = last; i > 0; i--) {
    const a = samples[i - 1], b = samples[i], moved = b.angle - a.angle
    if (b.time <= windowStart || (Math.sign(moved) !== direction && Math.abs(moved) >= 0.25)) break
    const span = b.time - a.time
    if (span <= 0) continue
    const inside = b.time - Math.max(a.time, windowStart)
    travelled += (moved * inside) / span
    time += inside
  }
  if (time <= 0) return 0
  const speed = clamp((1000 * travelled) / time, -720, 720) * (1 - smooth((idle - 80) / 120))
  return Math.abs(speed) > minimum ? speed : 0
}

/** Where a throw lands (always on a word, at least one word on) and how long it takes (0.35s to 2.4s). */
export function fling(rotation: number, speed: number, step: number): { target: number; transition: Transition } {
  const power = Math.min(Math.abs(speed) / 720, 1)
  const boosted = speed * (1 + power)
  let target = snap(rotation + (0.18 + 0.2 * power) * boosted, step)
  if (speed > 0 && target <= rotation) target = (Math.floor(rotation / step) + 1) * step
  if (speed < 0 && target >= rotation) target = (Math.ceil(rotation / step) - 1) * step
  const duration = Math.min(2.4, Math.max(0.35, (5 * Math.abs(target - rotation)) / Math.max(Math.abs(boosted), 1)))
  return { target, transition: { duration, ease: quintOut } }
}

/* -------------------------------------------------------------------- jelly */

/** The other words dim from 0.65 to 0.4 as the wheel speeds up (20 to 500 degrees per second). */
export const dimming = (speed: number) => 0.65 - 0.25 * smooth((Math.abs(speed) - 20) / 480)

/** How much the list stretches along the drag direction: nothing below 20 deg/s, 18% x strength at 600. */
export function stretch(dx: number, dy: number, speed: number, strength: number) {
  const length = Math.hypot(dx, dy)
  if (length === 0 || Math.abs(speed) <= 20 || strength <= 0) return { x: 0, y: 0, xy: 0 }
  const amount = 0.18 * strength * smooth((Math.abs(speed) - 20) / 580)
  const ux = dx / length, uy = dy / length
  return { x: amount * ux ** 2, y: amount * uy ** 2, xy: amount * ux * uy }
}

/** Stretch one way, squeeze the other by 55% of that, shear for diagonals. Returns matrix a b c d. */
export const jellyMatrix = (x: number, y: number, xy: number) => [1 + x - 0.55 * y, 1.55 * xy, 1.55 * xy, 1 + y - 0.55 * x]

/** The translation that keeps one point of the list (the anchor) still while the matrix deforms the rest. */
export const holdStill = ([a, b, c, d]: number[], x: number, y: number) => ({ x: x - a * x - c * y, y: y - b * x - d * y })
