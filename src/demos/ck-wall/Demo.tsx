import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { spring, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { AgentPill } from '../ck-start/AgentPill'
import { playDots } from './dots'
import { DOWN, TAKING_TURNS, UP, type Quote } from './quotes'
import './ck-wall.css'

/**
 * WALL OF QUOTES
 * What people say, in two slow columns that drift past each other. On the left a heading and one bigger quote.
 *
 * HOW IT WORKS
 * 1. The first column drifts up at 25px a second, the second one down at 35px a second. The different speeds and directions keep it
 *    from looking like one moving sheet. Each column is there twice, so it can start over without a seam.
 * 2. Point at a column and only that one comes to rest, in about 0.2s, so you can read. It picks up speed again the same way.
 * 3. A card has almost no edge: a hairline, a soft shadow and a white glow from the inside. Under the pointer it turns white (0.2s).
 * 4. The quote on the left changes every 7s (the first time after 5.5s). A slanted soft edge wipes the old one away and brings the next
 *    one in, both a little blurred, turned by one degree and slightly smaller or bigger. 1.5s in all, most of it in the first half second.
 * 5. Between the cards you see a field of twinkling dots, cyan and violet, that fades out at the sides.
 *
 * `dark` gives the dark version of the same section: <Demo dark />. Only the colours at the top of the style sheet change.
 * With less motion: the columns stand still and can be scrolled by hand, and the left quote stays the first one.
 * Differs from the original: people, words and pictures are made up. The curve of the wipe is a fit to measured points, theirs is
 * a spring we could not read exactly.
 */
const SWAP = String(spring({ keyframes: [0, 1], stiffness: 36, damping: 12 }))

const Person = ({ q }: { q: Quote }) => <span className="ck-wall-person"><img src={q.face} alt="" loading="lazy" /><b>{q.name}</b><small>{q.note}</small></span>

/** One endless column. `speed` in pixels a second, below zero goes up. */
function Column({ quotes, speed, active, still }: { quotes: Quote[]; speed: number; active: boolean; still: boolean }) {
  const list = useRef<HTMLDivElement>(null), at = useRef(0), pace = useRef(1), rest = useRef(false)
  useEffect(() => {
    const el = list.current!
    if (still) { el.style.transform = ''; return }
    if (!active) return
    let raf = 0, last = 0
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0, loop = el.scrollHeight / 2
      last = now; pace.current += ((rest.current ? 0 : 1) - pace.current) * (1 - Math.exp(-dt / 0.05))
      if (loop) at.current = (((at.current + speed * pace.current * dt) % loop) - loop) % loop
      el.style.transform = `translate3d(0, ${at.current}px, 0)`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, speed, still])
  const card = (q: Quote, copy: boolean) => <figure key={q.name + copy} aria-hidden={copy || undefined}><blockquote>{q.text}</blockquote><figcaption><Person q={q} /></figcaption></figure>
  return (
    <div className="ck-wall-column" onPointerEnter={(e) => { rest.current = e.pointerType === 'mouse' }} onPointerLeave={() => { rest.current = false }}>
      <div ref={list} className="ck-wall-list">{quotes.map((q) => card(q, false))}{!still && quotes.map((q) => card(q, true))}</div>
    </div>
  )
}

/** The big quote on the left. All of them lie in one place, so the tallest sets the height and nothing jumps. */
function Turns({ active, still }: { active: boolean; still: boolean }) {
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (!active || still) return
    let every = 0
    const first = window.setTimeout(() => { setTurn((t) => t + 1); every = window.setInterval(() => setTurn((t) => t + 1), 7000) }, 5500)
    return () => { clearTimeout(first); clearInterval(every) }
  }, [active, still])
  const n = TAKING_TURNS.length
  return (
    <div className="ck-wall-turns" style={{ '--swap': SWAP } as CSSProperties}>
      {TAKING_TURNS.map((q, i) => {
        const state = i === turn % n ? (turn ? 'in' : 'first') : turn && i === (turn - 1) % n ? 'out' : 'away'
        return <figure key={q.name} data-state={state} aria-hidden={state === 'out' || state === 'away'}><blockquote>{q.text}</blockquote><figcaption><Person q={q} /></figcaption></figure>
      })}
    </div>
  )
}

export default function Demo({ active = true, dark = false }: DemoProps & { dark?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), still = !!useReducedMotion()
  useEffect(() => (active ? playDots(canvas.current!, { colors: ['rgb(58 212 253)', 'rgb(98 72 246)'], opacities: [0.1, 0.1, 0.15, 0.15, 0.2, 0.2, 0.25, 0.3, 0.45, 0.6], still }) : undefined), [active, still])
  return (
    <section className="ck-wall" data-dark={dark}>
      <div className="ck-wall-page">
        <div className="ck-wall-left">
          <h2>Trusted around the world</h2>
          <p>Join the builders and teams who trust Tessera. Free for your first 40,000 monthly returning users and 100 monthly returning teams.</p>
          <AgentPill dark={dark} />
          <div className="ck-wall-line" />
          <svg className="ck-wall-mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M12.500 5C6 7.500 1 13 1 20.500 1 25 3.700 27.500 7.200 27.500c3.400 0 5.900-2.500 5.900-5.800 0-3.200-2.200-5.500-5.200-5.500-.8 0-1.500.1-1.900.3C6.800 12.500 9.800 9 13.800 7.300ZM29.500 5C23 7.500 18 13 18 20.500c0 4.500 2.700 7 6.200 7 3.400 0 5.900-2.500 5.900-5.800 0-3.200-2.200-5.500-5.200-5.500-.8 0-1.500.1-1.900.3.800-4 3.800-7.500 7.800-9.200Z" /></svg>
          <Turns active={active} still={still} />
        </div>
        <div className="ck-wall-right">
          <div className="ck-wall-glow" /><canvas ref={canvas} aria-hidden="true" />
          <div className="ck-wall-columns" tabIndex={still ? 0 : undefined} role="group" aria-label="What people say about Tessera">
            <Column quotes={UP} speed={-25} active={active} still={still} /><Column quotes={DOWN} speed={35} active={active} still={still} />
          </div>
        </div>
      </div>
    </section>
  )
}
