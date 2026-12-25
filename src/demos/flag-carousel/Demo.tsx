import { useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { pick } from './art'
import { CoinRing, Face, type Show } from './CoinRing'
import './flag-carousel.css'

/**
 * COINS THAT SORT THEMSELVES
 * A phone sheet with a ring of coins: flags and currencies mixed. Choose cash and only the flags stay, choose crypto
 * and only the currencies stay. The words around it change, the ring is the same ring all the time.
 *
 * HOW IT WORKS
 * 1. The ring lives next to the three screens, not inside them (CoinRing.tsx). It moves up and down with the sheet,
 *    so it carries your eye from one screen to the next.
 * 2. A change gives the ring one push. It speeds up to about 600 degrees a second within a tenth of a second and runs
 *    out over about a second. In that blur the coins that are not needed go, and the others share out the circle.
 * 3. Coins come and go at the back of the ring, behind the others. You never see one pop in front of you.
 * 4. With all 16 coins they stand like the blades of a paddle wheel: edge-on in the middle, face-on at the sides.
 *    That is how so many fit. With only 7 or 9 there is room, so they turn their faces to you.
 * 5. The sheet grows in about 400ms. The words do not wait for it: they have changed after about 80ms.
 *
 * Works: both rows, back, cross, Next (two pages), Continue. Cross and Continue go back to the first screen.
 * Reduced motion: the ring stands still, the screens swap with a short fade.
 * Differs from the original: the currency coins are made up, the flags are simplified, the names are neutral. Speeds
 * are read from frames 85 to 110ms apart, so the push is an estimate. I guessed what Next and Continue lead to.
 */

const PAGES = [
  { title: ['Receive crypto.', 'Spend in dollars.'], text: 'Receive supported coins from a wallet or exchange. We’ll convert them to use for card spending.' },
  { title: ['One address.', 'Every network.'], text: 'Share a single address with anyone. We’ll find the right network and add the money to your balance.' },
]
const Cross = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 3.5 9 9m0-9-9 9" /></svg>
const Back = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.8 3.5 5.3 8l4.5 4.5" /></svg>
const Info = () => <svg className="is-info" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.5" /><path d="M8 7.3v4M8 4.7v.1" /></svg>
const Minis = ({ ids, more }: { ids: string[]; more: string }) => <span className="flag-carousel-minis" aria-hidden="true">{pick(...ids).map((c) => <span key={c.id}><Face coin={c} /></span>)}<small>{more}</small></span>

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const still = !!useReducedMotion()
  const root = useRef<HTMLDivElement>(null)
  const [show, setShow] = useState<Show>('all')
  const [page, setPage] = useState(0)

  /** `by` is the button that was pressed: the keyboard focus moves to the matching place on the new screen. */
  const go = (to: Show, by?: HTMLElement) => {
    setShow(to)
    setPage(0)
    const next = to !== 'all' ? `[data-screen='${to}'] button` : show === 'coin' ? '.flag-carousel-row + .flag-carousel-row' : '.flag-carousel-row'
    if (by?.matches(':focus-visible')) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(next)?.focus({ preventScroll: true }))
  }
  useAutoplay(autoplay, async ({ wait }) => { for (const to of ['flag', 'all', 'coin', 'all'] as Show[]) { await wait(1900); go(to) } })

  const screen = (of: Show, label: string) => ({ className: 'flag-carousel-step', 'data-screen': of, inert: show !== of, 'aria-label': label })
  return (
    <div ref={root} className="flag-carousel">
      <div className="flag-carousel-phone">
        <div className="flag-carousel-screen" data-show={show}>
          <div className="flag-carousel-home" aria-hidden="true">
            <b className="is-clock">14:40</b><i className="is-island" /><svg className="is-signs" viewBox="0 0 62 16"><path d="M1 12h1M5 12h1M9 12h1M13 12h1" /><path d="M22 6.5c4.5-4 10.5-4 15 0M25 9.6c2.8-2.4 6.2-2.4 9 0M28.5 12.4h2" /><rect x="43" y="3" width="17" height="10" rx="3" fill="currentColor" stroke="none" /></svg>
            <i className="is-me">A</i><span>Spendable</span><strong>$0.00</strong>
          </div>

          <div className="flag-carousel-sheet">
            <i className="flag-carousel-grab" aria-hidden="true" />

            <section {...screen('all', 'Add money')}>
              <button type="button" className="flag-carousel-round is-right" aria-label="Close" onClick={(e) => go('all', e.currentTarget)}><Cross /></button>
              <h2 style={{ top: 248 }}>Add money</h2><p style={{ top: 281 }}>Choose how to add money to your account.</p>
              <button type="button" className="flag-carousel-row" style={{ top: 330 }} onClick={(e) => go('flag', e.currentTarget)}><b>Receive cash</b>From a bank account<Minis ids={['us', 'eu', 'gb']} more="+4" /><Back /></button>
              <button type="button" className="flag-carousel-row" style={{ top: 460 }} onClick={(e) => go('coin', e.currentTarget)}><b>Receive crypto</b>From a wallet or exchange<Minis ids={['fern', 'bolt', 'arch']} more="+6" /><Back /></button>
            </section>

            <section {...screen('flag', 'Receive and send cash')}>
              <button type="button" className="flag-carousel-round" aria-label="Back" onClick={(e) => go('all', e.currentTarget)}><Back /></button>
              <button type="button" className="flag-carousel-round is-right" aria-label="Close" onClick={(e) => go('all', e.currentTarget)}><Cross /></button>
              <h2 style={{ top: 301 }}>Receive and send cash</h2><p style={{ top: 336 }}>Get your bank details to receive payments<br />directly into Wallet.</p>
              <ul>
                <li><Info /><b>Verify your details</b>We need a few more details to enable<br />bank transfers.</li>
                <li><Info /><b>Make your first transfer</b>Add money, receive payments, or send<br />money to others.</li>
              </ul>
              <p className="is-small" style={{ top: 658 }}>Verification usually takes a few minutes</p>
              <button type="button" className="flag-carousel-go" style={{ top: 694 }} onClick={(e) => go('all', e.currentTarget)}>Continue</button>
            </section>

            <section {...screen('coin', 'Receive crypto')}>
              <button type="button" className="flag-carousel-round" aria-label="Back" onClick={(e) => go('all', e.currentTarget)}><Back /></button>
              <h3>Receive crypto</h3>
              <div key={page} className="flag-carousel-page">
                <h2 style={{ top: 346 }}>{PAGES[page].title[0]}<br />{PAGES[page].title[1]}</h2><p style={{ top: 416 }}>{PAGES[page].text}</p>
              </div>
              <span className="flag-carousel-dots" aria-hidden="true">{PAGES.map((_, i) => <i key={i} className={i === page ? 'is-on' : ''} />)}</span>
              <button type="button" className="flag-carousel-go" style={{ top: 546 }} onClick={(e) => (page < PAGES.length - 1 ? setPage(page + 1) : go('all', e.currentTarget))}>Next</button>
            </section>

            <div className="flag-carousel-place"><CoinRing show={show} active={active} still={still} /></div>
          </div>
        </div>
      </div>
    </div>
  )
}
