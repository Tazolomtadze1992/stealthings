import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useSequence } from './useSequence'
import './ag-building.css'

export type SceneProps = { active: boolean; variant?: 0 | 1; rest?: 'start' | 'end' }

const ROWS: [unit: string, name: string][] = [['2A', 'Oscar Lind'], ['4B', 'Hannah Whitfield'], ['3B', 'Amara Okonkwo'], ['3A', 'Julian Marsh'], ['2B', 'Peter Yoon'], ['4A', 'Clara Novak']]
const MOVERS: [unit: string, move: string][] = [['4B', 'Move in Oct 1'], ['3A', 'Move in Oct 8'], ['4A', 'Move in Oct 15']]
const WINDOWS = ['4A', '4B', '3A', '3B', '2A', '2B']
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

// One key: the chip names the date, the light in the letters sets off, the window warms up, the chip says "Key issued".
const FIRST = 1800, EVERY = 4000, PHASES = [0, 200, 500, 1100]
const LEAD = 900 // the light sets off this long before the chip turns, so it is over the chip exactly then
const START = { turn: 0, phase: -1 }, DONE = { turn: 0, phase: 3 }

export default function Scene({ active, rest = 'start' }: SceneProps) {
  const root = useRef<HTMLDivElement>(null)
  const [now, set] = useState(START)
  const [was, setWas] = useState(active)
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  if (was !== active) { setWas(active); if (active) set(START) }
  const { turn, phase } = still || (!active && rest === 'end') ? DONE : now
  const at = turn % MOVERS.length

  // The building, then its windows row by row, then the residents: each fades up and comes into focus.
  useSequence(root, active, rest, 0, (el) => {
    const all = (s: string) => [...el.querySelectorAll(s)], wins = all('.ag-building-win')
    return [all('.ag-building-wall'), wins.slice(0, 2), wins.slice(2, 4), wins.slice(4), ...all('.ag-building-row').map((r) => [r])].flatMap((group, i) => group.map((e) => e.animate([
      { opacity: 0, filter: 'blur(10px)', transform: 'translateY(-5px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' },
    ], { duration: 700, delay: 400 + i * 70, easing: EASE, fill: 'backwards' })))
  })

  useEffect(() => {
    if (still) return
    if (!active) { const t = setTimeout(() => set(START), 320); return () => clearTimeout(t) }
    let timer = 0
    const t0 = performance.now()
    const next = (n: number, p: number) => {
      timer = window.setTimeout(() => { set({ turn: n, phase: p }); if (p < 3) next(n, p + 1); else next(n + 1, 0) }, t0 + FIRST + n * EVERY + PHASES[p] - performance.now())
    }
    next(0, 0)
    return () => clearTimeout(timer)
  }, [active, still])
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)'), on = () => setStill(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])

  const chip = (unit: string) => {
    const i = MOVERS.findIndex(([u]) => u === unit)
    if (i < 0 || i < at) return { state: 'active', text: 'Active' }
    if (i > at) return { state: 'soon', text: MOVERS[i][1] }
    return phase === 3 ? { state: 'issued', text: 'Key issued' } : { state: 'moving', text: MOVERS[i][1] }
  }
  const lit = (unit: string) => { const i = MOVERS.findIndex(([u]) => u === unit); return i >= 0 && (i < at || (i === at && phase >= 2)) }

  return (
    <div className="ag-building-scene" ref={root}>
      <div className="ag-building-stage">
        <div className="ag-building-house">
          <i className="ag-building-wall ag-building-roof" /><i className="ag-building-wall ag-building-post" /><i className="ag-building-wall ag-building-post" />
          {WINDOWS.map((unit, i) => <Window key={unit} lit={lit(unit)} move={active && !still} col={i % 2} row={i >> 1} />)}
        </div>
        <ol className="ag-building-list">
          {ROWS.map(([unit, name]) => <Row key={unit} unit={unit} name={name} {...chip(unit)} move={active && !still} glow={active && phase >= 1 && MOVERS[at][0] === unit} />)}
        </ol>
      </div>
    </div>
  )
}

const mix = (k: number) => `rgb(${[58, 58, 64].map((v, i) => Math.round(v + ([184, 185, 193][i] - v) * k)).join(' ')})`
const halo = (a: number) => `0 0 16px rgb(184 185 193 / ${a})`

/** Coming on: most of the way up, a dip, then full, like a lamp warming up. Going out: one slow fade. */
function Window({ lit, move, col, row }: { lit: boolean; move: boolean; col: number; row: number }) {
  const ref = useRef<HTMLDivElement>(null), was = useRef(lit)
  useLayoutEffect(() => {
    if (was.current === lit) return
    was.current = lit
    if (!move) return
    const run = [...ref.current!.children].map((pane) => pane.animate(lit
      ? [{ backgroundColor: mix(0), boxShadow: halo(0) }, { backgroundColor: mix(0.6), offset: 0.3 }, { backgroundColor: mix(0.45), offset: 0.42 }, { backgroundColor: mix(1), boxShadow: halo(0.18) }]
      : [{ backgroundColor: mix(1), boxShadow: halo(0.18) }, { backgroundColor: mix(0), boxShadow: halo(0) }], { duration: lit ? 1100 : 800, easing: 'ease-in-out' }))
    return () => run.forEach((a) => a.cancel())
  }, [lit, move])
  return <div ref={ref} className="ag-building-win" data-lit={lit || undefined} style={{ left: 315 + col * 166, top: 64 + row * 158 }}><i /><i /></div>
}

function Row({ unit, name, state, text, move, glow }: { unit: string; name: string; state: string; text: string; move: boolean; glow: boolean }) {
  const row = useRef<HTMLLIElement>(null), chip = useRef<HTMLSpanElement>(null)
  const was = useRef<{ text: string; width: number }>(null)

  // New words: the chip stretches or shrinks to them while they come into focus.
  useLayoutEffect(() => {
    const el = chip.current!, width = el.offsetWidth, old = was.current
    was.current = { text, width }
    if (!old || old.text === text || !move) return
    const how = { duration: 300, easing: EASE }
    el.animate([{ width: `${old.width}px` }, { width: `${width}px` }], how)
    el.firstElementChild!.animate([{ opacity: 0, filter: 'blur(2px)' }, { opacity: 1, filter: 'blur(0px)' }], how)
  }, [text, move])

  // A white light travels left to right at one speed: through the letters, over the gap unseen, then across the chip.
  useEffect(() => {
    if (!glow) return
    const q = (s: string) => row.current!.querySelector<HTMLElement>(s)!
    const nameBox = q('.ag-building-name'), lamp = q('.ag-building-lamp'), copy = lamp.firstElementChild as HTMLElement, c = chip.current!, sheen = q('.ag-building-sheen')
    const V = 0.35, lampW = lamp.offsetWidth, nameW = copy.offsetWidth, sheenW = sheen.offsetWidth, chipW = c.offsetWidth
    const chipHalf = (chipW + sheenW) / 2 / V, chipStart = LEAD - chipHalf
    const nameEnd = chipStart - (c.offsetLeft - nameBox.offsetLeft - nameW) / V
    const nameStart = Math.max(0, nameEnd - (nameW + lampW) / V)
    const go = (el: Element, from: number, to: number, delay: number, duration: number) => el.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], { duration, delay })
    const fade = (el: Element, delay: number, duration: number) => el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration, delay })
    const run = [
      // The lamp moves over the name and the bright copy inside moves back by as much, so the letters stay in place.
      go(lamp, -lampW, nameW, nameStart, nameEnd - nameStart), go(copy, lampW, -nameW, nameStart, nameEnd - nameStart), fade(lamp, nameStart, nameEnd - nameStart),
      go(sheen, -sheenW, chipW, chipStart, chipHalf * 2), fade(sheen, chipStart, chipHalf * 2),
    ]
    return () => run.forEach((a) => a.cancel())
  }, [glow])

  return (
    <li className="ag-building-row" ref={row}>
      <span className="ag-building-unit">{unit}</span>
      <span className="ag-building-name">{name}<span className="ag-building-lamp"><span>{name}</span></span></span>
      <span className="ag-building-chip" data-state={state} ref={chip}><span>{text}</span><i className="ag-building-sheen" /></span>
    </li>
  )
}
