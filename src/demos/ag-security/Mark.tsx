import { useId } from 'react'

/**
 * The mark: circles on a grid, joined with a waist between them. The outline is worked out from the list below, so you can
 * change the mark by changing numbers. It fills the middle of a 240 x 192 board.
 */
const STEP = 23.33, R = 13.32, WAIST = 6.5 // grid step, circle, half the thickness in the middle of a join
const FILLET = (STEP ** 2 - R ** 2 + WAIST ** 2) / (2 * (R - WAIST)) // the one curve that runs from circle to circle
const CHAINS = [[[2, 0], [4, 0], [4, 2]], [[2, 4], [0, 4], [0, 2]], [[1, 1], [3, 1]], [[1, 3], [3, 3]], [[2, 2]], [[0, 0]], [[4, 4]]] // column, row
const at = ([c, r]: number[]) => [120 + (c - 2) * STEP, 96 + (r - 2) * STEP]
const f = (v: number) => +v.toFixed(2)

/** Walks once around a chain of circles, keeping the inside on its right hand. */
function outline(chain: number[][]) {
  const p = chain.map(at)
  if (p.length === 1) return `M${f(p[0][0] - 11.1)} ${f(p[0][1])}a11.1 11.1 0 1 1 22.2 0a11.1 11.1 0 1 1-22.2 0Z`
  const half = Math.atan2(WAIST + FILLET, STEP) // how much of a circle one join takes up
  const angle = (a: number, b: number) => Math.atan2(p[b][1] - p[a][1], p[b][0] - p[a][0])
  const on = (i: number, a: number) => `${f(p[i][0] + R * Math.cos(a))} ${f(p[i][1] + R * Math.sin(a))}`
  const waist = (a: number, b: number) => { // the thin middle of a join, on the side the walk is on
    const t = angle(a, b)
    return `${f((p[a][0] + p[b][0]) / 2 + WAIST * Math.sin(t))} ${f((p[a][1] + p[b][1]) / 2 - WAIST * Math.cos(t))}`
  }
  const there = p.slice(1).map((_, i) => [i, i + 1]), walk = [...there, ...there.map(([a, b]) => [b, a]).reverse()]
  let d = `M${waist(0, 1)}`
  walk.forEach(([a, b], k) => {
    const [, next] = walk[(k + 1) % walk.length], back = angle(b, a) + half, on2 = angle(b, next) - half
    const turn = (((angle(b, next) - angle(b, a)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) || 2 * Math.PI
    // Inside a corner there is no room for the circle: one curve goes straight from waist to waist.
    if (turn < 2) d += `A${f(STEP - WAIST)} ${f(STEP - WAIST)} 0 0 0 ${waist(b, next)}`
    else d += `A${f(FILLET)} ${f(FILLET)} 0 0 0 ${on(b, back)}A${R} ${R} 0 ${turn - 2 * half > Math.PI ? 1 : 0} 1 ${on(b, on2)}A${f(FILLET)} ${f(FILLET)} 0 0 0 ${waist(b, next)}`
  })
  return `${d}Z`
}
const SHAPES = CHAINS.map(outline)

/** Only the outline, in fine dashes. */
export const MarkDashed = () => (
  <svg viewBox="0 0 240 192" fill="none" stroke="#92939e" strokeWidth="0.5" strokeDasharray="2 2" strokeLinecap="round">
    {SHAPES.map((d) => <path key={d} d={d} />)}
  </svg>
)

/** Filled: lighter at the top, a thin darker rim, a soft shadow, a light edge on top and one diagonal shine. */
export function MarkFilled() {
  const id = useId(), url = (name: string) => `url(#${id}${name})`
  return (
    <svg viewBox="0 0 240 192" fill="none">
      <defs>
        <radialGradient id={`${id}fill`} cx="0" cy="0" r="1" gradientTransform="matrix(0 120 -162 0 120 36)" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--ags-blue-light)" /><stop offset="0.917" stopColor="var(--ags-blue-deep)" />
        </radialGradient>
        <linearGradient id={`${id}rim`} x1="120" x2="120" y1="36" y2="156" gradientUnits="userSpaceOnUse"><stop stopColor="#4b89fc" /><stop offset="1" stopColor="#194cde" /></linearGradient>
        <linearGradient id={`${id}shine`} x1="152" x2="77" y1="37" y2="131" gradientUnits="userSpaceOnUse"><stop offset="0.343" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}mark`}>{SHAPES.map((d) => <path key={d} d={d} />)}</clipPath>
        <filter id={`${id}depth`} x="37" y="33" width="166" height="128" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          {/* The light edge: the shape minus itself moved down by 1.5px. */}
          <feOffset in="SourceAlpha" dy="1.5" result="moved" />
          <feComposite in="SourceAlpha" in2="moved" operator="out" result="edge" />
          <feFlood floodColor="#fff" floodOpacity="0.25" /><feComposite in2="edge" operator="in" result="light" />
          <feDropShadow in="SourceGraphic" dy="1" stdDeviation="1" floodColor="#1733b6" floodOpacity="0.3" result="body" />
          <feMerge><feMergeNode in="body" /><feMergeNode in="light" /></feMerge>
        </filter>
      </defs>
      <g filter={url('depth')}>
        {SHAPES.map((d) => <path key={d} d={d} fill={url('fill')} />)}
        {/* A 2px line cut off at the outline leaves a 1px rim on the inside. */}
        <g clipPath={url('mark')}>{SHAPES.map((d) => <path key={d} d={d} stroke={url('rim')} strokeWidth="2" />)}</g>
      </g>
      <g clipPath={url('mark')} style={{ mixBlendMode: 'plus-lighter' }}><path d="M-38 179 260 7H-38Z" fill={url('shine')} fillOpacity="0.2" /></g>
    </svg>
  )
}
