import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import Flag from './Flag'
import { createGlobe, type Phase } from './globe'
import './globe-card.css'

/**
 * GLOBE THAT FINDS YOU
 * A small private-network card. While it connects, the globe turns to the city you picked, so waiting looks like
 * searching and not like a spinner.
 *
 * HOW IT WORKS
 * 1. Three states: off, searching, on. The text, the button and the globe all read the same state. Nothing waits for
 *    an animation, so you can press again at any moment and everything bends towards the new state.
 * 2. The globe (globe.ts) is about 1700 dots on a ball. Where it looks, its size and its brightness run after their
 *    goals like soft springs. Every city lands on the same spot, a little above the list of dots you can see.
 * 3. Searching adds three things: the globe grows about 7% and moves up, a band of light crosses it, and a ring of
 *    dots runs around it. Connected removes the ring and draws the blue line from home to the city.
 * 4. Words change in two steps: the old one blurs away as a whole in 0.16s, the new one comes in letter by letter
 *    from the left, each letter out of a soft blur.
 * 5. The pill and the city list are one box. Its content goes away at once, the empty box grows, then the rows
 *    come in one after the other. Closing is the same backwards.
 *
 * Read from the original: words about 0.45s, globe turn about 0.9s, connected about 1.1s after the press, list open
 * in about 0.35s, close in about 0.45s.
 * Differs from the original: made-up addresses, my own rough map and flags, "home" is Cape Town (guessed from where
 * the line runs to), and the small light on the line is a guess from a few bright pixels.
 */

const HOME = { lat: -33.9, lon: 18.4 }
const CITIES = [
  { name: 'Lisbon', code: 'pt', ping: 24, ip: '198.51.100.24', lat: 38.7, lon: -9.1 },
  { name: 'Frankfurt', code: 'de', ping: 31, ip: '192.0.2.117', lat: 50.1, lon: 8.7 },
  { name: 'New York', code: 'us', ping: 88, ip: '198.51.100.185', lat: 40.7, lon: -74 },
  { name: 'São Paulo', code: 'br', ping: 164, ip: '203.0.113.64', lat: -23.5, lon: -46.6 },
  { name: 'Tokyo', code: 'jp', ping: 212, ip: '192.0.2.42', lat: 35.7, lon: 139.7 },
] as const
const SIZE = 320, FIND_MS = 1100
const OPEN = { left: 9, top: 74, width: 302, height: 238, borderRadius: 20 }
const letter = { hide: { opacity: 0, filter: 'blur(5px)', y: 2 }, show: { opacity: 1, filter: 'blur(0px)', y: 0, transition: { duration: 0.26, ease: 'easeOut' } } } as const

/** Text that swaps with a soft wipe from left to right. Screen readers get the plain text from the live line. */
function Wipe({ text, still, delay = 0 }: { text: string; still: boolean; delay?: number }) {
  return (
    <span className="globe-card-wipe" aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.span key={text} className="globe-card-line" initial="hide" animate="show" exit={{ opacity: 0, filter: still ? 'blur(0px)' : 'blur(5px)', transition: { duration: still ? 0 : 0.16 } }}
          variants={{ hide: {}, show: { transition: { delayChildren: still ? 0 : delay, staggerChildren: still ? 0 : 0.02 } } }}>
          {[...text].map((c, i) => <motion.span key={i} className="globe-card-letter" variants={still ? { hide: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.12 } } } : letter}>{c}</motion.span>)}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const still = !!useReducedMotion()
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), globe = useRef<ReturnType<typeof createGlobe>>(null)
  const pill = useRef<HTMLButtonElement>(null), list = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<Phase>('off')
  const [at, setAt] = useState(1)
  const [open, setOpen] = useState(false)
  const [pillWidth, setPillWidth] = useState(152)
  const [search, setSearch] = useState(0) // counts searches, so picking again restarts the wait
  const city = CITIES[at], on = phase === 'on'

  useEffect(() => { globe.current = createGlobe(canvas.current!, SIZE, HOME, CITIES[1]) }, [])
  useEffect(() => { globe.current!.run(active, still); return () => globe.current!.run(false, still) }, [active, still])
  useEffect(() => { globe.current!.go(phase, CITIES[at]) }, [phase, at])
  useEffect(() => { if (phase !== 'search') return; const t = setTimeout(() => setPhase('on'), FIND_MS); return () => clearTimeout(t) }, [phase, search])
  useLayoutEffect(() => { setPillWidth(pill.current!.offsetWidth) }, [at, on])
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!root.current!.querySelector('.globe-card-box')!.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  const power = () => { setOpen(false); setPhase((p) => (p === 'off' ? 'search' : 'off')); setSearch((n) => n + 1) }
  const pick = (i: number) => { setOpen(false); if (i !== at && phase !== 'off') { setPhase('search'); setSearch((n) => n + 1) } setAt(i) }
  const openList = (byKey: boolean) => { setOpen(true); if (byKey) requestAnimationFrame(() => (list.current!.children[at] as HTMLElement).focus()) }
  const onListKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); pill.current!.focus(); return }
    if (e.key === 'Tab') { setOpen(false); return }
    const rows = [...list.current!.children] as HTMLElement[], now = rows.indexOf(document.activeElement as HTMLElement), n = rows.length
    const to = { ArrowDown: (now + 1) % n, ArrowUp: (now + n - 1) % n, Home: 0, End: n - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault(); rows[to].focus()
  }
  useAutoplay(autoplay, async ({ wait }) => { setPhase('off'); await wait(700); power(); await wait(3000); setOpen(true); await wait(1000); pick(at === 2 ? 1 : 2); await wait(3200); setPhase('off'); await wait(900) })

  const title = { off: 'Not connected', search: 'Searching...', on: city.name }[phase]
  const line = { off: '203.0.113.130 visible', search: `Routing via ${city.name}`, on: city.ip }[phase]
  return (
    <div ref={root} className="globe-card" data-phase={phase}>
      <canvas ref={canvas} className="globe-card-globe" aria-hidden="true" />
      <p className="globe-card-sr" role="status">{title}. {line}</p>
      <div className="globe-card-title">{on && <Flag code={city.code} />}<Wipe text={title} still={still} delay={0.06} /></div>
      <div className="globe-card-sub"><Wipe text={line} still={still} delay={0.1} /></div>
      <button type="button" className="globe-card-power" aria-label="Connection" aria-pressed={phase !== 'off'} onClick={power}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M10 2.6v6.2M6.2 4.7a7 7 0 1 0 7.6 0" /></svg>
      </button>

      <motion.div className="globe-card-box" data-open={open} initial={false} animate={open ? OPEN : { left: 21, top: 82, width: pillWidth, height: 30, borderRadius: 15 }}
        transition={still ? { duration: 0 } : { type: 'spring', visualDuration: open ? 0.3 : 0.34, bounce: 0.08 }}>
        <button ref={pill} type="button" className="globe-card-pill" aria-haspopup="listbox" aria-expanded={open} aria-label={`${on ? 'Connected' : 'Server'}: ${city.name}, ${city.ping} ms. Change city`} tabIndex={open ? -1 : 0} onClick={(e) => openList(e.detail === 0)}>
          <span className="globe-card-where"><Wipe text={on ? 'Connected' : city.name} still={still} /></span>
          <span className="globe-card-ping">{city.ping}ms</span>
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 3.8l3.5 3.4L9 3.8" /></svg>
        </button>
        <div ref={list} role="listbox" aria-label="City" className="globe-card-list" inert={!open} onKeyDown={onListKey}>
          {CITIES.map((c, i) => (
            <button key={c.name} type="button" role="option" aria-selected={i === at} tabIndex={i === at ? 0 : -1} style={{ '--i': i } as React.CSSProperties} onClick={(e) => { pick(i); if (e.detail === 0) pill.current!.focus() }}>
              <Flag code={c.code} /><span>{c.name}</span><span className="globe-card-ping">{c.ping}ms</span>
              {i === at && <svg className="globe-card-tick" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1.5 7.8l3.6 3.5L12.5 2.8" /></svg>}
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
