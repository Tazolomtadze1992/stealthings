import { isLand } from './land'

/**
 * The dotted globe. Plain canvas: every dot is a point on a ball, turned and flattened by hand.
 * Sizes are in pixels of a globe 500 wide and shrink with it.
 */
const DOTS = { apart: 1.6, r: 0.22 * 1.6, alpha: 0.41, behind: 0.27, swell: 0.675 } // degrees between dots, size (share of that), how much a dot grows in a ring
const TURN = { speed: 10, lon: 10, tilt: 18 } // degrees a second to the east, where it starts, how far it is tipped
const RINGS = { many: 4, life: 2.4 / 0.35, far: 78, band: 0.07, lit: 0.45, blue: 1 / 4 } // seconds a ring lives, degrees it reaches, how thick, from where a dot takes the ring's colour, share of blue ones
const FLIGHT = { pause: 3.5, climb: 0.7, setOff: 0.45, time: 2.4, laps: 2, rush: 2.2, height: 0.16, swing: [35, 75], trail: 0.2 } // seconds, except laps, rush, height and swing

type V = [number, number, number]
type Ring = { turn: number; from: V; blue: boolean }
const RAD = Math.PI / 180
const cut = (n: number) => Math.max(0, Math.min(1, n))
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/** Dots spread evenly over the ball: each is a fixed turn further round than the one before (like seeds in a sunflower). */
const LAND: V[] = []
const N = Math.round(41253 / DOTS.apart ** 2), STEP = Math.PI * (3 - Math.sqrt(5)) // 41253: square degrees on a whole ball
for (let i = 0; i < N; i++) {
  const lat = Math.asin(1 - (2 * i + 1) / N), lon = ((i * STEP) % (2 * Math.PI)) - Math.PI
  if (isLand(lat / RAD, lon / RAD)) LAND.push([Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)])
}

export function createGlobe(canvas: HTMLCanvasElement, ball: HTMLElement) {
  const g = canvas.getContext('2d')!
  let W = 0, H = 0, C = 250, cx = 0, cy = 0, colours = { ink: '', ring: '', blue: '', flights: [''] }
  let turned = 0, tip = 0, speed = TURN.speed, t = 0, raf = 0, last = 0, held = false
  let sl = 0, cl = 1, st = 0, ct = 1
  const rings: Ring[] = []
  let flight: { at: number; up: V; go: V; axis: V; swing: number; height: number; colour: string } | null = null, lastFlight = 0

  const turn = ([x, y, z]: V): V => { const x1 = x * cl - z * sl, z1 = z * cl + x * sl; return [x1, y * ct - z1 * st, y * st + z1 * ct] }

  function measure() {
    W = canvas.offsetWidth; H = canvas.offsetHeight
    const dpr = Math.min(2, devicePixelRatio || 1), css = getComputedStyle(canvas), v = (n: string) => css.getPropertyValue(n).trim()
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0)
    C = ball.offsetWidth / 2; cx = ball.offsetLeft + C; cy = ball.offsetTop + C
    colours = { ink: v('--dot'), ring: v('--ring'), blue: v('--ring-blue'), flights: v('--flights').split(/\s+/) }
  }

  /** A ring starts on a random piece of land that faces you. Now and then its middle dot takes off. */
  function newRing(k: number, round: number) {
    let from = LAND[0]
    for (let i = 0; i < 24; i++) { from = LAND[Math.floor(Math.random() * LAND.length)]; if (turn(from)[2] > 0.3) break }
    rings[k] = { turn: round, from, blue: Math.random() < RINGS.blue }
    const up = turn(from)
    if (flight || t - lastFlight < FLIGHT.pause || up[2] < 0.4 || up[1] < 0.05) return
    const len = Math.hypot(up[0], up[1]) || 1, a: V = [-up[1] / len, up[0] / len, 0], b = cross(up, a)
    let go = a
    for (let i = 0; i < 12; i++) { // any direction, but not an orbit that we would see edge-on
      const f = Math.random() * 2 * Math.PI, d = a.map((n, j) => Math.cos(f) * n + Math.sin(f) * b[j]) as V
      if (Math.abs(cross(up, d)[2]) > 0.25) { go = d; break }
    }
    const swing = FLIGHT.swing[0] + Math.random() * (FLIGHT.swing[1] - FLIGHT.swing[0])
    flight = { at: t, up, go, axis: turn([0, 1, 0]), swing: (Math.random() < 0.5 ? -1 : 1) * swing * RAD, height: FLIGHT.height * (0.7 + Math.random() * 0.6), colour: colours.flights[Math.floor(Math.random() * colours.flights.length)] }
    lastFlight = t
  }
  /** Where the flying dot is, this many seconds after take-off: climbs, then two laps that keep getting faster. */
  function position(s: number): V {
    const f = flight!, c = cut(s / FLIGHT.climb), far = 1 + f.height * (c < 0.5 ? 4 * c ** 3 : 1 - (2 - 2 * c) ** 3 / 2)
    const u = cut((s - FLIGHT.setOff) / (FLIGHT.time - FLIGHT.setOff)), a = FLIGHT.laps * 2 * Math.PI * u ** FLIGHT.rush
    const p = f.up.map((n, i) => far * (n * Math.cos(a) + f.go[i] * Math.sin(a))) as V
    const k = f.axis, w = f.swing * u, dot = k[0] * p[0] + k[1] * p[1] + k[2] * p[2], kp = cross(k, p) // the whole orbit swings round the globe's axis meanwhile
    return p.map((n, i) => n * Math.cos(w) + kp[i] * Math.sin(w) + k[i] * dot * (1 - Math.cos(w))) as V
  }

  function draw() {
    const lon = (TURN.lon - turned) * RAD, tilt = Math.max(-89, Math.min(89, TURN.tilt + tip)) * RAD
    sl = Math.sin(lon); cl = Math.cos(lon); st = Math.sin(tilt); ct = Math.cos(tilt)
    const R = C * 0.9909, r = (DOTS.r * R * RAD) / 2
    const now = Array.from({ length: RINGS.many }, (_, k) => {
      const p = t / RINGS.life + k / RINGS.many, round = Math.floor(p), life = p - round, wide = life * RINGS.far * RAD
      if (rings[k]?.turn !== round) newRing(k, round)
      return { ...rings[k], wide, power: (1 - life) ** 1.5 * Math.min(1, life * 12), reach: Math.cos(Math.min(Math.PI, wide + 3 * RINGS.band)) }
    })
    const far = new Path2D(), near = new Path2D(), lit = new Path2D(), blue = new Path2D()
    for (const p of LAND) {
      const [x, y, z] = turn(p)
      if (cy - y * R > H + 2) continue
      let glow = 0, isBlue = false
      for (const q of now) {
        const c = p[0] * q.from[0] + p[1] * q.from[1] + p[2] * q.from[2]
        if (c < q.reach) continue
        const d = (Math.acos(Math.min(1, c)) - q.wide) / RINGS.band, v = q.power * Math.exp(-d * d)
        if (v > glow) { glow = v; isBlue = q.blue }
      }
      const path = z < 0 ? far : glow > RINGS.lit ? (isBlue ? blue : lit) : near, dx = cx + x * R, dy = cy - y * R, dr = r * (1 + DOTS.swell * glow)
      path.moveTo(dx + dr, dy); path.arc(dx, dy, dr, 0, 7)
    }
    g.clearRect(0, 0, W, H)
    for (const [path, colour, alpha] of [[far, colours.ink, DOTS.alpha * DOTS.behind], [near, colours.ink, DOTS.alpha], [lit, colours.ring, 1], [blue, colours.blue, 1]] as const) { g.globalAlpha = alpha; g.fillStyle = colour; g.fill(path) }
    if (flight) fly(R)
    g.globalAlpha = 1
  }
  function fly(R: number) {
    const s = t - flight!.at
    if (s > FLIGHT.time) { flight = null; return }
    const hidden = (p: V) => p[2] < 0 && p[0] ** 2 + p[1] ** 2 < 1, show = Math.min(1, s / 0.08) * Math.min(1, (FLIGHT.time - s) / (FLIGHT.time / 4))
    g.strokeStyle = g.fillStyle = flight!.colour; g.lineWidth = 1; g.lineCap = 'round'
    let before: V | null = null
    for (let k = 0; k <= 18; k++) { // the tail: where it was over the last 0.2s, in three paler steps
      const p = position(Math.max(0, s - (FLIGHT.trail * k) / 18))
      if (before && !hidden(p) && !hidden(before)) { g.globalAlpha = show * [0.9, 0.5, 0.2][Math.min(2, Math.floor(k / 6))]; g.beginPath(); g.moveTo(cx + before[0] * R, cy - before[1] * R); g.lineTo(cx + p[0] * R, cy - p[1] * R); g.stroke() }
      before = p
    }
    const p = position(s)
    if (!hidden(p)) { g.globalAlpha = show; g.beginPath(); g.arc(cx + p[0] * R, cy - p[1] * R, 1.6, 0, 7); g.fill() }
  }

  function tick(now: number) {
    raf = requestAnimationFrame(tick)
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now
    if (!held) { // after a throw it slows down (or speeds up) to its own pace, and tips back upright
      speed += (TURN.speed - speed) * (1 - Math.exp(-dt / 0.8))
      turned += speed * dt; tip *= Math.exp(-dt * 1.2)
    }
    t += dt
    draw()
  }
  const limit = (n: number) => Math.max(-89 - TURN.tilt, Math.min(89 - TURN.tilt, n))
  return {
    resize() { measure(); draw() },
    run(on: boolean) { if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick) } if (!on) { cancelAnimationFrame(raf); raf = 0 } },
    hold() { held = true; speed = 0 },
    /** dx, dy in pixels of the globe's own size. */
    drag(dx: number, dy: number) { const k = 1 / (C * 0.9909) / RAD; turned += dx * k; tip = limit(tip + dy * k); if (!raf) draw(); return dx * k },
    letGo(throwSpeed: number) { held = false; speed = Math.max(-900, Math.min(900, throwSpeed)) },
  }
}
