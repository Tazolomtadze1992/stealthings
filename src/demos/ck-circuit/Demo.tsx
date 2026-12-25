import { useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { Board } from './Board'
import { Pill } from './Pill'
import { Plate } from './Plate'
import './ck-circuit.css'

/**
 * CIRCUIT BOARD HERO
 * A circuit board so pale that you only notice it after the headline, with small signals running along its lines.
 *
 * HOW IT WORKS
 * 1. The board (Board.tsx) is one half and its mirror image. It is drawn at full strength and then washed out by a big round
 *    gradient on top: 40% page colour in the middle, all page colour near the edges. A second wide gradient in "overlay" mode
 *    puts soft bands of light over it.
 * 2. The signals (signals.tsx) are trains of 20 dots, 300px a second, cyan at the tail and violet at the head. Eight lines, each
 *    with its own rhythm between 1 and 2.3 seconds. They run under the chips, because the chips are a layer above.
 * 3. The plate with the lock hangs from the top edge and covers the lines (blur 16px). Two signals run down it every 2 seconds
 *    and end behind the lock. It is only there from 1024px up.
 * 4. The pill (Pill.tsx) moves its marks on every 6 seconds and unfolds into the text it copies when you point at it.
 *
 * Reduced motion: the board stands still, the pill opens at once.
 * Differs from the original: the board is redrawn as lines and shapes (theirs is a picture), so it stays sharp and has a dark
 * look too. Own words and marks, Inter Tight instead of Suisse. The page header that covers the top 80px is left out.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [show, setShow] = useState(false)
  useAutoplay(autoplay, async ({ wait }) => { try { await wait(900); setShow(true); await wait(2200); setShow(false); await wait(2200) } catch (e) { setShow(false); throw e } })
  return (
    <div className="ck-circuit">
      <section className="ck-circuit-hero">
        <Board active={active} top={0} className="ck-circuit-board" />
        <div className="ck-circuit-wash" />
        <svg viewBox="-1000 0 3504 918" className="ck-circuit-light" aria-hidden="true">
          <defs><radialGradient id="ck-circuit-light" cx="0" cy="0" r="1" gradientTransform="matrix(0 707.279 -1739.2 0 741 159.991)" gradientUnits="userSpaceOnUse">
            {[[0, '#fff', 0.5], [0.16, '#fff', 0.3], [0.42, '#666', 0.6], [0.46, '#666', 0.6], [0.66, '#c3c3c3', 0.6], [0.693, '#c3c3c3', 0.6], [0.919, '#888', 0]].map(([at, c, o]) => <stop key={at} offset={at} stopColor={c as string} stopOpacity={o} />)}
          </radialGradient></defs>
          <path d="M3504 918H-1000V0h4504z" fill="url(#ck-circuit-light)" />
        </svg>
        <Plate active={active} />
        <div className="ck-circuit-words">
          <h1>The quickest way to ship account onboarding</h1>
          <p>Welcome more people, keep them safe, and look after all accounts in one place. <span>Ready from day one.</span></p>
          <Pill text="Add Tessera sign-in to my app: tessera.dev/SKILL.md" active={active} open={show} />
        </div>
      </section>
    </div>
  )
}
