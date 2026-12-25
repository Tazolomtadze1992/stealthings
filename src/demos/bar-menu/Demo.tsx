import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { room } from '../../shared/photos'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './bar-menu.css'

/**
 * BAR MENU
 * The gray bar in the top centre is the menu. Click it and the bar itself turns blue and grows down.
 *
 * HOW IT WORKS
 * 1. There is one box, 420px wide, and it never changes width. When closed you see only its middle: 12px are cut off
 *    on every side. Pointing at it or opening it removes the cut, so the bar seems to swell a little.
 * 2. The menu sits inside that box in a row that is 0 high when closed and as high as its content when open. The
 *    browser moves between the two, so any number of links works.
 * 3. The links start 80px too low and slide up, each 0.04s after the one above. The box opens faster than they
 *    arrive, so they come out of the blue from below. The thin lines draw from left to right on the same delays.
 * 4. The small white square on a link grows out of a turned, zero-sized square while the word moves 22px aside.
 *    Arriving takes 1s with a fast start, leaving is 0.4s for the square.
 * 5. The two lines of the menu icon first meet in the middle (0.1s) and only then turn into a flat cross (0.1s).
 *
 * TIMINGS, measured on the live page: height 0.5s, colour and swelling 1s with a very fast start (half way after about
 * 0.12s), links and lines 0.6s each, the last one 0.28s late. Closing uses the same 0.5s for the height, but the links
 * are covered by then, so it feels quicker.
 * Interrupting: everything is a move from "where it is now" to "where it belongs", so fast clicks just turn it round.
 * Escape, a click beside the menu and choosing a link close it.
 * Phone: as on their phone page, there is no gray bar, only the mark and the two lines.
 * Differs from the original: another name and mark, Inter instead of their paid typeface, a still photo instead of a
 * film. Closing with Escape is mine. Their bar also gets narrower while you scroll, left out because nothing scrolls.
 */

const LINKS = ['Home', 'Projects', 'About', 'Expertise', 'For Architects', 'Contact']
const CONTACT = ['0555 010 199', 'hello@stavehouses.example']

const late = (i: number) => ({ '--late': `${i * 0.04}s` }) as CSSProperties
/** Own mark: a square cut into four steps, each piece changes colour a moment after the last. */
const Mark = () => (
  <svg className="bar-menu-mark" viewBox="0 0 36 36" aria-hidden="true">
    {['M0 0h24L12 12H0z', 'M24 0h12v12H24z', 'M0 12h12v12z', 'M12 12h12l12 12H24z', 'M24 12h12v12z', 'M0 24h12v12H0z', 'M12 36l12-12h12v12z'].map((d) => <path key={d} d={d} />)}
  </svg>
)

export default function Demo({ autoplay }: DemoProps) {
  const [open, setOpen] = useState(false)
  const [here, setHere] = useState(0)
  const [show, setShow] = useState(-1) // the link the tile's film points at
  const nav = useRef<HTMLElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!nav.current!.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current!.focus() } }
    addEventListener('pointerdown', away)
    addEventListener('keydown', key)
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', key) }
  }, [open])

  useAutoplay(autoplay, async ({ wait }) => {
    await wait(500); setOpen(true); await wait(1300)
    for (const i of [1, 2, 3, -1]) { setShow(i); await wait(450) }
    setOpen(false); await wait(1200)
  })
  useEffect(() => { if (!autoplay) return () => { setOpen(false); setShow(-1) } }, [autoplay])

  const go = (i: number) => { setHere(i); setOpen(false); button.current!.focus({ preventScroll: true }) }

  return (
    <div className="bar-menu">
      <div className="bar-menu-page">
        <div className="bar-menu-top"><Mark /><a href="#talk" onClick={(e) => e.preventDefault()}>Let’s Talk</a></div>

        <nav ref={nav} className="bar-menu-nav" data-open={open || undefined} aria-label="Main">
          <button ref={button} type="button" className="bar-menu-button" aria-expanded={open} aria-controls="bar-menu-panel" aria-label="Menu" onClick={() => setOpen(!open)}>
            <Mark /><span className="bar-menu-word">Menu</span><span className="bar-menu-lines"><i /><i /></span>
          </button>
          <div id="bar-menu-panel" className="bar-menu-drop" inert={!open}>
            <div>
              <ul className="bar-menu-links">
                {LINKS.map((name, i) => (
                  <li key={name} style={late(i)}>
                    <a href={`#${name}`} aria-current={i === here ? 'page' : undefined} data-show={i === show || undefined} onClick={(e) => { e.preventDefault(); go(i) }}><span>{name}</span></a>
                  </li>
                ))}
              </ul>
              <ul className="bar-menu-contact">
                {CONTACT.map((text, i) => (
                  <li key={text} style={late(LINKS.length + i)}>
                    <a href="#contact" onClick={(e) => e.preventDefault()}><Arrow /><span>{text}</span><Arrow /></a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </nav>

        <p className="bar-menu-intro">A Stave home begins with how you live.<br />It’s drawn, built and finished by one team.</p>
        <h2 className="bar-menu-name" aria-label="Stave">
          <svg viewBox="0 0 1200 352" aria-hidden="true"><text x="-23" y="349" textLength="1243" lengthAdjust="spacing">Stave</text></svg>
        </h2>
        <div className="bar-menu-foot"><span>EST. 1990</span><span>TBILISI</span></div>
        <img className="bar-menu-photo" src={room.src} alt="" />
      </div>
    </div>
  )
}

const Arrow = () => <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.83 5.83h8.34m0 0v8.34m0-8.34-8.34 8.34" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="square" /></svg>
