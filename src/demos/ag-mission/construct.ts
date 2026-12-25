/**
 * The drawing: one function of time. Give it a canvas and the milliseconds, it draws that moment. Nothing is remembered
 * between frames, so it can be stopped, continued or scrubbed (moved by hand) without going wrong.
 *
 * Sizes are in the mark's own units: 28 of them are 380px on a wide screen.
 */

// ---- The mark: circles on a grid, some of them joined. Change these and the whole tour follows. ----
const PITCH = 4.2, RADIUS = 2.533, DOT = 1.81 // grid step, a circle, a small dot
const HALF = 1.1, FILLET = 1.8 // half the thickness of a join, and the curve where it meets a circle
const CELLS = [[2, 0], [4, 0], [4, 2], [0, 2], [0, 4], [2, 4], [1, 1], [3, 1], [1, 3], [3, 3], [2, 2]] // column, row
const DOTS = [[0, 0], [4, 4]]
/** Circles that belong together, the joins between them, and the small dot that comes and goes with them. */
const GROUPS = [
  { circles: [1, 0, 2], joins: [[1, 0], [1, 2]], dot: -1 },
  { circles: [4, 3, 5], joins: [[4, 3], [4, 5]], dot: -1 },
  { circles: [6, 7], joins: [[6, 7]], dot: 0 },
  { circles: [8, 9], joins: [[8, 9]], dot: 1 },
  { circles: [10], joins: [], dot: -1 },
]
const DOT_WITH = [6, 9] // the circle each small dot follows

// ---- The tour: the camera holds on one circle, that circle draws itself, the camera moves on. ----
const ROUTE = [5, 4, 3, 8, 10, 6, 7, 0, 1, 2, 9]
const HOLD = 2600, MOVE = 1100, SHOT = HOLD + MOVE, LOOP = SHOT * ROUTE.length
const ZOOMS = [2.4, 2.8, 2.6, 3], TURNS = [-0.45, -0.2, 0.15, 0.3, 0, -0.25] // radians, taken in turn
type Way = 'polar' | 'grow' | 'split' | 'square' | 'spin' | 'tangent'
const WAYS: Way[] = ['polar', 'grow', 'split', 'square', 'grow', 'spin', 'polar', 'tangent', 'spin', 'square', 'grow']
const DRAW: Record<Way, number> = { polar: 2200, split: 2200, spin: 2200, grow: 1000, square: 1000, tangent: 1000 }
const READY: Record<Way, number> = { polar: 2200, split: 2200, spin: 2200, grow: 2400, square: 2400, tangent: 2200 }
const SWELL_AT = 1800, SWELL = 600 // grow and square: when the small circle swells, when the square rounds off
const JOIN = 2000, UNWIND = 500, TRACE = 700, TO_GREY = 800
const GUIDE = 1400, GUIDE_SPREAD = 1800

export type Colors = { guide: string; dash: string; solid: string; note: string; trace: string; rest: string }
type Round = { x: number; y: number; r: number }
type Cam = { x: number; y: number; zoom: number; turn: number }

const TAU = Math.PI * 2, TOP = -Math.PI / 2
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const soft = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t) }
const out = (t: number) => 1 - (1 - clamp(t)) ** 3
const inOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2 }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const num = (v: number, places = 2) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(places).replace('-', '−')

export function createConstruct(canvas: HTMLCanvasElement, colors: Colors) {
  const main = canvas.getContext('2d')!, under = document.createElement('canvas'), back = under.getContext('2d')!
  const N = CELLS.length, shotOf = (i: number) => ROUTE.indexOf(i < N ? i : DOT_WITH[i - N])
  const wayOf = (i: number): Way | null => (i < N ? WAYS[shotOf(i)] : null)
  const drawTime = (i: number) => { const w = wayOf(i); return w ? DRAW[w] : 1000 }
  const ready = (i: number) => { const w = wayOf(i); return w ? READY[w] : 1000 }
  // The guides come in one at a time, in no order. Fixed once per page view.
  const late = Array.from({ length: 16 }, (_, i) => ((i + Math.random() * 0.8) / 16) * GUIDE_SPREAD).sort(() => Math.random() - 0.5)

  let W = 0, H = 0, dpr = 1, u = 1, cx = 0, cy = 0
  let home: Round[] = [], guides: number[][] = [], goneAfter: number[] = []

  const camera = (t: number): Cam => {
    const k = Math.floor((t % LOOP) / SHOT), e = inOut(((t % LOOP) - k * SHOT - HOLD) / MOVE)
    const n = ROUTE.length, next = (k + 1) % n, a = home[ROUTE[k]], b = home[ROUTE[next]]
    return {
      x: mix(a.x, b.x, e), y: mix(a.y, b.y, e), zoom: mix(ZOOMS[k % 4], ZOOMS[next % 4], e), turn: mix(TURNS[k % 6], TURNS[next % 6], e),
    }
  }

  /** Time since circle i began. It goes round the loop, and the last second before a new start counts as "not yet". */
  const since = (i: number, t: number) => {
    const d = (((t - shotOf(i) * SHOT - 200 - (i >= N ? 600 : 0)) % LOOP) + LOOP) % LOOP
    return d > LOOP - 1000 ? d - LOOP : d
  }

  /**
   * The tour never ends and never takes the mark apart in front of you. So every group needs a moment to vanish before its
   * first circle comes up again. This finds, for each group, the second in which the least of it can be seen.
   */
  const planExits = () => {
    const cue = (i: number) => shotOf(i) * SHOT + 200 + (i >= N ? 600 : 0)
    const visible = (list: number[], t: number) => {
      const c = camera(t), cos = Math.cos(c.turn), sin = Math.sin(c.turn)
      let most = 0
      for (const i of list) for (let k = 0; k < 16; k++) {
        const { x, y, r } = home[i], dx = x + r * Math.cos((k * Math.PI) / 8) - c.x, dy = y + r * Math.sin((k * Math.PI) / 8) - c.y
        const away = Math.hypot(((dx * cos - dy * sin) * c.zoom) / (W * 0.4), ((dx * sin + dy * cos) * c.zoom) / (H * 0.5))
        most = Math.max(most, 1 - clamp((away - 0.35) / 0.65))
      }
      return most
    }
    goneAfter = []
    for (const { circles, dot } of GROUPS) {
      const list = dot < 0 ? circles : [...circles, N + dot]
      const built = Math.max(...list.map((i) => cue(i) + ready(i))) + JOIN
      const latest = Math.min(...list.map(cue)) + LOOP - 1900
      const seen: number[] = []
      for (let t = built; t <= latest + 900; t += 100) seen.push(visible(list, t))
      let at = built, least = Infinity
      for (let k = 2; built + k * 100 <= latest; k++) {
        const most = Math.max(...seen.slice(k, k + 10))
        if (most < least - 0.001) { least = most; at = built + k * 100 }
      }
      for (const i of list) goneAfter[i] = at + 400 - cue(i)
    }
  }

  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; dpr = window.devicePixelRatio || 1
    for (const c of [canvas, under]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr) }
    u = (380 * Math.min(1, W / 900)) / 28
    cx = W / 2; cy = H * 0.42
    const place = (r: number) => ([c, row]: number[]) => ({ x: cx + (c - 2) * PITCH * u, y: cy + (row - 2) * PITCH * u, r: r * u })
    home = [...CELLS.map(place(RADIUS)), ...DOTS.map(place(DOT))]
    // Guides: the grid's centre lines, the outer edges of the circles, and the outer edges of the two dots.
    const lines = [-2, -1, 0, 1, 2].map((n) => n * PITCH), edge = 2 * PITCH + RADIUS, dot = 2 * PITCH + DOT
    guides = [...[...lines, -edge, edge].map((v) => [0, v]), ...[...lines, -edge, edge, -dot, dot].map((v) => [1, v])]
    if (W) planExits()
  }

  const view = (c: CanvasRenderingContext2D, cam: Cam) => {
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.translate(cx, cy); c.rotate(cam.turn); c.scale(cam.zoom, cam.zoom); c.translate(-cam.x, -cam.y)
  }

  const drawGuides = (t: number, cam: Cam) => {
    const reach = Math.max(W, H) * 3
    back.setTransform(dpr, 0, 0, dpr, 0, 0); back.clearRect(0, 0, W, H)
    view(back, cam)
    back.lineWidth = 0.5 / cam.zoom
    back.strokeStyle = colors.guide
    guides.forEach(([down, v], i) => {
      const half = out((t - late[i]) / GUIDE) * reach, at = v * u
      if (!half) return
      back.beginPath()
      if (down) { back.moveTo(cx + at, cy - half); back.lineTo(cx + at, cy + half) }
      else { back.moveTo(cx - half, cy + at); back.lineTo(cx + half, cy + at) }
      back.stroke()
    })
    // Kept to a band around the mark.
    back.setTransform(dpr, 0, 0, dpr, 0, 0)
    const inner = 13.75 * u + 60, outer = inner + 200, band = back.createLinearGradient(0, 0, W, 0)
    for (const [x, a] of [[cx - outer, 0], [cx - inner, 1], [cx + inner, 1], [cx + outer, 0]]) band.addColorStop(clamp(x / W), `rgb(0 0 0 / ${a})`)
    back.globalCompositeOperation = 'destination-in'; back.fillStyle = band; back.fillRect(0, 0, W, H); back.globalCompositeOperation = 'source-over'
    main.setTransform(dpr, 0, 0, dpr, 0, 0); main.drawImage(under, 0, 0, W, H)
  }

  const spinLeft = (sweep: number) => (1 - out(sweep / 0.9)) * 3 * Math.PI
  const rounding = (d: number) => inOut((d - SWELL_AT) / SWELL)

  /** One dotted circle, as far as it has come, in its own way. */
  const traceCircle = ({ x, y, r }: Round, sweep: number, way: Way | null, d: number) => {
    const arc = (from: number, to: number, left = false) => { main.moveTo(x + r * Math.cos(from), y + r * Math.sin(from)); main.arc(x, y, r, from, to, left) }
    if (way === 'split') { arc(TOP, TOP + sweep * Math.PI); arc(TOP, TOP - sweep * Math.PI, true) }
    else if (way === 'spin') { const turn = spinLeft(sweep); arc(TOP + turn, TOP + turn + clamp(sweep / 0.35) * TAU) }
    else if (way === 'square') {
      const bow = rounding(d), steps = 96 * sweep
      for (let k = 0; k <= Math.ceil(steps); k++) {
        const a = TOP + (Math.min(k, steps) / 96) * TAU, far = r * mix(1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), 1, bow)
        main[k ? 'lineTo' : 'moveTo'](x + far * Math.cos(a), y + far * Math.sin(a))
      }
    } else arc(TOP, TOP + sweep * TAU)
  }

  /** A join is drawn as one pen stroke: out along one edge, back along the other, with a curve into each circle. */
  const traceJoin = (a: Round, b: Round, grow: number) => {
    const r = RADIUS * u, h = HALF * u, f = FILLET * u, long = Math.hypot(b.x - a.x, b.y - a.y)
    const fx = Math.sqrt((r + f) ** 2 - (h + f) ** 2), bend = Math.atan2(fx, h + f), arc = f * bend, flat = long - 2 * fx, edge = 2 * arc + flat
    main.save()
    main.translate(a.x, a.y); main.rotate(Math.atan2(b.y - a.y, b.x - a.x))
    for (const side of [-1, 1]) {
      const [from, to] = side < 0 ? [0, Math.min(2 * grow * edge, edge)] : [edge - Math.max(0, 2 * grow * edge - edge), edge]
      if (to <= from) continue
      // Walk the edge in small steps: curve, straight, curve.
      const steps = Math.ceil((to - from) / 1.5)
      for (let k = 0; k <= steps; k++) {
        const d = from + ((to - from) * k) / steps, inFirst = d < arc, inLast = d > arc + flat
        const turn = inFirst ? bend - d / f : inLast ? (d - arc - flat) / f : 0
        const px = inFirst ? fx - f * Math.sin(turn) : inLast ? long - fx + f * Math.sin(turn) : fx + d - arc
        main[k ? 'lineTo' : 'moveTo'](px, side * (h + f - f * Math.cos(turn)))
      }
    }
    main.restore()
  }

  /** The tiny live numbers on a circle while it draws. */
  const drawNotes = (i: number, d: number, sweep: number, c: Round, zoom: number) => {
    const way = wayOf(i)!, px = 1 / zoom, { x, y, r } = c, full = home[i]
    const show = soft(d / 150) * (1 - soft((d - READY[way] - (way === 'grow' || way === 'tangent' ? 400 : 0) - 700) / 400))
    if (show <= 0 || sweep <= 0) return
    main.globalAlpha = show
    const label = (text: string, ax: number, ay: number, ox: number, oy: number) => {
      main.textAlign = ox > 0.3 ? 'left' : ox < -0.3 ? 'right' : 'center'; main.textBaseline = 'middle'
      main.fillText(text, ax + ox * 8 * px, ay + oy * 8 * px)
    }
    const list = (lines: string[], at: { x: number; y: number } = c) => {
      main.textAlign = 'center'; main.textBaseline = 'top'
      lines.forEach((line, k) => main.fillText(line, at.x, at.y + (6 + 11 * k) * px))
    }
    const line = (...p: number[]) => { main.beginPath(); for (let k = 0; k < p.length; k += 4) { main.moveTo(p[k], p[k + 1]); main.lineTo(p[k + 2], p[k + 3]) } main.stroke() }
    const ring = () => { main.beginPath(); main.arc(full.x, full.y, full.r, 0, TAU); main.stroke() }
    const dot = (ax: number, ay: number, size: number) => main.fillRect(ax - (size * px) / 2, ay - (size * px) / 2, size * px, size * px)
    const hand = (a: number, text: string) => { line(x, y, x + r * Math.cos(a), y + r * Math.sin(a)); label(text, x + r * Math.cos(a), y + r * Math.sin(a), Math.cos(a), Math.sin(a)) }
    const deg = (v: number) => `${v.toFixed(1)}°`
    const centre = `${num((x - cx) / u)}, ${num((y - cy) / u)}`, radius = `r ${num(r / u, 3)}`, S = Math.SQRT1_2

    if (way === 'polar') {
      hand(TOP + sweep * TAU, `θ ${deg(sweep * 360)}`)
      list([centre, radius, `s ${num((r / u) * sweep * TAU, 3)}`])
    } else if (way === 'split') {
      for (const side of [1, -1]) hand(TOP + side * sweep * Math.PI, `${side > 0 ? '+' : '−'}${deg(sweep * 180)}`)
      list([centre, radius, `2 × ${deg(sweep * 180)}`])
    } else if (way === 'spin') {
      const turn = spinLeft(sweep), a = TOP + turn, ax = x + r * Math.cos(a), ay = y + r * Math.sin(a)
      dot(ax, ay, 3); label(`↻ ${deg((turn * 180) / Math.PI)}`, ax, ay, Math.cos(a), Math.sin(a))
      list([centre, radius])
    } else if (way === 'square') {
      const bow = rounding(d), corners = soft((d - 1000) / 300) * (1 - soft((d - SWELL_AT - SWELL) / 300)), far = r * mix(1.15, 0.6, bow)
      main.globalAlpha = show * corners
      for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) dot(x + far * S * sx, y + far * S * sy, 3)
      label(num(far / u, 3), x + far * S, y - far * S, S, -S)
      main.globalAlpha = show
      list([centre, radius, `κ ${num((bow * u) / r, 3)}`])
    } else if (way === 'grow') {
      // Its full size waits as a fine ring, a short line measures the gap, then the circle swells to meet it.
      const ghost = soft((d - 1000) / 300) * (1 - soft((d - SWELL_AT - SWELL + 100) / 300)), reach = soft((d - 1300) / 400), gap = full.r - r
      main.globalAlpha = show * ghost * 0.5; ring()
      main.globalAlpha = show * ghost
      if (reach > 0 && gap > 0.5 * px) {
        const ax = x + r * S, ay = y - r * S, bx = ax + gap * reach * S, by = ay - gap * reach * S, t = 2.5 * px * S
        line(ax, ay, bx, by, ax - t, ay - t, ax + t, ay + t, bx - t, by - t, bx + t, by + t)
        label(`+${num(gap / u, 3)}`, (ax + bx) / 2, (ay + by) / 2, 1, 0)
      }
      main.globalAlpha = show
      list([centre, radius, `R ${num(full.r / u, 3)}`])
    } else {
      const there = soft((d - 1000) / 300) * (1 - soft((d - 2200) / 300)), gap = full.y - y
      main.globalAlpha = show * there * 0.5; ring()
      main.globalAlpha = show * there
      if (gap > 0.5 * px) { line(x, y, full.x, full.y); dot(full.x, full.y, 2.5); label(`Δ ${num(gap / u, 3)}`, x, (y + full.y) / 2, 1, 0) }
      main.globalAlpha = show
      list([centre, radius], full)
    }
    main.globalAlpha = 1
  }

  /** Once a circle is complete, a blue line with a glow runs round it and cools down to grey. */
  const drawTrace = (c: Round, d: number, sweep: number, zoom: number) => {
    const run = inOut(d / TRACE)
    if (run <= 0) return
    const tail = mix(0.15, 1, out((d - TRACE) / 250)), cool = inOut((d - TRACE) / TO_GREY)
    const blue = rgb(colors.trace), grey = rgb(colors.rest), now = blue.map((v, k) => Math.round(mix(v, grey[k], cool))).join(' ')
    const fade = main.createConicGradient(TOP, c.x, c.y)
    fade.addColorStop(0, `rgb(${now} / ${tail})`); fade.addColorStop(Math.max(run, 0.001), `rgb(${now})`); fade.addColorStop(1, `rgb(${now})`)
    main.lineWidth = 1.5 / zoom
    main.strokeStyle = fade
    main.shadowColor = `rgb(${blue.join(' ')} / ${0.9 * (1 - cool)})`
    main.shadowBlur = 5 * dpr
    main.beginPath(); main.arc(c.x, c.y, c.r, TOP, TOP + Math.min(run, sweep) * TAU); main.stroke()
    main.shadowColor = 'transparent'; main.shadowBlur = 0
  }

  /** A soft oval: full in the middle where the camera holds, nothing at the sides. */
  const vignette = () => {
    const across = W * 0.4, down = H * 0.5
    main.setTransform((dpr * across) / down, 0, 0, dpr, dpr * cx, dpr * cy)
    const fade = main.createRadialGradient(0, 0, 0, 0, 0, down)
    fade.addColorStop(0.35, '#000'); fade.addColorStop(1, 'transparent')
    main.globalCompositeOperation = 'destination-in'; main.fillStyle = fade; main.fillRect(-1e4, -1e4, 2e4, 2e4); main.globalCompositeOperation = 'source-over'
  }
  const dashes = (zoom: number) => { main.lineWidth = 1 / zoom; main.strokeStyle = colors.dash; main.setLineDash([2 / zoom, 2.5 / zoom]) }

  /** One moment of the tour, `ms` after it began. */
  const draw = (ms: number) => {
    if (!W) return
    const t = ms % LOOP, cam = camera(t), { zoom } = cam
    main.setTransform(dpr, 0, 0, dpr, 0, 0); main.clearRect(0, 0, W, H)
    drawGuides(ms, cam)

    const now = home.map((h, i) => {
      const d = since(i, t), way = wayOf(i), time = drawTime(i)
      const sweep = Math.min(time === 1000 ? soft(d / time) : inOut(d / time), 1 - inOut((d - goneAfter[i]) / UNWIND))
      const size = way === 'grow' ? mix(0.7, 1, rounding(d)) : way === 'tangent' ? mix(0.55, 1, inOut((d - 1300) / 900)) : 1
      return { d, way, sweep, at: { x: h.x, y: way === 'tangent' ? h.y - (1 - size) * h.r : h.y, r: h.r * size } }
    })
    view(main, cam)
    dashes(zoom)
    main.beginPath()
    for (const { at, sweep, way, d } of now) if (sweep > 0) traceCircle(at, sweep, way, d)
    main.stroke()
    main.beginPath()
    for (const { circles, joins } of GROUPS) {
      const built = Math.max(...circles.map((i) => t - now[i].d + ready(i))), first = now[circles[0]].d
      const grow = Math.min(inOut((t - built) / JOIN), 1 - soft((first - goneAfter[circles[0]] + 400) / 400))
      if (grow > 0) for (const [a, b] of joins) traceJoin(home[a], home[b], grow)
    }
    main.stroke()
    main.setLineDash([])
    now.forEach(({ at, sweep, d }, i) => { if (sweep > 0) drawTrace(at, d - ready(i), sweep, zoom) })
    main.font = `${8 / zoom}px ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace`
    main.lineWidth = 0.5 / zoom
    main.strokeStyle = main.fillStyle = colors.note
    now.forEach(({ at, sweep, d }, i) => { if (i < N) drawNotes(i, d, sweep, at, zoom) })
    vignette()
  }

  /** The finished mark, level and whole, with its construction under it. For reduced motion and for a resting tile. */
  const still = () => {
    if (!W) return
    const cam = { x: cx, y: cy - 40, zoom: 1, turn: 0 }
    main.setTransform(dpr, 0, 0, dpr, 0, 0); main.clearRect(0, 0, W, H)
    drawGuides(Infinity, cam)
    view(main, cam)
    dashes(1)
    const joins = GROUPS.flatMap((g) => g.joins)
    main.beginPath()
    for (const h of home) traceCircle(h, 1, null, 0)
    main.stroke()
    // The outline: circles stay open where a join enters them.
    const r = RADIUS * u, h = HALF * u, f = FILLET * u, open = Math.atan2(h + f, Math.sqrt((r + f) ** 2 - (h + f) ** 2))
    main.setLineDash([]); main.strokeStyle = colors.solid
    main.beginPath()
    for (const [a, b] of joins) traceJoin(home[a], home[b], 1)
    home.forEach((c, i) => {
      const cuts = joins.flatMap(([a, b]) => (a === i ? [[a, b]] : b === i ? [[b, a]] : [])).map(([a, b]) => Math.atan2(home[b].y - home[a].y, home[b].x - home[a].x)).sort((a, b) => a - b)
      if (!cuts.length) return traceCircle(c, 1, null, 0)
      cuts.forEach((cut, k) => {
        const from = cut + open, to = (cuts[k + 1] ?? cuts[0] + TAU) - open
        main.moveTo(c.x + c.r * Math.cos(from), c.y + c.r * Math.sin(from)); main.arc(c.x, c.y, c.r, from, to)
      })
    })
    main.stroke()
    vignette()
  }

  return { resize, draw, still }
}
