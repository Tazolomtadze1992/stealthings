// The ring's maths: where each card sits for a given rotation, and how a drag or a throw turns into a rotation.

export const RING = { cx: 44, cy: 50, rx: 39, ry: 44, cardWidth: 100 / 3, perspective: 10, shrink: 0.4, frontOffset: 3.5 } // all in % of the box
export const STAGE_ASPECT = 694 / 537 // box width / height
export type Spot = { x: number; y: number; scale: number; opacity: number }
export type Pointer = { x: number; y: number } | null

/** Every card's spot. `turn` is rotation in whole turns; card i trails the front by i/count of a turn. */
export function layoutAt(turn: number, count: number, fit = 1): Spot[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (turn - i / count) * Math.PI * 2
    const cos = Math.cos(a)
    const depth = (cos + 1) / 2 // 1 at the front (right), 0 at the back (left)
    const near = depth / (1 + RING.perspective * (1 - depth)) // perspective: falls off fast behind the front
    const scale = near ** RING.shrink * fit
    const fade = Math.min(1, scale / 0.15)
    return {
      x: RING.cx + RING.rx * cos + RING.frontOffset * Math.max(0, cos) ** 8, // the front card steps out a little
      y: RING.cy + RING.ry * Math.sin(a),
      scale,
      opacity: fade * fade * (3 - 2 * fade), // the smallest ones dissolve
    }
  })
}

/** Largest overall scale at which no two cards ever overlap, found by trying a full step in 360 slices. */
export function largestFit(count: number) {
  if (count < 2) return 1
  let fit = 1
  for (let s = 0; s < 360; s++) {
    const l = layoutAt(s / (360 * count), count)
    for (let a = 0; a < count; a++) for (let b = a + 1; b < count; b++) {
      const size = (RING.cardWidth * (l[a].scale + l[b].scale)) / 2 // sum of the two half-widths
      if (size === 0) continue
      const apartX = Math.max(0, Math.abs(l[a].x - l[b].x) - 1) / size
      const apartY = Math.max(0, Math.abs(l[a].y - l[b].y) / STAGE_ASPECT - 1) / ((size * 9) / 16)
      fit = Math.min(fit, Math.min(1, Math.max(apartX, apartY)))
    }
  }
  return fit < 1 ? 0.98 * fit : 1
}

export const SNAP_TWEEN = { type: 'tween', duration: 0.4, ease: (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t)) } as const
export const snap = (deg: number, step: number) => Math.round(deg / step) * step

/** While dragging: pull towards the nearest card, hardest when you are already close to it. */
export function magnet(deg: number, step: number) {
  const to = snap(deg, step)
  const pull = (1 - Math.min(Math.abs(deg - to) / (2 * step), 1)) ** 2
  return deg + (to - deg) * pull
}

type Sample = { time: number; angle: number }
/** Degrees per second at release: average over the last 100ms of same-direction movement, 0 if you paused first. */
export function releaseSpeed(samples: Sample[], now: number, min = 15) {
  if (samples.length < 2) return 0
  const angles = samples.map((s) => s.angle)
  if (Math.max(...angles) - Math.min(...angles) < 0.25) return 0
  let n = samples.length - 1
  while (n > 0 && Math.abs(samples[n].angle - samples[n - 1].angle) < 0.01) n--
  if (n <= 0) return 0
  const last = samples[n]
  const idle = Math.max(0, now - last.time)
  if (idle >= 200) return 0
  let dir = 0
  for (let i = n - 1; i >= 0; i--) {
    const d = last.angle - samples[i].angle
    if (Math.abs(d) >= 0.25) { dir = Math.sign(d); break }
  }
  if (dir === 0) return 0
  const since = last.time - 100
  let turned = 0, time = 0
  for (let i = n; i > 0; i--) {
    const a = samples[i - 1], b = samples[i]
    const d = b.angle - a.angle
    if (b.time <= since || (Math.sign(d) !== dir && Math.abs(d) >= 0.25)) break
    const dt = b.time - a.time
    if (dt <= 0) continue
    const inside = b.time - Math.max(a.time, since)
    turned += (d * inside) / dt; time += inside
  }
  if (time <= 0) return 0
  const stale = Math.min(Math.max((idle - 80) / 120, 0), 1) // held still for 80 to 200ms: the throw fades away
  const speed = Math.max(-720, Math.min(720, (1000 * turned) / time)) * (1 - stale ** 2 * (3 - 2 * stale))
  return Math.abs(speed) > min ? speed : 0
}

/** Where a throw ends (always on a card, at least one card on) and how long it coasts. */
export function flingTarget(from: number, speed: number, step: number) {
  const hard = Math.min(Math.abs(speed) / 720, 1)
  const boosted = speed * (1 + hard)
  let target = snap(from + (0.18 + 0.2 * hard) * boosted, step)
  if (speed > 0 && target <= from) target = (Math.floor(from / step) + 1) * step
  if (speed < 0 && target >= from) target = (Math.ceil(from / step) - 1) * step
  const duration = Math.min(2.4, Math.max(0.35, (5 * Math.abs(target - from)) / Math.max(Math.abs(boosted), 1)))
  return { target, transition: { type: 'tween', duration, ease: (t: number) => 1 - (1 - t) ** 5 } as const }
}
