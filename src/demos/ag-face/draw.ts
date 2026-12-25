import { BOX, type Dots } from './head'

// Seconds into one round. The sweep in takes 1.65, the light goes down at the same speed, then the sweep runs backwards.
const WAIT = 0.35, SWEEP = 1.65, FADE = 0.132, RUN = SWEEP - FADE
const SCAN_AT = 1.75, LEAD = 0.08, TRAIL = 0.18, PASS = RUN * (1 + LEAD + TRAIL)
const TICK_AT = SCAN_AT + PASS * 0.45, TICK = 0.5
const OUT_AT = TICK_AT + TICK + 1.1 // the tick rests for 1.1
export const ROUND = OUT_AT + SWEEP + 0.4
const INK = '#6c757d', STEPS = 32

const clamp = (p: number) => Math.max(0, Math.min(1, p))
const soft = (p: number) => p * p * (3 - 2 * p)
const both3 = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2)
/** a number between 0 and 1 that is always the same for the same dot */
const rnd = (k: number, salt: number) => { const h = Math.sin(k * 127.1 + salt * 311.7) * 43758.5453; return h - Math.floor(h) }

/** What belongs to each dot for good: its turn in the sweep, its turn in the scan, how dim it is and how it twinkles. */
export const makeLuck = (d: Dots) => Array.from({ length: d.n }, (_, i) => {
  const down = (d.y[i] - BOX.y0) / (BOX.y1 - BOX.y0)
  return { sweep: 0.8 * down + 0.2 * rnd(i, 1), scan: 0.92 * down + 0.08 * rnd(i, 2), dim: 1 - 0.56 * rnd(i, 3), pace: 0.6 + 0.8 * rnd(i, 4), phase: 6.28 * rnd(i, 5) }
})
type Luck = ReturnType<typeof makeLuck>

/** Dots of nearly the same strength go into one path: 32 fills instead of thousands. */
function batch(g: CanvasRenderingContext2D, colour: string, strength: number) {
  const paths: Path2D[] = []
  return {
    add(a: number, x: number, y: number, r: number) { const p = (paths[Math.max(1, Math.min(STEPS, Math.round(a * STEPS)))] ??= new Path2D()); p.moveTo(x + r, y); p.arc(x, y, r, 0, 6.2832) },
    fill() { g.fillStyle = colour; paths.forEach((p, i) => { g.globalAlpha = (i / STEPS) * strength; g.fill(p) }); g.globalAlpha = 1 },
  }
}

/** One moment. `still` is the finished face. `px` is one screen pixel on the board, so the white lines keep their weight. */
export function draw(g: CanvasRenderingContext2D, d: Dots, luck: Luck, seconds: number, still: boolean, scale: number, px: number) {
  g.setTransform(scale, 0, 0, scale, 0, 0)
  g.clearRect(0, 0, 1216, 600)
  const t = still ? 0 : seconds % ROUND, tin = still ? 1e6 : t - WAIT, tout = t - OUT_AT
  const grey = batch(g, INK, 1), white = batch(g, '#fff', 1), halo = batch(g, '#fff', 0.2)
  const going = tout > -LEAD * RUN, scanning = !still && (going || (t > SCAN_AT && t < SCAN_AT + PASS))
  const line = going ? 1 - tout / RUN : -LEAD + ((1 + LEAD + TRAIL) * (t - SCAN_AT)) / PASS, tail = going ? FADE / RUN : TRAIL
  for (let i = 0; i < d.n; i++) {
    const me = luck[i], u = (tin - me.sweep * RUN) / FADE
    if (u <= 0) continue
    // in: a fade, a flash right after landing, and a pop a little past full size
    let a = u < 1 ? soft(u) : 1, flash = still ? 0 : 2.5 * (u < 1 ? u : Math.max(0, 1 - (u - 1) / 1.5)) ** 2
    const q = u - 1, pop = u < 1 ? 1 + 0.43 * (2.70158 * q ** 3 + 1.70158 * q ** 2) : 1
    const uo = (tout - (1 - me.sweep) * RUN) / FADE // out: the same sweep, backwards
    if (uo >= 1) continue
    if (uo > 0) { a *= 1 - soft(uo); flash = 0 }
    if (!still) a *= 1 - 0.34 * (0.5 + 0.5 * Math.sin(seconds * 10.05 * me.pace + me.phase))
    a *= d.a[i] * me.dim * (1 + flash)
    const r = d.r[i] * pop * (1 + 0.3 * flash)
    if (a < 0.004) continue
    grey.add(a, d.x[i], d.y[i], r)
    if (!scanning) continue
    // the scan is not a line: the dots near it turn white and swell
    const past = going ? me.sweep - line : line - me.scan
    if (past < -LEAD || past > tail) continue
    const glow = soft(past < 0 ? 1 + past / LEAD : 1 - past / tail), w = glow * glow * (0.55 + 0.45 * Math.min(1, a))
    if (w < 0.03) continue
    white.add(w, d.x[i], d.y[i], r * (1 + 0.3 * glow))
    halo.add(w, d.x[i], d.y[i], r * (1 + 0.3 * glow) * 2.4)
  }
  grey.fill()
  if (scanning) { g.globalCompositeOperation = 'lighter'; halo.fill(); white.fill(); g.globalCompositeOperation = 'source-over' }
  if (still || t < SCAN_AT || tout > 0.35) return

  // the corners close in from 8px further out while the scan starts, the tick draws when it is half way down
  g.save()
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'
  const gone = 1 - soft(clamp(tout / 0.35)), c = 1 - (1 - clamp((t - SCAN_AT) / 0.4)) ** 3
  const pad = 12 + (1 - c) * 8, arm = (BOX.x1 - BOX.x0) * 0.1
  g.globalAlpha = gone * c; g.lineWidth = 2 * px
  for (const [x, y, sx, sy] of [[BOX.x0 - pad, BOX.y0 - pad, 1, 1], [BOX.x1 + pad, BOX.y0 - pad, -1, 1], [BOX.x0 - pad, BOX.y1 + pad, 1, -1], [BOX.x1 + pad, BOX.y1 + pad, -1, -1]]) {
    g.beginPath(); g.moveTo(x, y + sy * arm); g.arcTo(x, y, x + sx * 8, y, 8); g.lineTo(x + sx * arm, y); g.stroke()
  }
  const p = clamp((t - TICK_AT) / TICK)
  if (p > 0) {
    const s = (BOX.x1 - BOX.x0) * 0.34, cx = (BOX.x0 + BOX.x1) / 2, cy = (BOX.y0 + BOX.y1) / 2 + (BOX.y1 - BOX.y0) * 0.04
    const len = s * (Math.hypot(0.34, 0.32) + Math.hypot(0.66, 0.66))
    g.globalAlpha = gone; g.lineWidth = 4 * px; g.shadowColor = 'rgba(255, 255, 255, 0.7)'; g.shadowBlur = 10 * scale * px
    g.setLineDash([len * both3(p), len * 2])
    g.beginPath(); g.moveTo(cx - 0.5 * s, cy + 0.02 * s); g.lineTo(cx - 0.16 * s, cy + 0.34 * s); g.lineTo(cx + 0.5 * s, cy - 0.32 * s); g.stroke()
  }
  g.restore()
}
