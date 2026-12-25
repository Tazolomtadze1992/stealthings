import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { RECENT, TABS } from './data'
import { Icon, Spinner, TabIcon } from './icons'
import { Screen } from './screens'
import './tab-slide.css'

/**
 * TAB SLIDE
 * Four tabs you can tap, slide across, or hold.
 *
 * HOW IT WORKS
 * 1. Slide: one number says where the finger is between the tabs, 1.45 for example. The screen of the nearest tab moves
 *    with it, 80px for a whole step, and fades the further you get from its tab. Exactly half way between two tabs
 *    nothing is visible, and that is where one screen is swapped for the next. So only one screen is ever there.
 * 2. Three marks tell three things apart. White icon and label: what is under the finger. Soft pill under it: also the
 *    finger. Stronger grey pill: where you came from. It only moves when you let go.
 * 3. The label appears when the finger starts to move. A plain tap never shows it.
 * 4. Hold still for 0.45s: the menu grows from the centre of that very tab, and shrinks back into it. The screen stays
 *    where it is and dims, because looking at recent things is not the same as going there.
 * 5. The message field does not slide, it only fades. It belongs to the bar, not to the page.
 *
 * TIMINGS read from the original: the menu grows in about 0.3s and leaves in about 0.35s, slow at first. The fade
 * follows the finger: at 15% of the way about 70% visible, at 45% almost gone.
 * Keyboard: arrows move between tabs, arrow up (or the menu key) opens the recent items, Escape closes them.
 * Differs from the original: own words, own icons, Inter. How long you must hold (0.45s) and the quick fade on a plain
 * tap are guesses, the film shows neither clearly. The top of the phone is cut off, as in most of the film.
 */

const HOLD = 450, SLIDE = 80
const GROW = { type: 'spring', stiffness: 420, damping: 34 } as const

export default function Demo({ active: playing = true, autoplay }: DemoProps) {
  const still = useReducedMotion()
  const [active, setActive] = useState(3) // has the grey pill
  const [shown, setShown] = useState(3) // which screen you see
  const [over, setOver] = useState<number | null>(null) // tab under the sliding finger
  const [pressed, setPressed] = useState<number | null>(null)
  const [menu, setMenu] = useState<number | null>(null)
  // How far the visible screen is from its place: 0 is home, ±0.5 is half way to the next tab and invisible.
  const off = useMotionValue(0)
  const x = useTransform(off, (v) => (still ? 0 : v * SLIDE))
  const opacity = useTransform(off, (v) => Math.max(0, 1 - 2 * Math.abs(v)))

  const bar = useRef<HTMLDivElement>(null), first = useRef<HTMLButtonElement>(null)
  const press = useRef({ timer: 0, x: 0, from: 0, mode: '' as '' | 'down' | 'slide' | 'menu', run: 0 })
  const seen = useRef(3)
  const show = (i: number) => { seen.current = i; setShown(i) }

  /** Tap: the old screen leaves to one side, the new one comes from the other. A newer call takes over half way. */
  const go = async (to: number) => {
    const run = ++press.current.run, dir = Math.sign(to - seen.current)
    setActive(to)
    if (dir) {
      await animate(off, -dir * 0.5, { duration: still ? 0.06 : 0.09 * (1 - Math.abs(off.get())), ease: 'easeIn' })
      if (run !== press.current.run) return
      show(to); off.set(dir * 0.5)
    }
    animate(off, 0, { duration: still ? 0.1 : 0.32, ease: [0.22, 1, 0.36, 1] })
  }
  /** Slide: `at` is the finger's place in tabs, for example 1.45. */
  const slide = (at: number) => {
    press.current.run++; off.stop()
    const i = Math.round(at)
    if (i !== seen.current) show(i)
    setOver(i); off.set(i - at)
  }
  const place = (clientX: number) => {
    const r = bar.current!.getBoundingClientRect()
    return Math.min(3, Math.max(0, ((clientX - r.left) / r.width) * 4 - 0.5))
  }

  const down = (e: PointerEvent) => {
    if (e.button) return
    bar.current!.setPointerCapture(e.pointerId)
    const i = Math.round(place(e.clientX)), p = press.current
    Object.assign(p, { x: e.clientX, from: i, mode: 'down' })
    setPressed(i)
    if (menu !== null) setMenu(null)
    clearTimeout(p.timer)
    p.timer = window.setTimeout(() => { p.mode = 'menu'; setMenu(i) }, HOLD)
  }
  const move = (e: PointerEvent) => {
    const p = press.current
    if (p.mode === 'down' && Math.abs(e.clientX - p.x) > 8) { clearTimeout(p.timer); p.mode = 'slide'; setPressed(null) }
    if (p.mode === 'slide') slide(place(e.clientX))
  }
  const up = (e: PointerEvent) => {
    const p = press.current
    clearTimeout(p.timer)
    if (p.mode === 'slide') go(Math.round(place(e.clientX)))
    else if (p.mode === 'down' && e.type === 'pointerup') go(p.from)
    p.mode = ''; setOver(null); setPressed(null)
  }
  useEffect(() => () => clearTimeout(press.current.timer), [])

  const focusTab = (i: number) => (bar.current!.children[i] as HTMLElement).focus({ preventScroll: true })
  const keys = (e: KeyboardEvent) => {
    const to = { ArrowRight: (active + 1) % 4, ArrowLeft: (active + 3) % 4, Home: 0, End: 3 }[e.key]
    if (to !== undefined) { e.preventDefault(); go(to); focusTab(to) }
    if (e.key === 'ArrowUp' || e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) { e.preventDefault(); setMenu(active); setTimeout(() => first.current?.focus(), 30) }
  }
  const close = () => { if (menu !== null && first.current?.closest('[role=menu]')?.contains(document.activeElement)) focusTab(menu); setMenu(null) }
  useEffect(() => { // Escape also works when the focus is not in the menu
    if (menu === null) return
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') setMenu(null) }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [menu])
  const menuKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    const all = [...e.currentTarget.querySelectorAll('button')], at = all.indexOf(document.activeElement as HTMLButtonElement)
    const to = { ArrowDown: at + 1, ArrowUp: at + all.length - 1, Home: 0, End: all.length - 1 }[e.key]
    if (to !== undefined) { e.preventDefault(); all[to % all.length].focus() }
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close() }
  }

  useAutoplay(autoplay, async ({ wait }) => {
    setMenu(null); setOver(null); await wait(500)
    for (const i of [2, 1, 0]) {
      await animate(i + 1, i, { duration: 0.42, ease: [0.5, 0, 0.3, 1], onUpdate: slide })
      await wait(330)
    }
    setOver(null); go(0); await wait(900)
    setPressed(1); await wait(HOLD); setMenu(1); await wait(300); setPressed(null); await wait(1900); setMenu(null); await wait(700)
    go(3); await wait(900)
  })

  const lit = (i: number) => over === i || pressed === i || menu === i
  const open = menu !== null
  return (
    <div className="tab-slide" data-paused={!playing || undefined}>
      <div className="tab-slide-phone">
        <div className="tab-slide-screen" data-dim={open || undefined}>
          <motion.div id="tab-slide-panel" role="tabpanel" aria-label={TABS[shown]} className="tab-slide-page" style={{ x, opacity }} inert={open}><Screen i={shown} /></motion.div>
          {shown === 1 ? <motion.span className="tab-slide-add" style={{ x, opacity }}><Icon name="plus" /></motion.span> : (
            <motion.div className="tab-slide-field" style={{ opacity }}>
              <span><Icon name="plus" /></span><p>Ask anything</p><span><Icon name="mic" /></span>{shown === 2 ? <span data-off><Icon name="up" /></span> : <span data-on><Icon name="wave" /></span>}
            </motion.div>
          )}
        </div>

        {open && <div className="tab-slide-away" onPointerDown={close} />}
        <AnimatePresence>
          {menu !== null && (
            <motion.div key={menu} role="menu" aria-label={`Recent: ${TABS[menu]}`} className="tab-slide-menu" style={{ '--i': menu } as CSSProperties} onKeyDown={menuKeys}
              initial={still ? { opacity: 0 } : { scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              exit={{ ...(still ? {} : { scale: 0.2 }), opacity: 0, transition: still ? { duration: 0.12 } : { scale: { duration: 0.34, ease: [0.5, 0, 0.6, 1] }, opacity: { duration: 0.16, delay: 0.16 } } }}
              transition={still ? { duration: 0.12 } : { scale: GROW, opacity: { duration: 0.14 } }}>
              {RECENT[menu].items.map((it, i) => (
                <button key={it.text} ref={i ? undefined : first} type="button" role="menuitem" tabIndex={-1} onClick={() => { go(menu); close() }}>
                  <Icon name={it.icon} color={it.color} /><span>{it.text}</span>{it.busy && <Spinner />}{it.fresh && <i className="tab-slide-new" />}
                </button>
              ))}
              <button type="button" role="menuitem" tabIndex={-1} onClick={() => { go(menu); close() }}><b className="tab-slide-new-icon"><Icon name="plus" /></b><span>{RECENT[menu].add}</span></button>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bar} role="tablist" aria-label="Sections" className="tab-slide-bar" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} onContextMenu={(e) => e.preventDefault()}>
          {TABS.map((t, i) => (
            <button key={t} type="button" role="tab" aria-label={t} aria-selected={i === active} aria-controls="tab-slide-panel" aria-haspopup="menu" tabIndex={i === active ? 0 : -1}
              data-lit={lit(i) || undefined} data-home={(i === active && over === null) || undefined} onClick={(e) => { if (e.detail === 0) go(i) }}>
              <TabIcon i={i} />
              <span className="tab-slide-label" data-on={over === i || undefined} aria-hidden="true">{t}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
