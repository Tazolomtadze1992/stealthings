/**
 * A head from plain maths, no scan and no picture. It is a stack of slices, one every 4.5px from the crown to the neck.
 * Each slice is an egg shape (different in front and behind), and small bumps and dents are added on it: brow, eyes, nose,
 * cheeks, lips, chin, ears. Dots sit on every slice at equal steps, the head is turned to one side, and only dots that can be
 * seen are kept. Each kept dot gets its place, size and brightness once; after that only the light moves.
 */
export type Dots = { n: number; x: Float32Array; y: Float32Array; r: Float32Array; a: Float32Array }
export const BOX = { x0: 536, x1: 743, y0: 119, y1: 477 } // where the head stands on the 1216 x 600 board

const TOP = 119, TALL = 331 // crown to chin, px
const ROW = 4.5, GAP = 5.5 // between slices, and between dots on a slice
const TURN = (38 * Math.PI) / 180, MID = 635
const bell = (d: number, w: number) => Math.exp(-((d / w) ** 2))
const step = (a: number, b: number, v: number) => { const p = Math.max(0, Math.min(1, (v - a) / (b - a))); return p * p * (3 - 2 * p) }
/** a soft line through [height, value] points */
const through = (pts: number[][]) => (v: number) => {
  let i = 0
  while (i < pts.length - 2 && v > pts[i + 1][0]) i++
  return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * step(pts[i][0], pts[i + 1][0], v)
}
// v runs from -1 (crown) to 1 (chin)
const cap = (v: number) => (v < -0.25 ? Math.sqrt(Math.max(0, 1 - ((-0.25 - v) / 0.75) ** 2.15)) : 1)
const front = through([[-0.3, 111], [0, 109], [0.5, 107], [0.74, 90], [0.92, 88], [1, 70]])
const back = through([[-0.3, 112], [0, 108], [0.3, 70], [0.6, 42], [1, 34]])
const wide = through([[-0.3, 85], [0, 83], [0.5, 82], [0.74, 50], [0.92, 46], [1, 32]])

function surface(v: number, t: number): [number, number, number] {
  const y = TOP + ((v + 1) / 2) * TALL, s = Math.sin(t), c = Math.cos(t)
  if (v > 1) return [40 * s, y, 40 * c - 12] // the neck
  const side = Math.abs(t)
  let out = 7 * bell(v + 0.17, 0.07) * bell(t, 0.8) // brow
  out -= 14 * bell(v + 0.01, 0.07) * bell(side - 0.4, 0.2) // eyes
  out += 24 * step(-0.12, 0.23, v) * (1 - step(0.24, 0.33, v)) * bell(t, 0.13 + 0.1 * step(0.05, 0.25, v)) // nose
  out += 14 * bell(v - 0.22, 0.2) * bell(side - 0.8, 0.45) // cheeks
  out += 7 * (bell(v - 0.47, 0.035) + bell(v - 0.56, 0.04)) * bell(t, 0.27) // lips
  out -= 8 * bell(v - 0.67, 0.05) * bell(t, 0.4) // under the lip
  out += 8 * bell(v - 0.82, 0.09) * bell(t, 0.32) // chin
  out += 15 * bell(side - 1.66, 0.1) * bell(v - 0.06, 0.15) // ears
  const k = cap(v)
  return [(wide(v) * k + out) * s, y, (c > 0 ? front(v) : back(v)) * k * c + out * c]
}

export function makeHead(): Dots {
  const ca = Math.cos(TURN), sa = Math.sin(TURN)
  const turned = (v: number, t: number) => { const [x, y, z] = surface(v, t); return [MID + x * ca + z * sa, y, z * ca - x * sa] }
  // how near the nearest skin is, in 3px cells: dots behind it are hidden (the far cheek behind the nose)
  const near = new Map<number, number>(), cell = (x: number, y: number) => Math.round(x / 3) + 1000 * Math.round(y / 3)
  for (let v = -1; v < 1.17; v += 0.012) for (let t = -Math.PI; t < Math.PI; t += 0.018) {
    const [x, y, z] = turned(v, t), k = cell(x, y)
    if (z > (near.get(k) ?? -1e9)) near.set(k, z)
  }
  const out: number[][] = []
  for (let row = 0; row * ROW < BOX.y1 - TOP; row++) {
    const v = (row * ROW * 2) / TALL - 1 + 0.004, round = v > 1 ? 40 : 100 * cap(v)
    const count = Math.max(6, Math.round((2 * Math.PI * round) / GAP))
    for (let i = 0; i < count; i++) {
      const t = ((i + (row % 2) / 2) / count) * 2 * Math.PI - Math.PI
      const p = turned(v, t), a = turned(v, t + 0.02), b = turned(v + 0.01, t)
      // the way the skin faces, from two tiny steps on it
      const ux = a[0] - p[0], uy = a[1] - p[1], uz = a[2] - p[2], wx = b[0] - p[0], wy = b[1] - p[1], wz = b[2] - p[2]
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx
      const len = Math.hypot(nx, ny, nz) || 1
      nx /= len; ny /= len; nz /= len
      if (nz < 0.02 || p[2] < (near.get(cell(p[0], p[1])) ?? -1e9) - 9) continue
      // light from the right and a bit above. Skin that turns away from it keeps tiny faint dots
      const lit = Math.max(0, nx * 0.95 - ny * 0.22 - 0.02), foot = 1 - 0.8 * step(TOP + TALL, BOX.y1, p[1])
      const bright = Math.min(1, 0.42 + 0.2 * bell(v + 0.15, 0.05) + 0.7 * lit ** 1.2) * foot * step(-1, -0.65, nx) * (0.5 + 0.5 * Math.max(step(-0.9, 0, nx + ny * 0.6), bell(v - 0.6, 0.32)))
      const size = 0.43 + 0.1 * bell(v - 0.6, 0.3) + 0.82 * Math.min(1, lit) ** 1.2
      if (bright > 0.05) out.push([p[0], p[1], size, bright])
    }
  }
  const pick = (k: number) => Float32Array.from(out, (d) => d[k])
  return { n: out.length, x: pick(0), y: pick(1), r: pick(2), a: pick(3) }
}
