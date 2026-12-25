// Where every note is at every moment. Flights are worked out BEFORE the animation starts: each note is a thin
// plate thrown into still air and integrated with real falling-paper aerodynamics (lift, drag, tumbling), then
// the result is simply played back. 27 notes are aimed: launches are tried until the note ends where the
// "frozen cloud" layout wants it. 14 more are thrown anywhere and fade early.
//
// Units: the layout is his 187 x 111 box around the word. Physics is in metres (a note is 0.156m long).

export const WARP = { start: 0.25, length: 1.2, rate: 0.32 } // real time runs normally for 0.25s, then slows to 32% over 1.2s
/** Flight time at which aimed notes reach their spot (it is 1.45s on the clock). */
export const LAND = WARP.start + WARP.length * (1 - (1 - WARP.rate) / 2)
export const WARP_END = WARP.start + WARP.length
/** Clock seconds -> flight seconds: the burst is fast, the float afterwards is slow motion. */
export function warp(t: number, w = WARP) {
  if (t <= w.start) return t
  const p = Math.min((t - w.start) / w.length, 1)
  return w.start + w.length * (p - (1 - w.rate) * (p * p * p - (p * p * p * p) / 2)) + w.rate * Math.max(t - w.start - w.length, 0)
}

type Target = { x: number; y: number; w: number; spin: number; flip: number; bend?: number; s?: number; twist?: number }
/** The cloud the aimed notes settle into: position, width, and pose of each. */
const CLOUD: Target[] = [
  { x: 10, y: 8, w: 9, spin: 0.3, flip: 0.5 }, { x: 22, y: 15, w: 14, spin: -0.9, flip: 1.2 }, { x: 37, y: 12, w: 16, spin: 1.5, flip: 0.4 },
  { x: 22, y: 23, w: 14, spin: -0.2, flip: 1.3 }, { x: 23, y: 40, w: 20, spin: 0.5, flip: 0.6 }, { x: 76, y: 12, w: 20, spin: 0.15, flip: 0.9 },
  { x: 73, y: 21, w: 18, spin: 0.35, flip: 0.5 }, { x: 119, y: 18, w: 44, spin: -0.12, flip: 1.25, bend: 0.3, s: 0.05 }, { x: 173, y: 11, w: 18, spin: 0.6, flip: 0.9, bend: 0.5 },
  { x: 158, y: 23, w: 12, spin: -0.5, flip: 0.7, bend: 0.5 }, { x: 81, y: 39, w: 40, spin: -0.35, flip: 0.6, bend: 0.04, twist: 0.15 }, { x: 111, y: 34, w: 10, spin: 0.4, flip: 0.8 },
  { x: 158, y: 35, w: 40, spin: 0.2, flip: 0.7, bend: 0.05, s: 0.18, twist: 0.3 }, { x: 161, y: 48, w: 12, spin: 0.3, flip: 0.6 }, { x: 45, y: 55, w: 13, spin: 0.5, flip: 0.6 },
  { x: 64, y: 54, w: 7, spin: -0.6, flip: 0.5 }, { x: 114, y: 57, w: 26, spin: 0.1, flip: 1.1, bend: 0.2 }, { x: 164, y: 60, w: 32, spin: 0.45, flip: 0.9, bend: 0.3, twist: 0.2 },
  { x: 159, y: 73, w: 22, spin: 0.25, flip: 1.1 }, { x: 45, y: 83, w: 11, spin: -0.9, flip: 0.4 }, { x: 59, y: 90, w: 9, spin: 0.5, flip: 0.6 },
  { x: 78, y: 94, w: 8, spin: 0.3, flip: 1 }, { x: 92, y: 91, w: 9, spin: -1.2, flip: 0.9 }, { x: 104, y: 95, w: 8, spin: 1.3, flip: 0.6 },
  { x: 148, y: 84, w: 30, spin: 0.35, flip: 0.6, bend: 0.18 }, { x: 134, y: 91, w: 15, spin: -0.1, flip: 1.3 }, { x: 144, y: 105, w: 30, spin: 0.6, flip: 1, bend: 0.22 },
]
const EXTRAS = 14
export const NOTE_LENGTH = 0.156

const TAU = 2 * Math.PI
const between = (a: number, b: number) => a + Math.random() * (b - a)
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)
export const smoothstep = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const shortestTurn = (from: number, to: number) => to - from - Math.round((to - from) / TAU) * TAU

// ── falling paper (after Andersen, Pesavento & Wang's model of a plate in air) ──────────────────────────────
// State: [speed along the plate, speed through the plate, tumble rate, plate angle, x, height, sideways speed].
const HALF = 0.033 // half the note's short side
const MASS = 0.1 * 0.066
const ADDED_MASS = 1.2 * Math.PI * HALF * HALF // air dragged along when moving face-on
const INERTIA = 2.3958e-6 + (Math.PI / 128) * 2.27696832e-5 // the plate's own + the air's (his numbers)
const SPIN_DRAG = 1.2 * Math.PI * HALF ** 4
const SIDE_DRAG = (0.0396 * (1.4 - 1)) / MASS
const TUMBLE = 0.2 * Math.sqrt(9.81 / HALF)
const STEP = 1 / 360
const wind = { along: 0, up: 0, side: 0 }

function derivative(s: Float64Array, out: Float64Array) {
  const w = s[2], angle = s[3], side = s[6]
  const sin = Math.sin(angle), cos = Math.cos(angle)
  const u = s[0] - (wind.along * cos + wind.up * sin) // speeds relative to the air
  const v = s[1] - (-wind.along * sin + wind.up * cos)
  const speed2 = u * u + v * v, speed = Math.sqrt(speed2)
  const lift = (speed > 1e-6 ? (-0.0792 * u * v) / speed : 0) + 0.5 * Math.PI * 0.066 * 0.066 * w // circulation: from the angle of attack and from tumbling
  const drag = speed > 1e-6 ? 0.0396 * (1.4 - (u * u - v * v) / speed2) * speed : 0 // 6x more drag face-on than edge-on
  const tumbleDrag = SPIN_DRAG * (TUMBLE + 0.2 * Math.abs(w)) * w
  out[0] = ((MASS + ADDED_MASS) * s[1] * w - 1.2 * lift * v - 9.81 * MASS * sin - drag * u) / MASS
  out[1] = (-MASS * s[0] * w + 1.2 * lift * u - 9.81 * MASS * cos - drag * v) / (MASS + ADDED_MASS)
  out[2] = (-ADDED_MASS * u * v - tumbleDrag) / INERTIA
  out[3] = w
  out[4] = s[0] * cos - s[1] * sin
  out[5] = s[0] * sin + s[1] * cos
  out[6] = -SIDE_DRAG * Math.abs(side - wind.side) * (side - wind.side)
}

type Launch = { speed: number; gust: number; gustDecay: number; elevation: number; azimuth: number; theta: number; omega: number; yaw: number; yawRate: number }
type Shape = { curl: number; twist: number; flutter: number }
/** A random throw. With a hint, 4 in 5 are aimed roughly at it. */
function randomLaunch(hint?: { x: number; up: number }): Launch {
  const aimed = !!hint && Math.random() < 0.8
  return {
    speed: between(0.3, 4),
    gust: between(0, 6), // the "blast" from the impact: a wind that dies in 0.2 to 0.4s
    gustDecay: between(0.2, 0.4),
    elevation: aimed ? Math.atan2(hint!.up, Math.abs(hint!.x)) + between(-0.5, 0.5) : between(0.2, 1.5),
    azimuth: aimed ? (hint!.x < 0 ? Math.PI : 0) + between(-0.9, 0.9) : between(0, TAU),
    theta: between(0, TAU),
    omega: between(-40, 40),
    yaw: between(0, TAU),
    yawRate: between(-1.2, 1.2),
  }
}
/** Heading of the note's fall plane. Aimed notes turn so that they face `aim` when they land. */
function yawAt(l: Launch, t: number, aim: number | null) {
  const yaw = l.yaw + l.yawRate * t
  return aim === null ? yaw : yaw + shortestTurn(l.yaw + l.yawRate * LAND, aim) * smoothstep(0, LAND, t)
}
function springStep(s: { q: number; v: number }, to: number, hz: number, damping: number, dt: number) {
  const k = TAU * hz
  s.v += (k * k * (to - s.q) - 2 * damping * k * s.v) * dt
  s.q += s.v * dt
}
const k1 = new Float64Array(7), k2 = new Float64Array(7), k3 = new Float64Array(7), k4 = new Float64Array(7), tmp = new Float64Array(7)
export const ROW = 8 // per sample: x, y, z, flip, tilt, curl, s-curve, twist
/** Integrate one flight (RK4 at 360Hz) and keep every third step. */
function fly(l: Launch, aim: number | null, shape: Shape, duration = LAND) {
  const dx = Math.cos(l.elevation) * Math.cos(l.azimuth), dz = Math.cos(l.elevation) * Math.sin(l.azimuth), dy = Math.sin(l.elevation)
  const yaw0 = yawAt(l, 0, aim)
  const along = l.speed * (dx * Math.sin(yaw0) + dz * Math.cos(yaw0)), side = l.speed * (dx * Math.cos(yaw0) - dz * Math.sin(yaw0)), up = l.speed * dy
  const cos = Math.cos(l.theta), sin = Math.sin(l.theta)
  const s = Float64Array.of(along * cos + up * sin, -along * sin + up * cos, l.omega, l.theta, 0, 0, side)
  const steps = Math.ceil(duration / STEP)
  const out = new Float32Array((Math.floor(steps / 3) + 2) * ROW)
  const curl = { q: shape.curl, v: 0 }, sCurve = { q: 0, v: 0 }
  let x = 0, z = 0, lastAlong = 0
  for (let n = 0, row = 0; n <= steps; n++) {
    const t = n * STEP
    const yaw = yawAt(l, t, aim)
    if (n % 3 === 0) out.set([x, -s[5], z, s[3] + Math.PI / 2, yaw, curl.q, sCurve.q, shape.twist + 0.15 * Math.sin(9 * t + shape.flutter) * Math.exp(-2 * t)], ROW * row++)
    const gust = l.gust * Math.exp(-t / l.gustDecay)
    wind.along = gust * (dx * Math.sin(yaw) + dz * Math.cos(yaw)); wind.side = gust * (dx * Math.cos(yaw) - dz * Math.sin(yaw)); wind.up = gust * dy
    // The air bends the paper: pressure on the face curls it, a sideways slip gives it an S.
    const through = s[1] - (-wind.along * Math.sin(s[3]) + wind.up * Math.cos(s[3])), slip = s[6] - wind.side
    springStep(curl, clamp(shape.curl - 0.03 * through * Math.abs(through), -0.4, 0.4), 7, 0.3, STEP)
    springStep(sCurve, clamp(0.02 * slip * through, -0.2, 0.2), 9, 0.35, STEP)
    curl.q = clamp(curl.q, -0.4, 0.4)
    derivative(s, k1)
    for (let i = 0; i < 7; i++) tmp[i] = s[i] + k1[i] * (STEP / 2)
    derivative(tmp, k2)
    for (let i = 0; i < 7; i++) tmp[i] = s[i] + k2[i] * (STEP / 2)
    derivative(tmp, k3)
    for (let i = 0; i < 7; i++) tmp[i] = s[i] + k3[i] * STEP
    derivative(tmp, k4)
    for (let i = 0; i < 7; i++) s[i] += (STEP / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])
    const moved = s[4] - lastAlong
    lastAlong = s[4]
    const drift = s[6] * STEP
    x += moved * Math.sin(yaw) + drift * Math.cos(yaw)
    z += moved * Math.cos(yaw) - drift * Math.sin(yaw)
  }
  return out
}
const DT = 3 * STEP
/** Read one column of a flight at time t. */
function at(samples: Float32Array, t: number, col: number) {
  const f = Math.min(t / DT, samples.length / ROW - 1.001), i = Math.floor(f), k = f - i
  return samples[ROW * i + col] * (1 - k) + samples[(i + 1) * ROW + col] * k
}
function slopeAt(samples: Float32Array, t: number, col: number) {
  const i = Math.floor(clamp(t / DT, 0, samples.length / ROW - 1.001))
  return (samples[(i + 1) * ROW + col] - samples[ROW * i + col]) / DT
}

export type Note = {
  samples: Float32Array
  glide: Float64Array | null // aimed notes after landing: a slow slide, [x, z, vx, vz] per sample
  scale: number // layout px per metre
  width: number
  start: { x: number; y: number }
  offset: { x: number; y: number; flip: number; spin: number } // the last bit a launch could not hit, blended in on the way
  target: Target | null
  landing: { z: number; bend: number; sCurve: number; twist: number }
  warp: typeof WARP
  fade: { from: number; to: number }
  wobble: number
  sway: { rate: number; grow: number }
  delay: number
  tint: number
}
/** In-plane rotation: a quick wobble in flight, the target's angle on arrival, then a slow growing sway. */
function spinAt(n: Note, t: number, arrived: number) {
  return 0.35 * Math.sin(4 * t + n.wobble) * (1 - arrived) + n.offset.spin * arrived + (0.18 + n.sway.grow * smoothstep(LAND, LAND + 2, t)) * Math.sin(t * n.sway.rate + n.wobble) * smoothstep(LAND, LAND + 0.8, t)
}
/** After landing a note keeps sinking, and slides the way it is tilted, like a sheet of paper on air. */
function glideOf(n: Note) {
  const count = Math.ceil((n.fade.to - LAND) / DT) + 1
  const out = new Float64Array((count + 1) * 4)
  let x = at(n.samples, LAND, 0), z = at(n.samples, LAND, 2), vx = slopeAt(n.samples, LAND, 0), vz = slopeAt(n.samples, LAND, 2)
  out.set([x, z, vx, vz])
  for (let i = 1; i <= count; i++) {
    const t = (i - 0.5) * DT
    const flip = at(n.samples, LAND + t, 3) + n.offset.flip, tilt = at(n.samples, LAND + t, 4), spin = spinAt(n, LAND + t, 1)
    const cf = Math.cos(flip), sf = Math.sin(flip), ct = Math.cos(tilt), st = Math.sin(tilt), cs = Math.cos(spin), ss = Math.sin(spin)
    const normalY = ss * st * cf - cs * sf, normalZ = ct * cf
    const sink = Math.max(0, slopeAt(n.samples, LAND + t, 1))
    const slide = (-(7 * sink) * normalY) / (8 - 7 * normalY * normalY)
    const edge = 1.6 * sink * (ss * ct) * Math.abs(normalZ)
    const wantX = slide * (cs * st * cf + ss * sf) + cs * ct * edge, wantZ = slide * normalZ - edge * st
    const rate = smoothstep(0, 0.3, t) / 0.16 // ease from the flight's own speed into the slide
    const mix = -Math.expm1(-rate * DT), travel = rate > 1e-10 ? mix / rate : DT
    x += wantX * DT + (vx - wantX) * travel; z += wantZ * DT + (vz - wantZ) * travel
    vx += (wantX - vx) * mix; vz += (wantZ - vz) * mix
    out.set([x, z, vx, vz], 4 * i)
  }
  return out
}
function glideAt(g: Float64Array, t: number, col: 0 | 1) { // smooth (Hermite) read of the glide
  const last = g.length / 4 - 1
  const f = clamp(t / DT, 0, last), i = Math.min(Math.floor(f), last - 1), k = f - i, k2 = k * k, k3 = k2 * k
  const a = 4 * i + col, b = a + 4
  return (2 * k3 - 3 * k2 + 1) * g[a] + (k3 - 2 * k2 + k) * DT * g[a + 2] + (-2 * k3 + 3 * k2) * g[b] + (k3 - k2) * DT * g[b + 2]
}

/** Build all flights. Yields to the browser between notes so nothing stutters while it works. */
export async function buildNotes(signal: AbortSignal) {
  const notes: Note[] = []
  for (const target of [...CLOUD, ...Array<null>(EXTRAS).fill(null)]) {
    await new Promise((ok) => setTimeout(ok, 0))
    signal.throwIfAborted()
    const width = target?.w ?? between(9, 24)
    const scale = width / NOTE_LENGTH
    const start = { x: 103.5 + between(-18, 18), y: 62.7 + between(-2, 2) } // somewhere behind the word
    const shape: Shape = { curl: between(-0.18, 0.18), twist: between(-0.4, 0.4), flutter: between(0, TAU) }
    const loose = randomLaunch()
    let samples = fly({ ...loose, gust: 0.4 * loose.gust }, null, shape)
    if (target) {
      const hint = { x: target.x - start.x, up: start.y - target.y }
      const attempt = (launch: Launch) => {
        const s = fly(launch, 0, shape)
        return { launch, error: Math.hypot(start.x + at(s, LAND, 0) * scale - target.x, start.y + at(s, LAND, 1) * scale - target.y) }
      }
      let best = attempt(randomLaunch(hint))
      for (let i = 1; i < 12; i++) { const a = attempt(randomLaunch(hint)); if (a.error < best.error) best = a } // 12 guesses…
      for (let i = 0; i < 32; i++) { // …then 32 ever smaller nudges of the best one
        const k = 1 - i / 32, l = best.launch
        const a = attempt({ ...l, speed: Math.max(0, l.speed + between(-0.8, 0.8) * k), gust: Math.max(0, l.gust + between(-1.2, 1.2) * k), elevation: l.elevation + between(-0.25, 0.25) * k, azimuth: l.azimuth + between(-0.35, 0.35) * k })
        if (a.error < best.error) best = a
      }
      samples = fly(best.launch, 0, shape, LAND + 3.4)
    }
    const landed = (col: number) => at(samples, LAND, col)
    const fadeFrom = LAND + between(0.5, 2.2)
    const note: Note = {
      samples, glide: null, scale, width, start, target,
      offset: target ? { x: target.x - (start.x + landed(0) * scale), y: target.y - (start.y + landed(1) * scale), flip: shortestTurn(landed(3), target.flip), spin: target.spin } : { x: 0, y: 0, flip: 0, spin: 0 },
      landing: { z: landed(2), bend: landed(5), sCurve: landed(6), twist: landed(7) },
      warp: { start: WARP.start + (Math.random() - 0.5) * 0.14, length: WARP.length + (Math.random() - 0.5) * 0.6, rate: WARP.rate + (Math.random() - 0.5) * 0.16 }, // each note slows down a little differently
      fade: { from: fadeFrom, to: fadeFrom + between(0.5, 1.1) },
      wobble: between(0, TAU),
      sway: { rate: between(2.2, 3.8), grow: between(0.06, 0.16) },
      delay: 0.03 * (1 - Math.min(width / 44, 1)) + between(0, 0.01), // small notes leave a hair later
      tint: Math.random(),
    }
    if (target) note.glide = glideOf(note)
    notes.push(note)
  }
  return notes
}

export type Pose = { x: number; y: number; z: number; width: number; flip: number; tilt: number; spin: number; bend: number; sCurve: number; twist: number; tint: number; alpha: number; flutter: number }
/** A note's pose, `clock` seconds after the impact. */
export function poseAt(n: Note, clock: number): Pose {
  const own = clock - n.delay * (1 - Math.min(clock / WARP_END, 1))
  const t = warp(Math.max(own, 0), n.warp)
  const arrived = n.target ? smoothstep(0.35 * LAND, LAND, t) : 0
  const gliding = n.glide !== null && t > LAND
  const x = gliding ? glideAt(n.glide!, t - LAND, 0) : at(n.samples, t, 0)
  const z = gliding ? glideAt(n.glide!, t - LAND, 1) : at(n.samples, t, 2)
  const fade = n.target ? 1 - Math.pow(clamp((t - n.fade.from) / (n.fade.to - n.fade.from), 0, 1), 2.2) : 1 - smoothstep(0.25, 0.6, t)
  return {
    x: n.start.x + x * n.scale + n.offset.x * arrived,
    y: n.start.y + at(n.samples, t, 1) * n.scale + n.offset.y * arrived,
    z: (z - n.landing.z * arrived) * n.scale,
    width: n.width,
    flip: at(n.samples, t, 3) + n.offset.flip * arrived,
    tilt: at(n.samples, t, 4),
    spin: spinAt(n, t, arrived),
    bend: at(n.samples, t, 5) + arrived * ((n.target?.bend ?? n.landing.bend) - n.landing.bend),
    sCurve: at(n.samples, t, 6) + arrived * ((n.target?.s ?? 0) - n.landing.sCurve),
    twist: at(n.samples, t, 7) + arrived * ((n.target?.twist ?? 0) - n.landing.twist),
    tint: n.tint,
    alpha: (own > 0 ? smoothstep(0, 0.035, own) : 0) * fade,
    flutter: 1 - smoothstep(0.2 * LAND, LAND, t) + 0.5 * smoothstep(LAND, LAND + 0.8, t),
  }
}
