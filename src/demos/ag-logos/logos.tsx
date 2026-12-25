import type { ReactNode } from 'react'

/* Twelve made-up companies. Each logo is words plus a small drawing, set in its own box so it keeps its size. */
export type Logo = { key: string; w: number; h: number; art: ReactNode }
const head = "'Inter Tight', 'Inter', sans-serif", text = "'Inter', sans-serif", serif = 'Georgia, serif'
/** Words stretched to an exact width, so a missing font cannot change the size of a logo. */
const word = (x: number, y: number, w: number, size: number, words: string, font = text, bold = 0) => (
  <text x={x} y={y} textLength={w} lengthAdjust="spacingAndGlyphs" fontFamily={font} fontSize={size} fontWeight={bold ? 500 : 400} stroke="currentColor" strokeWidth={bold}>{words}</text>
)

export const LOGOS: Logo[] = [
  { key: 'Low Orbit', w: 101, h: 13, art: word(0, 12.5, 101, 14.5, 'LOW ORBIT') },
  { key: 'Mora', w: 50, h: 20, art: <><rect width="50" height="20" rx="10" fill="#1f6b4f" /><g color="#fff" fill="#fff">{word(9, 14.2, 32, 13, 'mora', head, 0.6)}</g></> },
  { key: 'Bellmarch', w: 96, h: 26, art: <><path d="M38 12a10 10 0 0 1 20 0Z" fill="#ef6a2c" /><path d="M0 12h34M62 12h34" stroke="currentColor" strokeWidth="1.5" />{word(0, 25.5, 96, 11.5, 'BELLMARCH', text, 0.5)}</> },
  { key: 'Runo', w: 67, h: 20, art: <g color="#6a3fd6" fill="currentColor"><rect x="2" y="2" width="16" height="16" rx="5" transform="rotate(45 10 10)" /><circle cx="10" cy="10" r="3" fill="#fff" />{word(25, 16, 42, 19, 'runo', head, 0.9)}</g> },
  { key: 'Vela', w: 67, h: 22, art: <><path d="M11 1v16H0Z" /><path d="M13 6v11h8Z" /><path d="M1 20c5 2 14 2 19 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />{word(28, 17, 39, 20, 'vela', head, 0.6)}</> },
  { key: 'Dorn', w: 59, h: 26, art: <>{[0, 5, 10].map((y, i) => <path key={y} d={`M${i * 4} ${y + 1.5}h${59 - i * 8}`} stroke="#0f8a8a" strokeWidth="3" />)}{word(0, 25.5, 59, 12.5, 'DORN', text, 0.8)}</> },
  { key: 'Halden', w: 67, h: 26, art: <g color="#1d3b6e" fill="currentColor"><path d="M11 1.5 20 7v12l-9 5.5L2 19V7Z" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M11 8v10M7 11v4M15 11v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />{word(27, 18, 40, 15, 'Halden', head, 0.4)}</g> },
  { key: 'Fennick', w: 73, h: 24, art: <g color="#7a4b32" fill="currentColor">{word(0, 17, 73, 21, 'Fennick', serif)}<path d="M0 22.5h73" stroke="currentColor" /></g> },
  { key: 'Aki', w: 44, h: 24, art: <><path d="M2 22V12a9 9 0 0 1 18 0v10" fill="none" stroke="#f0a92e" strokeWidth="4" /><circle cx="11" cy="20" r="3" fill="#f0a92e" /><g color="#77787f" fill="#77787f">{word(25, 22, 19, 17, 'aki', head)}</g></> },
  { key: 'North Parcel', w: 85, h: 24, art: <><path d="M0 24V8L10 2l10 6v16Z" fill="#4f9e6b" /><path d="M10 2v22M0 8l10 5 10-5" fill="none" stroke="#fff" strokeWidth="1.3" />{word(27, 10.5, 33, 12, 'north', head, 0.6)}{word(27, 21.5, 45, 14, 'parcel', head)}</> },
  { key: 'Quarter', w: 26, h: 26, art: <><path d="M13 0v13H0A13 13 0 0 1 13 0Z" fill="#e4576b" /><path d="M26 13H13V0a13 13 0 0 1 13 13Z" fill="#f4a3ad" /><path d="M13 26V13h13a13 13 0 0 1-13 13Z" fill="#24365e" /><path d="M0 13h13v13A13 13 0 0 1 0 13Z" fill="#7d90bd" /></> },
  { key: 'Maren and Field', w: 117, h: 22, art: <>{word(0, 12.5, 117, 15, 'Maren & Field', serif)}<path d="M0 18.5h22M95 18.5h22" stroke="currentColor" />{word(28, 21, 61, 6.5, 'LOCKS AND GATES')}</> },
]
