import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import { useReducedMotion } from 'motion/react'
import { House, Mark, Stage, Waves, type SceneProps } from './card'

const PITCH = 239 // one card and the gap under it
const SNAP = 480, FIRST = 380, EVERY = 2900 // ms: one step of the middle column, the first one, from one to the next
const SWEEP_AFTER = 120, SWEEP = 760, FLICKER = 70 // ms: the name starts, runs across, and how often the blocks change
const BAND = 0.4 // width of the strip of signs, as a share of the name
const CHANGE = 0.35 // share of blocks that change on each flicker

// The four quiet columns: left, top, and [name, dim]. The names never show, only their length does.
const SIDES: { left: number; top: number; cards: [string, number][] }[] = [
  { left: -220, top: -38, cards: [['Iris Wood', 1], ['Owen Marsh', 1], ['Clara Benton', 1]] },
  { left: 120, top: -158, cards: [['Eva Lindgren', 0], ['Aaron Keller', 1], ['Tea Marchetti', 1], ['Victor Lang', 0]] },
  { left: 798, top: -158, cards: [['Milan Jansen', 1], ['Paula Winter', 1], ['Hugo Dietz', 1], ['Aurora Fields', 0]] },
  { left: 1137, top: -38, cards: [['Simon Weaver', 1], ['Rosalind Ackerman', 1], ['Jonas Parker', 0]] },
]
// The middle column. Person 0 is on top at the start, -1 to -4 are below, 1 and up arrive from above.
const START = [['Nadia Sorensen', 'Product'], ['Alexander Winterborn', 'Finance'], ['Marcus Holloway', 'Engineering'], ['Josephine Adler', 'Design'], ['Peter Lindqvist', 'Operations']]
const NEXT = [['Dominic Frost', 'Sales'], ['Mara Delaney', 'People'], ['Adrian Cole', 'Legal'], ['Tessa Norden', 'Marketing'], ['Felix Barron', 'Security'], ['Greta Vance', 'Facilities'], ['Otis Hale', 'Engineering'], ['Lena Forsyth', 'Finance']]
const person = (id: number) => (id <= 0 ? START[-id] : NEXT[(id - 1) % NEXT.length])

const SIGNS = '.:-=+*#%@', BLOCKS = '░▒▓'
const any = (set: string) => set[Math.floor(Math.random() * set.length)]

type Mode = 'blocks' | 'sweep' | 'name'
type Writer = (now: number, flick: boolean) => void

/** Draws one name with the strip of signs at `front`: blocks ahead of it, signs inside it, glowing letters behind it. */
function write(spans: HTMLElement[], front: number, flick: boolean) {
  spans.forEach((s, i) => {
    if (s.textContent === ' ') return // gaps stay gaps, so you still read "first name, last name"
    const glyph = s.lastElementChild as HTMLElement, deep = (front - (i + 0.5) / spans.length) / BAND
    const as = deep < 0 ? 'block' : deep < 1 ? 'sign' : deep < 1.4 ? 'glow' : ''
    const changed = s.dataset.as !== as
    if (changed) s.dataset.as = as
    if (as === 'block' && (changed || (flick && Math.random() < CHANGE))) { glyph.textContent = any(BLOCKS); glyph.style.opacity = (0.2 + Math.random() * 0.7).toFixed(2) }
    if (as === 'sign' && (changed || flick)) { glyph.textContent = SIGNS[Math.min(SIGNS.length - 1, Math.floor(deep * SIGNS.length * (0.55 + Math.random() * 0.7)))]; glyph.style.opacity = '1' }
    if (as === 'glow') s.style.setProperty('--g', (1 - (deep - 1) * 2.5).toFixed(2))
  })
}

/** A name, one span per letter. The real letter always keeps its place, so the line can never change its width. */
function Name({ text, mode, writers, onDone }: { text: string; mode: Mode; writers: Set<Writer>; onDone?: () => void }) {
  const p = useRef<HTMLParagraphElement>(null), done = useRef(onDone)
  useEffect(() => { done.current = onDone })
  useLayoutEffect(() => {
    const spans = [...p.current!.children] as HTMLElement[]
    if (mode === 'name') { write(spans, 99, false); return }
    write(spans, -1, false)
    const t0 = performance.now() + SWEEP_AFTER
    const tick: Writer = (now, flick) => {
      if (mode === 'blocks' || now < t0) { if (flick) write(spans, -1, true); return }
      const t = Math.min(1, (now - t0) / SWEEP)
      write(spans, t === 1 ? 99 : t * (1 + BAND), flick)
      if (t === 1) { writers.delete(tick); done.current?.() }
    }
    writers.add(tick)
    return () => { writers.delete(tick) }
  }, [text, mode, writers])
  return <p ref={p} className="ag-cards-name">{[...text].map((c, i) => <span key={i}><b>{c}</b>{c !== ' ' && <i />}</span>)}</p>
}

/** Cards come in from the middle outwards: 55ms later for every card of distance. */
const delay = (x: number, y: number) => ({ '--d': `${Math.round(Math.hypot((x + 150 - 608) / 339, (y + 99.5 - 300) / PITCH) * 55)}ms` }) as CSSProperties

/** `still`: the finished picture, nothing runs. */
function Wall({ still }: { still: boolean }) {
  const [step, setStep] = useState(still ? 1 : 0) // how many times the middle column has moved
  const [landed, setLanded] = useState(still) // is there a lit card in the middle
  const [named, setNamed] = useState(still) // has its name been spelled out
  const [writers] = useState(() => new Set<Writer>())
  const reel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (still) return
    let raf = 0, last = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const flick = now - last >= FLICKER
      if (flick) last = now
      writers.forEach((w) => w(now, flick))
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [still, writers])

  // One step: the column slides down one card. When it has arrived, the list itself moves on by one and the slide is taken back, in the same frame.
  useEffect(() => {
    if (still) return
    let slide: Animation | undefined, timer = 0
    const go = () => {
      if (document.hidden) { timer = window.setTimeout(go, 300); return }
      setLanded(false); setNamed(false)
      slide = reel.current!.animate([{ transform: 'none' }, { transform: `translateY(${PITCH}px)` }], { duration: SNAP, easing: 'cubic-bezier(0.8, 0, 0.15, 1)' })
      slide.onfinish = () => flushSync(() => { setStep((s) => s + 1); setLanded(true) })
    }
    timer = window.setTimeout(go, step ? EVERY - SNAP : FIRST)
    return () => { clearTimeout(timer); slide?.cancel() }
  }, [step, still])

  return (
    <div className={`ag-cards-wall ${still ? 'is-still' : ''} ${landed ? 'is-picked' : ''}`}>
      {SIDES.map((col) => (
        <div key={col.left} className="ag-cards-col" style={{ left: col.left, top: col.top }}>
          {col.cards.map(([name, dim], r) => (
            <div key={name} className={`ag-cards-card is-entering ${dim ? 'is-dim' : ''}`} style={delay(col.left, col.top + r * PITCH)}>
              <Mark /><Waves /><Name text={name} mode="blocks" writers={writers} />
            </div>
          ))}
        </div>
      ))}
      <div ref={reel} className="ag-cards-col is-reel" style={{ left: 458, top: -277 }}>
        <div className="ag-cards-glow" />
        {[0, 1, 2, 3, 4].map((slot) => {
          const id = step - slot, centre = landed && slot === 2, [name, dept] = person(id)
          return (
            <div key={id} className={`ag-cards-card ${id <= 0 ? 'is-entering' : ''} ${centre ? 'is-centre' : ''} ${centre && named ? 'is-named' : ''}`} style={id <= 0 ? delay(458, -277 - id * PITCH) : undefined}>
              <Mark /><Waves />
              <div className="ag-cards-light"><div className="ag-cards-face" /><House /><Mark lit /><Waves lit /></div>
              <p className="ag-cards-dept">{dept}</p>
              <Name text={name} mode={!centre ? 'blocks' : still ? 'name' : 'sweep'} writers={writers} onDone={() => setNamed(true)} />
            </div>
          )
        })}
      </div>
      <svg className="ag-cards-pick" viewBox="0 0 308 207"><rect x="0.5" y="0.5" width="307" height="206" rx="19.5" pathLength={1} /></svg>
    </div>
  )
}

export default function Scene({ active, rest = 'start' }: SceneProps) {
  const still = !!useReducedMotion() || !active
  return <Stage>{(active || rest === 'end') && <Wall key={`${still}`} still={still} />}</Stage>
}
