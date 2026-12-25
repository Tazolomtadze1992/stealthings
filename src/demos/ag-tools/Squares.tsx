import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'

const SIZE = 80, RADIUS = 20
// The middle of each square, on a drawing 1440 wide and 256 high.
const SPOTS = [
  [912, 56], [1152, 56], [832, 136], [912, 136], [992, 136], [1072, 136], [1232, 136], [1232, 216],
  [528, 56], [288, 56], [608, 136], [528, 136], [448, 136], [368, 136], [208, 136], [208, 216],
]
const STEP = 90, FADE = 600, STRAY = 0.35 // ms from one square to the next, ms each takes, how far the order strays
const EVERY = [900, 2200], SPIN = [2500, 4000], MOST = 3, DRAW = 700, TURN = 45 // ms, ms, circles at once, ms, degrees a second
const between = ([a, b]: number[]) => a + Math.random() * (b - a)

type Ring = { id: number; spot: number; life: number }

/** The dashed squares round the heading, and the circles that come and go in them. */
export function Squares({ active }: { active: boolean }) {
  const svg = useRef<SVGSVGElement>(null)
  const name = useId()
  const [rings, setRings] = useState<Ring[]>([])

  useEffect(() => {
    if (!active || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // The squares fade in one after another from the middle of the drawing outwards.
    const order = [...svg.current!.querySelectorAll('.ag-tools-square')]
      .map((el, i) => ({ el, far: Math.hypot(SPOTS[i][0] - 720, SPOTS[i][1] - 128) * (1 + (Math.random() - 0.5) * STRAY) }))
      .sort((a, b) => a.far - b.far)
    const fades = order.map(({ el }, i) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, delay: i * STEP, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }))

    let timer = 0, id = 0
    const next = () => {
      timer = window.setTimeout(() => {
        setRings((now) => {
          const free = SPOTS.map((_, i) => i).filter((i) => !now.some((r) => r.spot === i))
          return now.length >= MOST ? now : [...now, { id: ++id, spot: free[Math.floor(Math.random() * free.length)], life: between(SPIN) + 2 * DRAW }]
        })
        next()
      }, between(EVERY))
    }
    next()
    return () => { clearTimeout(timer); fades.forEach((f) => f.cancel()); setRings([]) }
  }, [active])

  return (
    <div className="ag-tools-squares" aria-hidden="true">
      <svg ref={svg} width="1440" height="256" viewBox="0 0 1440 256" fill="none">
        {SPOTS.map(([x, y]) => {
          const l = x - 39.5, t = y - 39.5
          return <path key={`${x} ${y}`} className="ag-tools-square" d={`M${l} ${t}h${SIZE}M${l} ${t + SIZE}h${SIZE}M${l} ${t}v${SIZE}M${l + SIZE} ${t}v${SIZE}`} />
        })}
        {rings.map(({ id, spot, life }) => {
          const [x, y] = SPOTS[spot], mask = `${name}${id}`
          return (
            <g key={id} style={{ '--life': `${life}ms`, '--turn': `${(TURN * life) / 1000}deg` } as CSSProperties}>
              <mask id={mask} maskUnits="userSpaceOnUse" x={x - 24} y={y - 24} width="48" height="48">
                <circle className="ag-tools-reveal" cx={x} cy={y} r={RADIUS} pathLength={1} transform={`rotate(-90 ${x} ${y})`}
                  onAnimationEnd={(e) => e.animationName === 'ag-tools-out' && setRings((now) => now.filter((r) => r.id !== id))} />
              </mask>
              <g mask={`url(#${mask})`}><circle className="ag-tools-ring" cx={x + 0.5} cy={y + 0.5} r={RADIUS} /></g>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
