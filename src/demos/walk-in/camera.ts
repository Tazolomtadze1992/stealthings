// The small amount of maths behind the walk. No 3D library: a thing at distance z is drawn 1 / z as big.

/** The house front is drawn on a board of this size. The doorway is a hole in it. */
export const BOARD = { w: 1600, h: 895 }
export const DOOR = { x: 429, y: 417, w: 160, h: 319 }

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
/** Slow at both ends (the cubic ease the original grows with). */
export const ease = (p: number) => { p = clamp01(p); return p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2 }

/** A smooth line through the given points. Before the first and after the last one it stays flat. */
export function clampedCurve(pts: [at: number, value: number][]) {
  const slope = pts.map((_, i) => {
    if (!i || i === pts.length - 1) return 0
    const a = (pts[i][1] - pts[i - 1][1]) / (pts[i][0] - pts[i - 1][0]), b = (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0])
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b) // never overshoots a point
  })
  return (x: number) => {
    if (x <= pts[0][0]) return pts[0][1]
    const i = pts.findIndex(([at]) => at >= x)
    if (i < 0) return pts[pts.length - 1][1]
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], h = x1 - x0, t = (x - x0) / h
    return y0 * (1 + 2 * t) * (1 - t) ** 2 + slope[i - 1] * h * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) + slope[i] * h * t * t * (t - 1)
  }
}

export type Shape = 'leaf' | 'glass' | 'panel' | 'edge' | 'floor' | 'top' | 'left' | 'right' | 'lit'
type View = { w: number; h: number; unit: number; d: number; x: number; y: number }
type Box = { x: number; y: number; w: number; h: number }
const NEAR = 0.012 // anything closer than this is cut off

/** `d`: distance from you to the house front. It goes below zero once you are inside. `x`, `y`: where you stand. */
export function makeCamera({ w, h, unit, d, x: cx, y: cy }: View) {
  /** Where a spot of the scene lands in the window, and how big things are there. z is counted from the house front. */
  const point = (x: number, y: number, z: number) => { const s = unit / Math.max(NEAR, d + z); return { x: w / 2 + (x - cx) * s, y: h / 2 + (y - cy) * s, s: d + z > NEAR ? s : 0 } }
  const quad = (c: [number, number, number][]) => 'M' + c.map((p) => { const q = point(...p); return `${q.x.toFixed(1)} ${q.y.toFixed(1)}` }).join('L') + 'Z'

  return {
    d, point,
    /** The house front. */
    board: () => `translate(${w / 2}px, ${h / 2}px) scale(${unit / d}) translate(${-cx}px, ${-cy}px)`,
    /** A picture (1600 wide, hung by a spot `hang`% from its left and 67% from its top) at distance z. */
    plane: (x: number, y: number, z: number, size: number, hang: number) => { const p = point(x, y, z); return `translate(${p.x}px, ${p.y}px) translate(-${hang}%, -67%) scale(${p.s * size})` },
    /** The four sides of the opening and the door, which turns inwards on its left edge. */
    doorway: (o: Box, thick: number, open: number): [Shape, string][] => {
      const r = o.x + o.w, b = o.y + o.h, z0 = Math.max(0, NEAR - d), gone = z0 >= thick
      const side = (c: [number, number, number][]) => (gone ? '' : quad(c))
      const depth = (Math.sin(open) * o.w) / 1600
      const from = depth > 0 ? Math.max(0, (NEAR - d - thick) / depth) : 0 // the part of the door that is already behind you
      /** A piece of the door, in shares of its width and height. */
      const piece = (u0: number, u1: number, v0: number, v1: number) => {
        const a = Math.max(u0, from)
        if (a >= u1 || d + thick + depth * u1 <= NEAR) return ''
        const at = (u: number, v: number): [number, number, number] => [o.x + Math.cos(open) * o.w * u, o.y + o.h * v, thick + depth * u]
        return quad([at(a, v0), at(u1, v0), at(u1, v1), at(a, v1)])
      }
      return [
        ['leaf', piece(0, 1, 0, 1)], ['glass', piece(0.15, 0.85, 0.07, 0.68)], ['panel', piece(0.15, 0.85, 0.75, 0.94)], ['edge', piece(0.975, 1, 0, 1)],
        ['floor', side([[o.x, b, z0], [r, b, z0], [r, b, thick], [o.x, b, thick]])],
        ['top', side([[o.x, o.y, z0], [r, o.y, z0], [r, o.y, thick], [o.x, o.y, thick]])],
        ['left', side([[o.x, o.y, z0], [o.x, o.y, thick], [o.x, b, thick], [o.x, b, z0]])],
        ['right', side([[r, o.y, z0], [r, o.y, thick], [r, b, thick], [r, b, z0]])],
        ['lit', side([[r, o.y, z0], [r, o.y, Math.max(z0, 0.006)], [r, b, Math.max(z0, 0.006)], [r, b, z0]])],
      ]
    },
  }
}
