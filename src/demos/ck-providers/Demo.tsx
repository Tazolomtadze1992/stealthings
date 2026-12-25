import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { Board } from '../ck-circuit/Board'
import { Pill } from '../ck-circuit/Pill'
import { Mark, PressedPaint, PROVIDERS, Tessera } from './marks'
import './ck-providers.css'

/**
 * BOARD OF PROVIDERS
 * A row of names and under it a board of nine tiles. Every 1.8 seconds the next name moves to the left edge and its tile rises:
 * a shadow under it, a coloured glow behind it, and the mark that was only pressed into the tile gets its colours.
 *
 * HOW IT WORKS
 * 1. One number says which provider is on. All the rest are CSS transitions with their own waits, so it reads as a chain:
 *    0ms the old tile sinks (450ms), 150ms the row of names slides (600ms, with a small step back before it leaves),
 *    350ms the new name turns dark (200ms) and the new tile rises (400ms).
 * 2. The row holds the four names twice, so that there is always something on the right. After the fourth it runs back to the first.
 * 3. A pressed mark and its coloured copy lie exactly on top of each other, only the copy fades.
 * 4. The glow is a gradient behind the tile. At rest it is not hidden, it is just as large as the tile. Blurred by 16px it shows.
 *    While it is on, the gradient turns once in 4 seconds.
 * 5. The middle tile lies in a frame and never moves: it is where all of them plug in.
 * 6. The little film button has a light running round its rim, once in 4 seconds.
 *
 * Reduced motion: nothing changes by itself, the first provider stays on.
 * Differs from the original: own marks, names and words, Inter Tight instead of Suisse. The film button opens nothing.
 */
export default function Demo({ active = true }: DemoProps) {
  const [on, setOn] = useState(0), [left, setLeft] = useState(0), track = useRef<HTMLDivElement>(null), still = useReducedMotion()
  useEffect(() => {
    if (!active || still) return
    const timer = setInterval(() => setOn((n) => (n + 1) % PROVIDERS.length), 1800)
    return () => clearInterval(timer)
  }, [active, still])
  useLayoutEffect(() => {
    const row = track.current!, measure = () => setLeft((row.children[on] as HTMLElement).offsetLeft)
    measure()
    const watch = new ResizeObserver(measure); watch.observe(row)
    return () => watch.disconnect()
  }, [on])
  return (
    <div className={`ck-providers${active ? '' : ' is-asleep'}`}>
      <PressedPaint />
      <section className="ck-providers-hero">
        <Board active={active} top={0} className="ck-providers-board" />
        <div className="ck-providers-wash" /><div className="ck-providers-light" />
        <div className="ck-providers-page">
          <div className="ck-providers-words">
            <button type="button" className="ck-providers-film"><span>
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.250" aria-hidden="true"><circle cx="8" cy="8" r="6.250" /><path d="M6.750 5.750v4.500L10.250 8z" strokeLinejoin="round" /></svg>
              <b>Watch the short guide for larger teams</b><i /><em>1 min</em>
              <svg viewBox="0 0 10 10" width="10" height="10" className="ck-providers-next" aria-hidden="true"><path d="m7.250 5-3.500-2.250v4.500z" fill="currentColor" /></svg>
            </span></button>
            <h1>Ready for large<br /> teams, long<br /> before they call</h1>
            <p>Company sign-in and synced directories, from day one.</p>
            <Pill text="Add Tessera sign-in to my app: tessera.dev/SKILL.md" active={active} />
          </div>
          <div className="ck-providers-show" role="img" aria-label={`Someone in IT picks what their company signs in with: ${PROVIDERS.map((p) => p.label).join(', ')}. Tessera connects to each.`}>
            <div className="ck-providers-names" aria-hidden="true"><div ref={track} style={{ translate: `${-left}px` }}>
              {[...PROVIDERS, ...PROVIDERS].map((p, i) => <span key={i} className={i === on ? 'is-on' : undefined}>{p.label}</span>)}
            </div></div>
            <div className="ck-providers-tiles" aria-hidden="true">
              {Array.from({ length: 9 }, (_, cell) => {
                if (cell === 4) return <div key={cell} className="ck-providers-home"><div><Tessera /></div></div>
                const at = PROVIDERS.findIndex((p) => p.cell === cell)
                if (at < 0) return <div key={cell} className="ck-providers-empty" />
                const { shapes } = PROVIDERS[at]
                return <div key={cell} className={`ck-providers-tile${at === on ? ' is-on' : ''}`}><div className="ck-providers-glow" /><div className="ck-providers-face"><span><Mark shapes={shapes} pressed className="ck-providers-pressed" /><Mark shapes={shapes} className="ck-providers-colour" /></span></div></div>
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
