import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion } from 'motion/react'
import { ENTRY, line, money, price } from './data'
import { Info, Sheet } from './parts'

export type Lines = { tp: number | null; sl: number | null }
const START: Lines = { tp: ENTRY * 1.011, sl: ENTRY * 0.996 }
const TOP = 48, MID = 194, FLOOR = 330, ROOM = 20 // px in the chart box, and pixels per dollar when nothing is far away
const RANGES: [string, number][] = [['LIVE', 0.2], ['1D', 1], ['1W', 7], ['1M', 30], ['All', 300]]
const minus = (s: string) => s.replace('-', '−')

/**
 * The entry price never moves. The green and the red line do: 1:1 under the finger, until the green one reaches the
 * top. From there the line waits and the scale shrinks instead, so the chart flattens to make room.
 */
export function AutoClose({ saved, size, now, onClose, onSave }: { saved: Lines | null; size: number; now: number; onClose: () => void; onSave: (l: Lines) => void }) {
  const still = useReducedMotion()
  const [lines, setLines] = useState<Lines>(saved ?? START)
  const [range, setRange] = useState(1)
  const [percent, setPercent] = useState(true)
  const [held, setHeld] = useState<keyof Lines | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const grab = useRef({ y: 0, at: 0, per: ROOM })

  // Pixels per dollar that keep both lines and the price line inside the box.
  const pts = line(RANGES[range][1]), peak = Math.max(...pts.map((p) => p[1])), low = Math.min(...pts.map((p) => p[1]))
  const target = Math.min(ROOM, (MID - TOP) / Math.max(0.1, (lines.tp ?? 0) - ENTRY), (FLOOR - MID) / Math.max(0.1, ENTRY - (lines.sl ?? ENTRY)), (MID - TOP) / Math.max(0.1, peak - ENTRY), (FLOOR - MID + 20) / Math.max(0.1, ENTRY - low))
  const [first] = useState(target)
  const per = useMotionValue(first)
  useEffect(() => {
    if (still) { per.set(target); return }
    const a = animate(per, target, { type: 'spring', stiffness: 170, damping: 26 })
    return () => a.stop()
  }, [target, per, still])

  const draw = () => {
    const el = box.current
    if (!el) return
    const k = per.get(), w = el.clientWidth, days = RANGES[range][1]
    const y = (p: number) => MID - (p - ENTRY) * k
    el.querySelector(':scope > svg path')!.setAttribute('d', `M${pts.map(([d, p], i) => `${((1 - d / days) * 0.775 * w).toFixed(1)} ${y(i === pts.length - 1 ? now : p).toFixed(1)}`).join('L')}`)
    el.style.setProperty('--tp', `${Math.max(TOP, y(lines.tp ?? ENTRY))}px`)
    el.style.setProperty('--sl', `${Math.min(FLOOR, y(lines.sl ?? ENTRY))}px`)
  }
  useMotionValueEvent(per, 'change', draw)
  useLayoutEffect(draw)

  const put = (k: keyof Lines, v: number) => setLines((l) => ({ ...l, [k]: k === 'tp' ? Math.min(ENTRY * 2, Math.max(ENTRY * 1.002, v)) : Math.max(ENTRY * 0.7, Math.min(ENTRY * 0.998, v)) }))
  const handle = (k: 'tp' | 'sl', name: string) => {
    const v = lines[k]
    if (v === null) return null
    return (
      <div className="limit-sheet-stop" data-kind={k} data-held={held === k || undefined}
        onPointerDown={(e: PointerEvent) => { if ((e.target as Element).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); setHeld(k); grab.current = { y: e.clientY, at: v, per: per.get() } }}
        onPointerMove={(e) => { if (held === k) put(k, grab.current.at - (e.clientY - grab.current.y) / grab.current.per) }}
        onPointerUp={() => setHeld(null)} onPointerCancel={() => setHeld(null)}>
        <span className="limit-sheet-stop-name">
          <span role="slider" tabIndex={0} aria-label={`${name} price`} aria-orientation="vertical" aria-valuemin={Math.round(ENTRY * (k === 'tp' ? 1 : 0.7))} aria-valuemax={Math.round(ENTRY * (k === 'tp' ? 2 : 1))} aria-valuenow={+v.toFixed(2)} aria-valuetext={price(v)}
            onKeyDown={(e: KeyboardEvent) => { const by = { ArrowUp: 0.25, ArrowRight: 0.25, ArrowDown: -0.25, ArrowLeft: -0.25, PageUp: 2, PageDown: -2 }[e.key]; if (by) { e.preventDefault(); put(k, v + by) } }}>
            <svg viewBox="0 0 6 10" aria-hidden="true">{[1, 5, 9].map((y) => <path key={y} d={`M1 ${y}h.1M5 ${y}h.1`} />)}</svg>{name}
          </span>
          <button type="button" aria-label={`Remove ${name}`} onClick={() => setLines((l) => ({ ...l, [k]: null }))}>×</button>
        </span>
        <b>{price(v)}</b>
      </div>
    )
  }
  const gain = lines.tp === null ? null : (lines.tp - ENTRY) * size, loss = lines.sl === null ? null : (lines.sl - ENTRY) * size
  const row = (k: 'tp' | 'sl', name: string, cash: number | null) => {
    const v = lines[k], share = v === null ? 0 : (v / ENTRY - 1) * 100
    return (
      <div><span>{name} <Info /></span>
        {v === null ? <button type="button" onClick={() => setLines((l) => ({ ...l, [k]: START[k] }))}>Add</button>
          : <b>{minus(percent ? `${share > 0 ? '+' : ''}${share.toFixed(1)}%` : `${share > 0 ? '+' : ''}${money(cash!)}`)}</b>}
      </div>
    )
  }
  return (
    <Sheet name="Auto Close" className="limit-sheet-card-tall" onClose={onClose}>
      <h3>Auto Close <Info /></h3>
      <p className="limit-sheet-sub">Close position when it hits your price target</p>
      <div className="limit-sheet-stats limit-sheet-stats-big">
        <div data-up><b>{gain === null ? '–' : `+${money(gain)}`}</b><span>Potential profit</span></div>
        <div data-down><b>{loss === null ? '–' : money(loss)}</b><span>Potential loss</span></div>
      </div>
      <div ref={box} className="limit-sheet-plot">
        {lines.tp !== null && <i className="limit-sheet-zone" data-kind="tp" />}
        {lines.sl !== null && <i className="limit-sheet-zone" data-kind="sl" />}
        <motion.svg key={range} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} width="100%" height="100%" aria-hidden="true"><path /></motion.svg>
        <div className="limit-sheet-level" data-kind="now" style={{ transform: `translateY(${MID}px)` } as CSSProperties} aria-hidden="true"><em>Entry</em><u /><s /><b>{price(now)}</b><u /></div>
        {handle('tp', 'Take Profit')}{handle('sl', 'Stop Loss')}
        <div className="limit-sheet-dates" aria-hidden="true">{['18:00', 'Nov 20', '06:00'].map((d) => <span key={d}>{d}</span>)}</div>
      </div>
      <div className="limit-sheet-ranges" role="group" aria-label="Range">
        {RANGES.map(([n], i) => <button key={n} type="button" aria-pressed={i === range} onClick={() => setRange(i)}>{n === 'All' ? <svg viewBox="0 0 12 12" role="img" aria-label="All"><path d="M3 1v10M6 3v6M9 1v10M1.500 4h3M7.500 8h3" /></svg> : i === 0 ? `• ${n}` : n}</button>)}
      </div>
      <div className="limit-sheet-table">
        {row('tp', 'Take Profit', gain)}{row('sl', 'Stop Loss', loss)}
        <button type="button" className="limit-sheet-unit" role="switch" aria-checked={!percent} aria-label="Show dollars" onClick={() => setPercent((p) => !p)}><i data-on={percent || undefined}>%</i><i data-on={!percent || undefined}>$</i></button>
      </div>
      <div className="limit-sheet-pair">
        <button type="button" className="limit-sheet-reset" onClick={() => setLines(START)}>Reset</button>
        <button type="button" className="limit-sheet-save" data-ready onClick={() => onSave(lines)}>Save</button>
      </div>
    </Sheet>
  )
}
