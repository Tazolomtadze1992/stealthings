import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './cost-calculator.css'

/**
 * COST CALCULATOR
 * Pick features, drag one thick slider, and a colourful card shows the plan that fits.
 * Original: elevenlabs.io/pricing, "Calculate your costs based on your usage needs".
 *
 * MEASURED at 1280 wide
 * Two columns of 511 with 64 between. Heading 32/36, billing button 44 high. Step numbers in 20px circles.
 * Feature chips 44 high, corners 12, 8px apart. Bar 511 x 36, corners 10, with a 2 x 20 grip 4px from its end.
 * Card 511 x 511, corners 16, padding 40. Plan and price 36/42, small lines 14/21, list 16/24 with 12px between.
 * White button 471 x 44, corners 14, 20px from the edges of the card.
 * On a phone: the card goes first, 285 x 291, padding 20, the price stands under the name.
 *
 * HOW IT WORKS
 * 1. The bar follows the pointer exactly. No spring, no delay. Press anywhere and it is there on the next frame.
 * 2. The scale is bent: minutes = most ^ (position / 100). The first half covers 0 to 95 minutes, the second half the
 *    other 8900. The number is then rounded: to 5 above 10, to 10 above 100, to 50 above 500, to 100 above 1000.
 * 3. The number rides 12px outside the end of the bar. From 60% it hops inside and turns white, 200ms, ease-out.
 *    Only that hop is animated.
 * 4. When the plan changes, two cards melt together in 200ms. The new one starts at 70%, so it feels instant and still
 *    soft. The price has no motion of its own.
 * 5. A heavy feature (dubbing) lowers the top of the scale from 9k to 900. The minutes stay, so the bar jumps instead.
 *
 * Differs from the original: my own words, gradients, grain and font. How much each feature weighs is simplified. On a
 * phone the card keeps the height of three lines, so the slider does not move under your finger.
 */

type Plan = { id: string; name: string; upTo: number; month?: number; first?: [price: number, off: string]; year?: string; credits: string }
/** `upTo`: the most minutes this plan covers, for a feature of normal weight. */
const PLANS: Plan[] = [
  { id: 'free', name: 'Free', upTo: 12, month: 0, credits: '10k' },
  { id: 'starter', name: 'Starter', upTo: 33, month: 6, first: [1, '83%'], year: '5', credits: '30k' },
  { id: 'creator', name: 'Creator', upTo: 130, month: 22, first: [11, '50%'], year: '18.33', credits: '121k' },
  { id: 'pro', name: 'Pro', upTo: 620, month: 99, year: '82.50', credits: '600k' },
  { id: 'scale', name: 'Scale', upTo: 1800, month: 299, year: '249.17', credits: '1.8M' },
  { id: 'business', name: 'Business', upTo: 6000, month: 990, year: '825', credits: '6M' },
  { id: 'enterprise', name: 'Enterprise', upTo: Infinity, credits: '' },
]
/** Weight: how much of a plan one minute uses. Capabilities weigh nothing. */
const PRODUCTS: Record<string, number> = { 'Article Player': 1, 'Automatic Dubbing': 10, 'Phone and Chat Agents': 0.5, 'Dubbing Studio': 10, 'Music Generation': 0.9, 'Sound Effects': 0.9, 'Speech to Text': 0.9, 'Text to Speech': 1, 'Voice Cleaner': 1 }
const EXTRAS = ['Commercial License', 'More Calls at Once', 'Quick Voice Cloning', 'No Credit Line Needed', 'Studio Voice Cloning', 'Usage Reports']
const BILLING = ['Monthly billing', 'Yearly billing']

const mostFor = (picked: string[]) => 9000 / (Math.max(0, ...picked.map((f) => PRODUCTS[f] ?? 0)) || 1)
const tidy = (n: number) => { const step = n < 10 ? 1 : n < 100 ? 5 : n < 500 ? 10 : n < 1000 ? 50 : 100; return Math.round(n / step) * step }
const short = (n: number) => (n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(n))

const PATHS = { check: 'm6.75 10.25 2.25 2.25 4.25-4.75', info: 'M9.25 9.25H10V13M10 7v.01' }
const Icon = ({ kind }: { kind: keyof typeof PATHS }) => <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="10" cy="10" r="7.75" /><path d={PATHS[kind]} /></svg>
const Line = ({ d, size = 12 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={size > 12 ? 0.8 : 1.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>

/** A button with a small list under it. Arrows move, Enter picks, Escape or a press outside closes. */
function Menu({ className, label, groups, chosen, onPick }: { className: string; label: ReactNode; groups: { title?: string; items: string[] }[]; chosen?: string; onPick: (item: string) => void }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const close = (focus = true) => { setOpen(false); if (focus) root.current!.querySelector('button')!.focus({ preventScroll: true }) }
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => { if (!root.current!.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) { e.preventDefault(); return close() }
    if (e.key === 'Tab') return setOpen(false)
    const items = [...root.current!.querySelectorAll<HTMLElement>('[role^=menuitem]')], now = items.indexOf(document.activeElement as HTMLElement), n = items.length
    const to = { ArrowDown: (now + 1) % n, ArrowUp: now < 1 ? n - 1 : now - 1, Home: 0, End: n - 1 }[e.key]
    if (to === undefined || (!open && !e.key.startsWith('Arrow'))) return
    e.preventDefault()
    setOpen(true)
    requestAnimationFrame(() => items[to].focus())
  }
  return (
    <div ref={root} className="cost-calculator-menu" data-open={open} onKeyDown={onKeyDown}>
      <button type="button" className={className} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{label}</button>
      <div role="menu">
        {groups.map((g, i) => g.items.length > 0 && (
          <div key={i} role="group" aria-label={g.title}>
            {g.title && <p>{g.title}</p>}
            {g.items.map((item) => <button key={item} type="button" role={chosen ? 'menuitemradio' : 'menuitem'} aria-checked={chosen ? item === chosen : undefined} tabIndex={-1} onClick={() => { onPick(item); close() }}><span>{item}</span>{item === chosen && <Line size={20} d="m3.25 6.5 1.75 1.75 3.75-4.5" />}</button>)}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Demo({ autoplay }: DemoProps) {
  const [picked, setPicked] = useState(['Text to Speech'])
  const [at, setAt] = useState(43) // how full the bar is, 0 to 100
  const [billing, setBilling] = useState(BILLING[0])
  const input = useRef<HTMLInputElement>(null)
  const still = useReducedMotion()
  const id = useId()

  const most = mostFor(picked)
  const minutes = at === 0 ? 0 : most ** (at / 100)
  const value = at === 100 ? `${short(most)}+ min` : `${short(tidy(minutes))} min`
  const plan = PLANS.find((p) => minutes <= (p.upTo * most) / 9000)!
  const yearly = billing === BILLING[1]
  const price = yearly && plan.year ? plan.year : plan.first && !yearly ? plan.first[0] : plan.month
  const lines = plan.month === undefined ? ['Better prices and your own limits', 'As many credits and seats as you need'] : ['Stop or switch anytime', `${plan.credits} credits, every month`]
  const offer = plan.month ? (yearly ? '2 months free' : plan.first && `First month ${plan.first[1]} off`) : undefined

  /** The minutes stay the same, so the bar moves to where they are on the new scale. */
  const change = (next: string[]) => { setAt(Math.min(100, (at * Math.log(most)) / Math.log(mostFor(next)))); setPicked(next) }
  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    setAt(Math.min(100, Math.max(0, ((e.clientX - box.left) / box.width) * 100)))
  }
  useAutoplay(autoplay, async ({ wait }) => {
    const glide = async (from: number, to: number) => { for (let i = 1; i <= 45; i++) { const p = i / 45; setAt(from + (to - from) * p * p * (3 - 2 * p)); await wait(28) } await wait(500) }
    await glide(43, 98); await glide(98, 14); await glide(14, 76); await glide(76, 43)
  })

  return (
    <section className="cost-calculator" aria-labelledby={`${id}h`}>
      <div className="cost-calculator-inner">
        <header>
          <h2 id={`${id}h`}>Estimate what you will pay for the audio you need</h2>
          <Menu className="cost-calculator-billing" label={<>{billing}<Line size={20} d="M3.75 5 6 7.25 8.25 5" /></>} groups={[{ items: BILLING }]} chosen={billing} onPick={setBilling} />
        </header>

        <div className="cost-calculator-steps">
          <div className="cost-calculator-step"><i>1</i><h3>Choose features and extras</h3></div>
          <div className="cost-calculator-chips">
            {picked.map((f) => <span key={f}>{f}<button type="button" aria-label={`Remove ${f}`} onClick={() => change(picked.filter((x) => x !== f))}><Line d="m2 2 8 8m0-8-8 8" /></button></span>)}
            <Menu className="cost-calculator-add" label={<><Line d="M6 1.5v9M1.5 6h9" />Add feature</>} onPick={(f) => change([...picked, f])}
              groups={[{ title: 'Products', items: Object.keys(PRODUCTS).filter((f) => !picked.includes(f)) }, { title: 'Extras', items: EXTRAS.filter((f) => !picked.includes(f)) }]} />
          </div>
          <div className="cost-calculator-step"><i>2</i><h3><label htmlFor={`${id}r`}>Minutes of finished audio each month</label></h3></div>
          <div className="cost-calculator-track" style={{ '--at': at / 100 } as CSSProperties}
            onPointerDown={(e) => {
              if (e.button) return
              e.preventDefault()
              e.currentTarget.setPointerCapture(e.pointerId)
              e.currentTarget.dataset.pointer = '' // no focus ring until a key is used
              input.current!.focus({ preventScroll: true })
              follow(e)
            }}
            onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) follow(e) }}
            onKeyDown={(e) => { delete e.currentTarget.dataset.pointer }} onBlur={(e) => { delete e.currentTarget.dataset.pointer }}>
            <input ref={input} id={`${id}r`} type="range" min={0} max={100} step="any" value={at} aria-valuetext={value} onChange={(e) => setAt(+e.target.value)}
              onKeyDown={(e) => { // whole steps of 1%, "any" would leave them to the browser
                const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, PageUp: at + 10, PageDown: at - 10, Home: 0, End: 100 }[e.key]
                if (to !== undefined) { e.preventDefault(); setAt(Math.min(100, Math.max(0, to))) }
              }} />
            <div className="cost-calculator-bar" aria-hidden><span data-inside={at >= 60}>{value}</span></div>
          </div>
          <div className="cost-calculator-limits" aria-hidden><span>0</span><span>{short(Math.floor(most / 100) * 100)}+</span></div>
        </div>

        <div className="cost-calculator-cards">
          <p className="cost-calculator-spoken" aria-live="polite">Recommended plan: {plan.name}</p>
          <AnimatePresence initial={false}>
            <motion.article key={plan.id} data-plan={plan.id} initial={{ opacity: 0.7 }} animate={{ opacity: 1 }} exit={{ opacity: 0.7 }} transition={{ duration: still ? 0 : 0.2, ease: 'easeOut' }}>
              <div className="cost-calculator-top">
                <div><h3>{plan.name}</h3><p>Recommended plan</p></div>
                {price === undefined ? <p className="cost-calculator-custom">Custom pricing</p>
                  : <div><p className="cost-calculator-price">${price}{offer && <s>${plan.month}</s>}</p><p>per month</p></div>}
              </div>
              <ul>{offer && <li><Icon kind="info" /><span>{offer}</span></li>}{lines.map((l) => <li key={l}><Icon kind="check" /><span>{l}</span></li>)}</ul>
              <button type="button">{price === undefined ? 'Talk to us' : `Choose ${plan.name}`}</button>
            </motion.article>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
