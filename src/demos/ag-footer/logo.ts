/**
 * The made-up company's logo, "Tessera", as outlines. Nothing here is a font: every letter is worked out from
 * a circle, a bar and one thickness, so each shape is one path that can be drawn along its length.
 * Change the numbers in SIZE, or swap MARK and WORD for the paths of a real logo.
 */
const SIZE = { base: 132.33, x: 68.95, cap: 37.85, weight: 12.74, round: 33 } // baseline, top of small letters, top of capitals, thickness, radius
const { base, x: top, cap, weight: W, round: R } = SIZE
const r = R - W, mid = 100.64, f = (n: number) => +n.toFixed(2)

/* ---- the mark: rounded tiles on a 5 x 4 board, some joined by a narrow neck */
const AT = { x: 104.25, y: 16.25, w: 29, h: 29, gapX: 5.5, gapY: 7, corner: 9.5, neck: 12 }
type Tile = [col: number, row: number]
const STEP: Tile[] = [[0, -1], [1, 0], [0, 1], [-1, 0]] // up, right, down, left

/** Walks round the outside of a group of joined tiles, going into each neighbour and back, and leaves one path. */
function outline(tiles: Tile[], joins: [number, number][]) {
  let d = ''
  const linked = (a: number, b: number) => joins.some(([p, q]) => (p === a && q === b) || (p === b && q === a))
  const walk = (i: number, cameFrom: number) => {
    const [c, row] = tiles[i], l = AT.x + c * (AT.w + AT.gapX), t = AT.y + row * (AT.h + AT.gapY), k = AT.corner, n = AT.neck / 2
    const cx = l + AT.w / 2, cy = t + AT.h / 2, ri = l + AT.w, bo = t + AT.h
    // For each side, clockwise: where it starts, where its neck opens and closes, where the corner after it begins and ends.
    const sides = [
      [[cx - n, t], [cx + n, t], [ri - k, t], [ri, t + k]], [[ri, cy - n], [ri, cy + n], [ri, bo - k], [ri - k, bo]],
      [[cx + n, bo], [cx - n, bo], [l + k, bo], [l, bo - k]], [[l, cy + n], [l, cy - n], [l, t + k], [l + k, t]],
    ]
    const go = (p: number[]) => { d += `${d ? 'L' : 'M'}${f(p[0])} ${f(p[1])}` }
    const entry = cameFrom < 0 ? 0 : cameFrom
    for (let s = 0; s < 4; s++) {
      const side = (entry + s) % 4, [open, close, end, next] = sides[side], to = tiles.findIndex(([a, b]) => a === c + STEP[side][0] && b === row + STEP[side][1])
      if (to >= 0 && side !== cameFrom && linked(i, to)) {
        const g = side % 2 ? AT.gapX : AT.gapY, dir = STEP[side], bend = (p: number[]) => { d += `A${f(g / 2)} ${f(g / 2)} 0 0 0 ${f(p[0])} ${f(p[1])}` }
        go(open); bend([open[0] + dir[0] * g, open[1] + dir[1] * g])
        walk(to, (side + 2) % 4)
        bend(close)
      }
      go(end); d += `A${k} ${k} 0 0 1 ${f(next[0])} ${f(next[1])}`
    }
    if (cameFrom >= 0) { const [open] = sides[entry]; go(open) } // back at the neck it came in through
  }
  walk(0, -1)
  return d + 'Z'
}
/** A small loose tile in the middle of its place. `side` keeps the ones at the ends on the outer edge. */
const loose = (c: number, row: number, side = 0) => {
  const s = 19, k = 6.5, x = AT.x + c * (AT.w + AT.gapX) + ((AT.w - s) / 2) * (1 + side), y = AT.y + row * (AT.h + AT.gapY) + (AT.h - s) / 2
  return `M${f(x + k)} ${f(y)}H${f(x + s - k)}a${k} ${k} 0 0 1 ${k} ${k}V${f(y + s - k)}a${k} ${k} 0 0 1 -${k} ${k}H${f(x + k)}a${k} ${k} 0 0 1 -${k} -${k}V${f(y + k)}a${k} ${k} 0 0 1 ${k} -${k}Z`
}
export const MARK = [
  outline([[1, 0], [2, 0], [2, 1]], [[0, 1], [1, 2]]),
  outline([[3, 0], [3, 1], [4, 1]], [[0, 1], [1, 2]]),
  outline([[0, 1], [1, 1], [1, 2]], [[0, 1], [1, 2]]),
  outline([[2, 2], [3, 2], [3, 3]], [[0, 1], [1, 2]]),
  loose(0, 2, -1), loose(4, 2, 1), loose(1, 3),
]

/* ---- the letters. Each takes the x it starts at and gives one or two paths: the shape, then its hole */
const T = (x: number) => [`M${x} ${cap}H${x + 70}V${cap + W}H${x + 35 + W / 2}V${base}H${x + 35 - W / 2}V${cap + W}H${x}Z`]
const E = (x: number) => {
  const cx = x + R, b = W / 2 - 0.6, o = Math.sqrt(R * R - b * b), i = Math.sqrt(r * r - b * b), a = 0.62 // a: how far round the tail stops
  return [
    `M${f(cx + o)} ${f(mid + b)}A${R} ${R} 0 1 0 ${f(cx + R * Math.cos(a))} ${f(mid + R * Math.sin(a))}L${f(cx + r * Math.cos(a) - 1)} ${f(mid + r * Math.sin(a) - 1)}A${f(r)} ${f(r)} 0 0 1 ${f(cx - i)} ${f(mid + b)}Z`,
    `M${f(cx - i)} ${f(mid - b)}A${f(r)} ${f(r)} 0 0 1 ${f(cx + i)} ${f(mid - b)}Z`,
  ]
}
const S = (x: number) => {
  // One line down the middle, two flattened half rounds, then the same thickness to both sides of it.
  const half = (R - W / 2) / 2, wide = 17.5, cx = x + wide + W / 2, line: number[][] = []
  for (let i = 0; i <= 44; i++) { const a = -0.5 - (i / 44) * (Math.PI * 1.5 - 0.5); line.push([cx + wide * Math.cos(a), mid - half + half * Math.sin(a)]) }
  for (let i = 1; i <= 44; i++) { const a = -Math.PI / 2 + (i / 44) * (Math.PI * 1.5 - 0.5); line.push([cx + wide * Math.cos(a), mid + half + half * Math.sin(a)]) }
  const edge = (side: number) => line.map(([px, py], i) => {
    const [ax, ay] = line[Math.max(0, i - 1)], [bx, by] = line[Math.min(line.length - 1, i + 1)], len = Math.hypot(bx - ax, by - ay)
    return `${f(px - ((by - ay) / len) * side * (W / 2))} ${f(py + ((bx - ax) / len) * side * (W / 2))}`
  })
  return [`M${edge(1).join('L')}L${edge(-1).reverse().join('L')}Z`]
}
const Rr = (x: number) => [`M${x} ${top}H${f(x + W)}V${top + 7.5}C${f(x + 16.5)} ${top + 2} ${f(x + 24)} ${top - 1.6} ${f(x + 36)} ${top - 1.2}V${f(top + W - 1)}C${f(x + 21)} ${f(top + W - 1.6)} ${f(x + W)} ${f(top + 20)} ${f(x + W)} ${f(top + 33)}V${base}H${x}Z`]
const A = (x: number) => {
  const cx = x + R, dy = Math.sqrt(R * R - r * r), ri = f(cx + R), le = f(cx + r)
  return [`M${le} ${top}H${ri}V${base}H${le}V${f(mid + dy)}A${R} ${R} 0 1 1 ${le} ${f(mid - dy)}Z`, `M${f(cx - r)} ${mid}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${mid}A${f(r)} ${f(r)} 0 1 0 ${f(cx - r)} ${mid}Z`]
}
export const WORD = [...T(295.25), ...E(357), ...S(431), ...S(486), ...E(541), ...Rr(618), ...A(659)]
/** Where the word ends: the third shaded column starts here. */
export const WORD_END = 725.25
