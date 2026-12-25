/**
 * Pure math for the orbit. No React, no DOM — everything here is a function
 * of numbers, so it's easy to reason about (and to test in Node).
 *
 * THE ONE IDEA: every card is described by a single number, its PROGRESS p.
 * p lives on a loop: 0 ≡ 1. Spinning the carousel = adding to every p.
 */

export const TAU = Math.PI * 2

/** Wrap any number into [0, 1). */
export const wrap01 = (x: number) => ((x % 1) + 1) % 1
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const mod = (n: number, m: number) => ((n % m) + m) % m

// ---------------------------------------------------------------------------
// 1. Geometry: progress → 3D placement
// ---------------------------------------------------------------------------
//
// p sweeps a HALF ellipse, back-left → front → back-right:
//
//   φ = -π/2 + p·π          p=0 → φ=-90°   p=0.5 → φ=0°   p→1 → φ=+90°
//   x = radiusX · sin φ · bulge
//   z = radiusZ · cos φ      (z toward the viewer)
//
// Cards are oriented like pages radiating from a spine at the origin: the
// card's plane contains the line from origin to the card. So the cards at the
// back edges face you flat, and the one at the front is edge-on. The +90/-90
// split flips cards past the front so you always see a cover, never a back.
//
//          viewer
//            ↓
//      ╲  ╲  |  ╱  ╱          (top-down view)
//    ─  ╲  ╲ | ╱  ╱  ─
//            ● spine

export function angleOf(p: number) {
  return -Math.PI / 2 + wrap01(p) * Math.PI
}

/**
 * Side cards get pushed out up to 20% more, so they don't pile up at the
 * edges. Zero effect until |sin φ| > 0.35, then a log curve that rises fast
 * and flattens toward 1.2 at the far edge.
 */
function bulge(phi: number) {
  const s = Math.abs(Math.sin(phi))
  const t = clamp((s - 0.35) / 0.65)
  const k = 80
  return 1 + 0.2 * (1 - Math.log1p(k * (1 - t)) / Math.log1p(k))
}

export function placement(p: number, radiusX: number, radiusZ: number) {
  const phi = angleOf(p)
  const deg = (phi * 180) / Math.PI
  return {
    x: radiusX * bulge(phi) * Math.sin(phi),
    z: Math.cos(phi) * radiusZ,
    rotateY: phi > 0 ? deg - 90 : deg + 90,
  }
}

// ---------------------------------------------------------------------------
// 2. Anchors: where the ACTIVE card rests
// ---------------------------------------------------------------------------
//
// Not the centre! The active card sits a couple of steps in from one edge,
// facing you at an angle, with the rest of the deck fanned beside it.
//
//   left anchor  = 2/n          (≈ 0.18 for 11 cards)
//   right anchor = 1 − 2/n      (≈ 0.82)

export type Side = 'left' | 'right'
export const SIDES: Side[] = ['left', 'right']
export const opposite = (s: Side | null): Side | null => (s === 'left' ? 'right' : s === 'right' ? 'left' : null)
export const sideOfSign = (v: number): Side | null => (v > 0 ? 'right' : v < 0 ? 'left' : null)

export function anchor(side: Side, n: number, steps = 2) {
  const a = n > 0 ? (steps / n) : 0
  return side === 'left' ? Math.min(a, 0.5) : Math.max(1 - a, 0.5)
}

export const evenly = (n: number) => Array.from({ length: n }, (_, i) => (n > 0 ? i / n : 0))

export type Target = { cardIndex: number; side: Side }

/** Which card is closest to an anchor (optionally only one side's)? */
export function nearestToAnchor(values: number[], n: number, side: Side | null, steps = 2) {
  let best: (Target & { distance: number }) | null = null
  const sides = side ? [side] : SIDES
  values.forEach((v, cardIndex) => {
    for (const s of sides) {
      const distance = Math.abs(wrap01(v) - anchor(s, n, steps))
      if (!best || distance < best.distance) best = { cardIndex, distance, side: s }
    }
  })
  return best as (Target & { distance: number }) | null
}

// ---------------------------------------------------------------------------
// 3. Wrap-aware targets
// ---------------------------------------------------------------------------
//
// Progress is a loop, so "move card to 0.2" has infinitely many answers:
// 0.2, 1.2, -0.8, … `resolve` picks the copy of `target` that's reachable
// from `current` in the requested direction.

export type Direction = 'nearest' | 'positive' | 'negative'

export function resolve(target: number, current: number, dir: Direction, period = 1) {
  const k = (current - target) / period
  if (dir === 'positive') return target + (Math.floor(k + 1e-4) + 1) * period
  if (dir === 'negative') return target + (Math.ceil(k - 1e-4) - 1) * period
  return target + Math.round(k) * period
}

/** Does going from a → b cross an integer, i.e. the seam at the back? */
export function crossesSeam(a: number, b: number) {
  return Math.ceil(Math.min(a, b) + 1e-4) <= Math.floor(Math.max(a, b) - 1e-4)
}

// ---------------------------------------------------------------------------
// 4. Layout: target progress for every card, given who's active
// ---------------------------------------------------------------------------
//
// Cards are spaced 1/n apart, except the gap next to the active card is
// widened (and the rest squeezed to pay for it) so the active card stands
// apart from the deck:
//
//   wide   = 1/n + extra          extra = 0.3 · gapRatio (capped)
//   narrow = 1/n − extra/(n−1)
//
// `stackRatio` < 1 pulls everything toward the active card — at 0.01 the
// whole deck collapses into a tight stack (used for the intro's start pose).

export function layout({
  current,
  target,
  direction,
  gapRatio,
  stackRatio,
  avoidSeam = false,
  steps = 2,
}: {
  current: number[]
  target: Target
  direction: Direction
  gapRatio: number
  stackRatio: number
  avoidSeam?: boolean
  steps?: number
}) {
  const n = current.length
  const home = anchor(target.side, n, steps)

  let slots: number[]
  if (gapRatio > 0 && n > 1) {
    const step = 1 / n
    const extra = Math.min(0.3 * Math.max(gapRatio, 0), step * (n - 1) - 1e-6)
    const narrow = step - extra / (n - 1)
    const wide = step + extra
    slots = [home]
    for (let i = 1; i < n; i++) {
      // Left-side active card: the wide gap comes right after it.
      // Right-side: every step is narrow, so the wide gap is the one that
      // wraps around from the last slot back to the active card.
      slots.push(slots[i - 1] + (target.side === 'left' && i === 1 ? wide : narrow))
    }
  } else {
    slots = evenly(n).map((e) => home + e)
  }

  // The card that sits `steps` away is the pivot the stack collapses toward.
  const k = Math.min(Math.max(Math.round(steps), 0), n - 1)
  const pivot = wrap01(slots[target.side === 'right' ? k : mod(-k, n)] ?? home)
  const squeezed = slots.map((s) => pivot + (wrap01(s) - pivot) * stackRatio)

  return current.map((value, i) => {
    const goal = squeezed[mod(i - target.cardIndex, n)] ?? value
    const resolved = resolve(goal, value, direction)
    if (!(avoidSeam || stackRatio < 1) || !crossesSeam(value, resolved)) return resolved
    // When bunching, never send a card around the back seam: pick whichever
    // equivalent target is closest without crossing it.
    const options = [goal, goal - 1, goal + 1, ...(['nearest', 'negative', 'positive'] as const).map((d) => resolve(goal, value, d))]
    let best = resolved
    let bestDist = Infinity
    for (const o of options) {
      if (crossesSeam(value, o)) continue
      const d = Math.abs(o - value)
      if (d < bestDist) {
        bestDist = d
        best = o
      }
    }
    return best
  })
}

// ---------------------------------------------------------------------------
// 5. Momentum physics (exponential friction)
// ---------------------------------------------------------------------------
//
// Velocity decays as v·e^(−F·t). Integrating gives closed forms for "how far
// will this go" and "what velocity do I need to go exactly this far" — which
// is what lets a throw land precisely on a card, with no correction snap.

export const FRICTION = 8 // per second
export const STOP = 0.01 // progress/s below which we consider it stopped
export const VELOCITY_SMOOTHING = 0.25 // lerp factor for drag velocity samples

export const decay = (v: number, dt: number) => (Math.abs(v) <= STOP || dt <= 0 ? v : v * Math.exp(-FRICTION * dt))

/** Total distance a velocity travels before dropping below STOP. */
export function travelFor(v: number) {
  const a = Math.abs(v)
  return a <= STOP ? 0 : ((a - STOP) / FRICTION) * Math.sign(v)
}

/** Inverse of travelFor: the velocity that travels exactly `d`. */
export function velocityFor(d: number) {
  const a = Math.abs(d)
  return a <= 0 ? 0 : Math.sign(d) * (a * FRICTION + STOP)
}

/** How long a velocity takes to drop below STOP. */
export function durationFor(v: number) {
  const a = Math.abs(v)
  return a <= STOP ? 0 : Math.log(a / STOP) / FRICTION
}

export const directionOf = (v: number, eps = 0.01): Direction => (v > eps ? 'positive' : v < -eps ? 'negative' : 'nearest')
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

// ---------------------------------------------------------------------------
// Easing curves used throughout (cubic-bezier control points)
// ---------------------------------------------------------------------------
export const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1] // click-to-select
export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1] // settles, relax-on-drag
export const EASE_INTRO: [number, number, number, number] = [0.7, 0, 0.1, 1] // intro spread
export const EASE_IN_HARD: [number, number, number, number] = [1, 0, 1, 1] // intro spin-up
