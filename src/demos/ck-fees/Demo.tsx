import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { OFFERS, type Fee, type Offer } from './offers'
import './ck-fees.css'

/**
 * FEES SIDE BY SIDE
 * Four offers in four plain columns. Nothing is boxed or ranked. One band of light lies across the last row, the total.
 *
 * HOW IT WORKS
 * 1. The band is one long gradient, violet to pale blue to almost nothing, over all four columns. Both ends fade out,
 *    so it reads as light and not as a box. A blurred copy 10px lower is its glow, a thin line above and below its edge.
 * 2. Lines are quieter than they look: 15% white, made of single dots with 3px between them, fading at both ends.
 *    Only the line under the names is solid.
 * 3. The small round "i" opens a note above it (0.1s, from 95% size). Click outside or press Escape to close it.
 * 4. On a narrow screen the names stand on the left and you pick the row with tabs. The old values slide out on one
 *    side while the new ones come in from the other (0.3s), and the way follows the order of the tabs. The band
 *    belongs to "All in" and leaves with it. There it is the same light, turned upright.
 *
 * Sizes, colours and timings are the ones the site uses. On a wide screen nothing moves there either.
 * Differs from the original: made-up companies, numbers and words, names set in Inter, links lead nowhere.
 */
const FEES: [Fee, string][] = [['all', 'All in'], ['billing', 'Billing fees'], ['card', 'Transaction fees']]
const ROWS: [Fee, string][] = [FEES[1], FEES[2], FEES[0]]

export default function Demo({ autoplay = false }: DemoProps) {
  const [{ tab, way }, setTab] = useState({ tab: 0, way: 1 })
  const go = (next: number) => setTab((t) => (next === t.tab ? t : { tab: next, way: next > t.tab ? 1 : -1 }))
  const [tips, setTips] = useState('') // which note is open. Only one at a time.
  const id = useId(), tabs = useRef<HTMLDivElement>(null), calm = useReducedMotion()
  useAutoplay(autoplay, async ({ wait }) => {
    try { await wait(700); go(1); setTips('card2'); await wait(1500); go(2); setTips('card3'); await wait(1500); go(0); setTips(''); await wait(900) } finally { setTab({ tab: 0, way: -1 }); setTips('') }
  })
  useEffect(() => {
    if (!tips || autoplay) return
    const press = (e: PointerEvent) => { if (!(e.target as Element).closest?.('.ck-fees-tip')) setTips('') }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setTips('') }
    document.addEventListener('pointerdown', press); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', press); document.removeEventListener('keydown', key) }
  }, [tips, autoplay])
  const label = (o: Offer, i: number, fee: Fee, text: string, short = false) => {
    if (fee === 'billing' && o.link) return <a href="#fees" aria-label={`${text}, price page of ${o.name}`} onClick={(e) => e.preventDefault()}>{text}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M7 4.800 8.300 3.500a2.900 2.900 0 0 1 4.200 4.100L11 9.100a2.900 2.900 0 0 1-4 .1M9 11.200l-1.300 1.300a2.900 2.900 0 0 1-4.200-4.100L5 6.900a2.900 2.900 0 0 1 4-.1" /></svg></a>
    const key = (short ? 's' : '') + fee + i, open = tips === key
    if (fee === 'card' && o.tip) return (
      <span className="ck-fees-tip">
        <button type="button" aria-expanded={open} onClick={() => setTips(open ? '' : key)}>{text}<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.400" /><path d="M8 7.500v3M8 5.300v.2" /></svg></button>
        <span role="status" className="ck-fees-note" data-open={open || undefined}>{o.tip} <a href="#fees" onClick={(e) => e.preventDefault()}>{o.name} prices</a> for more.</span>
      </span>
    )
    return <>{text}{fee === 'card' && o.via && !short && ` (${o.via})`}</>
  }
  return (
    <section className="ck-fees" data-tile={autoplay || undefined}>
      <h2>All of your billing, and nothing on top</h2>
      <p className="ck-fees-lead">Costs the same as <a href="#fees" onClick={(e) => e.preventDefault()}>Cordel billing</a>. See how we compare with other offers:</p>

      <table className="ck-fees-table">
        <thead><tr>{OFFERS.map((o) => <th key={o.name} scope="col"><Logo o={o} /></th>)}</tr></thead>
        <tbody>
          {ROWS.map(([fee, text]) => (
            <tr key={fee} data-fee={fee}>{OFFERS.map((o, i) => <td key={o.name}><div>{label(o, i, fee, text)}</div><strong>{o[fee]}</strong></td>)}</tr>
          ))}
        </tbody>
        <caption className="ck-fees-band" aria-hidden="true"><i /><i /></caption>
      </table>

      <div className="ck-fees-narrow">
        <div ref={tabs} role="tablist" aria-label="Which fee" onKeyDown={(e) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
          if (!step) return
          e.preventDefault(); const next = (tab + step + 3) % 3; go(next); tabs.current?.querySelectorAll('button')[next].focus()
        }}>
          {FEES.map(([fee, text], i) => <button key={fee} type="button" role="tab" id={`${id}${fee}`} aria-selected={i === tab} aria-controls={`${id}panel`} tabIndex={i === tab ? 0 : -1} onClick={() => { go(i); setTips('') }}>{text}</button>)}
        </div>
        <div className="ck-fees-rows">
          <div className="ck-fees-names" aria-hidden="true">{OFFERS.map((o) => <div key={o.name}><Logo o={o} /></div>)}</div>
          <div className="ck-fees-values" id={`${id}panel`} role="tabpanel" aria-labelledby={`${id}${FEES[tab][0]}`}>
            <AnimatePresence initial={false} custom={way} mode="popLayout">
              <motion.div key={tab} custom={way} variants={{ from: (w: number) => ({ x: calm ? 0 : `${w * 100}%`, opacity: 0 }), here: { x: '0%', opacity: 1 }, to: (w: number) => ({ x: calm ? 0 : `${w * -100}%`, opacity: 0 }) }} initial="from" animate="here" exit="to" transition={{ duration: calm ? 0.1 : 0.3, ease: 'easeInOut' }}>
                {tab === 0 && <span className="ck-fees-band" aria-hidden="true"><i /><i /></span>}
                {OFFERS.map((o, i) => <div key={o.name} data-fee={FEES[tab][0]}><div><span className="ck-fees-hear">{o.name}, </span>{label(o, i, FEES[tab][0], FEES[tab][1], true)}</div><strong>{o[FEES[tab][0]]}</strong></div>)}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <p className="ck-fees-foot">Example above is for card payments in the US.</p>
    </section>
  )
}

const Logo = ({ o }: { o: Offer }) => <span className="ck-fees-logo">{o.logo}</span>
