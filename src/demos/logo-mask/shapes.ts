// Seven simple marks on a 100 by 100 square, and the middle mark, which is worked out again for every size.
import { colour, flowers, landscapes, type Photo } from '../../shared/photos'

const pinwheel = 'M0 0H47A47 47 0 0 1 0 47ZM100 0V47A47 47 0 0 1 53 0ZM100 100H53A47 47 0 0 1 100 53ZM0 100V53A47 47 0 0 1 47 100Z'
const diamond = 'M50 0L100 50L50 100L0 50ZM50 31A19 19 0 1 0 50 69A19 19 0 1 0 50 31Z'
const halves = 'M0 47A44 47 0 0 1 88 47ZM12 53H100A44 47 0 0 1 12 53Z'
const clover = 'M50 0A25 25 0 0 1 75 25A25 25 0 0 1 75 75A25 25 0 0 1 25 75A25 25 0 0 1 25 25A25 25 0 0 1 50 0ZM50 38L38 50L50 62L62 50Z'
const peaks = 'M0 100L46 0V100ZM54 100V34L100 100Z'
const drops = 'M0 0C60 0 47 40 47 100C0 100 0 60 0 0ZM53 100C53 40 40 0 100 0C100 60 100 100 53 100Z'
const steps = 'M0 0H100V30H70V65H35V100H0Z'

export type Mark = { d: string; photo: Photo }
/** Nearest to the middle first. */
export const LEFT: Mark[] = [
  { d: diamond, photo: flowers[5] }, { d: pinwheel, photo: flowers[1] }, { d: peaks, photo: landscapes[3] }, { d: steps, photo: colour[6] },
]
export const RIGHT: Mark[] = [
  { d: halves, photo: colour[0] }, { d: clover, photo: landscapes[1] }, { d: drops, photo: colour[1] }, { d: pinwheel, photo: colour[3] },
]
/** What you see when the window is open, one per trip. */
export const PICTURES: Photo[] = [colour[7], flowers[0], landscapes[6]]

/** A box with its own corner on each side, clockwise from the top left. */
const box = (x: number, y: number, w: number, h: number, [a, b, c, d]: number[]) =>
  `M${x + a} ${y}H${x + w - b}A${b} ${b} 0 0 1 ${x + w} ${y + b}V${y + h - c}A${c} ${c} 0 0 1 ${x + w - c} ${y + h}H${x + d}A${d} ${d} 0 0 1 ${x} ${y + h - d}V${y + a}A${a} ${a} 0 0 1 ${x + a} ${y}Z`

/**
 * The middle mark: three bars, each one step lower than the last, with a round hole.
 * `gaps`  1 = the bars are apart and the hole is open, 0 = closed.
 * `steps` 1 = a staircase, 0 = a square.
 * `round` 1 = the outer corners are round, 0 = sharp.
 */
export function middleMark(cx: number, cy: number, size: number, gaps: number, steps: number, round: number) {
  const gap = 0.055 * gaps * size, w = (size - 2 * gap) / 3, step = 0.105 * steps * size, over = gaps > 0 ? 0 : 0.6 // closed bars overlap a little, so no hairline shows
  const x = cx - size / 2, y = cy - size / 2, small = 0.018 * size * gaps
  const outer = Math.max(small, 0.15 * size * round * (1 - gaps * 0.85)), notch = Math.max(small, 0.09 * size * Math.min(1, steps * 2.5) * round * (1 - gaps * 0.7))
  const bars = box(x, y, w + over, size - 2 * step, [small, notch, small, outer])
    + box(x + w + gap, y + step, w + over, size - 2 * step, [small, notch, small, notch])
    + box(x + 2 * (w + gap), y + 2 * step, w, size - 2 * step, [small, outer, small, notch])
  const r = 0.1 * size * gaps
  // Drawn the other way round, so it cuts a hole.
  return r > 0.2 ? `${bars}M${cx} ${cy - r}A${r} ${r} 0 1 0 ${cx} ${cy + r}A${r} ${r} 0 1 0 ${cx} ${cy - r}Z` : bars
}
