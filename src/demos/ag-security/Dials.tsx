import { useId, type ReactNode } from 'react'

/** Three drawings on one round dial: two thin rings, two dots, and one bright glowing line that is different each time. */
const C = 224
function Dial({ children, dots, cross }: { children: (glow: string) => ReactNode; dots: number[][]; cross?: boolean }) {
  const id = useId()
  return (
    <svg viewBox="0 0 448 448" fill="none" strokeWidth="0.5" strokeLinecap="round" aria-hidden="true">
      <filter id={id} x="100" y="70" width="248" height="308" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB"><feDropShadow dx="0" dy="0" stdDeviation="8" floodColor="#fff" /><feDropShadow dx="0" dy="0" stdDeviation="9" floodColor="#fff" floodOpacity="0.7" /></filter>
      {!cross && children(`url(#${id})`)}
      <circle cx={C} cy={C} r="162" stroke="#d9d9de" opacity="0.4" />
      <circle cx={C} cy={C} r="128" stroke="#747583" strokeDasharray="2 3" />
      {/* A dot cuts a gap in the ring with an edge in the background colour. */}
      {dots.map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#747583" stroke="var(--ags-dark)" strokeWidth="4" />)}
      {cross && <>
        <path d="M224 62v324M62 224h324" stroke="var(--ags-dark)" strokeWidth="16" />
        <path d="M224 62v324M62 224h324" stroke="#3a3a40" />
        <path d="m221 69 3-7 3 7Zm158 152 7 3-7 3ZM221 379l3 7 3-7ZM69 221l-7 3 7 3Z" fill="#3a3a40" />
        {children(`url(#${id})`)}
      </>}
    </svg>
  )
}

/** Rays that bend outwards through the rings, in pairs, every 45 degrees. */
export function Shield() {
  const id = useId()
  return (
    <Dial dots={[[317, 311], [106, 171]]}>
      {(glow) => <>
        <linearGradient id={id} x1="256" x2="432" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop stopColor="#d9d9de" /><stop offset="1" stopColor="#d9d9de" stopOpacity="0" /></linearGradient>
        {Array.from({ length: 8 }, (_, i) => <path key={i} d="M432 252C335 252 256 239.5 256 224S335 196 432 196" stroke={`url(#${id})`} opacity="0.4" transform={`rotate(${i * 45} ${C} ${C})`} />)}
        <g stroke="var(--ags-dark)" strokeWidth="16"><circle cx={C} cy={C} r="162" /><circle cx={C} cy={C} r="94" /></g>
        <circle cx={C} cy={C} r="94" stroke="#fff" strokeWidth="1" filter={glow} />
        <circle cx={C} cy={C} r="50" fill="var(--ags-dark)" stroke="#d9d9de" />
      </>}
    </Dial>
  )
}

/** A curve on two axes. */
export const Curve = () => (
  <Dial cross dots={[[128, 141], [295, 331]]}>
    {(glow) => <path d="M321 101.4C309.6 124 284.6 170 259.6 178.2C242.5 184 228.5 172 214.4 162.7C205 156.8 196 154.6 187.5 154.6C149 154.6 130 183 130 224S149 293.4 187.5 293.4C196 293.4 205 291.2 214.4 285.3C228.5 276 242.5 264 259.6 269.8C284.6 278 309.6 324 321 346.6" stroke="#fff" strokeWidth="1" filter={glow} />}
  </Dial>
)

// A ball of triangles: a 20-sided solid, every triangle cut in four, twice, and every corner pushed out onto a sphere.
const NET = (() => {
  const g = (1 + Math.sqrt(5)) / 2
  const points = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(unit)
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
  function unit(p: number[]) { const l = Math.hypot(...p); return p.map((v) => v / l) }
  for (let cut = 0; cut < 2; cut++) {
    const middles = new Map<string, number>()
    const middle = (a: number, b: number) => {
      const key = a < b ? `${a} ${b}` : `${b} ${a}`
      if (!middles.has(key)) { points.push(unit(points[a].map((v, i) => v + points[b][i]))); middles.set(key, points.length - 1) }
      return middles.get(key)!
    }
    faces = faces.flatMap(([a, b, c]) => { const x = middle(a, b), y = middle(b, c), z = middle(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]] })
  }
  // Turned a little, then seen from the front. Only the near half is kept.
  const [tip, turn] = [0.42, 0.3]
  const seen = points.map(([x, y, z]) => {
    const x1 = x * Math.cos(turn) - y * Math.sin(turn), y1 = x * Math.sin(turn) + y * Math.cos(turn), y2 = y1 * Math.cos(tip) - z * Math.sin(tip), z2 = y1 * Math.sin(tip) + z * Math.cos(tip)
    return { x: +(C + x1 * 88).toFixed(1), y: +(C + y2 * 88).toFixed(1), near: z2 > -0.12 }
  })
  const edges = new Set(faces.flatMap(([a, b, c]) => [[a, b], [b, c], [c, a]].map(([p, q]) => (p < q ? `${p} ${q}` : `${q} ${p}`))))
  const lines = [...edges].map((e) => e.split(' ').map(Number)).filter(([a, b]) => seen[a].near && seen[b].near)
  return { lines: lines.map(([a, b]) => `M${seen[a].x} ${seen[a].y}L${seen[b].x} ${seen[b].y}`).join(''), dots: seen.filter((p) => p.near).map((p) => `M${p.x} ${p.y}h0`).join('') }
})()

/** The same ring, with a net of points inside. */
export const Net = () => (
  <Dial dots={[[351, 244], [119, 298]]}>
    {(glow) => <>
      <path d={NET.lines} stroke="#d9d9de" opacity="0.4" />
      <path d={NET.dots} stroke="#fff" strokeWidth="1.9" filter={glow} />
      <circle cx={C} cy={C} r="94" stroke="#fff" strokeWidth="1" filter={glow} />
    </>}
  </Dial>
)
