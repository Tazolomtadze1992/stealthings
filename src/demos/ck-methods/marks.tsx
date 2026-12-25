import type { Mark } from './methods'

const ART: Record<Mark, React.ReactNode> = {
  orbit: <><path d="M8 1a7 7 0 0 1 6.600 4.700L11 7a3.200 3.200 0 0 0-3-2.200Z" fill="#ff8a65" /><path d="M14.800 6.500A7 7 0 0 1 10 14.700L8.900 11A3.200 3.200 0 0 0 11.200 7.700Z" fill="#7c5cff" /><path d="M9 15A7 7 0 0 1 1.900 11.500L5.200 9.600A3.200 3.200 0 0 0 7.900 11.200Z" fill="#22b8a6" /><path d="M1.400 10.500A7 7 0 0 1 7 1.100V4.900A3.200 3.200 0 0 0 4.800 8.600Z" fill="#2f4bff" /></>,
  kite: <><path d="M8 1 14 7 8 15 2 7Z" fill="#131316" /><path d="M8 1v14M2 7h12" stroke="#fff" strokeWidth="1.200" /></>,
  lumen: <><circle cx="8" cy="8" r="3.500" fill="#131316" /><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.400 1.400M11.600 11.600 13 13M13 3l-1.400 1.400M4.400 11.600 3 13" stroke="#131316" strokeWidth="1.600" strokeLinecap="round" /></>,
  vault: <><rect x="1" y="1" width="14" height="14" rx="3" fill="#2f4bff" /><rect x="5" y="5" width="6" height="6" rx="1" fill="#fff" /></>,
  prism: <><path d="M8 1 15 14H1Z" fill="#f08a24" /><path d="M8 1 15 14H8Z" fill="#c35b10" /></>,
  onyx: <path d="M5 1h6l4 5-7 9-7-9Z" fill="#3a3a46" />,
}
export const Logo = ({ name }: { name: Mark }) => <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">{ART[name]}</svg>

/** Tessera: rounded tiles joined into one shape. */
export const Tessera = () => <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 1h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-1v1a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V8a7 7 0 0 1 7-7Z" opacity="0.6" /><rect x="20" y="1" width="11" height="11" rx="3.500" /><path d="M23 14h5a3 3 0 0 1 3 3v7a7 7 0 0 1-7 7H4a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3h13a3 3 0 0 0 3-3 3 3 0 0 1 3-3Z" /></svg>

/** Round marks of six made-up coding tools for the pill at the top. */
const TOOLS: [string, React.ReactNode][] = [
  ['#e07a55', <path d="M15 7c.8 5 3 7.200 8 8-5 .8-7.200 3-8 8-.8-5-3-7.200-8-8 5-.8 7.200-3 8-8Z" fill="#fff" />],
  ['#f4f4f6', <path d="m9 11 4 4-4 4M15.500 19.500H21" stroke="#3b6cff" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" />],
  ['#131316', <path d="M9 11h8M9 15h12M9 19h5" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" />],
  ['#eef6fc', <path d="m20 8-10 7 10 7Z" fill="#35a7e8" />],
  ['#1c1c20', <path d="M9 10h12v10H9zM12 10v10M9 15h12" stroke="#fff" strokeWidth="1.500" />],
  ['#0a0a0b', <path d="m11 9 10 6-10 6 2.500-6Z" fill="#fff" />],
]
export const Tool = ({ n }: { n: number }) => { const [bg, art] = TOOLS[n % TOOLS.length]; return <svg viewBox="0 0 30 30" fill="none" aria-hidden="true"><circle cx="15" cy="15" r="15" fill={bg} />{art}</svg> }
