import { CARD, HOUSE, MARK, WAVES } from '../ag-cards/art'

/** Places and times. All of it happens on the 1216 x 600 board, times are ms since the picture opened. */
export const START = 420, NEXT = 300, APPEAR = 300, FLY = 1100, EDGE = 640, FILL = 360
const AT = { x: 458, y: 147 } // where the card stands
const LINE = 'rgba(217, 217, 222, 0.55)', DASH = [2.5, 4], EYE = 520 // dashed lines, and how far the eye is (smaller = stronger perspective)

// The card cut into twelve squares on a 12 x 8 grid of 27px. The grid is a bit bigger than the card, so the outer edges land outside its border.
// [column, row, size], in the order they fly in.
const CUT = [[4, 4, 4], [10, 0, 1], [8, 2, 2], [0, 0, 4], [11, 1, 1], [8, 4, 4], [8, 0, 2], [11, 0, 1], [4, 0, 4], [10, 2, 2], [10, 1, 1], [0, 4, 4]]
// where each comes from: how far out (px) and how much off the straight line
const FROM = [[150, 0.3], [190, -0.4], [120, 0.35], [205, -0.2], [140, 0.4], [175, -0.35], [115, 0.2], [200, -0.1], [130, -0.4], [185, 0.25], [160, -0.3], [125, 0.15]]
const pick = (a: number, b: number) => ((Math.random() < 0.5 ? -1 : 1) * (a + Math.random() * (b - a)) * Math.PI) / 180

export const makeSquares = () => CUT.map(([c, r, n], i) => {
  const s = n * 27, x = (CARD.w - 324) / 2 + c * 27, y = (CARD.h - 216) / 2 + r * 27
  let dx = x + s / 2 - CARD.w / 2, dy = y + s / 2 - CARD.h / 2
  const len = Math.hypot(dx, dy), out = FROM[i][0] + Math.max(s, 50) / 2, off = FROM[i][1]
  dx /= len; dy /= len
  // a new tumble every time it plays, so no two runs look the same
  return { x: AT.x + x, y: AT.y + y, s, fx: (dx - dy * off) * out, fy: (dy + dx * off) * out, spin: [pick(10, 60), pick(10, 60), pick(0, 30)] }
})
type Square = ReturnType<typeof makeSquares>[number]

const landed = (i: number) => START + i * NEXT + FLY
const RING = landed(CUT.length - 1) + EDGE // the last square starts to fill: a ring goes out behind the card
const CELL = 80, R0 = 1.5, R1 = 7.5, STEP = 120, LIFE = 460
export const END = RING + (R1 - R0) * STEP + LIFE
const cells: { c: number; r: number; d: number; fill: number }[] = []
for (let r = -4; r <= 3; r++) for (let c = -8; c <= 7; c++) {
  const d = Math.hypot(c, r), n = Math.abs(Math.sin(c * 12.99 + r * 78.23) * 43758.55) % 1
  if (d >= R0 - 0.5 && d <= R1) cells.push({ c, r, d, fill: n < 0.35 ? 0.01 + n * 0.043 : 0 })
}

const clamp = (p: number) => Math.max(0, Math.min(1, p))
const out3 = (p: number) => 1 - (1 - p) ** 3
const both3 = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2)

/** The finished card, drawn once. The squares then show pieces of this picture. */
export function paintCard(name: string, dept: string, dpr: number) {
  const cv = document.createElement('canvas'), { w, h } = CARD
  cv.width = w * dpr; cv.height = h * dpr
  const g = cv.getContext('2d')!
  g.scale(dpr, dpr)
  // the house first, faded at its foot, then the face goes under it
  g.strokeStyle = '#7b848e'
  for (const l of HOUSE) {
    const p = new Path2D(l.d)
    g.lineWidth = l.soft ? 0.6 : 1
    if (l.soft) { g.fillStyle = 'rgba(123, 132, 142, 0.12)'; g.fill(p) }
    g.stroke(p)
  }
  g.globalCompositeOperation = 'destination-in'
  const fade = g.createLinearGradient(0, 107, 0, 194)
  fade.addColorStop(0, '#000'); fade.addColorStop(1, 'transparent')
  g.fillStyle = fade; g.fillRect(0, 0, w, h)
  g.globalCompositeOperation = 'destination-over'
  g.save(); g.translate(150, 204); g.scale(456.68 / 204, 1)
  const face = g.createRadialGradient(0, 0, 0, 0, 0, 204)
  face.addColorStop(0, '#444a50'); face.addColorStop(0.5, '#585f67'); face.addColorStop(1, '#6c757d')
  g.fillStyle = face; g.fillRect(-200, -400, 400, 800); g.restore()
  g.globalCompositeOperation = 'source-over'
  g.fillStyle = 'rgba(255, 255, 255, 0.1)'; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1)
  g.save(); g.translate(11.25, 11.25); g.fillStyle = '#fff'; g.fill(new Path2D(MARK)); g.restore()
  g.save(); g.translate(263.4, 15.5); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(new Path2D(WAVES)); g.restore()
  g.font = '400 12px Inter, system-ui, sans-serif'; g.fillStyle = '#b8b9c1'; g.fillText(dept, 15.25, 151.6)
  g.font = '500 15px Inter, system-ui, sans-serif'; g.letterSpacing = '-0.2px'; g.fillStyle = '#fff'; g.fillText(name, 15.25, 175.6)
  g.globalCompositeOperation = 'destination-in'
  g.beginPath(); g.roundRect(0, 0, w, h, 16); g.fillStyle = '#000'; g.fill()
  g.globalCompositeOperation = 'source-over'
  g.beginPath(); g.roundRect(0.375, 0.375, w - 0.75, h - 0.75, 15.6); g.lineWidth = 0.75; g.strokeStyle = '#6c757d'; g.stroke()
  return cv
}

// A cube is eight corners. Each side knows its four corners and which way it looks; a line is drawn when one of its two sides looks at you.
const SIDES = [[0, 1, 2, 3, 0, 0, -1], [4, 5, 6, 7, 0, 0, 1], [0, 2, 4, 6, -1, 0, 0], [1, 3, 5, 7, 1, 0, 0], [0, 1, 4, 5, 0, -1, 0], [2, 3, 6, 7, 0, 1, 0]]
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
  .map(([a, b]) => ({ a, b, sides: SIDES.flatMap((f, i) => (f.slice(0, 4).includes(a) && f.slice(0, 4).includes(b) ? [i] : [])) }))
function turn([x, y, z]: number[], [ax, ay, az]: number[]) {
  let c = Math.cos(ax), s = Math.sin(ax)
  ;[y, z] = [y * c - z * s, y * s + z * c]
  c = Math.cos(ay); s = Math.sin(ay)
  ;[x, z] = [x * c + z * s, z * c - x * s]
  c = Math.cos(az); s = Math.sin(az)
  return [x * c - y * s, x * s + y * c, z]
}
/** depth 1 is a cube, 0 a flat square */
function cube(g: CanvasRenderingContext2D, cx: number, cy: number, size: number, depth: number, angles: number[], alpha: number) {
  const h = size / 2, d = Math.max(1e-4, depth) * h
  const at = Array.from({ length: 8 }, (_, i) => {
    const [x, y, z] = turn([i & 1 ? h : -h, i & 2 ? h : -h, i & 4 ? d : -d], angles), k = EYE / (EYE + z)
    return [cx + x * k, cy + y * k]
  })
  const seen = SIDES.map((f) => clamp(-turn(f.slice(4), angles)[2] * 3))
  g.lineWidth = 0.75; g.strokeStyle = LINE; g.setLineDash(DASH)
  for (const { a, b, sides } of EDGES) {
    const v = Math.max(...sides.map((i) => seen[i])) * alpha
    if (v < 0.02) continue
    g.globalAlpha = v
    g.beginPath(); g.moveTo(at[a][0], at[a][1]); g.lineTo(at[b][0], at[b][1]); g.stroke()
  }
  g.globalAlpha = 1; g.setLineDash([])
}

/** a point on the way round a square, 0 to 1, clockwise from the top left */
const round = ({ x, y, s }: Square, u: number) => {
  const d = clamp(u) * 4, k = (d % 1) * s
  return d < 1 ? [x + k, y] : d < 2 ? [x + s, y + k] : d < 3 ? [x + s - k, y + s] : d < 4 ? [x, y + s - k] : [x, y]
}
function part(g: CanvasRenderingContext2D, q: Square, a: number, b: number) {
  g.beginPath(); g.moveTo(...(round(q, a) as [number, number]))
  for (const c of [0.25, 0.5, 0.75]) if (c > a && c < b) g.lineTo(...(round(q, c) as [number, number]))
  g.lineTo(...(round(q, b) as [number, number])); g.stroke()
}

/** One moment of the whole picture. */
export function draw(g: CanvasRenderingContext2D, squares: Square[], card: HTMLCanvasElement, t: number, dpr: number) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, 1216, 600)
  if (t > RING && t < END) {
    const ox = AT.x + CARD.w / 2 - CELL / 2, oy = AT.y + CARD.h / 2 - CELL / 2
    g.lineWidth = 0.75; g.strokeStyle = 'rgba(217, 217, 222, 0.05)'; g.setLineDash([3, 4])
    for (const q of cells) {
      const p = (t - RING - (q.d - R0) * STEP) / LIFE
      if (p <= 0 || p >= 1) continue
      g.globalAlpha = (p < 0.3 ? p / 0.3 : 1 - (p - 0.3) / 0.7) * (1 - 0.7 * clamp((q.d - R0) / (R1 - R0)))
      const x = Math.round(ox + q.c * CELL) + 0.5, y = Math.round(oy + q.r * CELL) + 0.5
      if (q.fill) { g.fillStyle = `rgba(255, 255, 255, ${q.fill})`; g.fillRect(x, y, CELL, CELL) }
      g.strokeRect(x, y, CELL, CELL)
    }
    g.globalAlpha = 1; g.setLineDash([])
  }
  // all in: the card in one piece, so no hairline can show where two squares meet
  if (t >= RING + FILL) { g.drawImage(card, AT.x, AT.y, CARD.w, CARD.h); return }
  // finished squares first, so a cube that is still flying passes in front of them
  squares.forEach((q, i) => {
    const f = clamp((t - landed(i) - EDGE) / FILL)
    if (!f) return
    g.save(); g.beginPath(); g.rect(q.x, q.y, q.s, q.s); g.clip()
    g.globalAlpha = out3(f); g.drawImage(card, AT.x, AT.y, CARD.w, CARD.h); g.restore()
  })
  squares.forEach((q, i) => {
    const t0 = START + i * NEXT
    if (t < t0) return
    const fly = clamp((t - t0) / FLY), e = clamp((t - landed(i)) / EDGE), f = clamp((t - landed(i) - EDGE) / FILL)
    const cx = q.x + q.s / 2, cy = q.y + q.s / 2
    if (fly < 1) {
      const left = 1 - both3(fly), tilt = 1 - both3(clamp(fly * 1.1)), deep = 1 - both3(clamp((fly - 0.35) / 0.65))
      cube(g, cx + q.fx * left, cy + q.fy * left, q.s, deep, q.spin.map((a) => a * tilt), clamp((t - t0) / APPEAR))
      return
    }
    if (f === 1) return
    cube(g, cx, cy, q.s, 0, [0, 0, 0], 1 - e * 0.6 - f * 0.4)
    // the white edge: a fine line that stays, and six short pieces that get brighter towards its head
    const run = both3(e)
    g.lineWidth = 0.75; g.strokeStyle = `rgba(255, 255, 255, ${0.55 * (1 - f)})`
    if (run) part(g, q, 0, run)
    if (e > 0 && e < 1) {
      g.lineWidth = 1.25
      for (let j = 0; j < 6; j++) {
        const b = run - 0.05 * j
        if (b <= 0) break
        g.strokeStyle = `rgba(255, 255, 255, ${0.95 * (1 - j / 6)})`
        part(g, q, Math.max(0, b - 0.05), b)
      }
      const [hx, hy] = round(q, run)
      g.save(); g.shadowColor = 'rgba(255, 255, 255, 0.9)'; g.shadowBlur = 6; g.fillStyle = '#fff'
      g.beginPath(); g.arc(hx, hy, 1.1, 0, 7); g.fill(); g.restore()
    }
  })
}
