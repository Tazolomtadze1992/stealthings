/** The dotted squares behind the headline, 80px each, by their middles. */
export const SQUARES = [
  [480, 2], [320, 82], [400, 82], [560, 82], [640, 82], [720, 82], [800, 82], [1040, 82],
  [400, 162], [480, 162], [880, 162], [960, 162], [1120, 162], [1040, 242],
]
const NS = 'http://www.w3.org/2000/svg', SWING = 'cubic-bezier(0.65, 0, 0.35, 1)'
const between = (low: number, high: number) => low + Math.random() * (high - low)

/** The squares fade in from the middle outwards, 90ms apart. A little chance in the order keeps it from being a wave. */
export function startSquares(svg: SVGSVGElement) {
  const order = [...svg.querySelectorAll<SVGPathElement>('[data-square]')]
    .map((el) => { const [x, y] = el.dataset.square!.split(' ').map(Number); return { el, far: Math.hypot(x - 720, y - 148) * between(0.825, 1.175) } })
    .sort((a, b) => a.far - b.far)
  const all = order.map(({ el }, i) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: i * 90, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }))
  return () => all.forEach((a) => a.cancel())
}

/**
 * Every 0.9 to 2.2 seconds a dotted circle draws itself in a free square (three at most), turns for a few seconds and
 * undraws. Its dots are uncovered by a solid line in a mask, because a dotted line has no dash setting left to animate.
 */
export function startCircles(svg: SVGSVGElement) {
  const busy = new Set<number>(), made = new Set<Element>()
  let timer = 0, stopped = false
  const make = (name: string, attributes: Record<string, string | number>) => {
    const el = document.createElementNS(NS, name)
    for (const k in attributes) el.setAttribute(k, String(attributes[k]))
    return el
  }
  const circle = async () => {
    const free = SQUARES.map((_, i) => i).filter((i) => !busy.has(i)), at = free[Math.floor(Math.random() * free.length)]
    const [x, y] = SQUARES[at], id = `ag-facts-${at}-${Math.random().toString(36).slice(2, 8)}`, turning = between(2500, 4000), life = turning + 1400
    busy.add(at)
    const mask = make('mask', { id, maskUnits: 'userSpaceOnUse', x: x - 24, y: y - 24, width: 48, height: 48 })
    const pen = make('circle', { cx: x, cy: y, r: 20, stroke: '#fff', 'stroke-width': 4, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, pathLength: 1, transform: `rotate(-90 ${x} ${y})` })
    const group = make('g', { mask: `url(#${id})` }), ring = make('circle', { cx: x + 0.5, cy: y + 0.5, r: 20 })
    ;(ring as SVGElement).style.transformOrigin = `${x + 0.5}px ${y + 0.5}px`
    mask.append(pen); group.append(ring); svg.append(mask, group); made.add(mask).add(group)
    ring.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${(45 * life) / 1000}deg)` }], { duration: life })
    const swing = { duration: 700, easing: SWING, fill: 'forwards' } as const
    pen.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], swing)
    await pen.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -1 }], { ...swing, delay: 700 + turning }).finished.catch(() => {})
    for (const el of [mask, group]) { el.remove(); made.delete(el) }
    busy.delete(at)
  }
  const next = () => { timer = window.setTimeout(() => { if (stopped) return; if (!document.hidden && busy.size < 3) circle(); next() }, between(900, 2200)) }
  next()
  return () => { stopped = true; clearTimeout(timer); made.forEach((el) => el.remove()) }
}
