/**
 * The drawings on the key card, as plain SVG paths in the card's own 300 x 199 space.
 * Kept as strings so the same lines can be drawn by SVG (the wall, the phone) and by canvas (the card built from squares).
 */
export const CARD = { w: 300, h: 199 }

// The mark: five rounded tiles joined by short necks, in a 40 x 40 box (the tiles fill 7 to 33).
const TL = 'a2 2 0 0 1 2 -2', TR = 'a2 2 0 0 1 2 2', BR = 'a2 2 0 0 1 -2 2', BL = 'a2 2 0 0 1 -2 -2'
export const MARK =
  `M7 9${TL}h3.4${TR}h1.9${TL}h3.4${TR}h1.9${TL}h3.4${TR}v3.4${BR}h-3.4${BL}h-1.9${BR}v1.9${TR}v3.4${BR}` +
  `v1.9${TR}v3.4${BR}h-3.4${BL}v-3.4${TL}v-1.9${BL}v-3.4${TL}v-1.9${BL}h-1.9${BR}h-3.4${BL}z`

/** Three radio waves in a 17 x 31 box, 2px lines. */
export const WAVES = 'M2 10.3a8.8 8.8 0 0 1 0 10.8M6.4 5a15.4 15.4 0 0 1 0 21.4M10.9.7a21.6 21.6 0 0 1 0 30'

/** The house on the lit card. `y` is the height of each line's middle: the lowest lines draw first. `soft` lines are the neighbours. */
export type Line = { d: string; y: number; soft?: boolean }
export const HOUSE: Line[] = (() => {
  const out: Line[] = [], add = (d: string, y: number, soft?: boolean) => out.push({ d, y, soft })
  const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`
  // neighbours: two sloping roofs on each side
  for (const flip of [false, true]) {
    const X = (x: number) => (flip ? 300 - x : x), s = flip ? 1 : 0
    add(`M${X(-2)} 96L${X(46)} 69.5Q${X(53)} 66 ${X(53)} 74V206H${X(-2)}z`, 118, true)
    add(`M${X(-2)} 134L${X(58)} 100.5Q${X(65)} 97 ${X(65)} 105V206H${X(-2)}z`, 142 + s, true)
  }
  const L = 85.5, BAY = 26, W = BAY * 5
  // attic with round windows
  add(`M${L} 53V24.5H${L + W}V53`, 38)
  for (let i = 0; i < 5; i++) {
    const c = L + BAY * (i + 0.5)
    if (i) add(`M${L + BAY * i} 24.5V53`, 38)
    add(`M${c - 6} 38.5a6 6 0 1 1 12 0a6 6 0 1 1 -12 0M${c - 6} 38.5h12M${c} 32.5v12`, 38)
  }
  // ledge with small teeth
  add(box(L - 7, 53, W + 14, 3), 54)
  add(`M${L - 5} 56v3H${L + W + 5}v-3${Array.from({ length: 34 }, (_, i) => `M${L - 2 + i * 4} 56v3`).join('')}`, 57.5)
  add(`M${L} 59v7M${L + W} 59v7M${L} 63.5h${W}`, 62)
  // the two outer posts and the floors
  add(`M${L - 5} 206V66.5H${L + W + 5}V206`, 130)
  for (let i = 0; i <= 5; i++) add(`M${L + BAY * i} 66.5V206`, 130)
  for (const y of [112.5, 159.5]) add(`M${L} ${y}h${W}`, y)
  for (let i = 0; i < 5; i++) {
    const x = L + BAY * i, c = x + BAY / 2
    // first floor: tall windows under a small gable
    add(box(c - 7, 78, 14, 28), 92)
    add(`M${c} 78v28M${c - 7} 85h14M${c - 7} 92h14M${c - 7} 99h14`, 92)
    add(`M${c - 9} 75.5L${c} 70.5L${c + 9} 75.5z`, 73)
    // ground floor: arched doors with a step
    add(`M${c - 7} 148v-18a7 7 0 0 1 14 0v18M${c} 123v25`, 136)
    add(box(c - 9, 148, 18, 3), 149.5)
    add(`M${c - 7} 206v-38h14v38M${c} 168v38M${c - 7} 178h14M${c - 7} 188h14`, 180)
  }
  return out
})()
const ys = HOUSE.map((l) => l.y), low = Math.min(170, Math.max(...ys)), high = Math.min(...ys)
/** 0 for the lowest line that shows, 1 for the roof. */
export const rise = (l: Line) => Math.max(0, (low - l.y) / (low - high))
