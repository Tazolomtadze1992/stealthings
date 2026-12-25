import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import './panels.css'

/**
 * Two price panels with dashed squares across them. Now and then a circle draws itself in a square, turns for a few
 * seconds and draws itself out. Every line is drawn twice: solid and light blue, cut to the blue panel, and dashed and
 * grey, cut to the grey one. So a square or a circle can lie across both and change its look at the edge.
 */
const SIZE = 80, RADIUS = 20
const SPOTS = [[424, 85], [344, 165], [424, 165], [824, 165], [424, 325], [344, 405], [424, 405], [344, 485]] // the middle of each square
const EVERY = [900, 2200], SPIN = [2500, 4000], MOST = 3, DRAW = 700, TURN = 45 // ms, ms, circles at once, ms, degrees a second
const between = ([a, b]: number[]) => a + Math.random() * (b - a)
type Ring = { id: number; spot: number; life: number }

function Squares({ active }: { active: boolean }) {
  const name = useId()
  const svg = useRef<SVGSVGElement>(null)
  const [rings, setRings] = useState<Ring[]>([])

  useEffect(() => {
    if (!active || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer = 0, id = 0
    const next = () => {
      timer = window.setTimeout(() => {
        // Nothing to draw while the squares are hidden (one column) or off screen.
        const box = svg.current!.getBoundingClientRect()
        if (box.width && box.bottom > 0 && box.top < innerHeight) setRings((now) => {
          const free = SPOTS.map((_, i) => i).filter((i) => !now.some((r) => r.spot === i))
          return now.length >= MOST ? now : [...now, { id: ++id, spot: free[Math.floor(Math.random() * free.length)], life: between(SPIN) + 2 * DRAW }]
        })
        next()
      }, between(EVERY))
    }
    next()
    return () => { clearTimeout(timer); setRings([]) }
  }, [active])

  const squares = SPOTS.map(([x, y]) => { const l = x - 39.5, t = y - 39.5; return `M${l} ${t}h${SIZE}M${l} ${t + SIZE}h${SIZE}M${l} ${t}v${SIZE}M${l + SIZE} ${t}v${SIZE}` }).join('')
  return (
    <svg ref={svg} className="ag-prices-squares" width="848" height="522" viewBox="0 0 848 522" fill="none" aria-hidden="true">
      <clipPath id={`${name}blue`}><rect width="412" height="522" rx="6" /></clipPath>
      <clipPath id={`${name}grey`}><rect x="436" width="412" height="522" rx="6" /></clipPath>
      <path className="ag-prices-line-blue" clipPath={`url(#${name}blue)`} d={squares} />
      <path className="ag-prices-line-grey" clipPath={`url(#${name}grey)`} d={squares} />
      {rings.map(({ id, spot, life }) => {
        const [x, y] = SPOTS[spot], mask = `${name}${id}`
        return (
          <g key={id} style={{ '--life': `${life}ms`, '--turn': `${(TURN * life) / 1000}deg` } as CSSProperties}>
            <mask id={mask} maskUnits="userSpaceOnUse" x={x - 24} y={y - 24} width="48" height="48">
              <circle className="ag-prices-reveal" cx={x} cy={y} r={RADIUS} pathLength={1} transform={`rotate(-90 ${x} ${y})`}
                onAnimationEnd={(e) => e.animationName === 'ag-prices-out' && setRings((now) => now.filter((r) => r.id !== id))} />
            </mask>
            <g mask={`url(#${mask})`}>
              {(['blue', 'grey'] as const).map((side) => <g key={side} clipPath={`url(#${name}${side})`}><circle className={`ag-prices-ring ag-prices-line-${side}`} cx={x + 0.5} cy={y + 0.5} r={RADIUS} /></g>)}
            </g>
          </g>
        )
      })}
    </svg>
  )
}

const Tick = () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5.75 11.06l3.19 3.19 5.31-8.5" /></svg>

export function Panels({ active }: { active: boolean }) {
  return (
    <section className="ag-prices-hero">
      <div className="ag-prices-hero-in">
        <header>
          <h2>Start small, <b>then grow.</b></h2>
          <p><strong>You pay for what you use.</strong> One flat yearly fee and a simple rate per card, so your costs are easy to predict.</p>
        </header>
        <div className="ag-prices-panels">
          <div className="ag-prices-panel ag-prices-panel-blue">
            <h3>Self serve. <span>Everything you need to get your own cards running in under 30 days.</span></h3>
            <hr />
            <div className="ag-prices-figure"><span>$240</span><p><b>plus $9 per card</b><br />per year</p></div>
            <button type="button" className="ag-prices-button-white">Sign up today</button>
            <p>Built for homes, companies, public offices and teams of every size.</p>
            <hr />
            <ul><li><Tick />Up to 50 test cards for free</li><li><Tick />Works on every phone</li><li><Tick />Stop whenever you like</li></ul>
          </div>
          <div className="ag-prices-panel ag-prices-panel-grey">
            <h3>Partner pricing. <span>Everything you need to offer cards to your own customers or members.</span></h3>
            <hr />
            <div className="ag-prices-figure"><span>$4,000</span><p>integration fee</p></div>
            <button type="button" className="ag-prices-button">Book a demo</button>
            <p>Built for hardware makers, software platforms, and installers.</p>
            <hr />
            <dl><div><dt>Card template fee</dt><dd>$45 per month</dd></div><div><dt>Works on every phone</dt><dd>$120 per year</dd></div><div><dt>Second test account</dt><dd>$60 per year</dd></div></dl>
          </div>
          <Squares active={active} />
        </div>
      </div>
    </section>
  )
}
