import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './range-chart.css'

/**
 * RANGE CHART
 * Two lines over thirty days. Point to read one day, press and drag to read the change between two days.
 *
 * HOW IT WORKS
 * 1. The pointer picks a whole day, so the numbers never flicker. The line, the dots and the date pill follow with a
 *    spring and catch up in about 200ms. The dots are placed on the curve at the spot where the line is right now, so
 *    they slide along the curve and never cut a corner.
 * 2. The day in the pill is a strip with all thirty numbers behind a small window. Moving the strip rolls the number.
 * 3. Both curves are drawn twice: a dim copy below and a bright copy on top that is cut. While you point, the bright
 *    copy ends at your line. While you drag, only the part inside the band is bright.
 * 4. Dragging compares the violet value of the first and last day. The sign decides the colour, so going back over the
 *    start turns the whole band from red to green.
 * 5. Letting go leaves the band for 1.2s, long enough to read the number. A click or Escape takes it away at once.
 * 6. The box with the numbers keeps to the right of the line and changes side near the edge. It fades out and in
 *    for that, because flying across the line would hide the point you are reading.
 *
 * Read from the video: the lines draw in about 900ms, the marks on top come after. The band goes away in about 200ms.
 * Keyboard: left and right arrows move, Shift with them selects, Home and End jump, Escape clears.
 * Reduced motion: no drawing, no gliding and no rolling, everything is at its place at once.
 * Differs from the original: the yellow pointer named Alex belongs to the video and is left out. The photo behind the
 * panel is a plain gradient. The curves are two waves that pass
 * through the numbers readable in the video (January 8, 18 and 25).
 */

const DAYS = 30, HEIGHT = 350, TOP = 100, FLOOR = 294, PER_PX = 74
const revenue = (d: number) => 8166.2 + 3899.9 * Math.cos(((d - 7.7913) / 15.8025) * Math.PI)
const costs = (d: number) => 5176.9 + 2043.6 * Math.cos(((d + 0.4869) / 12.9923) * Math.PI)
const EVENTS: Record<number, string> = { 5: 'New campaign', 24: 'Pricing change' }
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const TIP = 148
const yOf = (value: number) => FLOOR - value / PER_PX
const num = (n: number) => Math.round(n).toLocaleString('en-US')
const GLIDE = { type: 'spring', stiffness: 520, damping: 42, mass: 0.9 } as const

type Range = { a: number; b: number }

export default function Demo({ autoplay }: DemoProps) {
  const still = !!useReducedMotion()
  const id = useId()
  const plot = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(686)
  const [at, setAt] = useState(-1)
  const [last, setLast] = useState(0) // the day that stays readable while the box fades out
  if (at >= 0 && at !== last) setLast(at)
  const [range, setRange] = useState<Range | null>(null)
  const [run, setRun] = useState(0) // counts up to draw the lines again
  const press = useRef<number | null>(null)
  const timer = useRef(0)

  const side = width < 560 ? 20 : 72
  const step = (width - side * 2) / (DAYS - 1)
  const xOf = (d: number) => side + d * step
  const mode = range ? 'range' : at >= 0 ? 'point' : 'rest'

  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(e.contentRect.width || 686))
    watch.observe(plot.current!)
    return () => { watch.disconnect(); clearTimeout(timer.current) }
  }, [])

  // Springs. All of them are measured in days, so a new width needs no new animation.
  const drawn = useMotionValue(still ? 1 : 0)
  const spot = useMotionValue(0), rolled = useMotionValue(0)
  const from = useMotionValue(0), to = useMotionValue(DAYS - 1) // the bright part
  const shown = useRef({ mode: 'rest', at: 0 })

  useEffect(() => {
    if (still) { drawn.set(1); return }
    drawn.set(0)
    const a = animate(drawn, 1, { duration: 0.9, ease: [0.45, 0.05, 0.25, 1] })
    return () => a.stop()
  }, [run, still, drawn])

  useEffect(() => {
    const was = shown.current, go = still ? { duration: 0 } : GLIDE
    const ends = mode === 'range' ? [Math.min(range!.a, range!.b), Math.max(range!.a, range!.b)] : mode === 'point' ? [0, at] : [0, DAYS - 1]
    // The first frame of a new mode starts at the right place, later ones glide.
    if (mode === 'point' && was.mode !== 'point') { spot.jump(at); from.jump(0); to.jump(at) }
    if (mode === 'range' && was.mode !== 'range') { from.jump(ends[0]); to.jump(ends[0]) }
    const all = [animate(from, ends[0], go), animate(to, ends[1], go)]
    if (mode === 'point') all.push(animate(spot, at, go), animate(rolled, at, go))
    shown.current = { mode, at }
    return () => all.forEach((a) => a.stop())
  }, [mode, at, range, still, spot, rolled, from, to])

  const spotX = useTransform(spot, (d) => xOf(d)), spotLeft = useTransform(spot, (d) => `${(xOf(d) / width) * 100}%`)
  const brightX = useTransform(from, (d) => (d <= 0 ? 0 : xOf(d)))
  const brightW = useTransform([from, to], ([a, b]: number[]) => Math.max(0, (b >= DAYS - 1 ? width : xOf(b)) - (a <= 0 ? 0 : xOf(a))))
  const bandX = useTransform(from, (d) => xOf(d)), bandEnd = useTransform(to, (d) => xOf(d)), bandW = useTransform([from, to], ([a, b]: number[]) => Math.max(0, (b - a) * step))
  const tagLeft = useTransform([from, to], ([a, b]: number[]) => `${(xOf((a + b) / 2) / width) * 100}%`)
  const revY = useTransform(spot, (d) => yOf(revenue(d))), costY = useTransform(spot, (d) => yOf(costs(d)))
  const strip = useTransform(rolled, (d) => `${-d * 18}px`)
  const ink = useTransform(drawn, (n) => n * width)
  const [ready, setReady] = useState(still)
  useMotionValueEvent(drawn, 'change', (n) => setReady(n > 0.98))

  const curve = (f: (d: number) => number) => 'M' + Array.from({ length: 117 }, (_, i) => { const d = i / 4; return `${xOf(d).toFixed(1)} ${yOf(f(d)).toFixed(2)}` }).join('L')
  const lines = [{ name: 'revenue', d: curve(revenue) }, { name: 'costs', d: curve(costs) }]

  const dayUnder = (e: PointerEvent) => Math.max(0, Math.min(DAYS - 1, Math.round((e.clientX - plot.current!.getBoundingClientRect().left - side) / step)))
  const clear = () => { clearTimeout(timer.current); setRange(null) }
  const hold = () => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setRange(null), 1200) }
  const down = (e: PointerEvent) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    clear(); press.current = dayUnder(e); setAt(press.current)
  }
  const move = (e: PointerEvent) => {
    const d = dayUnder(e)
    setAt(d)
    if (press.current !== null) setRange((r) => (r || d !== press.current ? { a: press.current!, b: d } : r))
  }
  const up = () => { if (press.current !== null && range) hold(); press.current = null }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { clear(); return }
    const now = at < 0 ? 0 : at
    const next = { ArrowRight: at < 0 ? 0 : at + 1, ArrowLeft: at < 0 ? DAYS - 1 : at - 1, Home: 0, End: DAYS - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    clearTimeout(timer.current)
    const d = Math.max(0, Math.min(DAYS - 1, next))
    setAt(d)
    setRange((r) => (e.shiftKey ? { a: r ? r.a : now, b: d } : null))
  }

  useAutoplay(autoplay, async ({ wait }) => {
    setRange(null); setAt(-1); setRun((n) => n + 1); await wait(1400)
    for (const d of [24, 23, 22, 20, 17, 14, 11, 9, 7]) { setAt(d); await wait(d === 24 ? 700 : 110) }
    await wait(500)
    for (let d = 8; d <= 17; d++) { setRange({ a: 7, b: d }); setAt(d); await wait(90) }
    await wait(1400); setRange(null); await wait(1000); setAt(-1); await wait(800)
  })

  const day = last, label = `${WEEK[day % 7]}, Jan ${day + 1}`
  const flip = xOf(day) + TIP + 14 > width - (side > 30 ? 12 : 0)
  const change = range ? (revenue(Math.max(range.a, range.b)) / revenue(Math.min(range.a, range.b)) - 1) * 100 : 0
  const signed = `${change < 0 ? '-' : '+'}${Math.abs(change).toFixed(1)}%`
  const spoken = range ? `January ${Math.min(range.a, range.b) + 1} to ${Math.max(range.a, range.b) + 1}, revenue ${signed}` : at >= 0 ? `${label}, revenue ${num(revenue(day))}, costs ${num(costs(day))}${EVENTS[day] ? `, ${EVENTS[day]}` : ''}` : 'No day picked'

  return (
    <div className="range-chart">
      <div className="range-chart-frame">
        <div className="range-chart-panel">
          <button type="button" className="range-chart-again" aria-label="Draw the lines again" onClick={() => setRun((n) => n + 1)}>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M10.3 5.1A4.5 4.5 0 1 0 10 8M10.6 2v3.2H7.4" /></svg>
          </button>
          <div className="range-chart-links"><button type="button">Docs</button><button type="button">Open in Studio</button></div>

          <div ref={plot} className="range-chart-plot" data-mode={mode} data-down={change < 0} tabIndex={0} role="slider" aria-label="Revenue and costs in January" aria-valuemin={1} aria-valuemax={DAYS} aria-valuenow={day + 1} aria-valuetext={spoken}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={(e) => e.pointerType === 'mouse' && press.current === null && setAt(-1)} onBlur={() => { if (press.current === null) { setAt(-1); clear() } }} onKeyDown={onKeyDown}>
            <svg width={width} height={HEIGHT} aria-hidden>
              <defs>
                <linearGradient id={`${id}side`}><stop offset="0" stopColor="#000" /><stop offset={side / width} stopColor="#000" /><stop offset="0.2" stopColor="#fff" /><stop offset="0.84" stopColor="#fff" /><stop offset={1 - side / width} stopColor="#000" /></linearGradient>
                <mask id={`${id}mask`}><rect width={width} height={HEIGHT} fill={`url(#${id}side)`} /></mask>
                {lines.map((l) => <linearGradient key={l.name} id={id + l.name} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={TOP + 10} y2={FLOOR}><stop offset="0" className={`range-chart-${l.name}`} stopOpacity={l.name === 'costs' ? 0.07 : 0.09} /><stop offset="0.65" className={`range-chart-${l.name}`} stopOpacity={0.045} /><stop offset="1" className={`range-chart-${l.name}`} stopOpacity={0} /></linearGradient>)}
                <filter id={`${id}glow`} x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation={4} /></filter>
                <clipPath id={`${id}ink`}><motion.rect y={0} height={HEIGHT} width={ink} /></clipPath>
                <clipPath id={`${id}bright`}><motion.rect y={0} height={HEIGHT} x={brightX} width={brightW} /></clipPath>
              </defs>
              {[5, 24].map((d) => <g key={d} className="range-chart-mark" data-on={ready}><path d={`M${xOf(d)} 87l4 4-4 4-4-4z`} /><line x1={xOf(d)} x2={xOf(d)} y1={TOP} y2={FLOOR - 6} /></g>)}
              <g clipPath={`url(#${id}ink)`}>
                {['dim', 'bright'].map((copy) => (
                  <g key={copy} className={`range-chart-${copy}`} clipPath={copy === 'bright' ? `url(#${id}bright)` : undefined}>
                    <g mask={`url(#${id}mask)`}>
                      {lines.map((l) => <g key={l.name}><path d={`${l.d}L${xOf(DAYS - 1)} ${FLOOR}L${xOf(0)} ${FLOOR}Z`} fill={`url(#${id}${l.name})`} /><path className={`range-chart-line range-chart-${l.name}`} d={l.d} /></g>)}
                    </g>
                  </g>
                ))}
              </g>
              <g className="range-chart-band">
                <motion.rect x={bandX} width={bandW} y={TOP} height={FLOOR - TOP} />
                <motion.line x1={bandX} x2={bandX} y1={TOP} y2={FLOOR} /><motion.line x1={bandEnd} x2={bandEnd} y1={TOP} y2={FLOOR} />
              </g>
              <g className="range-chart-spot">
                <motion.line x1={spotX} x2={spotX} y1={TOP} y2={FLOOR - 14} />
                {[['revenue', revY], ['costs', costY]].map(([name, y]) => (
                  <g key={name as string} className={`range-chart-${name}`}><motion.circle cx={spotX} cy={y} r={10} filter={`url(#${id}glow)`} opacity={0.75} /><motion.circle cx={spotX} cy={y} r={4} /></g>
                ))}
              </g>
            </svg>

            <motion.div className="range-chart-pill" style={{ left: spotLeft }}>Jan<span><motion.i style={{ y: strip }}>{Array.from({ length: DAYS }, (_, d) => <b key={d}>{d + 1}</b>)}</motion.i></span></motion.div>
            <motion.div className="range-chart-tag" style={{ left: tagLeft }}>{signed}</motion.div>
            <motion.div className="range-chart-tip" style={{ left: spotLeft }}>
              <div key={flip ? 'left' : 'right'} className="range-chart-box" style={{ width: TIP, transform: `translateX(${flip ? -TIP - 12 : 12}px)` }}>
                <p>{label}</p>
                <p><i className="range-chart-revenue" />revenue<b>{num(revenue(day))}</b></p>
                <p><i className="range-chart-costs" />costs<b>{num(costs(day))}</b></p>
                {EVENTS[day] && <p className="range-chart-event"><svg width="8" height="8" aria-hidden><path d="M4 0l4 4-4 4-4-4z" /></svg>{EVENTS[day]}</p>}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
