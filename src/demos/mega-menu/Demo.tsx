import { useEffect, useRef, useState, type ComponentType, type KeyboardEvent, type PointerEvent as Move } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { Mark } from '../ag-hero/Phone'
import { Badge, Building, Cases, Guides, Handle, Tools } from './Art'
import { Behind } from './Hero'
import './mega-menu.css'

/**
 * MENU WITH DRAWINGS
 * A top bar with two titles that open one big white dropdown. Every link in it has a pale line drawing that turns blue
 * and does its one thing while you point at that link.
 *
 * HOW IT WORKS
 * 1. There is one dropdown, not two. Both contents lie on top of each other inside it, so going to the other title reads
 *    as "turn the page", not "close and open". The page you leave moves 80px to its own side and fades.
 * 2. It grows out of its top left corner, the place where your pointer is. The gap between the title and the white box
 *    belongs to the dropdown, so you never fall out on the way down.
 * 3. Only one drawing can be awake. Each plays once and stays where it ended: the mark is drawn line by line, a scan finds
 *    five digits, the curve runs to the end and comes back half way. On leaving, the blue fades where it is, and only when
 *    nobody can see it any more it goes back to the start.
 * 4. The digits are the only thing that moves without you: waves of change run out from their middle while the menu is open.
 * 5. A safe path (ours, not on the site). On the way from a title down to a far corner your pointer crosses its neighbours.
 *    While you are moving towards the dropdown, they wait 220ms before they take over or close it.
 *
 * TIMINGS (from the site's own scripts and styles): dropdown 0.3s both ways, scale 0.9 to 1 with a fade, slow at the end.
 * Contents 0.25s. Small arrow turns in 0.2s. Closes at once when you leave. Mark: 0.9s an outline, each 70ms after the last.
 * Digits: a wave every 1.3s, scan 0.82s, each digit 0.46s. Curve: 1.4s there, 0.35s rest, 0.9s back. Word on the badge:
 * 0.25s of noise, 0.6s to read. Lock light: five steps of 90ms, handle 0.36s. Windows 110ms apart.
 * Keyboard: left and right walk along the bar, Enter or down opens, arrows walk through the links, Escape goes back to
 * the title. Tab goes from an open title into its links and out to the next title. Touch: tap a title, the drawings then
 * wake up in turn.
 * Differs from the original: the site has only the first dropdown now. The second comes from his older video: its six
 * movements follow the site's scripts, but its three pictures are drawn from a blurry film. Own words, name, mark and font.
 * The safe path, the keyboard and the phone layout are ours. The page behind is our copy of their first screen.
 */

type Cell = { name: string; text: string; art: ComponentType<{ on: boolean; show: boolean }> }
type Menu = { title: string; cells: Cell[]; more: [string, string, string]; icon: string }
const MENUS: Menu[] = [
  { title: 'Developers', more: ['API Documentation', 'Everything you need to connect your own system to Tessera.', 'Read docs'], icon: 'M24 16.8s-2.3-1-6.3-1-6 1-6 1v15.4s2.1-1 6-1 6.3 1 6.3 1m0-15.4v15.4m0-15.4s2-1 6-1 6.3 1 6.3 1v15.4s-2.3-1-6.3-1-6 1-6 1', cells: [
    { name: 'Guides', text: 'Learn, build and improve with step-by-step lessons on doors & passes', art: Guides },
    { name: 'Tools', text: 'Our tools include a card format reader, a key maker and ready plans for every door', art: Tools },
    { name: 'Case studies', text: 'The stories our customers tell are the only ones that matter', art: Cases },
  ] },
  { title: 'Solutions', more: ['Partner pricing', 'Simple monthly plans for buildings of every size and age.', 'See plans'], icon: 'M16.5 13.5h15v21h-15ZM20.5 19h7M20.5 24h7M20.5 29h3.5', cells: [
    { name: 'Employee badges', text: 'A badge on the phone, ready before the first morning at work', art: Badge },
    { name: 'Hotel keys', text: 'Guests walk past the front desk and open the room with a tap', art: Handle },
    { name: 'Multi-family keys', text: 'One pass for the lift, the garage, the gym and your own front door', art: Building },
  ] },
]
const WAIT = 220

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(0) // stays on the last one while closing
  const [awake, setAwake] = useState(-1)
  const [touch, setTouch] = useState(false)
  const zone = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null)
  const pages = useRef<(HTMLDivElement | null)[]>([]), titles = useRef<(HTMLElement | null)[]>([])
  const timer = useRef(0), last = useRef({ x: 0, y: 0 }), speed = useRef({ x: 0, y: 0 })

  useEffect(() => () => clearTimeout(timer.current), [])
  const show = (i: number) => { clearTimeout(timer.current); setMenu(i); setOpen(true); if (i !== menu || !open) setAwake(-1) }
  const hide = () => { clearTimeout(timer.current); setOpen(false); setAwake(-1) }
  const later = (fn: () => void) => { clearTimeout(timer.current); timer.current = window.setTimeout(fn, WAIT) }

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!zone.current?.contains(e.target as Node)) hide() }
    addEventListener('pointerdown', away)
    return () => removeEventListener('pointerdown', away)
  }, [open])
  // No pointer to follow on a touch screen: wake the drawings in turn.
  useEffect(() => {
    if (!open || !touch || !active || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setAwake((n) => (n + 1) % 3), 2900)
    const first = setTimeout(() => setAwake(0), 350)
    return () => { clearInterval(t); clearTimeout(first) }
  }, [open, touch, active, menu])

  useAutoplay(autoplay, async ({ wait }) => {
    for (const m of [0, 1]) { show(m); await wait(550); for (const ms of m ? [1500, 1500, 1900] : [1700, 1700, 2900]) { setAwake((n) => n + 1); await wait(ms) } setAwake(-1); await wait(200) }
    hide(); await wait(700)
  })
  useEffect(() => {
    if (!autoplay) return
    setOpen(true)
    return () => { setMenu(0); setOpen(false); setAwake(-1) }
  }, [autoplay])
  const shown = open || !active // standing still in the gallery, the menu is open, so there is something to see

  /** Is the pointer on its way to the dropdown? True if the line it draws would reach the top edge of the white box. */
  const heading = () => {
    const b = box.current!.getBoundingClientRect(), { x: dx, y: dy } = speed.current
    if (dy <= 0.5) return false
    const x = last.current.x + (dx / dy) * (b.top - last.current.y)
    return x > b.left - 20 && x < b.right + 20
  }
  const track = (e: Move) => { const { x, y } = last.current; if (e.clientX !== x || e.clientY !== y) { speed.current = { x: e.clientX - x, y: e.clientY - y }; last.current = { x: e.clientX, y: e.clientY } } }
  const onTitle = (i: number) => (e: Move) => {
    if (e.pointerType !== 'mouse') return
    track(e)
    if (open && i !== menu && heading()) later(() => show(i)); else show(i)
  }
  const leave = (e: Move) => {
    if (e.pointerType !== 'mouse' || !open) return
    const to = e.relatedTarget
    if (to instanceof Node && zone.current?.contains(to)) return // from a title into the dropdown, or to the other title
    track(e)
    if (heading()) later(hide); else hide()
  }

  const links = () => [...(pages.current[menu]?.querySelectorAll<HTMLElement>('a') ?? [])]
  const barKeys = (e: KeyboardEvent, i: number) => {
    const all = titles.current.filter((t): t is HTMLElement => !!t && t.offsetWidth > 0)
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const to = (i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length
      all[to].focus()
      if (open) { if (MENUS[to]) show(to); else hide() }
    } else if (e.key === 'ArrowDown' && MENUS[i]) {
      e.preventDefault(); show(i)
      setTimeout(() => pages.current[i]!.querySelector('a')!.focus({ preventScroll: true }), 30)
    } else if (e.key === 'Tab' && !e.shiftKey && open && i === menu) { e.preventDefault(); links()[0].focus({ preventScroll: true }) }
  }
  const pageKeys = (e: KeyboardEvent) => {
    const all = links(), n = all.indexOf(document.activeElement as HTMLElement)
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (step) { e.preventDefault(); if (n + step < 0) titles.current[menu]!.focus(); else all[Math.min(n + step, all.length - 1)].focus({ preventScroll: true }) }
    if (e.key === 'Tab' && (e.shiftKey ? n === 0 : n === all.length - 1)) {
      const next = titles.current[e.shiftKey ? menu : menu + 1]
      if (next?.offsetWidth) { e.preventDefault(); next.focus() }
      if (!e.shiftKey) hide()
    }
  }
  const onEscape = (e: KeyboardEvent) => { if (e.key === 'Escape' && open) { titles.current[menu]!.focus(); hide() } }
  const pick = (e: { preventDefault(): void }) => { e.preventDefault(); hide() }

  return (
    <div className="mega-menu" onPointerMove={track}>
      <Behind />
      <header className="mega-menu-bar">
        <a className="mega-menu-logo" href="#tessera" onClick={pick}><Mark />Tessera</a>
        <nav ref={zone} className="mega-menu-titles" aria-label="Main" onKeyDown={onEscape}>
          {MENUS.map((it, i) => (
            <button key={it.title} ref={(el) => { titles.current[i] = el }} type="button" aria-expanded={shown && i === menu} aria-controls={`mega-menu-${i}`}
              onPointerEnter={onTitle(i)} onPointerLeave={leave} onKeyDown={(e) => barKeys(e, i)} onPointerDown={(e) => setTouch(e.pointerType !== 'mouse')}
              onClick={(e) => { const mouse = e.detail > 0 && !touch; if (open && i === menu && !mouse) hide(); else show(i) }}>
              {it.title}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5 7 3 3 3-3" /></svg>
            </button>
          ))}
          {['Pricing', 'About'].map((t, i) => <a key={t} ref={(el) => { titles.current[i + 2] = el }} href={`#${t}`} onKeyDown={(e) => barKeys(e, i + 2)} onPointerEnter={(e) => { if (open && e.pointerType === 'mouse' && !heading()) hide() }} onClick={pick}>{t}</a>)}

          <div className="mega-menu-drop" data-open={shown || undefined} onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={leave} onKeyDown={pageKeys}>
            <div ref={box} className="mega-menu-box">
              {MENUS.map((it, i) => {
                const on = shown && i === menu
                return (
                  <div key={it.title} id={`mega-menu-${i}`} ref={(el) => { pages.current[i] = el }} className="mega-menu-content" role="group" aria-label={it.title} inert={!on} data-on={on || undefined}>
                    <div className="mega-menu-grid"><div className="mega-menu-sheet">
                      {it.cells.map(({ name, text, art: Art }, c) => (
                        <a key={name} href={`#${name}`} onClick={pick} onFocus={(e) => e.target.matches(':focus-visible') && setAwake(c)} onBlur={() => setAwake(-1)}
                          onPointerEnter={(e) => e.pointerType === 'mouse' && setAwake(c)} onPointerLeave={(e) => e.pointerType === 'mouse' && setAwake(-1)}>
                          <span className="mega-menu-art" aria-hidden="true"><Art on={active && on && awake === c} show={active && on} /></span>
                          <strong>{name}</strong><span>{text}</span>
                        </a>
                      ))}
                    </div></div>
                    <div className="mega-menu-more">
                      <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23.25" /><path d={it.icon} /></svg>
                      <p><strong>{it.more[0]}</strong>{it.more[1]}</p>
                      <a href="#more" onClick={pick}>{it.more[2]}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m7 5 3 3-3 3" /></svg></a>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </nav>
        <a className="mega-menu-sign" href="#sign-in" onClick={pick}>Sign in</a><a className="mega-menu-start" href="#start" onClick={pick}>Get started</a>
      </header>
    </div>
  )
}
