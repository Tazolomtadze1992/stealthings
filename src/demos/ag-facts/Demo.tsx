import { useEffect, useRef, useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { startCircles, startSquares, SQUARES } from './squares'
import './ag-facts.css'

/**
 * BOXES THAT BREATHE
 * Three numbers in dotted boxes, with hatched spacers between them, under a headline and a few dotted squares.
 *
 * HOW IT WORKS
 * 1. The row rises from its foot like a bar chart: box, spacer, box, spacer, box, each 90ms after the one to its left, on
 *    a spring that goes a little too far and comes back. The numbers fade in when their box is half way up.
 * 2. Then it never quite stops. One box at a time springs 24px taller, rests 1.2s, snaps back in 0.45s, and 0.6s later it
 *    is the next one's turn. The spacer on its right goes with it and gets 16px wider, so the middle box gives way. That
 *    is why it reads as one thing breathing, not as three boxes jumping.
 * 3. Going out is a soft spring (0.8s), coming back is a stiff one (0.45s). The springs are worked out once as a list of
 *    heights, one per frame, and handed to the browser, so no code runs while it plays.
 * 4. The squares at the top light up from the middle outwards, 90ms apart, with a bit of chance in the order. Later, dotted
 *    circles draw themselves inside some of them, turn for a few seconds and leave (see `squares.ts`).
 * 5. On a phone the boxes are stacked bars, uncovered from the left, and they do not breathe.
 *
 * Reduced motion: everything is simply there.
 * Differs from the original: my words and numbers, Inter Tight instead of their font. Sizes, colours, springs and delays
 * are read from the page.
 */
const FACTS = [
  { label: 'Average time to move in', value: '41 days' },
  { label: 'Total time won back at the front door', value: '3 days per year', main: true },
  { label: 'Average number of keys passed around', value: '640' },
]

const RISE = 900, STAGGER = 90, TEXT = 500
const TALLER = 24, WIDER = 16, UP = 800, HOLD = 1200, DOWN = 450, REST = 600, TURN = UP + HOLD + DOWN + REST

/** A spring as a list of [share of the time, share of the way], about one per frame. Less damping swings more. */
function spring(ms: number, damping: number) {
  const steps = Math.ceil(ms / 16), w = 4 / ((damping * ms) / 1000), wd = w * Math.sqrt(1 - damping * damping)
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = ((i / steps) * ms) / 1000
    return [i / steps, i === steps ? 1 : 1 - Math.exp(-damping * w * t) * (Math.cos(wd * t) + ((damping * w) / wd) * Math.sin(wd * t))]
  })
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const root = useRef<HTMLDivElement>(null), row = useRef<HTMLDListElement>(null), art = useRef<SVGSVGElement>(null)
  const [wide, setWide] = useState(true)

  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWide(e.contentRect.width >= 768))
    watch.observe(root.current!)
    return () => watch.disconnect()
  }, [])

  useEffect(() => {
    if (!active || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const parts = [...row.current!.children] as HTMLElement[] // box, spacer, box, spacer, box
    for (const p of parts) p.getAnimations().forEach((a) => a.cancel()) // a box may still be gliding home, see the end
    const rest = parts.map((p) => p.offsetHeight)
    const running: Animation[] = []
    const play = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => running.push(el.animate(frames, options))

    // Breathing first in the list, rising on top of it: the later animation wins while both are there.
    if (wide) {
      const round = 3 * TURN, after = (parts.length - 1) * STAGGER + RISE, out = spring(UP, 0.5), back = spring(DOWN, 0.5)
      parts.forEach((el, i) => {
        const start = Math.floor(i / 2) * TURN // a spacer shares the turn of the box on its left
        const path = [[0, 0], ...out.map(([t, v]) => [start + t * UP, v]), ...back.map(([t, v]) => [start + UP + HOLD + t * DOWN, 1 - v]), [round, 0]]
        const timing = { duration: round, delay: after, iterations: Infinity }
        play(el, path.map(([ms, v]) => ({ offset: ms / round, height: `${rest[i] + v * TALLER}px` })), timing)
        // Added to its own width, which is a share of the row, so it still fits when the window changes.
        if (i % 2) play(el, path.map(([ms, v]) => ({ offset: ms / round, width: `${Math.max(0, v) * WIDER}px` })), { ...timing, composite: 'add' })
      })
    }
    const rise = spring(RISE, 0.7)
    parts.forEach((el, i) => {
      play(el, rise.map(([offset, v]) => (wide ? { offset, height: `${v * rest[i]}px` } : { offset, clipPath: `inset(0 ${100 - v * 100}% 0 0)` })), { duration: RISE, delay: i * STAGGER, fill: 'backwards' })
      if (i % 2 === 0) for (const text of el.querySelectorAll('dt, dd')) {
        play(text, [{ opacity: 0 }, { opacity: 1 }], { duration: TEXT, delay: i * STAGGER + RISE / 2, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' })
      }
    })
    const stopSquares = startSquares(art.current!), stopCircles = startCircles(art.current!)

    return () => {
      // Stopped in the middle: every box glides home instead of jumping there.
      const now = parts.map((p) => { const s = getComputedStyle(p); return { height: s.height, width: s.width } })
      running.forEach((a) => a.cancel())
      if (wide) parts.forEach((el, i) => el.animate([{ ...now[i], offset: 0 }], { duration: 200, easing: 'ease-out' }))
      stopSquares(); stopCircles()
    }
  }, [active, autoplay, wide])

  return (
    <div className="ag-facts" ref={root}>
      <section className="ag-facts__hero">
        <div className="ag-facts__art" aria-hidden="true">
          <svg ref={art} width="1440" height="296" viewBox="0 0 1440 296" fill="none">
            {SQUARES.map(([x, y]) => <path key={`${x}-${y}`} data-square={`${x} ${y}`} d={`M${x - 39.5} ${y - 39.5}h80m-80 80h80m-80-80v80m80-80v80`} />)}
          </svg>
        </div>
        <p className="ag-facts__kicker">Our clients</p>
        <h1>Building the way home together <span>one door at a time</span></h1>
        <dl ref={row}>
          {FACTS.map(({ label, value, main }, i) => [
            i > 0 && <div key={`${label}-gap`} className="ag-facts__gap" data-tall={i === 2 || undefined} aria-hidden="true" />,
            <div key={label} className="ag-facts__box" data-main={main || undefined}>
              <svg aria-hidden="true"><rect width="100%" height="100%" rx="4" /></svg>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>,
          ])}
        </dl>
      </section>
    </div>
  )
}
