// The two pictures made of little squares, and how each square gets from the moon to the sun.

type Spot = { x: number; y: number; size: number; alpha: number }
export type Dot = { moon: Spot; sun: Spot; away: { x: number; y: number } }

const PITCH = 3 // distance between two squares, in pixels

/** A fixed list of "random" numbers, so the icon scatters the same way every time. */
const random = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } })()

function moonSpots() {
  const out: Spot[] = []
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
    if (Math.hypot(i, j) > 8.3) continue
    const x = i * PITCH - 4, y = j * PITCH + 2
    if (Math.hypot(i - 4.6, j + 4) > 7.6) out.push({ x, y, size: 2.6, alpha: 1 }) // the bright crescent
    else if ((i + j) % 2 === 0) out.push({ x, y, size: 1.5, alpha: 0.34 }) // the dark side: every second one, faint
  }
  // One star made of five, and two single ones.
  for (const [x, y] of [[16, -24], [13, -24], [19, -24], [16, -27], [16, -21], [4, -27], [19, -12]]) out.push({ x, y, size: 2.2, alpha: 0.5 })
  return out
}

function sunSpots() {
  const out: Spot[] = []
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (Math.abs(i) + Math.abs(j) < 7) out.push({ x: i * PITCH, y: j * PITCH, size: 2.5, alpha: 0.92 })
  for (let k = 0; k < 8; k++) for (let n = 0; n < 3; n++) {
    const a = (k * Math.PI) / 4, r = 20.5 + n * 4
    out.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, size: 2.1, alpha: 0.8 })
  }
  return out
}

/** Pair them up by direction from the middle, so a square never has to cross the whole icon. */
export const DOTS: Dot[] = (() => {
  const turn = (s: Spot) => Math.atan2(s.y, s.x)
  const moon = moonSpots().sort((a, b) => turn(a) - turn(b)), sun = sunSpots().sort((a, b) => turn(a) - turn(b))
  return moon.map((m, i) => {
    const f = (i * sun.length) / moon.length, s = sun[Math.floor(f)]
    const spare = i > 0 && Math.floor(((i - 1) * sun.length) / moon.length) === Math.floor(f) // there are more moon squares than sun squares
    const a = random() * Math.PI * 2, r = 3 + random() * 9
    return { moon: m, sun: spare ? { ...s, size: 0, alpha: 0 } : s, away: { x: Math.cos(a) * r, y: Math.sin(a) * r } }
  })
})()

/** Draw at `day` between 0 (moon) and 1 (sun). `g` is already centred on the knob. */
export function drawIcon(g: CanvasRenderingContext2D, day: number) {
  const d = Math.min(1, Math.max(0, day)), mix = (a: number, b: number) => a + (b - a) * d
  const loose = Math.sin(Math.PI * d) ** 1.4 // 0 at both ends, 1 half way: how far from home
  const dark = d > 0.5
  // White squares turn into dark ones. Both are nearly invisible on the grey half way, so nobody sees the swap.
  const seen = dark ? Math.min(1, 0.3 + (d - 0.5) * 5) : Math.min(1, 0.25 + (0.5 - d) * 5)
  g.fillStyle = dark ? '#37322c' : '#fffaf0'
  for (const { moon, sun, away } of DOTS) {
    const size = mix(moon.size, sun.size) * (1 - loose * 0.25), alpha = mix(moon.alpha, sun.alpha)
    if (size < 0.2 || alpha < 0.02) continue
    g.globalAlpha = alpha * seen
    g.fillRect(mix(moon.x, sun.x) + away.x * loose - size / 2, mix(moon.y, sun.y) + away.y * loose - size / 2, size, size)
  }
  g.globalAlpha = 1
}
