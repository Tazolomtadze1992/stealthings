/* Pens that draw on a grid of squares. Each pen picks three free squares that make an L, draws a circle in each and
   a soft bridge between them in one go, waits, wipes the drawing away from its start, rests, and picks another L.
   Used by ag-hero and ag-changelog. Nothing here knows about the page: give it an svg group and a list of squares. */

export const SIZE = 80 // one square, px
const RADIUS = 20, NECK = 35, CURVE = 70 // circle, width of the bridge's waist (% of the radius), where the bridge leaves the circle (degrees)
const DASH = 3, SPACE = 4
const SPEED = 290, HOLD = 800, REST = 400 // px a second (average), ms the finished shape stays, ms before the next one
const NS = 'http://www.w3.org/2000/svg'

export type Cell = [number, number] // column, row
type P = [number, number]
export const id = (c: Cell) => c.join(',')

export function make<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, name)
  for (const k in attrs) el.setAttribute(k, String(attrs[k]))
  return el
}
/** A square as four lines that all start on the grid, so the dashes of two neighbours fall on top of each other. */
export function square([c, r]: Cell) {
  const x = c * SIZE + 0.5, y = r * SIZE + 0.5, s = SIZE
  return `M${x} ${y}h${s}M${x} ${y + s}h${s}M${x} ${y}v${s}M${x + s} ${y}v${s}`
}

/* ---- one shape: a list of pieces in the order the pen draws them ---- */
type Piece = { d: string; len: number; dashes: [number, number][]; from: number; el?: SVGPathElement; shown?: string }
const at = (p: P) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`

// One side of a bridge, measured once: every bridge in the grid has the same length.
const bridgeLength = (() => {
  let len = 0
  const s = bridge([0, 0], [SIZE, 0])[0], cubic = (a: number, b: number, c: number, d: number, t: number) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d
  for (const k of [0, 3]) {
    let last = s[k]
    for (let t = 0.02; t < 1.001; t += 0.02) { const now: P = [cubic(s[k][0], s[k + 1][0], s[k + 2][0], s[k + 3][0], t), cubic(s[k][1], s[k + 1][1], s[k + 2][1], s[k + 3][1], t)]; len += Math.hypot(now[0] - last[0], now[1] - last[1]); last = now }
  }
  return len
})()
/** Two hollow curves that touch both circles. Each side is seven points: two curves that meet at the waist. */
function bridge(a: P, b: P): P[][] {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P = [(b[0] - a[0]) / far, (b[1] - a[1]) / far]
  const waist = RADIUS * NECK / 100, s = Math.sin(CURVE * Math.PI / 180), c = Math.cos(CURVE * Math.PI / 180)
  const reach = far / 2 - RADIUS * c, h1 = Math.min(0.3 * reach, 0.9 * (RADIUS * s - waist) / c), h2 = 0.5 * reach
  const pt = (along: number, out: number): P => [a[0] + along * u[0] - out * u[1], a[1] + along * u[1] + out * u[0]]
  return [1, -1].map((g) => [
    pt(RADIUS * c, g * RADIUS * s), pt(RADIUS * c + h1 * s, g * (RADIUS * s - h1 * c)), pt(far / 2 - h2, g * waist), pt(far / 2, g * waist),
    pt(far / 2 + h2, g * waist), pt(far - RADIUS * c - h1 * s, g * (RADIUS * s - h1 * c)), pt(far - RADIUS * c, g * RADIUS * s),
  ])
}
function shape(cells: Cell[]) {
  const centre = cells.map(([c, r]): P => [(c + 0.5) * SIZE + 0.5, (r + 0.5) * SIZE + 0.5])
  const pieces: Piece[] = []
  let length = 0
  const add = (d: string, len: number, dashes: [number, number][]) => { pieces.push({ d, len, dashes, from: length }); length += len }
  const round = 2 * Math.PI * RADIUS, step = round / Math.round(round / (DASH + SPACE))
  // Round a circle against the clock, from one point to another (or all the way). The dashes sit at fixed places on the circle.
  const arc = (o: P, a: P, b?: P) => {
    const start = Math.atan2(a[1] - o[1], a[0] - o[0]), turn = 2 * Math.PI
    const angle = b ? (((start - Math.atan2(b[1] - o[1], b[0] - o[0])) % turn) + turn) % turn : turn, len = angle * RADIUS
    if (angle < 1e-4) return
    const half: P = [2 * o[0] - a[0], 2 * o[1] - a[1]], bend = `A${RADIUS} ${RADIUS} 0`, dashes: [number, number][] = []
    const first = ((start * RADIUS) % step + step) % step
    for (let m = first - step; m < len + DASH; m += step) dashes.push([m - DASH / 2, m + DASH / 2])
    add(`M${at(a)}${b ? `${bend} ${angle > Math.PI ? 1 : 0} 0 ${at(b)}` : `${bend} 0 0 ${at(half)}${bend} 0 0 ${at(a)}`}`, len, dashes)
  }
  const line = (s: P[], back = false) => {
    const p = back ? [...s].reverse() : s, n = Math.round((bridgeLength + SPACE) / (DASH + SPACE)), gap = (bridgeLength - n * DASH) / (n - 1)
    add(`M${at(p[0])}C${p.slice(1, 4).map(at).join(' ')}C${p.slice(4).map(at).join(' ')}`, bridgeLength, Array.from({ length: n }, (_, i) => [i * (DASH + gap), i * (DASH + gap) + DASH]))
  }
  const links = centre.slice(1).map((b, i) => bridge(centre[i], b)), end = links.length
  arc(centre[0], links[0][0][0])
  links.forEach(([s], i) => { line(s); arc(centre[i + 1], s[6]); if (links[i + 1]) arc(centre[i + 1], s[6], links[i + 1][0][0]) })
  arc(centre[end], links[end - 1][0][6], links[end - 1][1][6]) // and back along the other side of every bridge
  for (let i = end - 1; i >= 0; i--) { line(links[i][1], true); if (i) arc(centre[i], links[i][1][0], links[i - 1][1][6]) }
  return { pieces, length }
}
/** Shows the part of the drawing between two distances along the pen's way, as a dash pattern with only those dashes. */
function paint(pieces: Piece[], a: number, b: number) {
  for (const p of pieces) {
    const lo = a - p.from, hi = Math.min(p.len, b - p.from)
    const on = hi <= 0 || lo >= p.len ? [] : p.dashes.map(([s, e]) => [Math.max(s, lo, 0), Math.min(e, hi)]).filter(([s, e]) => e - s > 0.05)
    const list = on.flatMap(([s, e], i) => [e - s, (on[i + 1]?.[0] ?? 9999) - (on[i + 1] ? e : 0)]).map((v) => v.toFixed(2)).join(' ')
    const key = on.length ? `${list}/${on[0][0].toFixed(2)}` : ''
    if (key === p.shown) continue
    p.shown = key
    p.el!.style.visibility = key ? 'visible' : 'hidden'
    if (key) { p.el!.setAttribute('stroke-dasharray', list); p.el!.setAttribute('stroke-dashoffset', (-on[0][0]).toFixed(2)) }
  }
}

/* ---- the pens ---- */
type Pen = { phase: 'rest' | 'draw' | 'hold' | 'wipe'; since: number; until: number; loose: number; cells: Cell[]; last: string; pieces: Piece[]; length: number; g?: SVGGElement }
const mix = <T,>(list: T[]) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] } return list }
const loose = () => 0.85 + Math.random() * 0.3 // a little drift, so two pens never fall into step
const L: Cell[] = [[0, 0], [1, 0], [1, 1]]
const POSES = [0, 1, 2, 3].flatMap((turn) => [1, -1].flatMap((flip) => {
  const pose = L.map(([x, y]): Cell => { for (let i = 0; i < turn; i++) [x, y] = [-y, x]; return [x * flip, y] })
  return [pose, [...pose].reverse()]
}))

export function createPens(host: SVGGElement, squares: Cell[], count = 2) {
  let free = new Set(squares.map(id)), clock = 0, before = 0, raf = 0
  const round = (6 * Math.PI * RADIUS + 4 * (SIZE - 2 * RADIUS) * 1.15) / SPEED * 2000 + HOLD + REST // about one full turn of a pen, ms
  const pens: Pen[] = Array.from({ length: count }, (_, i) => ({ phase: 'rest', since: 0, until: i * round / count, loose: loose(), cells: [], last: '', pieces: [], length: 0 }))
  const busy = () => new Set(pens.flatMap((p) => p.cells.map(id)))

  function begin(pen: Pen) {
    const taken = busy(), ok = (c: Cell) => free.has(id(c)) && !taken.has(id(c))
    const poses = mix([...POSES])
    let pick: Cell[] | undefined
    find: for (const key of mix([...free])) {
      const [x, y] = key.split(',').map(Number)
      for (const v of poses) {
        const cells = v.map(([a, b]): Cell => [x + a - v[0][0], y + b - v[0][1]])
        if (!cells.every(ok)) continue
        pick = cells
        if (cells.map(id).join() !== pen.last) break find
      }
    }
    if (!pick) { pen.until = clock + 250; return }
    Object.assign(pen, shape(pick), { cells: pick, last: pick.map(id).join(), phase: 'draw', since: clock, g: make('g', {}) })
    for (const p of pen.pieces) { p.el = make('path', { d: p.d }); p.el.style.visibility = 'hidden'; pen.g!.append(p.el) }
    host.append(pen.g!)
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    clock += before ? now - before : 0
    before = now
    for (const pen of pens) {
      if (pen.phase === 'rest') { if (clock >= pen.until) begin(pen); continue }
      if (pen.phase === 'hold') { if (clock >= pen.until) Object.assign(pen, { phase: 'wipe', since: clock }); continue }
      const t = Math.min(1, (clock - pen.since) / (pen.length / SPEED * 1000)), way = pen.length * (0.5 - 0.5 * Math.cos(Math.PI * t))
      if (pen.phase === 'draw') { paint(pen.pieces, 0, way); if (t === 1) Object.assign(pen, { phase: 'hold', until: clock + HOLD * pen.loose }) }
      else if (t < 1) paint(pen.pieces, way, pen.length)
      else { pen.g!.remove(); Object.assign(pen, { phase: 'rest', until: clock + REST * pen.loose, loose: loose(), cells: [], pieces: [] }) }
    }
  }
  const pause = () => { cancelAnimationFrame(raf); raf = 0; before = 0 }
  return {
    busy, pause,
    play: () => { if (!raf) raf = requestAnimationFrame(frame) },
    setCells: (next: Cell[]) => { free = new Set(next.map(id)) },
    destroy: () => { pause(); pens.forEach((p) => p.g?.remove()) },
  }
}
export type Pens = ReturnType<typeof createPens>
