// The ice for the card, made once from noise. Everything is on a grid of 2px cells, which gives the dotted, pixel look.
// tex: the colour and opacity of the finished ice in each cell. th: how far the freeze must be (0 to 1) before a cell shows.

export const CARD_W = 320, CARD_H = 203, CELL = 2, PAD = 16, DRIP = 26
export const COLS = (CARD_W + PAD * 2) / CELL, ROWS = Math.ceil((CARD_H + PAD + DRIP) / CELL)

const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
const smooth = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
  return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v
}
/** Soft cloudy noise, 0 to 1. */
const cloud = (x: number, y: number) => smooth(x, y) * 0.55 + smooth(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + smooth(x * 4.3 + 1, y * 4.3 + 9) * 0.15

export function makeIce() {
  const tex = new Uint8ClampedArray(COLS * ROWS * 4), th = new Float32Array(COLS * ROWS).fill(9)
  const put = (c: number, r: number, g: number, b: number, a: number, when: number) => { tex.set([r, g, b, a], c * 4); th[c] = when }
  for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) {
    const c = cy * COLS + cx, x = cx * CELL - PAD + 1, y = cy * CELL - PAD + 1, r = hash(cx + 0.5, cy + 0.5)
    const n = cloud(x / 42, y / 42), fine = cloud(x / 9 + 50, y / 9)
    const out = Math.max(-x, x - CARD_W, -y, y - CARD_H)           // how far outside the card, in px
    if (out > 0) {
      // Ragged rim that hangs over the edge of the card.
      if (out < 3 + 10 * n - (r < 0.22 ? 4 : 0)) put(c, 255, 255, 255, r < 0.12 ? 150 : 255, 0.34 + 0.26 * n + 0.1 * r)
      continue
    }
    const u = (x - CARD_W / 2) / (CARD_W / 2), v = (y - CARD_H / 2) / (CARD_H / 2)
    const deep = 1 - (u ** 4 + v ** 4) ** 0.25                      // 0 at the edge, 1 in the middle
    const when = 0.13 + 0.77 * Math.min(1, Math.max(0, deep + 0.2 * (n - 0.5))) + 0.1 * r
    const vein = (1 - Math.abs(2 * cloud(x / 60 + 9, y / 60 + 3) - 1)) ** 12
    const edge = -out
    if (edge < 4 + 13 * n && r > 0.1) { put(c, 255, 255, 255, 215 + 40 * r, when); continue }      // white frost near the edge
    const white = Math.min(1, vein * 0.55 + Math.max(0, n - 0.62) * 0.9)
    const dot = cx % 2 === 0 && cy % 2 === 0 && fine > 0.5                                        // halftone dots
    const a = dot ? 205 : 105 + 50 * fine + 120 * white
    put(c, 172 + 83 * white + (dot ? 40 : 0), 200 + 55 * white + (dot ? 30 : 0), 252, a, when)
  }
  // Icicles under the bottom edge. They grow in the last third of the freeze.
  for (let i = 0; i < 11; i++) {
    const x0 = 12 + ((i + hash(i, 3) * 0.8) * (CARD_W - 24)) / 11, len = 7 + hash(i, 5) * 17, wide = 2.5 + hash(i, 8) * 2.5
    for (let d = 0; d < len; d += CELL) for (let w = -wide; w <= wide; w += CELL) {
      if (Math.abs(w) > wide * (1 - d / len) + 0.8) continue
      const cx = Math.round((x0 + w + PAD) / CELL), cy = Math.round((CARD_H + PAD + d) / CELL)
      if (cy < ROWS) put(cy * COLS + cx, 255, 255, 255, 255, 0.6 + 0.4 * (d / len))
    }
  }
  return { tex, th }
}

export type Shard = { pts: number[][]; cx: number; cy: number; vx: number; vy: number; rot: number; spin: number; tilt: number; flip: number; age: number }

/** Cracks around a tap: a star of rays, cut into an inner and an outer ring of pieces. Returns the pieces and the outline of the hole. */
export function crack(x: number, y: number, size: number) {
  const k = 5 + Math.floor(Math.random() * 2), start = Math.random() * 6.28, rnd = (a: number, b: number) => a + Math.random() * (b - a)
  const inner: number[][] = [], outer: number[][] = []
  for (let i = 0; i < k; i++) {
    const a = start + ((i + rnd(-0.3, 0.3)) / k) * 6.283, r2 = size * rnd(0.65, 1.3), r1 = r2 * rnd(0.3, 0.5)
    inner.push([x + Math.cos(a) * r1, y + Math.sin(a) * r1]); outer.push([x + Math.cos(a) * r2, y + Math.sin(a) * r2])
  }
  const shards: Shard[] = []
  const add = (pts: number[][]) => {
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length
    const away = Math.atan2(cy - y, cx - x), speed = rnd(40, 190)
    shards.push({ pts: pts.map(([px, py]) => [px - cx, py - cy]), cx, cy, vx: Math.cos(away) * speed, vy: Math.sin(away) * speed - rnd(40, 150), rot: 0, spin: rnd(-5, 5), tilt: 0, flip: rnd(3, 9), age: 0 })
  }
  for (let i = 0; i < k; i++) { const j = (i + 1) % k; add([[x, y], inner[i], inner[j]]); add([inner[i], outer[i], outer[j], inner[j]]) }
  return { shards, hole: outer }
}

export const inside = (poly: number[][], x: number, y: number) => {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}
