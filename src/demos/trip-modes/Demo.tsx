import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, type Variants } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { ICONS } from './icons'
import './trip-modes.css'

/**
 * TRIP MODES
 * One card, four ways to get to work. The card never changes size, only the answers in it change where they stand.
 *
 * HOW IT WORKS
 * 1. Every digit sits in its own slot of a fixed width. A digit that changed leaves upwards with a little blur while
 *    the new one comes from below. If the trip got shorter it runs the other way: new digits come from above.
 *    Digits that stay the same do not move at all, so 9:01 to 9:29 only touches the last two.
 * 2. Changed digits start 35ms apart, from left to right. That is why it reads as rolling and not as blinking.
 * 3. The route is one blue line over a row of small dots. The line has two ends and each one moves by itself:
 *    0 to 1 is all solid, 0.27 to 0.68 is dots, solid, dots. For walking both ends run into the destination, so only
 *    dots are left and they turn blue. Coming back from walking, the line starts at the origin and grows to the end.
 * 4. The small words do not move. The old ones blur away in about 100ms, the new ones come into focus.
 * 5. When the line has settled the destination dot swells once, about 230ms after the click. That closes the change.
 * 6. Each icon has one small move of its own: the car nudges forward, the train shakes, the man takes two steps and
 *    stands still, the bike lifts its front wheel.
 *
 * Arrival is worked out (8:40 plus the minutes), and so is the "Fastest" tag, so you can change the numbers freely.
 * Timings read from the video: pill about 250ms, line about 350ms, a digit about 200ms, dot pulse 230 to 450ms.
 * Reduced motion: the pill, line and digits swap at once, the words fade briefly.
 * Differs from the original: my own street names and icons. The icon moves are partly a guess, the frames show only
 * that the walking man ends with his legs together. The light big number uses the system font, because Inter is
 * loaded here without its light weight.
 */

type Id = keyof typeof ICONS
// `line` is where the solid part starts and ends, from 0 (origin) to 1 (destination).
const MODES: { id: Id; name: string; min: number; way: string; note: string; line: [number, number] }[] = [
  { id: 'drive', name: 'Drive', min: 16, way: 'via Harbor St · 2.6 mi', note: 'Usual traffic', line: [0, 1] },
  { id: 'transit', name: 'Transit', min: 21, way: 'Line 4 · 12th St to Riverside', note: 'Next in 3 min', line: [0.27, 0.68] },
  { id: 'walk', name: 'Walk', min: 49, way: 'via Marina St · 2.4 mi', note: 'Mostly flat', line: [1, 1] },
  { id: 'bike', name: 'Bike', min: 15, way: 'via Marina St · 2.5 mi', note: 'Bike lane most of the way', line: [0, 1] },
]
const LEAVE = 8 * 60 + 40
const FASTEST = Math.min(...MODES.map((m) => m.min))
const clock = (min: number) => { const t = LEAVE + min; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
const OUT = [0.22, 0.7, 0.3, 1] as const

type Roll = { dir: number; still: boolean; wait: number; blur: number }
const digit: Variants = {
  from: ({ dir, still, blur }: Roll) => (still ? { opacity: 0 } : { y: `${dir * 55}%`, opacity: 0, filter: `blur(${blur}px)` }),
  rest: ({ still, wait }: Roll) => ({ y: '0%', opacity: 1, filter: 'blur(0px)', transition: still ? { duration: 0 } : { duration: 0.22, delay: wait, ease: OUT } }),
  gone: ({ dir, still, wait, blur }: Roll) => (still ? { opacity: 0, transition: { duration: 0 } } : { y: `${dir * -45}%`, opacity: 0, filter: `blur(${blur}px)`, transition: { duration: 0.2, delay: wait, ease: OUT } }),
}

/** Text whose digits roll one by one. Only the ones that changed. */
function Rolling({ text, was, dir, still, blur }: { text: string; was: string; dir: number; still: boolean; blur: number }) {
  return [...text].map((c, i) => {
    const before = [...text.slice(0, i)].filter((x, j) => x !== was[j]).length
    const roll: Roll = { dir, still, blur, wait: before * 0.035 }
    return (
      <span key={i} className="trip-modes-slot">
        <span className="trip-modes-hold">{c}</span>
        <AnimatePresence initial={false} custom={roll}>
          <motion.span key={c} custom={roll} variants={digit} initial="from" animate="rest" exit="gone">{c}</motion.span>
        </AnimatePresence>
      </span>
    )
  })
}

/** Words that lose focus and come back as other words. */
function Swap({ text, still, className }: { text: string; still: boolean; className: string }) {
  const soft = still ? {} : { filter: 'blur(4px)' }
  return (
    <span className={className}>
      <AnimatePresence initial={false}>
        <motion.span key={text} initial={{ opacity: 0, ...soft }} animate={{ opacity: 1, filter: 'blur(0px)', transition: { duration: 0.2, delay: still ? 0 : 0.05, ease: 'easeOut' } }}
          exit={{ opacity: 0, ...soft, transition: { duration: still ? 0.05 : 0.11, ease: 'easeOut' } }}>{text}</motion.span>
      </AnimatePresence>
    </span>
  )
}

export default function Demo({ autoplay = false }: DemoProps) {
  const still = !!useReducedMotion()
  const tabs = useRef<HTMLDivElement>(null)
  const [{ at, from }, set] = useState({ at: 0, from: 0 })
  const now = MODES[at], old = MODES[from]
  const select = (to: number) => set((s) => (s.at === to ? s : { at: to, from: s.at }))

  // The two ends of the solid line.
  const a = useMotionValue(0), b = useMotionValue(1)
  useEffect(() => {
    const [toA, toB] = MODES[at].line
    if (still) { a.set(toA); b.set(toB); return }
    if (b.get() - a.get() < 0.002 && toB > toA) { a.set(0); b.set(0) } // nothing solid left: start again at the origin
    const how = { duration: 0.35, ease: [0.25, 0.6, 0.35, 1] } as const
    const moves = [animate(a, toA, how), animate(b, toB, how)]
    return () => moves.forEach((m) => m.stop())
  }, [at, still, a, b])

  useAutoplay(autoplay, async ({ wait }) => { for (const i of [1, 2, 3, 0]) { await wait(1300); select(i) } })

  const onKeyDown = (e: KeyboardEvent) => {
    const n = MODES.length
    const to = { ArrowRight: (at + 1) % n, ArrowDown: (at + 1) % n, ArrowLeft: (at + n - 1) % n, ArrowUp: (at + n - 1) % n, Home: 0, End: n - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    select(to)
    ;(tabs.current!.children[to + 1] as HTMLElement).focus({ preventScroll: true })
  }

  const dir = now.min >= old.min ? 1 : -1
  const ends = useMemo(() => ({ '--a': a, '--b': b }) as unknown as CSSProperties, [a, b])
  return (
    <div className="trip-modes">
      <section className="trip-modes-card" aria-label="Trip to work">
        <header><b>Work</b><span>Leave now</span><small>120 Station St</small></header>

        <div ref={tabs} className="trip-modes-tabs" role="radiogroup" aria-label="Way to travel" onKeyDown={onKeyDown}>
          <span className="trip-modes-pill" style={{ '--at': at } as CSSProperties} aria-hidden="true" />
          {MODES.map((m, i) => (
            <button key={m.id} type="button" role="radio" aria-checked={i === at} tabIndex={i === at ? 0 : -1} onClick={() => select(i)}>{ICONS[m.id]}{m.name}</button>
          ))}
        </div>

        <div className="trip-modes-answer" aria-hidden="true">
          <span className="trip-modes-min"><Rolling text={String(now.min)} was={String(old.min)} dir={dir} still={still} blur={5} /></span>
          <span className="trip-modes-unit">min</span>
          <AnimatePresence initial={false}>
            {now.min === FASTEST && (
              <motion.span key="tag" className="trip-modes-tag" initial={{ opacity: 0, scale: 0.9, filter: 'blur(3px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', transition: { duration: still ? 0 : 0.22, delay: still ? 0 : 0.12, ease: OUT } }}
                exit={{ opacity: 0, scale: 0.95, filter: 'blur(3px)', transition: { duration: still ? 0 : 0.1 } }}>Fastest</motion.span>
            )}
          </AnimatePresence>
          <span className="trip-modes-arrive">Arrive<b><Rolling text={clock(now.min)} was={clock(old.min)} dir={dir} still={still} blur={2} /> AM</b></span>
        </div>

        <motion.div className="trip-modes-route" data-mode={now.id} style={ends} aria-hidden="true">
          <i className="trip-modes-origin" /><span className="trip-modes-dots" /><span className="trip-modes-gap" /><span className="trip-modes-solid" />
          <i key={`${from}-${at}`} className={`trip-modes-dest ${from === at ? '' : 'is-pulse'}`} />
        </motion.div>

        <footer aria-hidden="true"><Swap className="trip-modes-way" text={now.way} still={still} /><Swap className="trip-modes-note" text={now.note} still={still} /></footer>
        <p className="trip-modes-live" role="status">{`${now.name}: ${now.min} minutes${now.min === FASTEST ? ', fastest' : ''}, arrive ${clock(now.min)} AM, ${now.way}, ${now.note}`}</p>
      </section>
    </div>
  )
}
