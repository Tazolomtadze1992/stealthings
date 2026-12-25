import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { LogoArt } from './art'
import { LOGOS } from './logos'
import './ag-logos.css'

/**
 * LOGOS THAT TAKE TURNS
 * A short sentence and ten logos in boxes. Every few seconds a couple of them change places with logos that were waiting.
 *
 * HOW IT WORKS
 * 1. A change is one slide: the old logo leaves upwards while the new one follows it from below, both by 56px. A soft
 *    mask over the box lets you see only the middle, so nothing ever crosses the lines.
 * 2. The boxes do not change in reading order. They go in a zigzag over the two rows (top left, below and one to the
 *    right, top again), and the next round uses the zigzag's mirror. So your eye cannot guess the next one.
 * 3. No logo is ever on the board twice, also not while it is leaving. A round changes only as many boxes as there are
 *    logos to spare: twelve logos for ten boxes means two at a time. The next round goes on where this one stopped.
 *
 * TIMINGS (from the site's own script): a round every 3.6s, 0.1s between two boxes, 1s for a change with a curve that
 * leaves slowly, rushes through the middle and settles for long. Logos are solid 16px around the middle, gone at 40px.
 * Four columns below 1280px, two by two below 768px. Reduced motion: a 0.3s fade.
 * Differs from the original: all twelve companies, their logos and the words are made up.
 */

const EVERY = 3600, STAGGER = 100
const ORDERS: Record<number, number[][]> = { 5: [[0, 6, 2, 8, 4], [5, 1, 7, 3, 9]], 4: [[0, 5, 2, 7], [4, 1, 6, 3]], 2: [[0, 3], [1, 2]] }
type Box = { now: string; old?: string }
const START: Box[] = LOGOS.slice(0, 10).map((l) => ({ now: l.key }))

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const root = useRef<HTMLElement>(null)
  const [boxes, setBoxes] = useState(START)
  const [cols, setCols] = useState(5)
  const turn = useRef({ round: 0, from: {} as Record<string, number> })
  const timers = useRef(new Set<number>())

  useLayoutEffect(() => {
    const el = root.current!, read = () => { const w = el.clientWidth; setCols(w < 768 ? 2 : w < 1280 ? 4 : 5) }, watch = new ResizeObserver(read)
    read(); watch.observe(el)
    const all = timers.current
    return () => { watch.disconnect(); all.forEach(clearTimeout) }
  }, [])

  const spare = (list: Box[]) => { const on = list.slice(0, cols * 2).flatMap((b) => [b.now, b.old]); return LOGOS.filter((l) => !on.includes(l.key)) }
  const swap = (i: number) => setBoxes((list) => {
    const free = spare(list)
    if (list[i].old || !free.length) return list // still changing, or nobody is waiting
    return list.map((b, n) => (n === i ? { now: free[Math.floor(Math.random() * free.length)].key, old: b.now } : b))
  })
  const settle = (i: number) => setBoxes((list) => list.map((b, n) => (n === i ? { now: b.now } : b)))
  const round = () => {
    const t = turn.current, which = t.round++ % 2, order = ORDERS[cols][which], key = `${cols}:${which}`
    const count = Math.min(order.length, LOGOS.length - cols * 2), at = t.from[key] ?? 0
    t.from[key] = (at + count) % order.length
    for (let k = 0; k < count; k++) {
      const id = window.setTimeout(() => { timers.current.delete(id); swap(order[(at + k) % order.length]) }, k * STAGGER)
      timers.current.add(id)
    }
  }
  const latest = useRef(round)
  useEffect(() => { latest.current = round })

  useEffect(() => {
    if (!active || autoplay) return
    const t = setInterval(() => { if (!document.hidden) latest.current() }, EVERY)
    return () => clearInterval(t)
  }, [active, autoplay])
  useAutoplay(autoplay, async ({ wait }) => { await wait(350); latest.current(); await wait(EVERY - 1500) })

  // A wider page brings back boxes that sat out. If someone took their logo meanwhile, they get a free one at once.
  const [seenCols, setSeenCols] = useState(cols)
  if (seenCols !== cols) {
    setSeenCols(cols)
    const used = new Set<string>()
    setBoxes(boxes.map((b, i) => {
      const now = i < cols * 2 && used.has(b.now) ? LOGOS.find((l) => !used.has(l.key) && !boxes.some((o) => o.now === l.key))?.key ?? b.now : b.now
      used.add(now)
      return { now }
    }))
  }

  return (
    <section ref={root} className="ag-logos" aria-labelledby="ag-logos-title">
      <div className="ag-logos-in">
        <div className="ag-logos-side">
          <p id="ag-logos-title"><strong>Dozens of systems and <br />readers</strong> work with us today.</p>
          <a href="#integrations" onClick={(e) => e.preventDefault()}>View our integrations
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><g><path pathLength="1" d="M8 8.5H2.5" /><path d="m6.5 11.5 3-3-3-3" /></g></svg>
          </a>
        </div>
        <ul className="ag-logos-grid" aria-label="Integrations">
          {boxes.map((b, i) => (
            <li key={i} aria-label={b.now}>
              <span className="ag-logos-slot">
                {b.old && <span key={b.old} className="ag-logos-old"><LogoArt name={b.old} /></span>}
                <span key={b.now} className={b.old ? 'ag-logos-new' : ''} onAnimationEnd={() => settle(i)}><LogoArt name={b.now} /></span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <i className="ag-logos-turn" /><i className="ag-logos-turn" />
    </section>
  )
}
