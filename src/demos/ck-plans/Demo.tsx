import { useState } from 'react'
import { LayoutGroup, MotionConfig, motion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { Circuit } from './Circuit'
import { Price } from './Price'
import { Term } from './Term'
import { PLANS, type Feature } from './plans'
import './ck-plans.css'

/**
 * FOUR PLANS
 * The top of a pricing page: a dark circuit board, one beam of light falling across it, and four plan cards.
 *
 * HOW IT WORKS
 * 1. One beam lights everything. It is two layers over the page, first a coloured one, then a white one. Both use the
 *    blend mode "overlay", which only brightens what is already there, so the lines of the board and the first card
 *    glow while empty black stays almost black.
 * 2. Only the first card has its own light: the same colours, from cyan to violet, painted once into its border and
 *    once very weakly over its inside. The other three are plain. That is how the page says "start here".
 * 3. The two Monthly/Annual switches are one switch shown twice. Press either and both thumbs slide (0.09s, no bounce)
 *    and both prices roll.
 * 4. The price rolls through the numbers in between, so 250 to 300 also turns its last zero once around. 0.9s, with a
 *    fast start and a long soft end. A click in the middle of a roll carries on from where the digits are.
 * 5. Dotted words open a small note in 0.1s. Click outside or press Escape to close it.
 *
 * Sizes, colours and timings are the ones the site uses. The cards themselves do not react to the pointer there, only
 * the buttons get lighter (0.3s).
 * Differs from the original: the board is drawn by me in the same style, the beam is made of gradients and not of two
 * pictures, feature lists are cut to six lines, prices and words are mine, and Inter replaces their font.
 */
export default function Demo({ autoplay = false }: DemoProps) {
  const [yearly, setYearly] = useState(true)
  useAutoplay(autoplay, async ({ wait }) => {
    try { await wait(700); setYearly(false); await wait(1900); setYearly(true); await wait(1500) } finally { setYearly(true) }
  })
  return (
    <section className="ck-plans" data-tile={autoplay || undefined}>
      <Circuit />
      <div className="ck-plans-light" data-kind="colour" aria-hidden="true"><i /></div>
      <div className="ck-plans-light" data-kind="white" aria-hidden="true"><i /></div>
      <div className="ck-plans-page">
        <header>
          <h2>Plans for every team</h2>
          <p>Honest pricing that grows. Every plan includes unlimited projects.</p>
        </header>
        <div className="ck-plans-grid">
          {PLANS.map((p) => (
            <article key={p.name} className="ck-plans-card" data-lit={p.lit || undefined}>
              <div className="ck-plans-top">
                <div className="ck-plans-name"><h3>{p.name}</h3>{Array.isArray(p.price) && <Switch label={`${p.name}, how you pay`} yearly={yearly} onChange={setYearly} />}</div>
                <div className="ck-plans-price">
                  {Array.isArray(p.price) ? <Price value={p.price[yearly ? 1 : 0]} /> : <span className="ck-plans-word">{p.price}</span>}
                </div>
                <p className="ck-plans-note">{p.note ?? `per month, billed ${yearly ? 'annually' : 'monthly'}`}</p>
                <p className="ck-plans-about">{p.about}</p>
                <button type="button" className="ck-plans-button" data-main={p.lit || undefined}><span>{p.button}</span></button>
              </div>
              <div className="ck-plans-list">
                <h4>{p.intro}</h4>
                <ul>{p.features.map((f, i) => <Line key={i} {...f} />)}</ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

function Switch({ label, yearly, onChange }: { label: string; yearly: boolean; onChange: (y: boolean) => void }) {
  return (
    <LayoutGroup id={label}>
      <MotionConfig transition={{ type: 'spring', visualDuration: 0.09, bounce: 0 }} reducedMotion="user">
        <div className="ck-plans-switch" role="radiogroup" aria-label={label}
          onKeyDown={(e) => {
            if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
            e.preventDefault(); onChange(!yearly)
            e.currentTarget.querySelectorAll('button')[yearly ? 0 : 1].focus()
          }}>
          {['Monthly', 'Annual'].map((text, i) => {
            const on = yearly === (i === 1)
            return (
              <button key={text} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} onClick={() => onChange(i === 1)}>
                {on && <motion.i layoutId="thumb" initial={false} style={{ borderRadius: 6 }} />}
                <span>{text}</span>
              </button>
            )
          })}
        </div>
      </MotionConfig>
    </LayoutGroup>
  )
}

function Line({ text, sub, tiers }: Feature) {
  return (
    <li>
      <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="#fff" fillOpacity="0.1" /><path d="m5.1 8.6 1.7 1.7 4.1-4.6" fill="none" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <div>
        <p>{text.map((t, i) => (typeof t === 'string' ? t : <Term key={i} note={t.note}>{t.term}</Term>))}</p>
        {sub && <p className="ck-plans-sub">{sub}</p>}
        {tiers && (
          <Term below note={<><b>Automatic volume discounts</b><dl>{tiers.map(([range, price]) => <div key={range}><dt>{range}</dt><dd>{price}</dd></div>)}</dl></>}>Show volume discounts</Term>
        )}
      </div>
    </li>
  )
}
