import { useLayoutEffect, useRef, useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { createGrid, type Place } from './grid'
import { Mark, Phone } from './Phone'
import './ag-hero.css'

/**
 * PHONE ON A DRAWN GRID
 * The first screen of a website. Words, then a phone that folds down and taps, then the paper behind it comes alive.
 *
 * HOW IT WORKS
 * 1. One story told by hand-overs. Each thing starts while the one before is still finishing, so it reads as one breath:
 *    the headline, at its half the smaller text and buttons, at the half of all that the phone, with its tap the ring.
 * 2. The phone starts low and big with its top leaning to you, then folds back. It goes 2 degrees too far, and that is
 *    the tap. A small overshoot at the end of a fold is enough, nothing has to bounce.
 * 3. The ring is not a drawn circle. Every square of the grid lights up and fades by itself, and its wait depends on how
 *    far it is from the phone. It leaves 0.2s before the tap, so you see it at the same moment as the phone lands.
 * 4. After the ring two pens draw on the squares, one L of three circles at a time (pens.ts). And every few seconds one
 *    square is drawn in or wiped out beside the others, so the pattern is never quite the same.
 * 5. The squares sit on the page's own lines: counted up from the bottom edge and in from the right-hand line.
 *
 * TIMINGS (from the site's own scripts): headline 1.2s after 0.12s, rest 0.57s from 0.72s, both from 5px above and
 * blurred by 10px. Phone from 1.04s, 1.25s long, tap at 74% of it. Ring 0.12s per square, each 0.42s. Light over the card
 * 0.9s, "hold near reader" 0.4s. Pens 290px a second with soft ends, stay 0.8s, wiped at the same speed, 0.4s rest.
 * With reduced motion: short fades, still squares, no ring and no pens. Below 1024px the phone and the squares are gone.
 * Differs from the original: own words, name, mark and card lines, Inter Tight instead of ABC Diatype. The top bar is a
 * still picture here, the working one with its dropdown is the piece called mega-menu.
 */

const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'
const COPY = { delay: 120, title: 1200, rest: 720, short: 570, blur: 10, rise: 5 }
const PHONE = { delay: 1040, time: 1250, tilt: -60, low: 104, scale: 1.1, blur: 11, sharpAt: 0.6, tapAt: 0.74, tapTilt: 2 }
const TAP = PHONE.delay + PHONE.tapAt * PHONE.time, SCREEN = PHONE.delay + PHONE.time - 100
const PHONE_W = 337, PHONE_TOP = 192

/** Where the grid goes for a page this wide. All numbers in px from the corner of the section. */
function layout(width: number): Place | null {
  if (width < 1024) return null
  const big = width >= 1280, page = Math.min(width, 1440), left = Math.max(0, Math.round((width - 1440) / 2))
  const gutter = big ? 112 : 32, rule = left + page - (big ? 88 : 16), h = big ? 732 : 708
  const phone = left + page - PHONE_W - (big ? gutter + 176 : (page - gutter - 429 + 16 - PHONE_W) / 2)
  let x = Math.round(phone + PHONE_W / 2 - 40)
  if (big) x = rule - 80 * Math.round((rule - x) / 80) // a grid line falls on the right-hand page line
  return { x, y: h - 80 * Math.ceil((h - PHONE_TOP - 258) / 80), edge: rule - x, copyRight: left + gutter + 429, phone: [phone, phone + PHONE_W], w: width, h }
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const root = useRef<HTMLElement>(null), cells = useRef<SVGGElement>(null), pens = useRef<SVGGElement>(null)
  const grid = useRef<ReturnType<typeof createGrid>>(undefined), moves = useRef<Animation[]>([])
  const [width, setWidth] = useState(0)
  const place = layout(width), key = place && `${place.x},${place.y},${place.edge}`

  useLayoutEffect(() => {
    const el = root.current!, read = () => setWidth(el.clientWidth), watch = new ResizeObserver(read)
    read(); watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const stop = () => { moves.current.forEach((a) => a.cancel()); moves.current = []; grid.current?.rest() }
  const play = () => {
    stop()
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (s: string) => root.current!.querySelector<HTMLElement>(`.ag-hero-${s}`)!
    const run = (el: Element, frames: Keyframe[], delay: number, duration: number, easing = 'linear') => moves.current.push(el.animate(frames, { delay, duration, easing, fill: 'backwards' }))
    const copy: [Element, number, number][] = [[$('title'), COPY.delay, COPY.title], [$('lede'), COPY.rest, COPY.short], ...[...$('acts').children].map((b): [Element, number, number] => [b, COPY.rest, COPY.short])]
    for (const [el, delay, time] of copy) run(el, still ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ opacity: 0, filter: `blur(${COPY.blur}px)`, transform: `translateY(${-COPY.rise}px)` }, { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' }], delay, still ? 300 : time, OUT)
    const phone = root.current!.querySelector('.ag-hero-phone')
    if (!phone) return // no phone below 1024px
    if (still) { run(phone, [{ opacity: 0 }, { opacity: 1 }], PHONE.delay, 300, OUT); return }
    run(phone, [
      { offset: 0, opacity: 0, filter: `blur(${PHONE.blur}px)`, transform: `translateY(${PHONE.low}px) rotateX(${PHONE.tilt}deg) scale(${PHONE.scale})`, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' },
      { offset: PHONE.sharpAt, opacity: 1, filter: 'blur(0px)' },
      { offset: PHONE.tapAt, transform: `translateY(0px) rotateX(${PHONE.tapTilt}deg) scale(1)`, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
      { offset: 1, opacity: 1, filter: 'blur(0px)', transform: 'translateY(0px) rotateX(0deg) scale(1)' },
    ], PHONE.delay, PHONE.time)
    moves.current.push($('shine').animate([{ opacity: 0.22, transform: 'translateY(160%) rotate(-7deg)' }, { opacity: 0.22, transform: 'translateY(-115%) rotate(-7deg)' }], { delay: SCREEN, duration: 900, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }))
    run($('hold'), [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'translateY(0)' }], SCREEN + 250, 400, 'cubic-bezier(0.2, 0.7, 0.2, 1)')
    grid.current?.play(TAP)
  }

  // The squares are built again only when the page's lines move (a resize), and then they rest until the next play.
  useLayoutEffect(() => {
    if (!key) return
    grid.current = createGrid(cells.current!, pens.current!, layout(root.current!.clientWidth)!)
    return () => { grid.current!.destroy(); grid.current = undefined }
  }, [key])
  useLayoutEffect(() => {
    if (!active || !width) return
    play()
    return stop
  }, [active, key, width > 0]) // eslint-disable-line react-hooks/exhaustive-deps
  useAutoplay(autoplay, async ({ wait }) => { await wait(14000); play() })

  return (
    <section ref={root} className="ag-hero" aria-labelledby="ag-hero-title">
      <div className="ag-hero-in">
        {place && <svg className="ag-hero-grid" aria-hidden="true" style={{ left: place.x, top: place.y }}><g ref={cells} className="ag-hero-cells" /><g ref={pens} className="ag-hero-pens" /></svg>}
        <header className="ag-hero-bar">
          <a className="ag-hero-logo" href="#tessera" onClick={(e) => e.preventDefault()}><Mark />Tessera</a>
          <nav aria-label="Main">{['Developers', 'Pricing', 'About'].map((t) => <a key={t} href={`#${t}`} onClick={(e) => e.preventDefault()}>{t}{t === 'Developers' && <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 7 3 3 3-3" /></svg>}</a>)}</nav>
          <a href="#sign-in" onClick={(e) => e.preventDefault()}>Sign in</a><a className="ag-hero-btn" data-main href="#start" onClick={(e) => e.preventDefault()}>Get started</a>
          <svg className="ag-hero-burger" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5h10M3 10.5h10" /></svg>
        </header>
        <div className="ag-hero-page">
          <h2 id="ag-hero-title" className="ag-hero-title">Mobile passes <br />for any door <br />made easy.</h2>
          <p className="ag-hero-lede">Send mobile passes to any reader, with any access control system or your own back end. <strong>Go live in less than 30 days.</strong><br /><br />Used by apartment buildings, companies and public offices worldwide.</p>
          <div className="ag-hero-acts">
            <a className="ag-hero-btn" data-main href="#start" onClick={(e) => e.preventDefault()}>Get started</a>
            <a className="ag-hero-btn" href="#how" onClick={(e) => e.preventDefault()}>See how it works</a>
          </div>
          {place && <div className="ag-hero-device" aria-hidden="true"><div className="ag-hero-fade"><Phone /></div></div>}
        </div>
        <i className="ag-hero-rule" /><i className="ag-hero-rule" />
      </div>
    </section>
  )
}
