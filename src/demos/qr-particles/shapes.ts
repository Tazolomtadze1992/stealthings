// The three made-up coins: their colour, a pretend address, the dots of their code and the wire shape the dots fly into.

export const GRID = 25, CELL = 8          // 25 x 25 modules of 8px = a 200px code
type V = [number, number, number]
type Edge = [V, V]

const loop = (pts: V[]): Edge[] => pts.map((p, i) => [p, pts[(i + 1) % pts.length]])
const ring = (n: number, r: number, y: number, turn = 0): V[] => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r] })

// A cube standing on one corner.
const cube = (): Edge[] => {
  const v: V[] = [], e: Edge[] = []
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push([x * 0.62, y * 0.62, z * 0.62])
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (v[i].filter((c, k) => c !== v[j][k]).length === 1) e.push([v[i], v[j]])
  const c = Math.cos(0.615), s = Math.sin(0.615), q = Math.SQRT1_2      // tip it so one corner points up
  const tip = ([x, y, z]: V): V => { const x1 = (x - z) * q, z1 = (x + z) * q; return [x1, y * c - z1 * s, y * s + z1 * c] }
  return e.map(([a, b]) => [tip(a), tip(b)])
}
// Three flat six-sided plates, one above the other.
const plates = (): Edge[] => [-0.62, 0, 0.62].flatMap((y) => loop(ring(6, 0.95, y, 0.3)))
// Three hoops that make a ball.
const ball = (): Edge[] => [0, 1, 2].flatMap((k) => loop(ring(18, 0.95, 0).map(([x, , z]): V => (k === 0 ? [x, 0, z] : k === 1 ? [x, z, 0] : [0, x, z]))))

const rnd = (x: number, y: number, seed: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s) }
const corner = (x: number, y: number) => (x < 8 && y < 8) || (x > GRID - 9 && y < 8) || (x < 8 && y > GRID - 9)
/** A code that looks like a QR code. It is random dots, not a real code you can scan. */
const dots = (seed: number) => {
  const out: number[][] = []
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
    if (corner(x, y) || (Math.abs(x - 12) < 4 && Math.abs(y - 12) < 4)) continue
    if (rnd(x, y, seed) < 0.52) out.push([x * CELL + CELL / 2, y * CELL + CELL / 2])
  }
  return out
}
/** Spread n points evenly along the edges of a shape. */
export const along = (edges: Edge[], n: number): V[] => {
  const len = edges.map(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])), total = len.reduce((s, l) => s + l, 0)
  const pts: V[] = []
  let e = 0, start = 0
  for (let i = 0; i < n; i++) {
    const at = ((i + 0.5) / n) * total
    while (e < edges.length - 1 && at > start + len[e]) { start += len[e]; e++ }
    const t = (at - start) / len[e], [a, b] = edges[e]
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t])
  }
  return pts
}

export const COINS = [
  { name: 'Prisma', rgb: [96, 126, 242], address: '0x53c1a7e04…be92d07f1c', edges: cube(), dots: dots(1) },
  { name: 'Strata', rgb: [214, 34, 226], address: 'Hq7tWvXkpN…sZe41mRcA9', edges: plates(), dots: dots(2) },
  { name: 'Orbit', rgb: [240, 140, 40], address: 'ob1q8k2ye0…x7fn3a5wtd', edges: ball(), dots: dots(3) },
]
