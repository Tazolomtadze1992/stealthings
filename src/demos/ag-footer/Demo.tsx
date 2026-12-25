import { useCallback, useEffect, useRef, type MouseEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { MARK, WORD, WORD_END } from './logo'
import './ag-footer.css'

/**
 * FOOTER WITH A LOGO THAT DRAWS ITSELF
 * The last thing on the page: links, and a very pale drawing of the logo that builds itself once you get there.
 *
 * HOW IT WORKS
 * 1. Every line is one dash as long as the line itself, pushed out of sight. Sliding the dash back draws the line.
 *    pathLength="1" makes every line "1 long", so the same animation fits all of them.
 * 2. The helper lines go first: 4 across, top to bottom, then 6 upright, left to right. 0.7s each, the next one
 *    starts 0.07s later, fast at first and soft at the end.
 * 3. Three pale columns fade in as the first upright line starts (0.6s).
 * 4. The logo starts when the last helper line is half done. Shapes go from left to right, 1.4s each, 0.045s apart,
 *    slow at both ends, so the whole name is being drawn at once like a wave.
 * 5. When it is done it breathes. The columns next to the mark rest 6px wide (1.4s), snap 6px narrow on a stiff
 *    spring (0.45s), wait (0.35s) and open again on a softer spring (0.8s). The mark never moves: each column is
 *    pinned at the edge next to it, and the name, the last column and the lines ride along.
 *
 * It starts when the drawing is in view, and every time `active` turns true. Off screen it pauses.
 * The block above it is "Brand assets", which sits there on their About page: the same logo, still, with its measures. Reduced motion: everything is simply there.
 * Differs from the original: my own logo. The name has 7 letters, theirs has 10, so the drawing is 830px wide and not
 * 1008px. On their page it waits for the very end of the page. The last two links have my own small icons.
 */

const DASH = 1.02 // a little more than the whole line, so closed shapes close. The same number is in the CSS
const LINE = 700, LINE_GAP = 70, COLUMN = 600, SHAPE = 1400, SHAPE_GAP = 45
const BREATHE = 6, HOLD = 1400, SNAP = 450, PAUSE = 350, OPEN = 800, DAMPING = 0.5
const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)', IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)'

const END = WORD_END + 24, WIDTH = END + 80.25
const ACROSS = [16.25, 36.25, 133.25, 153.25]
// x of each upright line, and how many columns' widening it rides on (left of the mark is negative)
const UPRIGHT: [number, number][] = [[80.25, -1], [104.25, 0], [271.25, 0], [295.25, 1], [WORD_END, 1], [END, 2]]

type Point = [ms: number, px: number]
/** A spring from one width to another, as points one frame apart. It settles after `ms`. */
function spring(at: number, from: number, to: number, ms: number): Point[] {
  const n = Math.ceil(ms / 16), speed = 4 / ((DAMPING * ms) / 1000), wave = speed * Math.sqrt(1 - DAMPING ** 2)
  return Array.from({ length: n }, (_, i) => {
    const t = (((i + 1) / n) * ms) / 1000
    const done = i === n - 1 ? 1 : 1 - Math.exp(-DAMPING * speed * t) * (Math.cos(wave * t) + ((DAMPING * speed) / wave) * Math.sin(wave * t))
    return [at + ((i + 1) / n) * ms, from + (to - from) * done]
  })
}
const FIRST: Point[] = [[0, 0], ...spring(0, 0, BREATHE, OPEN)]
const ROUND: Point[] = [[0, BREATHE], [HOLD, BREATHE], ...spring(HOLD, BREATHE, -BREATHE, SNAP), [HOLD + SNAP + PAUSE, -BREATHE], ...spring(HOLD + SNAP + PAUSE, -BREATHE, BREATHE, OPEN)]

/** Starts the whole show on one drawing. Returns the running animations, so they can be paused or thrown away. */
function play(svg: SVGSVGElement) {
  const all = <T extends SVGElement>(q: string) => [...svg.querySelectorAll<T>(q)], running: Animation[] = []
  const run = (el: Element, frames: Keyframe[], how: KeyframeAnimationOptions) => running.push(el.animate(frames, how))
  const draw = (el: Element, duration: number, delay: number, easing: string) => run(el, [{ strokeDashoffset: DASH }, { strokeDashoffset: 0 }], { duration, delay, easing, fill: 'both' })

  const lines = all<SVGPathElement>('[data-line]'), shapes = all<SVGPathElement>('[data-shape]')
  lines.forEach((el, i) => draw(el, LINE, i * LINE_GAP, OUT))
  all('[data-column]').forEach((el) => run(el, [{ opacity: 0 }, { opacity: 0.4 }], { duration: COLUMN, delay: ACROSS.length * LINE_GAP, easing: OUT, fill: 'backwards' }))
  const start = (lines.length - 1) * LINE_GAP + LINE / 2
  shapes.map((el) => ({ el, x: el.getBBox().x })).sort((a, b) => a.x - b.x).forEach(({ el }, i) => draw(el, SHAPE, start + i * SHAPE_GAP, IN_OUT))

  const then = start + (shapes.length - 1) * SHAPE_GAP + SHAPE, round = ROUND[ROUND.length - 1][0]
  all('[data-ride]').forEach((el) => {
    const ride = Number(el.dataset.ride), grow = el.hasAttribute('data-grow')
    const frames = (points: Point[], total: number) => points.map(([ms, px]) => ({ offset: ms / total, transform: `translateX(${ride * px}px) scaleX(${grow ? (24 + px) / 24 : 1})` }))
    run(el, frames(FIRST, OPEN), { duration: OPEN, delay: then })
    run(el, frames(ROUND, round), { duration: round, delay: then + OPEN, iterations: Infinity })
  })
  return running
}

const NAV = [
  ['Developers', 'Documentation', 'Guides', 'Tools'],
  ['Pricing', 'Employee badges', 'Multi-family keys', 'Hotel keys', 'Partner pricing'],
  ['Company', 'Integrations', 'Case studies', 'About', 'Contact'],
]
const stay = (e: MouseEvent) => e.preventDefault()

export default function Demo({ active = true, autoplay }: DemoProps) {
  const svg = useRef<SVGSVGElement>(null)
  const running = useRef<Animation[]>([])
  const replay = useCallback(() => { running.current.forEach((a) => a.cancel()); running.current = play(svg.current!) }, [])

  useEffect(() => {
    if (!active || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const see = new IntersectionObserver(([e]) => {
      if (!running.current.length) { if (e.intersectionRatio >= 0.5) replay() }
      else running.current.forEach((a) => (e.isIntersecting ? a.playState === 'paused' && a.play() : a.playState === 'running' && a.pause()))
    }, { threshold: [0, 0.5] })
    see.observe(svg.current!)
    return () => { see.disconnect(); running.current.forEach((a) => a.cancel()); running.current = [] }
  }, [active, replay])
  useAutoplay(autoplay, async ({ wait }) => { await wait(9500); replay() })

  return (
    <div className="ag-footer">
      <BrandAssets />
      <footer className="ag-footer-end">
        <nav aria-label="Footer">
          {NAV.map(([title, ...links]) => (
            <div key={title}>
              <h2>{title}</h2>
              <ul>{links.map((l) => <li key={l}><a href="#ag-footer" onClick={stay}>{l}</a></li>)}</ul>
            </div>
          ))}
        </nav>
        <svg ref={svg} className="ag-footer-drawing" viewBox={`0 0 ${WIDTH} 169.5`} fill="none" aria-hidden="true">
          <rect data-column="" data-ride="0" data-grow="" x="80.25" y="16.25" width="24" height="137" style={{ transformOrigin: '104.25px 0' }} />
          <rect data-column="" data-ride="0" data-grow="" x="271.25" y="16.25" width="24" height="137" style={{ transformOrigin: '271.25px 0' }} />
          <rect data-column="" data-ride="1" data-grow="" x={WORD_END} y="16.25" width="24" height="137" style={{ transformOrigin: `${WORD_END}px 0` }} />
          <g className="ag-footer-lines">
            {ACROSS.map((y) => <path key={y} data-line="" pathLength="1" d={`M0.25 ${y}H${WIDTH - 0.25}`} />)}
            {UPRIGHT.map(([x, ride]) => <path key={x} data-line="" data-ride={ride || undefined} pathLength="1" d={`M${x} 0.25V169.25`} />)}
          </g>
          <g className="ag-footer-logo">
            {MARK.map((d) => <path key={d} data-shape="" pathLength="1" d={d} />)}
            <g data-ride="1">{WORD.map((d) => <path key={d} data-shape="" pathLength="1" d={d} />)}</g>
          </g>
        </svg>
        <div className="ag-footer-last">
          <p>© Tessera 2026</p>
          <ul>
            <li><a href="#ag-footer" onClick={stay}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14.5 1.5 1.5 6.6l4.9 2.3zM14.5 1.5 9.2 14.5 6.4 8.9z" /></svg>Follow us</a></li>
            <li><a href="#ag-footer" onClick={stay}><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="3" /><path d="M5 11V8M8 11V5M11 11V7" stroke="#fff" /></svg>Status</a></li>
          </ul>
        </div>
      </footer>
    </div>
  )
}

/** The block from the About page: the same logo at 0.4 of its size, standing still, with its measures. */
function BrandAssets() {
  const k = 0.4014, place = (n: number) => 24.5 + (n - 104.25) * k, end = place(WORD_END), w = end + 25
  return (
    <section className="ag-footer-brand" aria-labelledby="ag-footer-brand-title">
      <div className="ag-footer-words">
        <h2 id="ag-footer-brand-title">Brand Assets</h2>
        <p>Please do not edit, change, distort, recolor, or reconfigure the Tessera logo.</p>
        <button type="button">Download assets <span>.zip</span></button>
      </div>
      <div className="ag-footer-measured">
        <svg viewBox={`0 0 ${w} 96`} style={{ width: w * 1.2973 }} fill="none" strokeWidth="0.5" role="img" aria-label="Tessera">
          <defs>
            <pattern id="ag-footer-hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M1.5 0V3" stroke="#b8b9c1" /></pattern>
          </defs>
          <path stroke="#d9d9de" d={`M${w - 0.5} 80H8.5M${w - 0.5} 72H8.5M${w - 0.5} 25H8.5M${w - 0.5} 33H8.5M24.5 9V96M91.5 9V96M100.5 9V96M${end} 9V96M${end + 9} 9V96`} />
          <rect x="92.5" y="26" width="7" height="53" fill="url(#ag-footer-hatch)" />
          <rect x={end + 1} y="26" width="7" height="53" fill="url(#ag-footer-hatch)" />
          <g transform={`translate(24.5 25) scale(${k}) translate(-104.25 -16.25)`} stroke="#4d4e57" strokeWidth={0.75 / k}>{[...MARK, ...WORD].map((d) => <path key={d} d={d} />)}</g>
          <path stroke="#b8b9c1" d="M24.5 3V9M91.5 3V9M24.5 6H45.5M91.5 6H70.5M3 80H9M3 25H9M6 80V65M6 25V40" />
          <g className="ag-footer-px"><text x="58" y="8.2">67px</text><text x="6" y="52.5" transform="rotate(-90 6 52.5)" dy="2">55px</text></g>
        </svg>
      </div>
    </section>
  )
}
