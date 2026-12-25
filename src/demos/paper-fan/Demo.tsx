import { useState, type CSSProperties } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import art1 from './cover-1.webp'
import art2 from './cover-2.webp'
import art3 from './cover-3.webp'
import art4 from './cover-4.webp'
import art5 from './cover-5.webp'
import './paper-fan.css'

/**
 * PAPER FAN
 * Five booklet covers lie on each other like papers on a table. Point at one and the others move aside until you see it.
 * Copy of "Lessons from enterprise deployments" on elevenlabs.io/enterprise. Measured at 1280 and 375 wide.
 *
 * WHAT IT DOES
 * 1. The fan is 747px wide and never gets wider. Covers are 210 x 296, the front one 238 x 336. Only the left corners
 *    are round (10px), the front cover is round all over.
 * 2. Every cover shows 127px. Pointing at one opens a gap of 201px to the next, and the other gaps give the room away in
 *    equal parts: 127 becomes 102px. The first and the last cover stay where they are. Nothing grows, lifts or tilts.
 * 3. The last 9px stay tucked under the next cover, so there is never a hole between two papers.
 * 4. 300ms, cubic-bezier(0, 0, .2, 1) for all covers at once. Pointing at the front cover changes nothing.
 * 5. It cannot flicker: the pointed cover moves left and the next one right, so the pointer stays on the same cover.
 * 6. On a phone the fan is the same, only tighter: covers 240 and 272px high, 31px of each is visible.
 *
 * HOW IT WORKS
 * One number: which cover is pointed at, or reached with the Tab key. From it every cover gets a share of one distance
 * (--steps), and CSS slides it there. Each cover only knows its final place, so moving across quickly always ends right.
 *
 * Differs from the original: own cover art and titles, set as real text on a picture, in Inter Tight.
 */

const COVERS = [
  { art: art1, tint: '#e6eae2', title: 'The Practical Conversation Handbook Series Volume 2', note: 'Setting clear limits, regular reviews and risk control' },
  { art: art2, tint: '#7fb9f6', title: 'The Practical Conversation Handbook Series Volume 1', note: 'Testing and small daily improvements at scale' },
  { art: art3, tint: '#f2bd80', title: 'Beyond the trial: The working habits behind successful customer launches', note: 'Notes from the team' },
  { art: art4, tint: '#d5e8ec', title: 'Building Phone Agents at Scale: Choices and Considerations', note: 'Notes from the team' },
  { art: art5, tint: 'linear-gradient(#9fe1ee, #e6eef0 45%)', title: 'How we cut waiting time in half for busy conversation teams', note: 'Notes from the team' },
]
const LAST = COVERS.length - 1

/** Share of the distance each cover moves. All close up by a quarter per cover, those after the pointed one also move
    right by the whole distance. That way the first and the front cover always end at 0. */
const steps = (i: number, at: number | null) => (at === null || at === LAST ? 0 : (i > at ? 1 : 0) - i / LAST)

export default function Demo({ autoplay }: DemoProps) {
  const [pointed, setPointed] = useState<number | null>(null)
  const [focused, setFocused] = useState<number | null>(null)
  useAutoplay(autoplay, async ({ wait }) => { for (const i of [0, 1, 2, 3, null]) { setPointed(i); await wait(900) } })

  const at = pointed ?? focused
  return (
    <section className="paper-fan" aria-labelledby="paper-fan-title">
      <div className="paper-fan-frame">
        <h2 id="paper-fan-title">Lessons from customer conversations</h2>
        {/* Put your own addresses here and remove every onClick. */}
        <a className="paper-fan-button" href="#" onClick={(e) => e.preventDefault()}>See all resources</a>
        <ul onPointerLeave={() => setPointed(null)}>
          {COVERS.map((c, i) => (
            <li key={c.title} data-front={i === LAST || undefined} style={{ '--i': i, '--steps': steps(i, at), '--tint': c.tint } as CSSProperties}>
              <a href="#" onClick={(e) => e.preventDefault()} onPointerEnter={(e) => e.pointerType === 'mouse' && setPointed(i)}
                onFocus={(e) => e.target.matches(':focus-visible') && setFocused(i)} onBlur={() => setFocused(null)}>
                <img src={c.art} alt="" draggable={false} />
                <h3>{c.title}</h3>
                <p>{c.note}</p>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
