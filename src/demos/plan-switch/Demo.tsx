import { useId, useRef, useState, type KeyboardEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './plan-switch.css'

/**
 * PLAN SWITCH
 * Two plans side by side and a pill on top that changes the paid one from yearly to monthly.
 * Original: elevenreader.io, the pricing section near the bottom of the page.
 *
 * MEASURED at 1280 wide
 * Small line 16/24 with an icon in a 36px box, heading 36/42 in two lines, 16 and 24px between them.
 * Pill 292 x 50 with a 1px line, buttons 48 high, text 16. The green badge is 89 x 28, text 14.
 * Cards 584 x 768, 20px apart, corners 40, padding 56. 64px under the pill.
 * Name 22/28, price 36/36, the old price 28/28, then "/mo" in 16. Lists 18/23.4 with small lines of 14/19.6.
 * Buttons 52 high, as wide as the card allows.
 * On a phone: cards 343 wide, one under the other, padding 32, heading 30/36.
 *
 * HOW IT WORKS
 * 1. The white pill does not slide. It fades out where it was and fades in on the other word: colour, background and
 *    shadow together, 300ms, cubic-bezier(.31, .325, 0, .92). Very quick at the start, long and soft at the end.
 * 2. The price has no motion at all. Number, old price and green badge change in one frame, so you can read them at once.
 * 3. The price line and the name line have a fixed height, so the cards never change size.
 *
 * Differs from the original: my own words, icon and font. Arrow keys work in the pill. On a phone the price line keeps
 * its two lines in both states, so the card does not get shorter.
 */

const CYCLES = [
  { id: 'month', name: 'Monthly', price: '$11', unit: '/mo' },
  { id: 'year', name: 'Annual', price: '$8.25', unit: '/mo billed annually', was: '$11', save: 'Save $33/year' },
]
type Line = { text: string; more?: string }
const FREE: Line[] = [
  { text: 'Turn 10 hours of articles into audio every month', more: 'Enough for one long novel a month, at no cost' },
  { text: 'Over 40 natural voices' },
  { text: 'Hundreds of classic audiobooks' },
  { text: 'In sync between phone and web' },
  { text: 'Playback speed, sleep timer & notes' },
]
const PLUS: Line[] = [
  { text: 'Listen to as much text as you like', more: 'Day and night, for your own files' },
  { text: 'Thousands of premium titles', more: '20 hours of new releases each month' },
  { text: 'Save to your phone for offline' },
  { text: 'A different voice for each character' },
  { text: 'Make your own voices' },
  { text: 'Cleaner file imports', more: 'Leaves out page numbers & notes' },
  { text: 'Get faster support', more: 'Need a hand? Your question is answered first' },
]

const Check = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m3 8.5 3.25 3.25L13 4.75" /></svg>
)
const List = ({ lines, round }: { lines: Line[]; round?: boolean }) => (
  <ul data-round={round}>
    {lines.map((l) => <li key={l.text}><i><Check size={round ? 14 : 16} /></i><div>{l.text}{l.more && <small>{l.more}</small>}</div></li>)}
  </ul>
)

export default function Demo({ autoplay }: DemoProps) {
  const [on, pick] = useState(1)
  const row = useRef<HTMLDivElement>(null)
  const id = useId()
  const now = CYCLES[on]

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: 1 - on, ArrowDown: 1 - on, ArrowLeft: 1 - on, ArrowUp: 1 - on, Home: 0, End: 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    pick(to)
    ;(row.current!.children[to] as HTMLElement).focus({ preventScroll: true })
  }
  useAutoplay(autoplay, async ({ wait }) => { pick(0); await wait(1300); pick(1); await wait(1300) })

  return (
    <section className="plan-switch" aria-labelledby={`${id}h`}>
      <div className="plan-switch-inner">
        <p className="plan-switch-eyebrow">
          <i><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" aria-hidden><rect x="2.5" y="4" width="13" height="10" rx="2" /><path d="M2.5 7.5h13" /></svg></i>
          Clear, flexible plans
        </p>
        <h2 id={`${id}h`}>Try it free. Upgrade when ready.</h2>

        <div ref={row} className="plan-switch-pill" role="radiogroup" aria-label="Billing" onKeyDown={onKeyDown}>
          {CYCLES.map((c, i) => (
            <button key={c.id} type="button" role="radio" aria-checked={i === on} tabIndex={i === on ? 0 : -1} onClick={() => pick(i)}>{c.name}{c.was && <span className="plan-switch-badge">Save 25%</span>}</button>
          ))}
        </div>

        <div className="plan-switch-cards">
          <article aria-labelledby={`${id}a`}>
            <div className="plan-switch-name"><h3 id={`${id}a`}>Free</h3></div>
            <p className="plan-switch-price"><strong>$0</strong><span>/mo</span></p>
            <hr />
            <List lines={FREE} />
            <hr />
            <button type="button">Start for free</button>
          </article>
          <article aria-labelledby={`${id}b`} data-main>
            <div className="plan-switch-name"><h3 id={`${id}b`}>Plus</h3>{now.save && <span className="plan-switch-badge">{now.save}</span>}</div>
            <p className="plan-switch-price" aria-live="polite">{now.was && <s>{now.was}</s>}<strong>{now.price}</strong><span>{now.unit}</span></p>
            <hr />
            <p className="plan-switch-plus">all that Free has, and also:</p>
            <List lines={PLUS} round />
            <hr />
            <button type="button">Try it free for 3 days</button>
          </article>
        </div>
      </div>
    </section>
  )
}
