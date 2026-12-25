import type { ReactNode } from 'react'

/** Coin faces, drawn on a 100 by 100 square that is cut round by CSS. Flags are simplified. Currency marks are made up. */
export type Coin = { id: string; kind: 'flag' | 'coin'; edge: string; art: ReactNode }

const RED = '#f92f55', BLUE = '#1c8fe3', STAR = 'M0-5 1.5-1.6 5-1.5 2.3.7 3.2 4.2 0 2.2-3.2 4.2-2.3.7-5-1.5-1.5-1.6Z'
const rect = (x: number, y: number, w: number, h: number, fill: string) => <rect x={x} y={y} width={w} height={h} fill={fill} />
const full = (fill: string) => rect(0, 0, 100, 100, fill)

const FLAGS: Coin[] = [
  { id: 'us', kind: 'flag', edge: '#d8dbe2', art: <>{full('#fdfcfd')}{[0, 2, 4, 6].map((i) => <rect key={i} y={i * 14.3} width="100" height="14.3" fill={RED} />)}{rect(0, 0, 50, 43, BLUE)}{[[14, 12], [27, 12], [40, 12], [20, 22], [33, 22], [14, 32], [27, 32], [40, 32]].map(([x, y]) => <path key={`${x}-${y}`} d={STAR} transform={`translate(${x} ${y})`} fill="#fff" />)}</> },
  { id: 'eu', kind: 'flag', edge: '#1673bd', art: <>{full('#1b8ae0')}{Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return <path key={i} d={STAR} transform={`translate(${50 + 28 * Math.sin(a)} ${50 - 28 * Math.cos(a)})`} fill="#ffd23c" /> })}</> },
  { id: 'gb', kind: 'flag', edge: '#c9d2e0', art: <>{full(BLUE)}<path d="M0 0 100 100M100 0 0 100" stroke="#fff" strokeWidth="17" /><path d="M0 0 100 100M100 0 0 100" stroke={RED} strokeWidth="6" /><path d="M50 0v100M0 50h100" stroke="#fff" strokeWidth="27" /><path d="M50 0v100M0 50h100" stroke={RED} strokeWidth="16" /></> },
  { id: 'br', kind: 'flag', edge: '#5f9f55', art: <>{full('#7ec46c')}<path d="M50 17 92 50 50 83 8 50Z" fill="#ffd84a" /><circle cx="50" cy="50" r="18" fill={BLUE} /><path d="M33 46c12-3 25 0 34 9" stroke="#fff" strokeWidth="4.5" fill="none" /></> },
  { id: 'mx', kind: 'flag', edge: '#c7d3c3', art: <>{full('#fbfaf8')}{rect(0, 0, 33, 100, '#7ec46c')}{rect(67, 0, 33, 100, RED)}<path d="M39 46c4-5 8-3 11 0 3-3 7-5 11 0-2 7-6 11-11 11s-9-4-11-11Z" fill="#f2a13a" /><path d="M41 58c4 7 14 7 18 0" stroke="#7ec46c" strokeWidth="4" fill="none" /></> },
  { id: 'co', kind: 'flag', edge: '#dcb73a', art: <>{full('#ffd84a')}{rect(0, 50, 100, 25, BLUE)}{rect(0, 75, 100, 25, RED)}</> },
  { id: 'ae', kind: 'flag', edge: '#53803f', art: <>{full('#fbfaf8')}{rect(0, 0, 100, 34, '#7ec46c')}{rect(0, 67, 100, 33, '#0c0c0c')}{rect(0, 0, 31, 100, RED)}</> },
]

const COINS: Coin[] = [
  { id: 'fern', kind: 'coin', edge: '#0b2a27', art: <>{full('#0d3531')}<path d="M27 33c12 17 34 17 46 0v34c-12-17-34-17-46 0Z" fill="#6ff0d6" /></> },
  { id: 'kite', kind: 'coin', edge: '#b51b20', art: <>{full('#f4252c')}<path d="M25 30 72 41 48 78Z M25 30 50 50 72 41M50 50 48 78" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" /></> },
  { id: 'loop', kind: 'coin', edge: '#5720b4', art: <>{full('#7d33ea')}<g fill="none" stroke="#fff" strokeWidth="7"><rect x="24" y="37" width="30" height="30" rx="11" transform="rotate(-30 39 52)" /><rect x="46" y="33" width="30" height="30" rx="11" transform="rotate(-30 61 48)" /></g></> },
  { id: 'bolt', kind: 'coin', edge: '#9ec400', art: <>{full('#c8f41d')}<path d="M62 20 32 54h16l-9 27 30-36H53Z" fill="#171a08" /></> },
  { id: 'tile', kind: 'coin', edge: '#c3c6d4', art: <>{full('#e9eaf2')}<rect x="30" y="30" width="40" height="40" rx="4" fill="#1f3cf5" /></> },
  { id: 'ring', kind: 'coin', edge: '#2c3312', art: <>{full('#3d451a')}<circle cx="50" cy="50" r="36" fill="#bdda5a" /><path d="M65 37a21 21 0 1 0 5 16H53" fill="none" stroke="#3d451a" strokeWidth="11" /></> },
  { id: 'arch', kind: 'coin', edge: '#6f6ac8', art: <>{full('#9a95f3')}<path d="M22 66a28 28 0 0 1 56 0M34 66a16 16 0 0 1 32 0M46 66a4 4 0 0 1 8 0" fill="none" stroke="#fff" strokeWidth="6" /></> },
  { id: 'rays', kind: 'coin', edge: '#23282a', art: <>{full('#333a3c')}{Array.from({ length: 24 }, (_, i) => <path key={i} d="M50 34V14" stroke="#aab3b3" strokeWidth="3" transform={`rotate(${i * 15} 50 50)`} />)}</> },
  { id: 'wave', kind: 'coin', edge: '#c6bfd9', art: <>{full('#eee9f6')}<g fill="none" strokeWidth="9" strokeLinecap="round"><path d="M30 36c13-9 27 9 40 0" stroke="#2fd6b5" /><path d="M30 52c13-9 27 9 40 0" stroke="#6f9be0" /><path d="M30 68c13-9 27 9 40 0" stroke="#a45df0" /></g></> },
]

/** The order on the ring: flag, coin, flag, coin, and the two coins left over at the end. */
export const RING: Coin[] = [...FLAGS.flatMap((f, i) => [f, COINS[i]]), ...COINS.slice(FLAGS.length)]
export const pick = (...ids: string[]) => ids.map((id) => RING.find((c) => c.id === id)!)
