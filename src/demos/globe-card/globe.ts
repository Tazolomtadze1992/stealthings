import { isLand } from './land'

/**
 * The dotted globe. Plain canvas, no 3D library: every dot is a point on a ball, turned and flattened by hand.
 * Nothing here is a fixed animation. Every value (where it looks, size, brightness, ring, line) runs after its
 * goal like a soft spring, so a new goal in the middle of a move simply bends the move.
 */
export type Phase = 'off' | 'search' | 'on'
export type Place = { lat: number; lon: number }

const RAD = Math.PI / 180
const STEP = 2.7 // degrees between dots
const CITY_AT = 42 // the city always ends 42 degrees above the middle of the globe, in the visible top half
const LINE = '47, 99, 235', DOT = '236, 238, 242'
const LOOK = {
  off: { r: 128, cy: 326, light: 0.34, ring: 0, line: 0 },
  search: { r: 137, cy: 315, light: 0.62, ring: 1, line: 0 },
  on: { r: 139, cy: 310, light: 0.92, ring: 0, line: 1 },
}

type Vec = [number, number, number]
const toVec = ({ lat, lon }: Place): Vec => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)]

const LAND: Vec[] = []
for (let lat = -88; lat <= 88; lat += STEP) {
  const n = Math.round((360 * Math.cos(lat * RAD)) / STEP)
  for (let i = 0; i < n; i++) { const lon = -180 + (i * 360) / n; if (isLand(lat, lon)) LAND.push(toVec({ lat, lon })) }
}
const RING = Array.from({ length: 104 }, (_, i) => ({ a: (i / 104) * Math.PI * 2, off: ((i * 7919) % 13) / 13 - 0.5 }))

/** A soft spring that never overshoots. `speed` is how eager it is. */
const soft = (v: number) => ({ v, goal: v, vel: 0, run(dt: number, speed: number) { const d = this.v - this.goal, k = (this.vel + speed * d) * dt, e = Math.exp(-speed * dt); this.v = this.goal + (d + k) * e; this.vel = (this.vel - speed * k) * e } })

export function createGlobe(canvas: HTMLCanvasElement, size: number, home: Place, start: Place) {
  const g = canvas.getContext('2d')!, scale = Math.min(2, devicePixelRatio || 1)
  canvas.width = canvas.height = size * scale
  let phase: Phase = 'off', city = start, raf = 0, last = 0, clock = 0, since = 0, still = false
  const s = { lon: soft(start.lon), tilt: soft(start.lat - CITY_AT), ...Object.fromEntries(Object.entries(LOOK.off).map(([k, v]) => [k, soft(v)])) } as Record<'lon' | 'tilt' | keyof typeof LOOK.off, ReturnType<typeof soft>>
  let path = arc(start)

  /** The route: the shortest way over the ball, lifted a little in the middle. */
  function arc(to: Place) {
    const a = toVec(home), b = toVec(to), angle = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2])
    return Array.from({ length: 61 }, (_, i): Vec => {
      const t = i / 60, p = Math.sin((1 - t) * angle) / Math.sin(angle), q = Math.sin(t * angle) / Math.sin(angle), up = 1 + 0.07 * angle * Math.sin(Math.PI * t)
      return [0, 1, 2].map((k) => (a[k] * p + b[k] * q) * up) as Vec
    })
  }

  function draw() {
    const w = size, cx = w / 2, R = s.r.v, cy = s.cy.v, light = s.light.v
    const so = Math.sin(s.lon.v * RAD), co = Math.cos(s.lon.v * RAD), st = Math.sin(s.tilt.v * RAD), ct = Math.cos(s.tilt.v * RAD)
    const turn = ([x, y, z]: Vec): Vec => { const x1 = x * co - z * so, z1 = x * so + z * co; return [x1, y * ct - z1 * st, y * st + z1 * ct] }
    g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, w, w)

    // While searching, a band of light crosses the globe from left to right, about once a second.
    const band = ((since % 1.05) / 1.05) * 2.8 - 1.2, searching = s.ring.v
    g.fillStyle = `rgb(${DOT})`
    for (const p of LAND) {
      const [x, y, z] = turn(p)
      if (z < 0.02 || cy - y * R > w + 2) continue
      const glow = searching > 0.02 ? searching * Math.exp(-(((x - band) / 0.28) ** 2)) * 0.6 : 0
      g.globalAlpha = Math.min(1, (0.13 + 0.87 * Math.pow(z, 1.9)) * light + glow * (0.45 + 0.55 * z))
      const d = 0.95 + 0.5 * z
      g.fillRect(cx + x * R - d / 2, cy - y * R - d / 2, d, d)
    }
    if (searching > 0.02) for (const { a, off } of RING) {
      const t = a + clock * 0.35, far = R * (1.1 + (1 - searching) * 0.03) + off * 3.2, x = Math.cos(t), y = Math.sin(t)
      if (y < -0.1) continue
      g.globalAlpha = searching * (0.22 + 0.6 * Math.exp(-(((x - band) / 0.4) ** 2)))
      g.beginPath(); g.arc(cx + x * far, cy - y * far, 0.8, 0, 7); g.fill()
    }
    const line = Math.max(0, Math.min(1, s.line.v)), end = turn(toVec(city))
    if (line > 0.01) {
      const seen = path.map(turn), upTo = line * 60
      g.globalAlpha = Math.min(1, line * 1.4); g.strokeStyle = `rgb(${LINE})`; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath()
      let pen = false
      seen.forEach(([x, y, z], i) => {
        if (i > upTo + 0.5 || (z < 0 && x * x + y * y < 1)) { pen = false; return }
        g[pen ? 'lineTo' : 'moveTo'](cx + x * R, cy - y * R); pen = true
      })
      g.stroke()
      if (phase === 'on' && !still) { // a small light travels from home to the city
        const [x, y, z] = seen[Math.round(((since % 2.4) / 2.4) * 60)]
        if (z > 0 || x * x + y * y > 1) { g.fillStyle = '#dfe8ff'; g.globalAlpha = line * 0.9; g.beginPath(); g.arc(cx + x * R, cy - y * R, 1.3, 0, 7); g.fill() }
      }
      const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(since * 3.4), px = cx + end[0] * R, py = cy - end[1] * R
      if (end[2] > 0) {
        g.fillStyle = `rgb(${LINE})`
        g.globalAlpha = 0.28 * line * beat; g.beginPath(); g.arc(px, py, 6.5, 0, 7); g.fill()
        g.globalAlpha = line; g.beginPath(); g.arc(px, py, 3.2 + 0.5 * beat, 0, 7); g.fill()
      }
    }
    g.globalAlpha = 1
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    if (phase === 'off' && Math.abs(s.r.v - s.r.goal) < 0.1 && now - last < 30) return // idle drift: half speed is enough
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt; since += dt
    if (phase === 'off') s.lon.goal += 7 * dt // not connected: drifts east, like the original
    s.lon.run(dt, 6.5); s.tilt.run(dt, 6.5); s.line.run(dt, phase === 'on' ? 9 : 14)
    for (const k of ['r', 'cy', 'light', 'ring'] as const) s[k].run(dt, 8)
    draw()
  }

  return {
    go(next: Phase, to: Place) {
      if (next !== phase) since = 0
      phase = next
      if (to !== city) { city = to; path = arc(to); since = 0 }
      for (const k of Object.keys(LOOK.off) as (keyof typeof LOOK.off)[]) s[k].goal = LOOK[next][k]
      s.tilt.goal = to.lat - CITY_AT
      if (next !== 'off') s.lon.goal = s.lon.v + ((((to.lon - s.lon.v + 180) % 360) + 360) % 360) - 180 // the short way round
      if (still) this.jump()
    },
    jump() { for (const v of Object.values(s)) { v.v = v.goal; v.vel = 0 } draw() },
    run(on: boolean, calm: boolean) {
      still = calm; cancelAnimationFrame(raf); raf = 0
      if (calm) this.jump(); else if (on) { last = performance.now(); raf = requestAnimationFrame(frame) } else draw()
    },
  }
}
