import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, type PanInfo } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { PICTURES } from './pictures'
import './draw-paywall.css'

/**
 * PLANS WITH A DRAWING
 * A phone screen with three plans. Swipe to another plan and the picture above is taken back, line by line, while
 * the next one gets drawn. Blue for the popular plan, black for the others.
 *
 * HOW IT WORKS
 * 1. A picture is a list of pen strokes (pictures.ts). Each stroke is a dash exactly as long as its line. Pushing the
 *    dash along the line makes it look drawn, pulling it back makes it look erased. No video, no images.
 * 2. Strokes overlap: the next one starts before the last one is done, the way a quick sketch goes.
 * 3. Erasing takes a third of the time of drawing. The old picture is not the news, the new one is.
 * 4. The picture answers to your finger and not to the end of the slide. As soon as the swipe is 28 pixels long the
 *    old picture starts to go. Change your mind and it is drawn back from what is left of it.
 * 5. The cards follow the finger 1 to 1 and land on a soft spring that takes over the speed of your finger. The first
 *    card rests near the left edge, the middle one in the middle, the last one near the right edge.
 *
 * Read from the original: erase about 0.28s, the first new line about 0.45s after the swipe begins, the drawing about
 * 0.9s, the slide about 0.35s.
 * Differs from the original: my own pictures and words (the original is a drinks app, this one is about plants), no
 * grain on the background, and Inter instead of the system font. The cross goes back to the first plan.
 */

const PLANS = [
  { name: 'Monthly', line: 'All of Pro, cancel anytime', price: '$4.99', per: '/month', note: 'Billed every month', button: 'Start monthly' },
  { name: 'Yearly', line: 'All of Pro for a full year', price: '$29.99', per: '/year', note: 'Just $2.50 a month, save 50%', button: 'Start yearly', popular: true },
  { name: 'Lifetime', line: 'Pay once, keep Pro forever', price: '$79.99', per: 'one time', note: 'No subscription, no renewals', button: 'Buy lifetime' },
]
const PERKS = ['Unlimited plants on your shelf', 'Hands-free care for every pot', 'Up to 150 garden chats a day']
const REST = [23, -283, -600] // where the row of cards stands for each plan
const DRAW = 0.9, WAIT = 0.4, ERASE = 0.28

export default function Demo({ autoplay = false }: DemoProps) {
  const still = !!useReducedMotion()
  const [plan, setPlan] = useState(0)
  const [shown, setShown] = useState(-1) // which picture is drawn. Runs ahead of `plan` while a finger is on the cards
  const x = useMotionValue(REST[0])
  const speed = useRef(0)
  const row = useRef<HTMLDivElement>(null)

  useEffect(() => { const t = setTimeout(() => setShown(0), 50); return () => clearTimeout(t) }, []) // draws itself on arrival
  const go = (to: number) => {
    const next = Math.min(2, Math.max(0, to))
    setPlan(next); setShown(next)
    if (still) x.set(REST[next]); else animate(x, REST[next], { type: 'spring', stiffness: 320, damping: 34, velocity: speed.current })
    speed.current = 0
  }
  const onDrag = (_: unknown, { offset }: PanInfo) => setShown(Math.min(2, Math.max(0, plan + (offset.x < -28 ? 1 : offset.x > 28 ? -1 : 0))))
  const onDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    const way = offset.x + velocity.x * 0.2
    speed.current = velocity.x; go(plan + (way < -70 ? 1 : way > 70 ? -1 : 0))
  }
  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: plan + 1, ArrowLeft: plan - 1, Home: 0, End: 2 }[e.key]
    if (to === undefined) return
    e.preventDefault(); go(to)
    row.current!.querySelectorAll('button')[Math.min(2, Math.max(0, to))].focus({ preventScroll: true })
  }
  useAutoplay(autoplay, async ({ wait }) => { for (const i of [0, 1, 2, 1]) { go(i); await wait(2000) } })

  return (
    <div className="draw-paywall">
      <div className="draw-paywall-status" aria-hidden="true"><b>11:10</b>
        <svg width="66" height="12" viewBox="0 0 66 12" fill="currentColor"><rect y="8" width="3" height="4" rx="1" /><rect x="4.6" y="6" width="3" height="6" rx="1" /><rect x="9.2" y="3.5" width="3" height="8.5" rx="1" opacity=".35" /><rect x="13.8" y="1" width="3" height="11" rx="1" opacity=".35" />
          <path d="M30 11.5l2.2-2.6a3.4 3.4 0 0 0-4.4 0zM24.7 5.3l1.5 1.7a5.7 5.7 0 0 1 7.6 0l1.5-1.7a8 8 0 0 0-10.6 0z" /><rect x="43" width="22" height="12" rx="4" /></svg>
      </div>
      <button type="button" className="draw-paywall-close" aria-label="Back to the first plan" onClick={() => go(0)}><svg width="17" height="17" viewBox="0 0 17 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M1.5 1.5l14 14M15.5 1.5l-14 14" /></svg></button>

      <div className="draw-paywall-picture" aria-hidden="true">
        {PICTURES.map((p, i) => (
          <svg key={i} width="130" height="170" viewBox="0 0 130 170" data-on={i === shown} data-blue={!!PLANS[i].popular} style={{ '--draw': `${DRAW}s`, '--erase': `${ERASE}s` } as CSSProperties}>
            {p.fills.map((f) => <path key={f.d} className="draw-paywall-fill" d={f.d} style={{ '--in': `${WAIT + f.at * DRAW}s` } as CSSProperties} />)}
            {p.strokes.map((k) => <path key={k.d} className="draw-paywall-stroke" d={k.d} pathLength={1} strokeWidth={k.w}
              style={{ '--in': `${(WAIT + k.at * DRAW).toFixed(3)}s`, '--long': `${(k.long * DRAW).toFixed(3)}s`, '--out': `${((1 - k.at) * ERASE * 0.35).toFixed(3)}s` } as CSSProperties} />)}
          </svg>
        ))}
      </div>
      <h2>Grow without limits.</h2>
      <p className="draw-paywall-lead">Unlimited shelf, hands-free care and<br />150 garden chats a day.</p>

      <motion.div ref={row} className="draw-paywall-row" role="group" aria-roledescription="carousel" aria-label="Plans" onKeyDown={onKey}
        drag="x" dragConstraints={{ left: REST[2], right: REST[0] }} dragElastic={0.18} dragMomentum={false} style={{ x }} onDrag={onDrag} onDragEnd={onDragEnd}>
        {PLANS.map((p, i) => (
          <section key={p.name} className="draw-paywall-card" aria-label={`${p.name}, ${i + 1} of 3`} data-popular={!!p.popular} aria-current={i === plan} onClick={() => i !== plan && go(i)}>
            {p.popular && <em>Popular</em>}
            <h3>{p.name}</h3><p>{p.line}</p>
            <ul>{PERKS.map((t) => <li key={t}><svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true"><circle cx="6.5" cy="6.5" r="6.5" fill="#8e8e8e" /><path d="M3.8 6.7l1.9 1.9 3.5-4" stroke="#f2f2f2" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>{t}</li>)}</ul>
            <div className="draw-paywall-price"><b>{p.price}</b> {p.per}</div><small>{p.note}</small>
            <button type="button" onFocus={(e) => { if (i !== plan && e.currentTarget.matches(':focus-visible')) go(i) }}>{p.button}</button>
          </section>
        ))}
      </motion.div>

      <div className="draw-paywall-foot"><span>Restore</span><span>Terms</span></div>
      <p className="draw-paywall-legal">Plans renew on their own until you cancel them. You can do that at any time in your settings, at least a day before the next period begins. Prices may differ by country.</p>
      <i className="draw-paywall-home" aria-hidden="true" />
    </div>
  )
}
