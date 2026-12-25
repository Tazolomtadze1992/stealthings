import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { animate, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './series-chart.css'

/**
 * SERIES CHART
 * Five areas on top of each other. Point at a name to find its area, click it to see that area alone.
 *
 * HOW IT WORKS
 * 1. Pointing only changes colour. The picked area stays where it is in the pile and all the others turn grey, so you
 *    learn where it sits without anything moving.
 * 2. Clicking changes the shape. The area drops to the floor and the scale grows until it fills the chart, so the wiggle
 *    you could not see in the pile becomes readable. The others fade out on the way.
 * 3. One number `t` runs from 0 to 1 for every change. Each change starts from what is on screen at that moment, so
 *    a click in the middle of a move just bends it. The scale is mixed as "pixels per event", which makes it grow evenly.
 * 4. The numbers on the left are worked out from the scale in every frame, so they count along with the move.
 * 5. The line under the pointer has a gap around every dot, so the dots stay readable on top of it.
 * 6. Second part: a bar cut in four and a list. Both look at the same "which one" value, so pointing at either
 *    dims the rest in both.
 *
 * Read from the video: grey in about 150ms, alone in about 400ms, names slide and fade in over about 250ms.
 * Keyboard: Tab to the names, Enter to pick. On the chart, left and right arrows move the line, Home and End jump.
 * Reduced motion: no drop and no slide, the new picture is there at once.
 * Differs from the original: the values were traced from small video frames, so they can be off by a few events. The
 * dashboard around the chart and its dot chart are left out. On a phone the names sit on their own line.
 */

// Traced from the video, bottom of the pile last. One value per 10 minutes, 12 hours.
const SERIES = [
  { name: 'Web app', line: '#2d8fe8', dot: '#1a78e0', fill: '#d9ebff', v: [29, 31, 24, 32, 30, 35, 33, 31, 29, 33, 31, 70, 29, 40, 37, 35, 45, 35, 33, 37, 35, 35, 40, 31, 24, 24, 29, 22, 24, 28, 35, 29, 20, 22, 22, 26, 35, 26, 24, 25, 29, 28, 24, 24, 59, 23, 22, 22, 18, 16, 22, 26, 31, 33, 27, 32, 28, 23, 24, 24, 49, 26, 37, 24, 22, 30, 33, 28, 33, 30, 38, 25] },
  { name: 'Public API', line: '#d0509a', dot: '#cf3a8c', fill: '#fbdcf0', v: [26, 29, 21, 20, 20, 20, 26, 27, 26, 22, 18, 40, 20, 22, 20, 21, 20, 24, 26, 27, 31, 18, 18, 28, 26, 24, 15, 24, 28, 27, 19, 24, 19, 20, 20, 18, 22, 24, 31, 24, 18, 26, 24, 24, 68, 17, 24, 31, 22, 28, 31, 31, 31, 32, 26, 21, 24, 28, 22, 24, 49, 24, 33, 29, 27, 27, 27, 22, 26, 24, 20, 15] },
  { name: 'Docs', line: '#4b9a55', dot: '#3f9a4b', fill: '#dcf3dd', v: [22, 22, 22, 18, 15, 18, 20, 17, 17, 19, 20, 30, 18, 19, 16, 16, 16, 26, 22, 19, 15, 19, 17, 22, 15, 18, 16, 18, 17, 22, 22, 21, 25, 22, 23, 20, 24, 20, 19, 25, 26, 26, 26, 22, 35, 24, 24, 24, 22, 22, 22, 22, 23, 22, 18, 26, 24, 14, 13, 18, 27, 20, 19, 24, 18, 17, 17, 17, 15, 11, 13, 20] },
  { name: 'Admin', line: '#5f50c0', dot: '#5b4bc4', fill: '#e5e2f7', v: [14, 13, 16, 11, 13, 11, 9, 11, 12, 11, 12, 27, 8, 13, 19, 20, 20, 16, 17, 15, 17, 16, 18, 16, 16, 13, 16, 16, 17, 14, 15, 17, 17, 14, 19, 21, 16, 16, 17, 12, 14, 11, 9, 11, 26, 11, 10, 13, 12, 12, 14, 11, 11, 16, 11, 8, 10, 13, 13, 10, 26, 14, 15, 12, 11, 11, 15, 12, 11, 15, 16, 15] },
  { name: 'Status page', line: '#e0673a', dot: '#f65e15', fill: '#fee3d8', v: [7, 7, 5, 6, 8, 6, 8, 11, 9, 8, 8, 24, 11, 9, 10, 9, 9, 13, 11, 12, 13, 8, 10, 13, 13, 13, 10, 9, 10, 11, 9, 11, 12, 13, 12, 10, 9, 8, 9, 9, 7, 9, 12, 7, 23, 8, 11, 8, 8, 8, 5, 10, 9, 6, 9, 5, 6, 7, 8, 9, 15, 7, 6, 7, 7, 10, 6, 7, 9, 12, 10, 12] },
]
const N = 72, H = 225, STACK_MAX = 225, TOP = 22
// How high the other areas lie under each one.
const FLOOR = SERIES.map((_, s) => Array.from({ length: N }, (_, i) => SERIES.slice(s + 1).reduce((sum, x) => sum + x.v[i], 0)))
const SOLO_MAX = SERIES.map(({ v }) => 3 * [2, 4, 5, 8, 10, 15, 20, 25, 50, 75].find((step) => step * 3 >= Math.max(...v))!)
const MARKS = [24, 58]

const clock = (min: number) => `${((Math.floor(min / 60) + 11) % 12) + 1}:${String(min % 60).padStart(2, '0')} ${min < 720 ? 'AM' : 'PM'}`
const when = (i: number) => `Oct 12, ${clock(240 + i * 10)} – ${clock(250 + i * 10)}`

/** Everything that moves: pixels per event, and for each area how far it is off its floor and how visible it is. */
type Look = { scale: number; lift: number[]; show: number[] }
const lookOf = (solo: number): Look => ({
  scale: H / (solo < 0 ? STACK_MAX : SOLO_MAX[solo]),
  lift: SERIES.map((_, s) => (s === solo ? 0 : 1)),
  show: SERIES.map((_, s) => (solo < 0 || s === solo ? 1 : 0)),
})
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export default function Demo({ autoplay }: DemoProps) {
  const still = !!useReducedMotion()
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [width, setWidth] = useState(694)
  const [open, setOpen] = useState(false)
  const [point, setPoint] = useState(-1) // name under the pointer
  const [solo, setSolo] = useState(-1) // name that was clicked
  const [at, setAt] = useState(-1) // place under the pointer in the chart
  const look = useRef<Look>(lookOf(-1))
  const lit = point >= 0 ? point : solo

  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [])

  // Writes the current look straight into the SVG. React only runs when something is picked.
  const x = (i: number) => (i / (N - 1)) * width
  const draw = () => {
    const { scale, lift, show } = look.current, root = svg.current!
    SERIES.forEach(({ v }, s) => {
      const y = (i: number, add: number) => (TOP + H - (FLOOR[s][i] * lift[s] + add) * scale).toFixed(2)
      const top = v.map((n, i) => `${x(i).toFixed(2)} ${y(i, n)}`), low = v.map((_, i) => `${x(i).toFixed(2)} ${y(i, 0)}`).reverse()
      const g = root.querySelector<SVGGElement>(`[data-area="${s}"]`)!
      g.style.opacity = String(show[s])
      g.children[0].setAttribute('d', `M${top.join('L')}L${low.join('L')}Z`)
      g.children[1].setAttribute('d', `M${top.join('L')}`)
    })
    root.querySelectorAll('[data-tick]').forEach((t, i) => { t.textContent = String(Math.round((H / scale) * (i / 3))) })
  }
  useLayoutEffect(draw)
  useEffect(() => {
    const from = structuredClone(look.current), to = lookOf(solo)
    const run = animate(0, 1, {
      duration: still ? 0 : 0.42, ease: [0.4, 0, 0.2, 1],
      onUpdate: (t) => {
        look.current = {
          scale: mix(from.scale, to.scale, t), lift: from.lift.map((n, s) => mix(n, to.lift[s], t)),
          // Leaving areas are gone half-way, arriving ones come in during the second half.
          show: from.show.map((n, s) => mix(n, to.show[s], Math.min(1, Math.max(0, to.show[s] ? t * 2 - 1 : t * 2)))),
        }
        draw()
      },
    })
    return () => run.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solo, still])

  const pick = (s: number) => { setSolo((now) => (now === s ? -1 : s)); setAt(-1) }
  const clear = () => { setSolo(-1); setPoint(-1) }
  const fold = () => { setOpen((o) => !o); if (open) clear() }
  useAutoplay(autoplay, async ({ wait }) => {
    setOpen(true); await wait(700)
    for (const s of [4, 3, 2, 1, 0, 2, 4]) { setPoint(s); await wait(420) }
    setSolo(4); await wait(1300); setSolo(-1); await wait(800); setPoint(-1); await wait(500)
    for (let i = 12; i < 60; i += 2) { setAt(i); await wait(45) }
    await wait(700); setAt(-1); setOpen(false); await wait(500)
  })

  const follow = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    setAt(Math.max(0, Math.min(N - 1, Math.round(((e.clientX - r.left) / r.width) * (N - 1)))))
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at < 0 ? N - 1 : at - 1, Home: 0, End: N - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    setAt(Math.max(0, Math.min(N - 1, to)))
  }

  // Dots and the pieces of line between them, for the place under the pointer.
  const { scale } = lookOf(solo)
  const dots = at < 0 ? [] : SERIES.map((d, s) => ({ ...d, s, y: TOP + H - (d.v[at] + (s === solo ? 0 : FLOOR[s][at])) * scale })).filter((d) => solo < 0 || d.s === solo)
  const cuts = [TOP - 5, ...dots.map((d) => d.y), TOP + H + 5]
  const tipLeft = at >= 0 && x(at) + 232 > width && x(at) > 120
  const values = at < 0 ? '' : `${when(at)}. ${dots.map((d) => `${d.name} ${d.v[at]}`).join(', ')}`

  return (
    <div className="series-chart">
      <section className="series-chart-card" aria-label="Events">
        <header className="series-chart-head">
          <div><p className="series-chart-kicker">Events</p><p className="series-chart-total">48.2K</p></div>
          <div className="series-chart-tools">
            <div id="series-chart-names" className="series-chart-names" data-open={open} data-lit={lit >= 0} inert={!open} role="group" aria-label="Series" onPointerLeave={() => setPoint(-1)}>
              {SERIES.map((d, s) => (
                <button key={d.name} type="button" aria-pressed={solo === s} data-on={lit === s} style={{ '--dot': d.dot } as CSSProperties}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setPoint(s)} onFocus={(e) => e.target.matches(':focus-visible') && setPoint(s)} onBlur={() => setPoint(-1)} onClick={() => pick(s)}>
                  <i />{d.name}
                </button>
              ))}
              <button type="button" className="series-chart-clear" data-ready={solo >= 0} aria-disabled={solo < 0} onPointerEnter={() => setPoint(-1)} onClick={clear}>Clear</button>
            </div>
            <button type="button" className="series-chart-toggle" aria-expanded={open} aria-controls="series-chart-names" onClick={fold}>
              <svg width="7" height="8" viewBox="0 0 7 8" aria-hidden><path d="M5 1 2 4l3 3" /></svg>Series
            </button>
          </div>
        </header>

        <div ref={box} className="series-chart-plot" tabIndex={0} role="slider" aria-label="Events over 12 hours" aria-valuemin={0} aria-valuemax={N - 1} aria-valuenow={Math.max(0, at)} aria-valuetext={values || 'No time picked'}
          onPointerMove={follow} onPointerDown={follow} onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(-1)} onBlur={() => setAt(-1)} onKeyDown={onKeyDown}>
          <svg ref={svg} width={width} height={TOP + H + 32} aria-hidden>
            {[0, 1, 2, 3].map((k) => (
              <g key={k}>
                <line className="series-chart-grid" x1={0} x2={width} y1={TOP + H - (k * H) / 3} y2={TOP + H - (k * H) / 3} />
                <text className="series-chart-axis" data-tick x={-10} y={TOP + H - (k * H) / 3 + 3.5} textAnchor="end" />
              </g>
            ))}
            <clipPath id={id}><rect x={-2} y={TOP - 3} width={width + 4} height={H + 5} /></clipPath>
            <g clipPath={`url(#${id})`}>{SERIES.map((d, s) => (
              <g key={d.name} data-area={s} className="series-chart-area" data-grey={lit >= 0 && lit !== s} style={{ '--line': d.line, '--fill': d.fill } as CSSProperties}><path /><path /></g>
            ))}</g>
            {MARKS.map((m) => <path key={m} className="series-chart-mark" d={`M${x(m)} ${TOP - 3.6}l3.6 3.6-3.6 3.6-3.6-3.6z`} />)}
            <text className="series-chart-axis" x={0} y={TOP + H + 22}>12h ago</text>
            <text className="series-chart-axis" x={width} y={TOP + H + 22} textAnchor="end">Now</text>
            {at >= 0 && (
              <g>
                {cuts.slice(1).map((y, i) => { const a = cuts[i] + (i ? 5 : 0), b = y - (i < dots.length ? 5 : 0); return b > a && <line key={i} className="series-chart-hair" x1={x(at)} x2={x(at)} y1={a} y2={b} /> })}
                {dots.map((d) => <circle key={d.s} cx={x(at)} cy={d.y} r={2.5} fill={d.dot} />)}
              </g>
            )}
          </svg>
          {at >= 0 && (
            <div className="series-chart-tip" style={{ transform: `translateX(${Math.max(-28, Math.min(width - 222, x(at) + (tipLeft ? -232 : 10)))}px)` }}>
              <p>{when(at)}</p>
              {dots.map((d) => <p key={d.name}><i style={{ background: d.dot }} /><span>{d.name}</span><b>{d.v[at]}</b></p>)}
            </div>
          )}
        </div>
      </section>
      <SplitBar />
    </div>
  )
}

const PARTS = [['HTTP requests', 50, '#0098c1'], ['Database', 30, '#624ec9'], ['Self', 15, '#f65e15'], ['Other', 5, '#838383']] as const

function SplitBar() {
  const [on, setOn] = useState(-1)
  const dim = (i: number) => on >= 0 && on !== i
  return (
    <section className="series-chart-split" aria-label="Where the time goes" onPointerLeave={() => setOn(-1)}>
      <div className="series-chart-bar" aria-hidden>
        {PARTS.map(([name, n, color], i) => <span key={name} data-dim={dim(i)} onPointerEnter={() => setOn(i)} style={{ flexGrow: n, background: color }} />)}
      </div>
      <ul>
        {PARTS.map(([name, n, color], i) => (
          <li key={name} tabIndex={0} data-dim={dim(i)} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(-1)}><i style={{ background: color }} />{name}<span>{n}%</span></li>
        ))}
      </ul>
    </section>
  )
}
