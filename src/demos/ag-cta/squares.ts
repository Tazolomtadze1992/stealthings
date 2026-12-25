/**
 * The squares that fly over the headline. One canvas, no 3D library: a cube is eight corners that are turned and
 * then pushed apart or together by how near they are to you. All positions are in pixels of the section.
 */
const TIME = {
  first: 500, second: 2800, // ms until line one's first square leaves its place, and how much later line two follows
  fade: 300, fly: 1400,     // fading in where it starts, and flying over to the headline
  fillFrom: 0.82, fill: 280, // the white face comes in over the last part of the flight
  hold: 2800, home: 1300, away: 850, gap: 700, // it stays, goes home (or away when there is no room), and the next one waits
}
const REST = { size: 64, inset: 64, margin: 16 } // a waiting square: its size, how far in from the side line, how far from other things
const AIR = { rise: 70, bank: 14, twist: 5, settle: 0.6 } // how much a flying cube comes towards you, leans, turns, and swings past
const EDGE = { width: 0.75, dash: [3, 4], eye: 520 } // the dashed lines, and how far away the eye is

const RAD = Math.PI / 180
const cut = (p: number) => Math.max(0, Math.min(1, p))
const easeOut = (p: number) => 1 - (1 - p) ** 3
const easeIn = (p: number) => p ** 3
const easeInOut = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2)
/** Slow, fast, slow, with a small swing back at both ends. */
const swing = (p: number) => { const c = AIR.settle * 1.525; return p < 0.5 ? ((2 * p) ** 2 * ((c + 1) * 2 * p - c)) / 2 : ((2 * p - 2) ** 2 * ((c + 1) * (2 * p - 2) + c) + 2) / 2 }
const between = (a: number, b: number) => a + Math.random() * (b - a)
const side = () => (Math.random() < 0.5 ? -1 : 1)

type V = [number, number, number]
type Spot = { x: number; y: number }
type Box = Spot & { w: number; h: number }
type Square = { line: number; born: number; at: Spot; from: Spot; lifted: boolean; turns: V; turnsOut: V; lean: [number, number]; leanOut: [number, number]; to?: Spot; noRoom?: boolean }

/** Turn a point round a line that lies flat on the page, pointing to (kx, ky). */
const around = ([x, y, z]: V, kx: number, ky: number, a: number): V => {
  const c = Math.cos(a), s = Math.sin(a), d = (kx * x + ky * y) * (1 - c)
  return [x * c + ky * z * s + kx * d, y * c - kx * z * s + ky * d, z * c + (kx * y - ky * x) * s]
}
/** Turn a point in the page, like a wheel. */
const wheel = ([x, y, z]: V, a: number): V => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]

// Corner i: bit 1 right, bit 2 down, bit 4 far. Each side is four corners and the way it faces.
const SIDES: [number[], V][] = [[[0, 1, 3, 2], [0, 0, -1]], [[4, 5, 7, 6], [0, 0, 1]], [[0, 2, 6, 4], [-1, 0, 0]], [[1, 3, 7, 5], [1, 0, 0]], [[0, 1, 5, 4], [0, -1, 0]], [[2, 3, 7, 6], [0, 1, 0]]]
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
const TOUCH = EDGES.map(([a, b]) => SIDES.flatMap(([c], i) => (c.includes(a) && c.includes(b) ? [i] : [])))

export function createSquares(canvas: HTMLCanvasElement, title: HTMLElement, buttons: HTMLElement) {
  const g = canvas.getContext('2d')!, drawn = document.createElement('canvas'), o = drawn.getContext('2d')!
  let W = 0, H = 0, dpr = 1, S = 80, R = REST.size, lines: (Box & { line: number })[] = [], rules = [0, 0], keepClear: Box[] = []
  let colours = { face: '#fff', dash: '#92939e', ink: '#285df5' }
  let squares: Square[] = [], waiting: (Spot & { born: number } | null)[] = [null, null], next = [0, 0], t = 0, raf = 0, last = 0

  /** Reads the headline off the page and draws it once as an outline, letter by letter, exactly where the page put it. */
  function measure() {
    W = canvas.offsetWidth; H = canvas.offsetHeight; dpr = Math.min(2, devicePixelRatio || 1)
    for (const c of [canvas, drawn]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr) }
    const me = canvas.getBoundingClientRect(), zoom = me.width / W || 1 // zoom: in the gallery the piece is shown smaller
    const box = (r: DOMRect): Box => ({ x: (r.left - me.left) / zoom, y: (r.top - me.top) / zoom, w: r.width / zoom, h: r.height / zoom })
    const look = getComputedStyle(title), vars = getComputedStyle(canvas), range = document.createRange()
    const v = (name: string) => vars.getPropertyValue(name).trim()
    colours = { face: v('--ground'), dash: v('--dash'), ink: v('--outline') }
    rules = [parseFloat(getComputedStyle(canvas.parentElement!, '::before').left) || 0, parseFloat(getComputedStyle(canvas.parentElement!, '::after').left) || W]
    S = Math.round(parseFloat(look.lineHeight) * 1.25); R = Math.min(S, REST.size)
    lines = [...title.querySelectorAll('span')].flatMap((span, line) => { range.selectNodeContents(span); return [...range.getClientRects()].map((r) => ({ ...box(r), line })).filter((b) => b.w > 4) })
    keepClear = [title, buttons].map((el) => box(el.getBoundingClientRect()))

    // Drawn very big first and then shrunk: small letters are moved to whole pixels by the browser, big ones are not.
    const big = document.createElement('canvas'), b = big.getContext('2d')!, k = Math.ceil(300 / parseFloat(look.fontSize)), area = keepClear[0], pad = 4
    big.width = (area.w + pad * 2) * k; big.height = (area.h + pad * 2) * k
    b.setTransform(k, 0, 0, k, (pad - area.x) * k, (pad - area.y) * k)
    b.font = `${look.fontWeight} ${look.fontSize} ${look.fontFamily}`; b.lineWidth = 2; b.lineJoin = 'round'; b.strokeStyle = colours.ink
    const up = b.measureText('Mg').fontBoundingBoxAscent, walk = document.createTreeWalker(title, NodeFilter.SHOW_TEXT), letters: [string, number, number][] = []
    for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) for (let i = 0; i < n.data.length; i++) {
      if (!n.data[i].trim()) continue
      range.setStart(n, i); range.setEnd(n, i + 1)
      const at = box(range.getBoundingClientRect())
      letters.push([n.data[i], at.x, Math.round(at.y + up)])
    }
    // A thick line round every letter, then the letters themselves are cut out of it: only the outer half stays. (The
    // font builds some letters from overlapping pieces, and a plain outline would show where they cross.)
    letters.forEach((l) => b.strokeText(...l))
    b.globalCompositeOperation = 'destination-out'
    letters.forEach((l) => b.fillText(...l))
    o.setTransform(dpr, 0, 0, dpr, 0, 0); o.clearRect(0, 0, W, H); o.imageSmoothingQuality = 'high'
    o.drawImage(big, area.x - pad, area.y - pad, area.w + pad * 2, area.h + pad * 2)
  }

  /* ---- drawing */
  const pen = (alpha: number) => { g.globalAlpha = alpha; g.lineWidth = EDGE.width; g.strokeStyle = colours.dash; g.setLineDash(EDGE.dash) }
  /** A box seen with depth. deep 1 is a cube, 0 a flat square. Only edges of sides that look at you are drawn. */
  function solid(cx: number, cy: number, size: number, deep: number, turn: (p: V) => V, alpha: number, lift = 0) {
    if (alpha <= 0.01) return
    const h = size / 2, d = Math.max(0.0001, deep) * h
    const at = Array.from({ length: 8 }, (_, i) => { const [x, y, z] = turn([i & 1 ? h : -h, i & 2 ? h : -h, i & 4 ? d : -d]), k = EDGE.eye / (EDGE.eye + z - lift); return [cx + x * k, cy + y * k] })
    const seen = SIDES.map(([, way]) => cut(-turn(way)[2] * 3))
    EDGES.forEach(([a, b], i) => {
      const v = Math.max(...TOUCH[i].map((s) => seen[s])) * alpha
      if (v < 0.02) return
      pen(v); g.beginPath(); g.moveTo(at[a][0], at[a][1]); g.lineTo(at[b][0], at[b][1]); g.stroke()
    })
  }
  /** The flat square's inside: the ground colour hides the headline, the outline takes its place. */
  function face(p: Spot, alpha: number) {
    if (alpha <= 0) return
    g.save(); g.beginPath(); g.rect(p.x, p.y, S, S); g.clip()
    g.globalAlpha = alpha; g.fillStyle = colours.face; g.fillRect(p.x, p.y, S, S); g.drawImage(drawn, 0, 0, W, H); g.restore()
  }
  const frame = (p: Spot, size: number, alpha: number) => { pen(alpha); g.strokeRect(p.x + 0.5, p.y + 0.5, size - 1, size - 1) }
  /** One flight between two places: lifts off flat, is a cube in the air, rolls over once like a die, lands flat. */
  function flight(a: Spot, sa: number, b: Spot, sb: number, p: number, lean: [number, number]) {
    const e = easeInOut(p), x0 = a.x + sa / 2, y0 = a.y + sa / 2, dx = b.x + sb / 2 - x0, dy = b.y + sb / 2 - y0
    const way = Math.round(Math.atan2(dy, dx) / (Math.PI / 2)) * (Math.PI / 2), ux = Math.cos(way), uy = Math.sin(way) // rolls over one of its edges, so it comes down straight
    const deep = easeOut(cut(p / 0.3)) * (1 - easeInOut(cut((p - 0.65) / 0.35))), air = Math.sin(Math.PI * p)
    const over = Math.PI * swing(cut((p - 0.08) / 0.84)), bank = lean[0] * AIR.bank * RAD * air, twist = lean[1] * AIR.twist * RAD * air
    solid(x0 + dx * e, y0 + dy * e, sa + (sb - sa) * e, deep, (v) => wheel(around(around(v, uy, -ux, over), ux, uy, bank), twist), 1, AIR.rise * air)
  }
  function paint(q: Square) {
    const age = t - q.born, c = S / 2, fill = easeOut(cut((age - TIME.fly * TIME.fillFrom) / TIME.fill))
    const tumble = ([a, b, w]: V, k: number) => (v: V) => wheel(around(around(v, 1, 0, a * k), 0, 1, b * k), w * k)
    if (age < TIME.fly) {
      const p = age / TIME.fly
      face(q.at, fill)
      if (q.lifted) return flight(q.from, R, q.at, S, p, q.lean)
      const e = easeInOut(p) // no waiting square on this line: it comes in from a little way out, tumbling
      solid(q.from.x + (q.at.x + c - q.from.x) * e, q.from.y + (q.at.y + c - q.from.y) * e, S, 1 - easeInOut(cut((p - 0.35) / 0.65)), tumble(q.turns, 1 - easeInOut(cut(p * 1.1))), cut(age / TIME.fade))
      return
    }
    const out = age - TIME.fly - TIME.hold
    if (out < 0) { face(q.at, fill); frame(q.at, S, 1); return }
    if (!q.to) leave(q)
    if (!q.noRoom) { const p = cut(out / TIME.home); face(q.at, 1 - easeOut(cut(p / 0.15))); flight(q.at, S, q.to!, R, p, q.leanOut); return }
    const p = cut(out / TIME.away), e = easeIn(p)
    face(q.at, 1 - easeOut(cut(p / 0.15)))
    solid(q.at.x + c + (q.to!.x - q.at.x) * e, q.at.y + c + (q.to!.y - q.at.y) * e, S, easeOut(cut(p / 0.4)), tumble(q.turnsOut, 1.6 * e), 1 - easeIn(cut((p - 0.55) / 0.45)))
  }
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H)
    waiting.forEach((w) => w && frame(w, R, cut((t - w.born) / TIME.fade)))
    squares.forEach(paint)
    g.globalAlpha = 1
  }

  /* ---- choosing places */
  const middle = () => ({ x: keepClear[0].x + keepClear[0].w / 2, y: keepClear[0].y + keepClear[0].h / 2 })
  /** Somewhere over this line of the headline, not close to the other square. */
  function over(line: number): Spot | null {
    const mine = lines.filter((l) => l.line === line)
    for (let k = 0; k < 20 && mine.length; k++) {
      let left = Math.random() * mine.reduce((a, l) => a + l.w, 0)
      const l = mine.find((m) => (left -= m.w) <= 0) ?? mine[0]
      const p = { x: Math.round(l.x + S * 0.3 + Math.random() * Math.max(0, l.w - S * 0.6) - S / 2), y: Math.round(l.y + l.h * between(0.36, 0.56) - S / 2) }
      if (squares.every((q) => Math.hypot(q.at.x - p.x, q.at.y - p.y) > S * 1.4)) return p
    }
    return null
  }
  /** A place to wait at one side, at any height, clear of the words, the buttons and the other square. */
  function beside(way: number, others: (Spot | null | undefined)[]): Spot | null {
    const m = REST.margin, x = Math.round(way < 0 ? rules[0] + REST.inset : rules[1] - REST.inset - R), taken = [...keepClear, ...others.flatMap((b) => (b ? [{ x: b.x, y: b.y, w: R, h: R }] : []))]
    for (let k = 0; k < 30; k++) {
      const y = Math.round(between(m, Math.max(m, H - R - m)))
      if (taken.every((b) => x + R + m <= b.x || b.x + b.w + m <= x || y + R + m <= b.y || b.y + b.h + m <= y)) return { x, y }
    }
    return null
  }
  function leave(q: Square) {
    const off = q.at.x + S / 2 - middle().x, others = [...waiting.filter((_, i) => i !== q.line), ...squares.filter((s) => s.line !== q.line).map((s) => s.to)]
    q.to = beside(Math.abs(off) < 4 ? side() : Math.sign(off), others) ?? undefined
    if (q.to) return
    q.noRoom = true // a phone: nothing fits beside the headline, so it shoots off the side it came from
    const far = between(180, 300), xs = lines.map((l) => l.x), xe = lines.map((l) => l.x + l.w)
    q.to = { x: q.from.x < q.at.x + S / 2 ? Math.min(...xs) - S - far : Math.max(...xe) + far, y: q.at.y + between(-36, 36) }
  }
  function outside(p: Spot): Spot {
    const m = middle(), c = S / 2, d = between(230, 330), bend = between(-0.45, 0.45), keep = c + 8
    let dx = p.x + c - m.x; const dy = (p.y + c - m.y) * 0.35
    if (Math.abs(dx) < S) dx = (Math.abs(dx) < 4 ? side() : Math.sign(dx)) * S
    const len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len
    return { x: Math.max(keep, Math.min(W - keep, p.x + c + (ux - uy * bend) * d)), y: Math.max(keep, Math.min(H - keep, p.y + c + (uy + ux * bend) * d)) }
  }
  function send(line: number) {
    const at = over(line), w = waiting[line]
    if (!at) return false
    waiting[line] = null
    const turns = (): V => [side() * between(40, 95) * RAD, side() * between(40, 95) * RAD, side() * between(15, 50) * RAD]
    squares.push({ line, born: t, at, from: w ?? outside(at), lifted: !!w, turns: turns(), turnsOut: turns(), lean: [side(), side()], leanOut: [side(), side()] })
    return true
  }

  function step(ms: number) {
    t += ms
    squares = squares.filter((q) => {
      const age = t - q.born - TIME.fly - TIME.hold
      if (age >= 0 && !q.to) leave(q)
      if (age < (q.noRoom ? TIME.away : TIME.home)) return true
      if (q.to && !q.noRoom) waiting[q.line] = { ...q.to, born: -1e9 }
      next[q.line] = t + TIME.gap
      return false
    })
    next.forEach((when, line) => { if (t >= when && !squares.some((q) => q.line === line) && !send(line)) next[line] = t + 200 })
  }
  const tick = (now: number) => { raf = requestAnimationFrame(tick); step(Math.max(0, Math.min(64, now - last))); last = now; draw() }
  const stop = () => { cancelAnimationFrame(raf); raf = 0 }

  return {
    /** From the top: both lines get a waiting square at a side, then take turns. */
    restart() {
      measure(); t = 0; squares = []; next = [TIME.first, TIME.first + TIME.second]; waiting = [null, null]
      for (const i of [0, 1]) { const p = beside(side(), waiting); if (p) waiting[i] = { ...p, born: 0 } }
      draw()
    },
    run(on: boolean) { if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick) } if (!on) stop() },
    /** Nothing moves: two squares over the end of line one and the start of line two. */
    still() {
      stop(); measure(); squares = []; waiting = [null, null]; draw()
      const a = lines.filter((l) => l.line === 0).pop(), b = lines.find((l) => l.line === 1)
      for (const p of [a && { x: a.x + a.w - S * 0.82, y: a.y + a.h / 2 - S * 0.62 }, b && { x: b.x - S * 0.1, y: b.y + b.h / 2 - S * 0.5 }]) if (p) { const q = { x: Math.round(p.x), y: Math.round(p.y) }; face(q, 1); frame(q, S, 1) }
      g.globalAlpha = 1
    },
  }
}
