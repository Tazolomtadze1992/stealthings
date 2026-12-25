/**
 * Three line pictures, drawn by hand in code. A picture is a list of strokes in the order a hand would draw them.
 * `w` is the thickness of the pen, `at` when the stroke starts and `long` how long it takes, both as a share of the
 * whole drawing. Fills fade in near the end.
 */
export type Stroke = { d: string; w: number; at: number; long: number }
export type Picture = { strokes: Stroke[]; fills: { d: string; at: number }[] }

type P = [number, number]
const n = (v: number) => v.toFixed(1)
const go = ([x, y]: P, a: number, r: number): P => [x + Math.cos(a) * r, y + Math.sin(a) * r]
const s = (d: string, at: number, long = 0.22, w = 2.6): Stroke => ({ d, w, at, long })
/** A small fixed unevenness, so nothing looks like it was made with a compass. */
const off = (i: number) => [0.06, -0.09, 0.12, -0.04, 0.09, -0.11, 0.03, -0.07][i % 8]

/** Five round petals, each one loop that starts and ends in the middle. */
const round = (c: P, r: number, at: number, w = 2.6): Stroke[] => Array.from({ length: 5 }, (_, i) => {
  const a = (i / 5) * Math.PI * 2 - 1.5 + off(i), far = r * (1.62 + off(i + 2)), [x, y] = go(c, a, 2), [p, q] = go(c, a - 0.74, far), [u, v] = go(c, a + 0.74, far)
  return s(`M${n(x)} ${n(y)}C${n(p)} ${n(q)} ${n(u)} ${n(v)} ${n(x)} ${n(y)}`, at + i * 0.045, 0.16, w)
})
/** Pointed petals: out along one side, back along the other, and a short line in the middle. */
const star = (c: P, r: number, at: number, count = 8, w = 2.2): Stroke[] => Array.from({ length: count }, (_, i) => {
  const a = (i / count) * Math.PI * 2 - 1.62 + off(i), far = r * (1 + off(i + 3) * 1.3), [x, y] = go(c, a, 3), [t, z] = go(c, a, far), [p, q] = go(c, a - 0.42, far * 0.62), [u, v] = go(c, a + 0.4, far * 0.6), [e, f] = go(c, a + 0.04, far * 0.62)
  return s(`M${n(x)} ${n(y)}Q${n(p)} ${n(q)} ${n(t)} ${n(z)}Q${n(u)} ${n(v)} ${n(x)} ${n(y)}L${n(e)} ${n(f)}`, at + i * 0.028, 0.15, w)
})

/** A wide bowl on a foot, with two flowers. */
const bowl: Picture = {
  strokes: [
    s('M74.5 82C76 72 80 60 84.5 43', 0, 0.12), ...star([86, 31], 33, 0.08, 8, 2.5), s('M47 83C42 72 35 60 27.5 48', 0.2, 0.12), ...round([25, 43], 22, 0.26, 2.9),
    s('M11 79C14 69.5 47 67.5 68 68C93 68.5 117 71 118.5 77.5C117 86.5 82 88.5 60 88C37 87.5 12 86 11 79', 0.46, 0.24, 2.9),
    s('M11.5 80C12.5 104 29 124.5 62 127.5C97 126.5 114.5 104 118 79', 0.58, 0.22, 3.1),
    s('M64 128C64.5 136 63.5 143 65 151.5', 0.72, 0.1, 3.4), s('M36 159.5C41 153 60 151 70 152C84 153 95 156 96 159C90 165.5 47 166.5 36 159.5', 0.76, 0.2, 2.8),
    s('M30 104C44 109 62 108 77 104', 0.84, 0.12, 1.8),
  ],
  fills: [{ d: 'M24 99C37 104.5 49 101 62 102.5C78 104 92 102 106.5 97C101 112.5 85 120.5 65 121.5C45 121 30 112.5 24 99z', at: 0.74 }],
}

/** A bottle with three flowers. The popular plan, drawn in blue. */
const bottle: Picture = {
  strokes: [
    s('M62 70C60 60 52 51 40 42', 0, 0.12), s('M65 70C66 58 73 45 84 34', 0.04, 0.12), s('M63.5 68C64 54 62 40 64 26', 0.08, 0.12, 2.2),
    ...star([89, 29], 30, 0.14, 8, 2.3), ...star([63, 18], 14, 0.3, 6, 2), ...round([32, 37], 20, 0.34),
    s('M55.5 72C59 69.5 70 69.5 73.5 72C74.5 75 74 77 73 79C68 81 60 81 56 79C54.5 77 54.5 74.5 55.5 72', 0.54, 0.12),
    s('M57 80C58 95 56 102 49 110C42 118 42.5 128 43.5 162', 0.6, 0.2, 2.9), s('M72.5 80C72 95 74 102 81 110C88 118 87.5 130 86.5 161.5', 0.66, 0.2, 2.9),
    s('M43.5 162C54 165.5 76 165.5 86.5 161.5', 0.8, 0.1, 2.9),
    s('M51 123C59 120.5 72 121 80 123C82 131 82 139 80 146.5C71 149 59 149 50.5 146.5C48.5 139 49 131 51 123', 0.78, 0.16, 2.2),
  ],
  fills: [{ d: 'M65.5 127C66.5 132.5 68 134 73 135C68 136 66.5 138 65.5 143C64.5 138 63 136 58 135C63 134 64.5 132.5 65.5 127z', at: 0.9 }],
}

/** A pointed pot on a thin stand, with one flower and three sparks. */
const cone: Picture = {
  strokes: [
    s('M17 58C23 50.5 48 49 66 49.5C86 50 109 52 113.5 57.5C109 66 84 67.5 62 67C41 66.5 20 65 17 58', 0, 0.24, 2.8),
    s('M17.5 59.5C31 78 48 95 63.5 112', 0.16, 0.16, 3), s('M113 59C99 77 82 95 66.5 112', 0.24, 0.16, 3),
    s('M65 111C65.5 126 64 139 65.5 152', 0.38, 0.14, 3.4), s('M33 159.5C39 153 56 151.5 67 152C82 152.5 96 155.5 97.5 159C90 166 45 166.5 33 159.5', 0.5, 0.2, 2.8),
    s('M82 61C86 52 91 44 97 35', 0.6, 0.1), ...round([100, 24], 18.5, 0.64, 2.7),
    s('M8 41C6.5 38.5 5 36.5 3 34.5', 0.86, 0.06, 2.4), s('M19 33C18.5 29.5 17.5 26.5 16.5 23.5', 0.9, 0.06, 2.4), s('M32 33C33 29.5 34.5 27 36.5 24', 0.94, 0.06, 2.4),
  ],
  fills: [{ d: 'M32 74.5C45 79 58 75.5 70 77C81 78 90 76.5 98.5 73.5C88 86.5 77 98 65 110.5C54 98.5 43 87.5 32 74.5z', at: 0.56 }],
}

export const PICTURES = [bowl, bottle, cone]
