/**
 * The maths behind the jelly control. No React in here: points in, SVG path strings out.
 * Every number is his.
 */

export type Point = { x: number; y: number }
/** A measured line: where its middle is, how long it is, how thick its stroke is. */
export type Line = Point & { width: number; stroke: number }
/** A piece of the path, as fractions of its length (0 = left end, 1 = right end). */
export type Range = { start: number; end: number }

export const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smoothstep = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from), 0, 1)
  return t * t * (3 - 2 * t)
}
const round = (v: number) => Math.round(v * 100) / 100
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/* ---------------------------------------------------------------- the bend */

/** The path runs through seven points, at these fractions of its length. */
export const STOPS = [0, 0.16, 0.33, 0.5, 0.67, 0.84, 1]

export const BEND = {
  /** How far ahead the middle runs just from being mid-flight (a sine hump over the trip). */
  bendProgress: 0.032,
  /** Scales the lead of the middle point. */
  centerScale: 0.78,
  /** Skews the lead a little towards one shoulder, so the curve is not perfectly symmetric. */
  shoulderBias: 0.025,
}

/**
 * Each point has its own idea of how far the trip has got. The ends (stop 0 and 1) sit exactly on
 * `progress`; the middle is ahead by `lead`. Because the middle gets there first, the line bends.
 * `deform` comes from speed (see Demo.tsx), so the faster it flies the more it bends.
 */
export function pointProgress(progress: number, stop: number, deform: number) {
  const lead = Math.sin(Math.PI * clamp(progress, 0, 1)) * BEND.bendProgress + deform
  const shape = Math.sin(Math.PI * stop) * (BEND.centerScale + Math.sin(Math.PI * stop * 2) * BEND.shoulderBias)
  return progress + lead * shape
}

/** Progress may overshoot a little (that is the spring's bounce), but only this much. */
export const travelProgress = (p: number) => clamp(p, -0.04, 1.07)

/** The seven points of the line: each one somewhere between the two layouts, spread over the current width. */
export function routePoints(from: Point, to: Point, progress: number, deform: number, width: number): Point[] {
  return STOPS.map((stop) => {
    const t = travelProgress(pointProgress(progress, stop, deform))
    return { x: lerp(from.x, to.x, t) + width * (stop - 0.5), y: lerp(from.y, to.y, t) }
  })
}

/** A smooth curve through the points (centripetal Catmull-Rom, written as cubic Béziers). */
export function curveThrough(points: Point[]) {
  if (points.length < 2) return ''
  const mirror = (a: Point, about: Point) => ({ x: 2 * about.x - a.x, y: 2 * about.y - a.y })
  const knot = (t: number, a: Point, b: Point) => t + Math.sqrt(Math.max(distance(a, b), 1e-4))
  const out = [`M ${round(points[0].x)} ${round(points[0].y)}`]
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i], p2 = points[i + 1]
    const p0 = points[i - 1] ?? mirror(p2, p1)
    const p3 = points[i + 2] ?? mirror(p1, p2)
    const t1 = knot(0, p0, p1), t2 = knot(t1, p1, p2), t3 = knot(t2, p2, p3)
    const k1 = (t2 - t1) / t2 / 3, k2 = (t2 - t1) / (t3 - t1) / 3
    const c1 = { x: p1.x + (p2.x - p0.x) * k1, y: p1.y + (p2.y - p0.y) * k1 }
    const c2 = { x: p2.x - (p3.x - p1.x) * k2, y: p2.y - (p3.y - p1.y) * k2 }
    out.push(`C ${round(c1.x)} ${round(c1.y)} ${round(c2.x)} ${round(c2.y)} ${round(p2.x)} ${round(p2.y)}`)
  }
  return out.join(' ')
}

/* ------------------------------------------------------------- the highlight */

/** Never let a range collapse to nothing: a zero-length dash would vanish. */
export function safeRange(start: number, end: number): Range {
  if (end - start >= 0.001) return { start, end }
  const mid = (start + end) / 2
  return { start: mid - 0.001, end: mid + 0.001 }
}

/**
 * Which piece of the path sits under a tab. The stroke has round caps, and a cap sticks out by half
 * the stroke, so the dash is shorter than the tab by half its height at each end.
 */
export function rangeUnder(line: { left: number; right: number; width: number }, tab: { left: number; right: number; height: number }): Range | null {
  if (line.width <= 0) return null
  const cap = tab.height / 2
  const left = clamp(tab.left, line.left - cap, line.right + cap)
  const right = clamp(tab.right, line.left - cap, line.right + cap)
  const start = clamp((left - line.left + cap) / line.width, 0, 1)
  const end = clamp((right - line.left - cap) / line.width, 0, 1)
  if (end - start >= 0.001) return { start, end }
  const mid = clamp((start + end) / 2, 0.02, 0.98)
  return { start: mid - 0.001, end: mid + 0.001 }
}

/* ---------------------------------------------------------------- the spring */

/**
 * His flight spring is hand-rolled: `duration` and `bounce` are turned into a stiffness and a
 * damping, and for the first 320 ms the pull is eased in ("soft start") so it does not jerk away.
 * duration 0.72, bounce 0.24 gives stiffness 112.8, damping 14.4.
 */
export const FLIGHT = { duration: 0.72, bounce: 0.24, softStart: 320 }

export function flightSpring({ duration, bounce } = FLIGHT) {
  const ratio = lerp(0.9, 0.35, clamp(bounce / 0.6, 0, 1))
  const frequency = 5.2 / (Math.max(duration, 0.001) * ratio)
  return { stiffness: frequency * frequency, damping: 2 * ratio * frequency }
}

/* ------------------------------------------------------------------ the icons */

const at = (p: Point, center: Point, size: number) => ({ x: center.x + ((p.x - 12) * size) / 24, y: center.y + ((p.y - 12) * size) / 24 })
const polygon = (points: Point[]) => points.map((p, i) => `${i ? 'L' : 'M'}${round(p.x)} ${round(p.y)}`).join('') + 'Z'

/** Play and pause, each as two four-cornered shapes, so one can slide into the other corner by corner. */
const PLAY = {
  left: [{ x: 7, y: 5 }, { x: 13, y: 8.5 }, { x: 13, y: 15.5 }, { x: 7, y: 19 }],
  right: [{ x: 13, y: 8.5 }, { x: 19, y: 12 }, { x: 19, y: 12 }, { x: 13, y: 15.5 }],
}
const PAUSE = {
  left: [{ x: 5, y: 5 }, { x: 9, y: 5 }, { x: 9, y: 19 }, { x: 5, y: 19 }],
  right: [{ x: 15, y: 5 }, { x: 19, y: 5 }, { x: 19, y: 19 }, { x: 15, y: 19 }],
}

/** One half of the tab icon, `t` = 0 play, 1 pause. Drawn at 21px inside a 24px box. */
export function playPauseHalf(side: 'left' | 'right', t: number) {
  const mix = clamp(t, 0, 1)
  return polygon(PLAY[side].map((p, i) => at({ x: lerp(p.x, PAUSE[side][i].x, mix), y: lerp(p.y, PAUSE[side][i].y, mix) }, { x: 12, y: 12 }, 21)))
}

/** The play triangle inside the black dot, corners rounded by 2.65. */
export function playTriangle(center: Point, size: number) {
  const corners = [PLAY.left[0], PLAY.right[1], PLAY.left[3]].map((p) => at(p, center, size))
  const radius = (2.65 * size) / 24
  const towards = (a: Point, b: Point, d: number) => {
    const t = Math.min(d / Math.max(distance(a, b), 0.001), 1)
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }
  }
  const rounded = corners.map((p, i) => {
    const prev = corners[(i + 2) % 3], next = corners[(i + 1) % 3]
    const r = Math.min(radius, distance(p, prev) / 2, distance(p, next) / 2)
    return { p, a: towards(p, prev, r), b: towards(p, next, r) }
  })
  const [first, ...rest] = rounded
  const corner = (c: (typeof rounded)[number]) => `L${round(c.a.x)} ${round(c.a.y)}Q${round(c.p.x)} ${round(c.p.y)} ${round(c.b.x)} ${round(c.b.y)}`
  return `M${round(first.b.x)} ${round(first.b.y)}${rest.map(corner).join('')}${corner(first)}Z`
}

/** One stroke of the close cross. */
export function crossStroke(side: 'left' | 'right', center: Point, size: number) {
  const a = at(side === 'left' ? { x: 6.8, y: 6.8 } : { x: 17.2, y: 6.8 }, center, size)
  const b = at(side === 'left' ? { x: 17.2, y: 17.2 } : { x: 6.8, y: 17.2 }, center, size)
  return `M${round(a.x)} ${round(a.y)}L${round(b.x)} ${round(b.y)}`
}
