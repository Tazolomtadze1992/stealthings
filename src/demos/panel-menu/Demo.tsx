import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as Press, type ReactNode } from 'react'
import { flowers, landscapes, room, type Photo } from '../../shared/photos'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './panel-menu.css'

/**
 * PANEL MENU
 * The round button in the corner swells into a tall white panel. A second panel grows beside it, out of the small
 * round arrow that follows your pointer down the list.
 *
 * HOW IT WORKS
 * 1. Nothing is scaled. The white panel is always full size, but you only see it through a window. Closed, the window
 *    is a 50px circle exactly over the button. Opening moves its four edges outwards, so corners stay true circles.
 * 2. The window has three numbers going from 0 to 1: sideways, downwards and roundness. Downwards starts 0.04s later.
 *    That tiny lag is why the shape first stretches sideways and feels soft.
 * 3. The words wait until the window is nearly open, then come in by rows, 0.08s apart. The photo card arrives last and
 *    opens its own window while it rises 48px.
 * 4. Pointing at a link puts a round arrow next to it, and the arrow slides from link to link. Click, and that very
 *    circle grows into the second panel. Its three blocks wipe in 0.04s apart.
 * 5. Changing the link while the second panel is open keeps the panel. Old blocks fade in 0.3s, new ones wipe in.
 *
 * TIMINGS, measured on the live page: window 0.6s with a slow start and a slow end, links from 0.4s, small print from
 * 0.6s, card from 0.8s (0.6s long), orange button 0.4s from 0.2s, "Close" from 0.6s, round arrow 0.4s, second panel
 * 0.6s, its blocks 0.4s each from 0.4s.
 * Interrupting: every part is a move from "where it is now" to "where it belongs", so fast clicks just turn it round.
 * Escape closes the second panel first, then the menu. A click on the dimmed page closes everything.
 * Phone, as on their phone page: the menu drops in from the top, the second panel is a sheet from below. Pull the small
 * gray handle to put either away.
 * Differs from the original: own name, mark, words, icons and photos, Inter instead of their paid typeface. Click, not
 * hover, opens the second panel, as on the live page. How far you must pull a handle (70px) is my guess.
 */

type Block = { title: string; photo: Photo; focus?: string; half?: boolean } | { title: string; list: string[] }
const [hills, , grass, tree, slope, plain, peak] = landscapes
const MENU: { name: string; blocks?: Block[] }[] = [
  { name: 'Harvests', blocks: [{ title: 'Harvests', photo: peak, focus: '50% 60%' }, { title: 'Collections', list: ['Spring-Summer 28 Collection', 'Fall-Winter 27 Collection'] }, { title: 'Pressed & Dried', photo: flowers[1], focus: '50% 40%' }] },
  { name: 'Company', blocks: [{ title: 'Why Morrow?', photo: slope, half: true }, { title: 'About Morrow', photo: tree, half: true }, { title: 'Facilities', photo: room, focus: '50% 85%' }] },
  { name: 'Technologies', blocks: [{ title: 'Slow-Dry', photo: flowers[3], half: true }, { title: 'Nightfall', photo: flowers[4], half: true }, { title: 'Open Field', photo: plain, focus: '50% 55%' }] },
  { name: 'Sustainability', blocks: [{ title: 'Our Promise', photo: hills, focus: '50% 60%' }, { title: 'Reports', list: ['Water & Soil 2027', 'People & Places 2027'] }, { title: 'Seed Library', photo: flowers[2], focus: '50% 45%' }] },
  { name: 'Highlights' },
]
const stop = (e: { preventDefault(): void }) => e.preventDefault()
const vars = (v: Record<string, number>) => v as CSSProperties

export default function Demo({ autoplay }: DemoProps) {
  const [open, setOpen] = useState(false)
  const [sub, setSub] = useState(-1) // which link's second panel is open
  const [at, setAt] = useState({ row: 0, on: false, first: true }) // the round arrow: next to which link, visible, just appeared
  const burger = useRef<HTMLButtonElement>(null)
  const closer = useRef<HTMLButtonElement>(null)
  const root = useRef<HTMLDivElement>(null)

  const show = () => { setOpen(true); point(-1) }
  const hide = () => { setOpen(false); setSub(-1) }
  // Pointing at nothing keeps the last row, so the arrow fades where it stood.
  const point = (row: number) => setAt((now) => (row < 0 ? { ...now, on: false } : row === now.row && now.on ? now : { row, on: true, first: !now.on }))
  const leave = useRef(0)
  const arrive = (row: number) => { clearTimeout(leave.current); point(MENU[row].blocks ? row : -1) }
  const depart = () => { clearTimeout(leave.current); leave.current = window.setTimeout(() => point(-1), 40) }
  useEffect(() => () => clearTimeout(leave.current), [])

  const was = useRef(false)
  useEffect(() => {
    if (open === was.current) return
    was.current = open
    if (!autoplay) (open ? closer : burger).current!.focus({ preventScroll: true })
  }, [open, autoplay])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (sub < 0) return hide()
      setSub(-1)
      root.current!.querySelector<HTMLElement>('.panel-menu-links [aria-expanded=true]')?.focus()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [open, sub])

  useAutoplay(autoplay, async ({ wait }) => {
    await wait(500); show(); await wait(1900); point(0); await wait(600); setSub(0); await wait(1800)
    point(1); setSub(1); await wait(1700); setSub(-1); await wait(900); hide(); point(-1); await wait(1300)
  })
  useEffect(() => { if (!autoplay) return () => { setOpen(false); setSub(-1); setAt({ row: 0, on: false, first: true }) } }, [autoplay])

  const menuGrip = useGrip(-1, hide), subGrip = useGrip(1, () => setSub(-1))

  return (
    <div className="panel-menu" ref={root}>
      <div className="panel-menu-stage">
        <div className="panel-menu-page" inert={open}>
          <img className="panel-menu-hero" src={grass.src} alt="" />
          <button type="button" className="panel-menu-round panel-menu-search" aria-label="Search"><svg viewBox="0 0 18 18"><circle cx="8" cy="8" r="6" /><path d="m12.5 12.5 4 4" /></svg></button>
          <span className="panel-menu-name">morrow</span>
          <span className="panel-menu-hint" aria-hidden="true">Menu</span>
          <button ref={burger} type="button" className="panel-menu-round panel-menu-burger" aria-label="Main menu" aria-haspopup="dialog" aria-expanded={open} onClick={show}><i /><i /></button>
          <h2>Cultivate<br />Ahead.</h2>
          <div className="panel-menu-tiles">{[['About Morrow', tree], ['Our Facilities', room]].map(([t, p]) => <div key={t as string}><img src={(p as Photo).src} alt="" /><span>{t as string}</span></div>)}</div>
          <div className="panel-menu-foot"><p>Your Season-Forward<br />Growing Partner.</p><span>Scroll</span><a href="#harvests" onClick={stop}>Our Harvests</a></div>
        </div>

        <div className="panel-menu-modal" role="dialog" aria-modal="true" aria-label="Menu" inert={!open} data-open={open || undefined} data-sub={sub >= 0 || undefined}>
          <div className="panel-menu-dim" onClick={hide}><Mark /></div>
          <div className="panel-menu-second" data-on={at.on || undefined} data-first={at.first || undefined} style={vars({ '--row': at.row })}><span><Arrow /></span></div>

          <div className="panel-menu-inner" ref={menuGrip.box}>
            <ul className="panel-menu-links">
              {MENU.map(({ name, blocks }, i) => (
                <li key={name} style={vars({ '--i': i })}>
                  {blocks ? (
                    <button type="button" aria-expanded={sub === i} onPointerEnter={(e) => e.pointerType === 'mouse' && arrive(i)} onPointerLeave={depart} onFocus={(e) => e.target.matches(':focus-visible') && arrive(i)} onBlur={depart}
                      onClick={() => { setAt((now) => ({ ...now, row: i })); setSub(sub === i ? -1 : i) }}>{name}</button>
                  ) : <a href={`#${name}`} onClick={(e) => { stop(e); hide() }}>{name}</a>}
                  {blocks && (
                    <div className="panel-menu-blocks" data-on={sub === i || undefined} inert={sub !== i} ref={sub === i ? subGrip.box : undefined} role="group" aria-label={name}>
                      <div className="panel-menu-grip" {...subGrip.on} />
                      {blocks.map((b, n) => <Card key={b.title} block={b} n={n} onPick={hide} />)}
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <div className="panel-menu-small">
              <ul>{['Education', 'Locations', 'Resources'].map((t, i) => <li key={t} style={vars({ '--i': i >> 1 })}><a href={`#${t}`} onClick={stop}>{t}</a></li>)}</ul>
              <div className="panel-menu-social">
                <a href="#letters" aria-label="Letters" onClick={stop}><svg viewBox="0 0 20 20"><rect x="2.5" y="4.5" width="15" height="11" rx="2.5" /><path d="m3.5 6.5 6.5 5 6.5-5" /></svg></a>
                <a href="#world" aria-label="Worldwide" onClick={stop}><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.5" /><path d="M2.5 10h15M10 2.5c4.5 5 4.5 10 0 15-4.5-5-4.5-10 0-15" /></svg></a>
              </div>
            </div>
            <div className="panel-menu-contact"><Card block={{ title: 'Contact', photo: landscapes[1], focus: '50% 72%' }} n={0} onPick={hide} /></div>
            <div className="panel-menu-veil" onClick={() => setSub(-1)} />
            <button ref={closer} type="button" className="panel-menu-close" aria-label="Close" onClick={hide}><svg viewBox="0 0 19 19"><path d="m1.5 1.5 16 16m0-16-16 16" /></svg></button>
            <div className="panel-menu-grip" {...menuGrip.on} />
          </div>
        </div>
      </div>
    </div>
  )
}

function Card({ block, n, onPick }: { block: Block; n: number; onPick: () => void }) {
  const pick = (e: { preventDefault(): void }) => { e.preventDefault(); onPick() }
  if ('list' in block) return (
    <div className="panel-menu-card" data-list="" style={vars({ '--n': n })}><span>{block.title}</span>
      <ul>{block.list.map((t) => <li key={t}><a href="#collection" onClick={pick}>{t}</a></li>)}</ul></div>
  )
  return (
    <a className="panel-menu-card" data-half={block.half || undefined} href={`#${block.title}`} onClick={pick} style={vars({ '--n': n })}>
      <img src={block.photo.src} alt="" style={{ objectPosition: block.focus }} /><span>{block.title}</span><b><Arrow /><Arrow /></b>
    </a>
  )
}

/** Phone only: pull the handle to put the sheet away. `way` is 1 for down, -1 for up. */
function useGrip(way: 1 | -1, away: () => void) {
  const box = useRef<HTMLDivElement>(null), from = useRef<number | null>(null), moved = useRef(0)
  const set = (px: number | null) => { const s = box.current?.style; if (s) { s.transition = px === null ? '' : 'none'; s.transform = px === null ? '' : `translateY(${px}px)` } }
  const end = () => { if (from.current === null) return; from.current = null; set(null); if (Math.abs(moved.current) > 70) away() }
  return {
    box,
    on: {
      onPointerDown: (e: Press<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = e.clientY; moved.current = 0 },
      onPointerMove: (e: Press<HTMLDivElement>) => { if (from.current !== null) { moved.current = way * Math.max(0, way * (e.clientY - from.current)); set(moved.current) } },
      onPointerUp: end, onPointerCancel: () => { moved.current = 0; end() },
    },
  }
}

const Arrow = () => <svg className="panel-menu-arrow" viewBox="0 0 18 14"><path d="M1 7h2.5M6.8 7H17M11 1l6 6-6 6" /></svg>

/** Own mark: a seed tag with two holes. The holes and the letters are really cut out, so the page shows through. */
function Mark(): ReactNode {
  const id = useId()
  return (
    <svg className="panel-menu-mark" viewBox="0 0 179 224" aria-hidden="true">
      <mask id={id}><rect width="179" height="224" fill="#fff" /><circle cx="52" cy="37" r="22" /><circle cx="127" cy="37" r="22" /><text x="89.5" y="180" textAnchor="middle">mo</text></mask>
      <rect width="179" height="224" rx="6" mask={`url(#${id})`} />
    </svg>
  )
}
