import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './plus-tray.css'

/**
 * PLUS TRAY
 * The yellow + button does not open a menu, it becomes the menu, and then becomes the button again.
 *
 * HOW IT WORKS
 * 1. There is one box. Its bottom right corner is nailed to the place of the button, and its width, height, corners
 *    and colour change. So it can only grow up and to the left, and you always know where it came from.
 * 2. Colour is much faster than shape. Yellow is gone after 0.1s, when the box is still growing. On the way back
 *    yellow returns first, so for a moment you see a big yellow square: that is the button coming home.
 * 3. The rows are laid out at full size from the start, pinned to the same corner, and the box just uncovers them.
 *    They come out of a blur while they grow from 88% to full size. Blur hides that they are cut off at the edge.
 * 4. On the way back the rows are gone at once. Nothing has to be read any more.
 * 5. The tab bar fades away while the menu is open, so there is only one thing to tap in that corner.
 *
 * TIMINGS read from the original: nearly full size 0.1s after the tap, shape done at about 0.25s, rows sharp at about
 * 0.4s. Back: a yellow square of about 100px after 0.1s, a round button after 0.2s.
 * Keyboard: arrows move through the rows, Escape closes and puts you back on the button.
 * Differs from the original: no tilting camera (that was the film, not the app), own shops and marks, Inter. The order
 * of movement inside the first 0.1s is a guess, the film has two frames there. The top of the phone is cut off.
 */

const G = ({ d }: { d: string }) => <svg viewBox="0 0 20 20" aria-hidden="true"><path d={d} /></svg>
const ACTIONS: [string, string][] = [
  ['Capture receipts', 'M3 7.500A1.500 1.500 0 0 1 4.500 6h1.700l1.100-1.800h5.400L13.800 6h1.700A1.500 1.500 0 0 1 17 7.500v6.700a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 3 14.200ZM10 13a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z'],
  ['Track mileage', 'M4.500 14.500H3V5.500h8.500v9H7.500M11.500 8.500h3l2.500 3v3h-1.500M12.500 14.500h-1M6 16a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3ZM14 16a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3Z'],
  ['Request', 'M16.500 8.500A6.800 6.800 0 1 1 13 4M7.300 9.800l2.400 2.400 6.300-7'],
  ['Book travel', 'M10 2.800c.8 0 1.200.9 1.200 2v3l5.800 3.500v1.600l-5.800-1.700v3l1.700 1.400v1.200L10 16l-2.900.8v-1.200l1.700-1.400v-3L3 12.900v-1.600l5.800-3.500v-3c0-1.100.4-2 1.200-2Z'],
  ['New bill', 'M5 3.500h7l3 3v5M5 3.500v13h5M12 3.500v3h3M7.500 9h4M7.500 12h2.500M14.500 13.500v4M12.500 15.500h4'],
]
const CLOSED = { width: 54, height: 54, borderRadius: 27 }, OPEN = { width: 242, height: 318, borderRadius: 36 }

const Card = ({ mark, color, title, lines, button }: { mark: ReactNode; color: string; title: string; lines: string[]; button: ReactNode }) => (
  <section><i style={{ background: color }}>{mark}</i><div><b>{title}</b>{lines.map((l) => <span key={l}>{l}</span>)}</div><p>{button}</p></section>
)

export default function Demo({ autoplay }: DemoProps) {
  const still = useReducedMotion()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null), plus = useRef<HTMLButtonElement>(null), rows = useRef<HTMLDivElement>(null)
  const close = (focus = true) => { if (focus) plus.current?.focus({ preventScroll: true }); setOpen(false) }

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!box.current!.contains(e.target as Node)) setOpen(false) }
    addEventListener('pointerdown', away)
    return () => removeEventListener('pointerdown', away)
  }, [open])
  // Opened with the keyboard: go to the first row. With a finger there is no need to.
  const toggle = (byKey: boolean) => { setOpen(true); if (byKey) setTimeout(() => rows.current?.querySelector('button')?.focus({ preventScroll: true }), 40) }
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const all = [...e.currentTarget.querySelectorAll('button')], at = all.indexOf(document.activeElement as HTMLButtonElement)
    const to = { ArrowDown: at + 1, ArrowUp: at + all.length - 1, Home: 0, End: all.length - 1 }[e.key]
    if (to !== undefined) { e.preventDefault(); all[to % all.length].focus() }
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close() }
  }
  useAutoplay(autoplay, async ({ wait }) => { setOpen(false); await wait(900); setOpen(true); await wait(1900); setOpen(false); await wait(900) })

  const shape = still ? { duration: 0 } : open ? { type: 'spring' as const, visualDuration: 0.2, bounce: 0.16 } : { type: 'spring' as const, visualDuration: 0.17, bounce: 0.1 }
  return (
    <div className="plus-tray">
      <div className="plus-tray-phone">
        <div className="plus-tray-page">
          <section className="plus-tray-wallet"><div><b>My wallet</b><span>2 cards available</span></div><i style={{ background: '#12805c' }}>N</i><i style={{ background: '#e9e9e7', color: '#777' }}>+1</i></section>
          <h3>Latest reimbursement ›</h3>
          <Card mark="P" color="#1f4e8c" title="US$212.90 at Parkline" lines={['Nov 28 · Travel']} button="Complete reimbursement" />
          <h3>My expenses</h3>
          <Card mark="N" color="#12805c" title="US$7.48 at Northcup" lines={['12/10/26 · Restaurants']} button={<><G d={ACTIONS[0][1]} /> Add receipt</>} />
          <Card mark={<G d="M10 4v2M10 14v2M4 10h2M14 10h2" />} color="#f3f3f1" title="US$11.60 at Venta" lines={['12/9/26 · Supermarkets and Grocery', 'Due in 13 days']} button="Add receipt and memo" />
        </div>
        <nav className="plus-tray-nav" data-away={open || undefined} aria-hidden="true">
          <span data-on><svg viewBox="0 0 20 20"><path className="plus-tray-full" d="M3.500 8.500 10 3l6.500 5.500V16a1 1 0 0 1-1 1h-3v-4.500h-5V17h-3a1 1 0 0 1-1-1z" /></svg></span>
          <span><G d={ACTIONS[3][1]} /></span>
          <span><G d="M8 9.500a2.700 2.700 0 1 0 0-5.400 2.700 2.700 0 0 0 0 5.400ZM3 15.500c.4-2.500 2.300-4 5-4s4.600 1.500 5 4M13 4.500a2.500 2.500 0 0 1 0 4.700M14.800 12c1.300.6 2 1.800 2.200 3.500" /></span>
        </nav>

        <motion.div ref={box} className="plus-tray-box" data-open={open || undefined} initial={false} animate={open ? OPEN : CLOSED} transition={shape}>
          <div ref={rows} className="plus-tray-rows" role="menu" aria-label="Create" inert={!open} onKeyDown={keys}>
            {ACTIONS.map(([name, d]) => <button key={name} type="button" role="menuitem" tabIndex={-1} onClick={() => close()}><i><G d={d} /></i>{name}</button>)}
          </div>
          <button ref={plus} type="button" className="plus-tray-plus" aria-label="Create" aria-haspopup="menu" aria-expanded={open} tabIndex={open ? -1 : 0} onClick={(e) => toggle(e.detail === 0)}><G d="M10 4.500v11M4.500 10h11" /></button>
        </motion.div>
      </div>
    </div>
  )
}
