import type { CSSProperties, ReactNode } from 'react'
import { HOUSE, MARK, WAVES, rise } from './art'
import './ag-cards.css'

/** `rest` is what stands there while nothing plays: the empty start, or the finished picture. */
export type SceneProps = { active: boolean; rest?: 'start' | 'end' }

/**
 * The 1216 x 600 drawing board every picture of the dark section sits on. It shrinks or grows to its parent's width.
 * On phones the panel is 4 to 3 and shows the middle of the board at the size given in `small`.
 */
export const Stage = ({ small = 0.55, children }: { small?: number; children?: ReactNode }) => (
  <div className="ag-cards-fit" style={{ '--small': small } as CSSProperties} aria-hidden><div className="ag-cards-stage">{children}</div></div>
)

export const Mark = ({ lit }: { lit?: boolean }) => (
  <svg className={`ag-cards-mark ${lit ? 'is-lit' : ''}`} viewBox="0 0 40 40" width="40" height="40"><path d={MARK} /></svg>
)
export const Waves = ({ lit }: { lit?: boolean }) => (
  <svg className={`ag-cards-waves ${lit ? 'is-lit' : ''}`} viewBox="0 0 17 31" width="17" height="31"><path d={WAVES} /></svg>
)
/** The house in fine lines. Each line knows how high it is (--r), so the drawing can grow from the ground up. */
export const House = () => (
  <svg className="ag-cards-house" viewBox="0 0 300 199" width="300" height="199">
    {HOUSE.map((l, i) => <path key={i} d={l.d} pathLength={1} className={l.soft ? 'is-soft' : undefined} style={{ '--r': rise(l) } as CSSProperties} />)}
  </svg>
)
