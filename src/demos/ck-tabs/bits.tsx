import type { CSSProperties, ReactNode } from 'react'
import { MARK_H, MARK_W, OUTLINES } from '../ag-hero/mark'

/**
 * The small bricks all product parts are laid with. Everything stands at a fixed spot: `at` is [x, y] or [x, y, width, height]
 * in the part's own drawing size (360 or 720 wide). `k` is a list of short words for the look, read by parts.css:
 *   10 … 17 letter size, r regular, b bold, q quiet grey, d darker grey, c centred, on white, red red.
 */
type Brick = { at: number[]; k?: string; children?: ReactNode; style?: CSSProperties }
const spot = ([left, top, width, height]: number[]): CSSProperties => ({ left, top, width, height })
export const T = ({ at, k = '13', children, style }: Brick) => <span data-k={k} style={{ ...spot(at), ...style }}>{children}</span>
export const B = ({ at, k = '', children, style }: Brick) => <div data-k={k} style={{ ...spot(at), ...style }}>{children}</div>
export const Line = ({ at, k = '' }: Brick) => <i data-k={`line ${k}`} style={spot(at)} />

const ICONS: Record<string, string> = {
  user: 'M8 8.500a2.750 2.750 0 1 0 0-5.500 2.750 2.750 0 0 0 0 5.500zM2.800 13.500c.6-2 2.600-3 5.200-3s4.600 1 5.200 3',
  people: 'M6 8a2.250 2.250 0 1 0 0-4.500A2.250 2.250 0 0 0 6 8zM1.800 13c.4-1.800 2-2.700 4.200-2.700s3.800.9 4.200 2.700M10.500 3.700a2.200 2.200 0 0 1 0 4.200M12 10.500c1.300.3 2 1.200 2.300 2.500',
  shield: 'M8 2.250l5 1.800v3.700c0 3-2 5-5 6-3-1-5-3-5-6v-3.700zM6 8l1.500 1.500L10.300 6.500', card: 'M2 4.250h12v7.500H2zM2 7h12M4.500 9.500h2', code: 'M5.500 5 2.500 8l3 3M10.500 5l3 3-3 3',
  house: 'M4 13.500v-11h8v11zM6.500 5.500h1M8.500 5.500h1M6.500 8h1M8.500 8h1M7 13.500v-2.500h2v2.500', lock: 'M4 7.500h8v5.500H4zM5.500 7.500v-2a2.500 2.500 0 0 1 5 0v2',
  gear: 'M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 2.500v1.700M8 11.800v1.700M3.200 5.250l1.500.85M11.300 9.900l1.500.85M3.200 10.750l1.500-.85M11.300 6.100l1.500-.85', out: 'M6.500 3h-3.500v10h3.500M10 5l3 3-3 3M12.500 8H6.500',
  plus: 'M8 3.500v9M3.500 8h9', find: 'M7 11.250a4.250 4.250 0 1 0 0-8.500 4.250 4.250 0 0 0 0 8.500zM10.300 10.300l3 3', tick: 'M4 8.500l2.700 2.700L12 5.500', down: 'M5 6.500l3 3 3-3', left: 'M9.500 5l-3 3 3 3', right: 'M6.500 5l3 3-3 3', go: 'M3.500 8h9M9 4.500 12.500 8 9 11.500',
  lines: 'M3 4.500h10M3 8h10M3 11.500h10', close: 'M4 4l8 8M12 4l-8 8', dots: 'M3.500 8h.01M8 8h.01M12.500 8h.01', swap: 'M5 3v9.500M2.750 5.250 5 3l2.250 2.250M11 13V3.500M8.750 10.750 11 13l2.250-2.250', photo: 'M2.500 3.500h11v9h-11zM5.500 7.200h.01M3 11.500l3.500-3 2 1.500 2-2 3 2.500', cloud: 'M5 12a2.500 2.500 0 0 1-.3-5A3.500 3.500 0 0 1 11.400 6.500 2.750 2.750 0 0 1 11 12z', phone: 'M5 2.500h6v11H5zM7.500 11.500h1', laptop: 'M4 4h8v6H4zM2.500 12h11', key: 'M6 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 8l4.500-4.500M11 5l1.500 1.500',
}
export const Icon = ({ name, size = 16, at, k = '' }: { name: string; size?: number; at?: number[]; k?: string }) => (
  <svg viewBox="0 0 16 16" width={size} height={size} data-k={`icon ${at ? '' : 'flow'} ${k}`} style={at && { left: at[0], top: at[1] }} fill="none" stroke="currentColor" strokeWidth={name === 'dots' ? 2 : 1.400} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
)
export const Logo = ({ size, k = '' }: { size: number; k?: string }) => <svg viewBox={`0 0 ${MARK_W} ${MARK_H}`} width={size} height={size} data-k={`flow ${k}`} fill="currentColor" aria-hidden="true">{OUTLINES.map((d, i) => <path key={d} d={d} opacity={i === 1 || i === 2 ? 0.5 : 1} />)}</svg>
/** The made-up helper that asks for access: a small compass. */
export const Pilot = ({ size }: { size: number }) => <svg viewBox="0 0 24 24" width={size} height={size} data-k="flow" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#26251e" /><path d="M16.500 7.500 13.800 13.800 7.500 16.500l2.700-6.300z" fill="#fff" /><path d="m10.200 10.200 3.600 3.600-6.300 2.700z" fill="#a09f98" /></svg>
export const Next = () => <svg viewBox="0 0 10 10" width="10" height="10" data-k="flow" aria-hidden="true"><path d="m7 5-3.500-2.250v4.500z" fill="currentColor" stroke="currentColor" strokeLinejoin="round" /></svg>
export const Arrow = () => <svg viewBox="0 0 23 23" width="23" height="23" fill="none" aria-hidden="true"><path d="M5.600 4.300 8.500 15.200c.3.900 1.400 1 1.900.250l1.900-3.200a.8.8 0 0 1 .5-.350l4.200-1.100c.9-.250 1-1.400.250-1.850L7.100 3.200c-.8-.450-1.700.250-1.500 1.100z" fill="#131316" stroke="#fff" strokeWidth="1" /></svg>
export const Caret = () => <i data-k="caret" />

/** Text field. `focus` darkens its edge and lays a pale frame around it. */
export function Field({ at, value, hint, focus, k = '' }: { at: number[]; value?: string; hint: string; focus?: boolean; k?: string }) {
  return <div data-k={`field 13 r ${focus ? 'focus' : ''} ${k}`} style={spot(at)}>{value || focus ? <span>{value}{focus && <Caret />}</span> : <em>{hint}</em>}</div>
}
export const Dark = ({ at, k = '', children }: Brick) => <div data-k={`dark ${/\d/.test(k) ? '' : '13'} ${k}`} style={spot(at)}>{children}</div>
/** The band of light that wipes over a part when it starts again from the top. */
export const Swipe = ({ on }: { on: boolean }) => <div data-k="swipes">{on && <i />}</div>
