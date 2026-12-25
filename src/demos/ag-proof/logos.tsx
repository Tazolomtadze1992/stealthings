import type { ReactNode } from 'react'

/** Ten made-up customers. Each mark is drawn in one colour (currentColor), so the list can grey them all at once. */
export type Logo = { name: string; w: number; h: number; colour: string; art: ReactNode }

const word = (x: number, y: number, size: number, text: string, width?: number, extra: object = {}) => (
  <text x={x} y={y} fontSize={size} fontWeight={500} textLength={width} stroke="currentColor" strokeWidth={size / 40} style={{ fontFamily: "'Inter Tight', 'Inter', sans-serif" }} {...extra}>{text}</text>
)
const line = { fill: 'none', stroke: 'currentColor' }

export const LEFT: Logo[] = [
  { name: 'G7', w: 47, h: 28, colour: '#d1383d', art: <><path d="M21 8.5A11 11 0 1 0 22.5 17H14" {...line} strokeWidth="6.5" /><path d="M24 4h19L32 27" {...line} strokeWidth="6.5" strokeLinejoin="round" /></> },
  { name: 'Ova Harbour Street', w: 80, h: 40, colour: '#0f5c7a', art: <><circle cx="13" cy="14" r="10.5" {...line} strokeWidth="6" /><path d="m28 2 11.5 22L51 2M54 27 65.5 5 77 27" {...line} strokeWidth="6" />{word(1, 39, 6, 'HARBOUR STREET', 78, { strokeWidth: 0 })}</> },
  { name: 'Bramwell', w: 109, h: 18, colour: '#3b3bd6', art: word(0, 17, 23, 'Bramwell', 109) },
  { name: 'Alevia living', w: 76, h: 46, colour: '#a8752a', art: <><path d="M24 23a14 14 0 0 1 28 0h-5a9 9 0 0 0-18 0ZM33 23a5 5 0 0 1 10 0Z" />{word(0, 39, 16, 'ALEVIA', 76)}{word(17, 46, 6, 'student living', 42, { strokeWidth: 0 })}</> },
  { name: 'Vera public schools', w: 74, h: 36, colour: '#8a1f3d', art: <><rect width="74" height="26" rx="5" />{word(10, 19, 22, 'vera', 54, { fill: '#fff', stroke: '#fff' })}{word(1, 36, 7, 'PUBLIC SCHOOLS', 72)}</> },
]
export const RIGHT: Logo[] = [
  { name: 'Lumo', w: 90, h: 18, colour: '#1a1a1d', art: <path d="M1.5 0v16.5H16M23 0v16.5h15V0M46.5 18V1.5H67V18M56.75 1.5V18M74.5 1.5h14v15h-14Z" {...line} strokeWidth="3" /> },
  { name: 'ARB Group', w: 114, h: 18, colour: '#1264a3', art: <>{[0, 1, 2, 3].map((i) => <rect key={i} x={(i % 2) * 8} y={1 + Math.floor(i / 2) * 8} width="7" height="7" rx={i === 1 ? 3.5 : 1.5} />)}{word(20, 15.5, 18, 'ARB Group', 94)}</> },
  { name: 'Holman Properties', w: 116, h: 18, colour: '#6b4a2f', art: <>{['M3 1l3 3-3 3-3-3Z', 'M3 0v8M0 3h6', 'M0 8V2l3-2 3 2v6Z', 'M1 8V1h4v7', 'M3 0v7M0 1l6 5M6 1 0 6', 'M3 0l3 8H0Z', 'M0 6h6V3H0Z', 'M3 0v8M1 2h4'].map((d, i) => <path key={d} transform={`translate(${2 + i * 15.2} 0)`} d={d} {...([1, 3, 4, 7].includes(i) ? line : {})} />)}{word(0, 17, 6.5, 'HOLMAN PROPERTIES', 116, { strokeWidth: 0.3 })}</> },
  { name: 'fourleaf', w: 95, h: 22, colour: '#05a65a', art: <>{[0, 90, 180, 270].map((a) => <path key={a} transform={`rotate(${a} 9 11)`} d="M8 10H4a3.5 3.5 0 1 1 4-4Z" />)}{word(23, 17, 19, 'fourleaf', 72)}</> },
  { name: 'Merido', w: 100, h: 20, colour: '#e0592a', art: <><path d="M0 19 5 3h5L5 19ZM11 19l5-16h5l-5 16ZM22 19l5-16h5l-5 16Z" />{word(38, 18.5, 22, 'Merido', 62)}</> },
]
