import { useId, type CSSProperties } from 'react'
import { MARK_H, MARK_W, OUTLINES } from '../ag-hero/mark'

/** Four made-up providers. Each mark is a list of shapes in a 64 by 64 box: [path, colour, turn]. */
type Shape = [d: string, colour: string, turn?: number]
export type Provider = { label: string; cell: number; shapes: Shape[] }
const dot = 'M32 3a5.500 5.500 0 1 1 0 11 5.500 5.500 0 0 1 0-11z'
const leaf = 'M32 29.500 20.500 14.500 32 2l11.500 12.500z'
const arc = 'M32 1.500A30.500 30.500 0 0 1 62.500 32H46a14 14 0 0 0-14-14z'
export const PROVIDERS: Provider[] = [
  { label: 'Norden Workforce', cell: 1, shapes: Array.from({ length: 9 }, (_, i) => [dot, '#191919', i * 40]) },
  { label: 'Custom SAML Provider', cell: 7, shapes: [0, 120, 240].map((t) => [leaf, '#e0457b', t]) },
  { label: 'Meridian Entry ID', cell: 5, shapes: [['M1 30.500V21A20 20 0 0 1 21 1h9.500v29.500z', '#7b5cf5'], ['M33.500 1H63v9.500a20 20 0 0 1-20 20h-9.500z', '#a99bff'], ['M1 33.500h9.500a20 20 0 0 1 20 20V63H1z', '#2f8ff0'], ['M33.500 33.500H63V43a20 20 0 0 1-20 20h-9.500z', '#22b8a6']] },
  { label: 'Halden Workspace', cell: 3, shapes: ['#7b5cf5', '#f0567a', '#f7a934', '#22b8a6'].map((c, i) => [arc, c, i * 90 + 45]) },
]

/** One mark, either in its colours or pressed into the tile: white at the top, pale grey at the bottom, a soft dark line inside its upper edge. */
export function Mark({ shapes, size, pressed, deep, className, style }: { shapes: Shape[]; size?: number; pressed?: boolean; deep?: boolean; className?: string; style?: CSSProperties }) {
  const id = useId(), all = (one?: string) => shapes.map(([d, colour, turn = 0], i) => <path key={i} d={d} transform={`rotate(${turn} 32 32)`} fill={one ?? colour} />)
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} fill="none" className={className} style={style} aria-hidden="true">
      {!pressed ? all() : <>
        <defs><mask id={id}>{all('#fff')}</mask><linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={deep ? '#c9c9cb' : '#fff'} /><stop offset="1" stopColor={deep ? '#ebebec' : '#f2f2f2'} /></linearGradient></defs>
        <g filter="url(#ck-pressed-edge)"><rect width="64" height="64" fill={`url(#${id}g)`} mask={`url(#${id})`} /></g>
      </>}
    </svg>
  )
}
/** What a pressed mark is painted with. Put it once on the page. It works on the finished shape, so turned pieces get light from above too. */
export const PressedPaint = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs>
    <filter id="ck-pressed-edge" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
      <feOffset in="SourceAlpha" dy="0.840" /><feGaussianBlur stdDeviation="0.840" result="low" /><feComposite in="SourceAlpha" in2="low" operator="out" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.080 0" result="edge" />
      <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="edge" /></feMerge>
    </filter>
  </defs></svg>
)

/** Our made-up company: a few rounded tiles, some joined. Two of them are half as strong. */
export const Tessera = ({ className, faint = 0.5 }: { className?: string; faint?: number }) => (
  <svg viewBox={`0 0 ${MARK_W} ${MARK_H}`} className={className} aria-hidden="true">{OUTLINES.map((d, i) => <path key={d} d={d} fill="currentColor" opacity={i === 1 || i === 2 ? faint : 1} />)}</svg>
)
