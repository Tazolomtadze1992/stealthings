/* Tessera, a made-up company. Its mark is a few rounded tiles, some of them joined by a short neck.
   Everything is worked out from this little map: the same letter next to itself means "joined", a dot is empty.
   Letters may not make a 2 by 2 block (a piece has to be a branch, not a ring). */
const MAP = ['.AAB.', 'CADBE', 'CCDDE', '.FGG.']
const TILE = 42, GAP = 10, STEP = TILE + GAP
const ROUND = 13, TUCK = 5, DENT = 7 // corner, the smaller corner next to a neck, how hollow the neck is (smaller is deeper, at least GAP / 2)
export const MARK_W = 5 * STEP - GAP, MARK_H = 4 * STEP - GAP

type P = [number, number]
const OUT: P[] = [[0, -1], [1, 0], [0, 1], [-1, 0]] // the four sides: top, right, bottom, left
const ALONG: P[] = [[1, 0], [0, 1], [-1, 0], [0, -1]]
const at = (c: number, r: number) => MAP[r]?.[c] ?? '.'
const joined = (c: number, r: number, i: number) => at(c, r) !== '.' && at(c, r) === at(c + OUT[i][0], r + OUT[i][1])
const spot = (p: P) => `${p[0]} ${p[1]}`

const trim = (c: number, r: number, i: number) => (joined(c, r, i) ? TUCK : ROUND)
/** Where side i of a tile starts and ends, between its round corners. */
function side(c: number, r: number, i: number): [P, P] {
  const x = c * STEP, y = r * STEP, s = TILE, corner: P[] = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]]
  const a = corner[i], b = corner[(i + 1) % 4], t = ALONG[i], cut = trim(c, r, i)
  return [[a[0] + t[0] * cut, a[1] + t[1] * cut], [b[0] - t[0] * cut, b[1] - t[1] * cut]]
}
/** Walks round a tile clockwise. At a joined side it steps over the neck, walks round the neighbour and comes back. */
function walk(c: number, r: number, from: number): string {
  const corner = (i: number) => { const a = trim(c, r, i), b = trim(c, r, (i + 3) % 4); return `A${i % 2 ? b : a} ${i % 2 ? a : b} 0 0 1 ${spot(side(c, r, i)[0])}` } // into side i
  let d = ''
  for (let k = 0; k < (from < 0 ? 4 : 3); k++) {
    const i = (from + 1 + k) % 4, [p, q] = side(c, r, i), n = OUT[i]
    d += corner(i)
    if (!joined(c, r, i)) d += `L${spot(q)}`
    else {
      const neck = (to: P) => `A${DENT} ${DENT} 0 0 0 ${spot(to)}`
      d += neck([p[0] + n[0] * GAP, p[1] + n[1] * GAP]) + walk(c + n[0], r + n[1], (i + 2) % 4) + neck(q)
    }
  }
  return from < 0 ? d : d + corner(from)
}
/** The seven outlines, one closed line each. */
export const OUTLINES = [...new Set(MAP.join('').replace(/\./g, ''))].map((name) => {
  const r = MAP.findIndex((row) => row.includes(name)), c = MAP[r].indexOf(name)
  return `M${spot(side(c, r, 3)[1])}${walk(c, r, -1)}Z`
})

/** How far inside the mark a point is: 1 inside, 0 outside, soft at the edge. Used for the lines on the card. */
export function inside(x: number, y: number, soft: number) {
  let near = Infinity
  const box = (cx: number, cy: number, w: number, h: number, r: number) => {
    const dx = Math.abs(x - cx) - w / 2 + r, dy = Math.abs(y - cy) - h / 2 + r
    near = Math.min(near, Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r)
  }
  MAP.forEach((row, r) => [...row].forEach((name, c) => {
    if (name === '.') return
    const cx = c * STEP + TILE / 2, cy = r * STEP + TILE / 2
    box(cx, cy, TILE, TILE, ROUND)
    if (joined(c, r, 1)) box(cx + STEP / 2, cy, STEP, TILE - 2 * TUCK - 4, 0)
    if (joined(c, r, 2)) box(cx, cy + STEP / 2, TILE - 2 * TUCK - 4, STEP, 0)
  }))
  const t = Math.min(1, Math.max(0, 0.5 - near / soft))
  return t * t * (3 - 2 * t)
}
