import { createPens, id, make, SIZE, square, type Cell, type Pens } from './pens'

/* The squares behind the phone: a fixed pattern, one ring that runs out from under the phone as it lands,
   then a pattern that slowly changes, with two pens drawing on it. */

// Column and row of every square, counted from the one under the middle of the phone.
const PATTERN: Cell[] = [
  [-4, -3], [1, -3], [2, -3],
  [-4, -2], [-3, -2], [-2, -2], [0, -2], [1, -2], [2, -2],
  [-3, -1], [-2, -1], [-1, -1],
  [-3, 0], [-2, 0], [0, 0], [1, 0], [2, 0], [3, 0],
  [-4, 1], [-3, 1], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1],
  [-3, 2], [0, 2], [1, 2], [3, 2],
]
const RING = { far: 7.5, from: 2, lead: 200, step: 120, life: 420, peak: 0.3, dim: 0.75, fills: 0.3 }
const CHANGE = { every: [2200, 3800], draw: 800, span: 3 }
const PENS_WAIT = 250

export type Place = { x: number; y: number; edge: number; copyRight: number; phone: [number, number]; w: number; h: number }

export function createGrid(host: SVGGElement, penHost: SVGGElement, place: Place) {
  const S = SIZE, shown = new Map<string, SVGPathElement>()
  let live: Cell[] = [], penCells: Cell[] = [], pens: Pens | undefined
  const timers = new Set<number>()
  const after = (ms: number, fn: () => void) => { const t = window.setTimeout(() => { timers.delete(t); fn() }, ms); timers.add(t) }
  const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]

  const fits = ([c, r]: Cell) => (c + 1) * S <= place.edge && place.x + c * S >= place.copyRight + 8 && place.y + r * S >= 40
  const seen = ([c]: Cell) => { const mid = place.x + (c + 0.5) * S; return mid <= place.phone[0] || mid >= place.phone[1] } // not behind the phone
  const base = PATTERN.filter(fits)
  const start = base.filter(seen), cs = start.map((k) => k[0]), rs = start.map((k) => k[1])
  const [c0, c1, r0, r1] = [Math.min(...cs), Math.max(...cs), Math.min(...rs), Math.max(...rs)]

  const draw = (cell: Cell) => { const el = make('path', { d: square(cell) }); host.append(el); shown.set(id(cell), el); return el }
  function rest() {
    timers.forEach(clearTimeout); timers.clear()
    pens?.destroy(); pens = undefined
    host.replaceChildren(); shown.clear()
    live = [...base]; penCells = [...start]
    base.forEach(draw)
  }

  /** The corners of a square (0 or 1 each way) that touch another square. */
  const touching = ([c, r]: Cell, has: Set<string>) => ([[0, 0], [1, 0], [0, 1], [1, 1]] as Cell[]).filter(([dx, dy]) =>
    [c - 1 + dx, c + dx].some((cc) => [r - 1 + dy, r + dy].some((rr) => (cc !== c || rr !== r) && has.has(id([cc, rr])))))
  /** Draws a square from one corner, both ways round to the opposite one, or takes it back the same way. */
  function sweep(el: SVGPathElement, [c, r]: Cell, [dx, dy]: Cell, out: boolean, done: () => void) {
    const x = c * S + 0.5, y = r * S + 0.5, sx = x + dx * S, sy = y + dy * S, ex = dx ? -S : S, ey = dy ? -S : S, name = 'ag-hero-' + Math.random().toString(36).slice(2, 9)
    const mask = make('mask', { id: name, maskUnits: 'userSpaceOnUse', x: x - 4, y: y - 4, width: S + 8, height: S + 8 })
    const runs = [`h${ex}v${ey}`, `v${ey}h${ex}`].map((way) => {
      const p = make('path', { d: `M${sx} ${sy}${way}`, pathLength: 1, fill: 'none', stroke: '#fff', 'stroke-width': 5, 'stroke-dasharray': '1 2', 'stroke-linecap': 'butt', 'stroke-dashoffset': out ? 0 : 1 })
      mask.append(p)
      return p.animate([{ strokeDashoffset: out ? 0 : 1 }, { strokeDashoffset: out ? 1 : 0 }], { duration: CHANGE.draw, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' })
    })
    host.append(mask)
    el.setAttribute('mask', `url(#${name})`)
    runs[0].finished.then(() => { if (!el.isConnected) return; mask.remove(); el.removeAttribute('mask'); done() }, () => {})
  }
  function change() {
    const has = new Set(live.map(id)), count = live.filter(seen).length
    const adds: Cell[] = []
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (!has.has(id([c, r])) && fits([c, r]) && seen([c, r]) && touching([c, r], has).length) adds.push([c, r])
    const used = pens!.busy()
    const drops = live.filter((k) => { if (!seen(k) || used.has(id(k))) return false; has.delete(id(k)); const ok = touching(k, has).length > 0; has.add(id(k)); return ok })
    let add = Math.random() < 0.5
    if (count >= start.length + CHANGE.span || !adds.length) add = false
    if (count <= start.length - CHANGE.span || !drops.length) add = true
    const cell = pick(add ? adds : drops)
    if (!cell) return
    if (!add) has.delete(id(cell))
    const corner = pick(touching(cell, has))
    if (add) {
      live.push(cell)
      sweep(draw(cell), cell, corner, false, () => { penCells.push(cell); pens?.setCells(penCells) })
    } else {
      const el = shown.get(id(cell))!, others = (k: Cell) => id(k) !== id(cell)
      shown.delete(id(cell)); live = live.filter(others); penCells = penCells.filter(others)
      pens!.setCells(penCells)
      sweep(el, cell, corner, true, () => el.remove())
    }
  }
  const keepChanging = () => after(CHANGE.every[0] + Math.random() * (CHANGE.every[1] - CHANGE.every[0]), () => { change(); keepChanging() })

  /** The phone lands `tap` ms from now. The ring leaves a little earlier, the pens start once it has gone. */
  function play(tap: number) {
    rest()
    const go = tap - RING.lead, n = Math.ceil(RING.far), isBase = new Set(base.map(id)), ring: SVGElement[] = []
    for (let r = -n; r <= n; r++) for (let c = -n; c <= n; c++) {
      const far = Math.hypot(c, r)
      if (far > RING.far || (c + 1) * S > place.edge) continue
      const flash = (el: SVGElement, top: number) => {
        el.style.opacity = '0'
        host.prepend(el); ring.push(el)
        el.animate([{ opacity: 0 }, { opacity: top, offset: RING.peak }, { opacity: 0 }], { delay: go + Math.max(0, far - RING.from) * RING.step, duration: RING.life, easing: 'ease-out' })
      }
      if (Math.random() < RING.fills) flash(make('rect', { x: c * S + 0.5, y: r * S + 0.5, width: S, height: S, 'fill-opacity': (0.01 + Math.random() * 0.04).toFixed(3) }), 1)
      if (!isBase.has(id([c, r]))) flash(make('path', { d: square([c, r]) }), 1 - RING.dim * (far / RING.far))
    }
    after(go + (RING.far - RING.from) * RING.step + RING.life + PENS_WAIT, () => {
      ring.forEach((el) => el.remove())
      if (!penCells.length) return
      pens = createPens(penHost, penCells)
      pens.play(); keepChanging()
    })
  }
  rest()
  return { play, rest, destroy: () => { rest(); host.replaceChildren() } }
}
