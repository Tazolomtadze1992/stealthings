/**
 * Dashed squares that are born behind the text, drift out along five paths and become cubes on the way.
 * Two layers: the dashed lines on a canvas behind the text, and the blue sides on canvases in front of it, one for
 * each way of mixing. A colour can only tint words it lies on top of, so the blue has to be in front.
 */
const LOOK = {
  most: 4, blue: 2,               // at most this many cubes at once, and how many of them are blue
  size: 52, vary: 0.19, grow: 0.2, // edge in px, how much it differs per cube, how much it grows on its way
  life: [7.5, 11.5], pace: 1.65,  // seconds of a life, and how much faster the whole scene runs
  gap: [0.4, 0.7],                // the next cube on the same path comes after this share of a life
  apart: 2.45,                    // cubes keep this many sizes between them
  extraBlue: 0.25,                // chance that a cube is blue when there are enough blue ones already
  born: 0.03, spread: 0.4, aside: 14, // how far along the path it is born, and how far off to the side
  curve: 0.35, bow: [0.08, 0.19], // one in three paths is bent, by this share of its length
  grown: [0.03, 0.7], past: 2.25, // the part of its life in which depth grows, and how far it springs past full
  fadeFrom: 0.1, eye: 520,
  spinY: [110, 200], spinX: [45, 105], spinZ: [-102, 24], // degrees over a whole life
  line: 0.5, dash: [2.5, 4],
}
/** The five paths: start x, start y, end x, end y. x is a share of half the width, y is px from the middle of the text. */
const PATHS = [[0.03, 72, -0.92, -240], [0.1, -11, 0.19, -189], [0.19, -6, 0.91, -127], [-0.47, 50, -0.97, 160], [0.3, 14, 0.57, 160]]
const STILL: [number, number, boolean][] = [[0, 0.52, false], [2, 0.5, true], [4, 0.55, false]] // nothing moves: path, age, blue

type P2 = [number, number]
type P3 = [number, number, number]
type Cube = { path: number; life: number; born: number; from: number; a: P2; b: P2; c: P2; blue: boolean; mix: number; size: number; spin: P3 }

const RAD = Math.PI / 180
const cut = (v: number) => Math.max(0, Math.min(1, v))
const soft = (a: number, b: number, v: number) => { const t = cut((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const between = (a: number, b: number) => a + Math.random() * (b - a)
const pick = (r: number[]) => between(r[0], r[1])
const spring = (t: number) => { const s = LOOK.past, u = t - 1; return u * u * ((s + 1) * u + s) + 1 } // goes past the end, then comes back
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

const CORNERS: P3[] = Array.from({ length: 8 }, (_, i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1])
const SIDES: { way: P3; at: number[] }[] = [{ way: [1, 0, 0], at: [1, 3, 7, 5] }, { way: [-1, 0, 0], at: [0, 2, 6, 4] }, { way: [0, 1, 0], at: [2, 3, 7, 6] }, { way: [0, -1, 0], at: [0, 1, 5, 4] }, { way: [0, 0, 1], at: [4, 5, 7, 6] }, { way: [0, 0, -1], at: [0, 1, 3, 2] }]
// corner, corner, the two sides it belongs to. The first four are the front square, in the order they are drawn on.
const EDGES = [[4, 5, 3, 4], [5, 7, 0, 4], [7, 6, 2, 4], [6, 4, 1, 4], [0, 1, 3, 5], [1, 3, 0, 5], [3, 2, 2, 5], [2, 0, 1, 5], [0, 4, 1, 3], [1, 5, 0, 3], [3, 7, 0, 2], [2, 6, 1, 2]]

export function createCubes(lines: HTMLCanvasElement, fills: HTMLCanvasElement[], text: HTMLElement) {
  const g = lines.getContext('2d')!, inks = fills.map((c) => c.getContext('2d')!)
  let W = 0, H = 0, box = { l: 0, r: 0, t: 0, b: 0 }, colour = { line: [0, 0, 0], forming: [0, 0, 0], blue: '#055efe' }
  let cubes: Cube[] = [], next = PATHS.map(() => 0), clock = 0, blueAgain = 0, raf = 0, last = 0

  function measure() {
    W = lines.offsetWidth; H = lines.offsetHeight
    const dpr = Math.min(2, devicePixelRatio || 1)
    for (const c of [lines, ...fills]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0) }
    const me = lines.getBoundingClientRect(), r = text.getBoundingClientRect(), zoom = me.width / W || 1
    box = { l: (r.left - me.left) / zoom, r: (r.right - me.left) / zoom, t: (r.top - me.top) / zoom, b: (r.bottom - me.top) / zoom }
    const css = getComputedStyle(lines), v = (n: string) => css.getPropertyValue(n).trim()
    colour = { line: rgb(v('--dash')), forming: rgb(v('--dash-forming')), blue: v('--cube') }
  }

  const age = (c: Cube) => (clock - c.born) / c.life
  /** Where it is at this share of its life: always drifting, a little faster later on. */
  const where = (c: Cube, t: number): P3 => {
    const q = c.from + (1 - c.from) * (0.75 * t + 0.25 * t * t), u = 1 - q
    return [u * u * c.a[0] + 2 * u * q * c.b[0] + q * q * c.c[0], u * u * c.a[1] + 2 * u * q * c.b[1] + q * q * c.c[1], q]
  }
  const strength = (t: number) => soft(0, 0.05, t) * (1 - soft(LOOK.fadeFrom, 1, t))

  function dream(path: number, old: number, blue: boolean): Cube {
    const [x0, y0, x1, y1] = PATHS[path], cx = (box.l + box.r) / 2, cy = (box.t + box.b) / 2, half = W / 2
    const ex = cx + x1 * half + between(-36, 36), ey = cy + y1 + between(-24, 24), dx = ex - cx - x0 * half, dy = ey - cy - y0, len = Math.hypot(dx, dy) || 1
    const off = between(-LOOK.aside, LOOK.aside), a: P2 = [cx + x0 * half - (dy / len) * off, cy + y0 + (dx / len) * off]
    const bow = Math.random() < LOOK.curve ? pick(LOOK.bow) * len * (Math.random() < 0.5 ? -1 : 1) : 0, life = pick(LOOK.life), way = () => (Math.random() < 0.5 ? -RAD : RAD)
    return {
      path, life, born: clock - old * life, from: LOOK.born + between(0, LOOK.spread), a, c: [ex, ey], b: [(a[0] + ex) / 2 - (dy / len) * bow, (a[1] + ey) / 2 + (dx / len) * bow],
      blue, mix: Math.floor(Math.random() * fills.length), size: LOOK.size * (1 + between(-LOOK.vary, LOOK.vary)), spin: [pick(LOOK.spinX) * way(), pick(LOOK.spinY) * way(), pick(LOOK.spinZ) * RAD],
    }
  }
  /** Looks ahead along both paths: how close will this one ever get to a cube that is already out? */
  function room(n: Cube) {
    let best = Infinity
    for (const o of cubes) for (let s = 0; s <= 7.7; s += 1.1) {
      const tn = age(n) + s / n.life, to = age(o) + s / o.life
      if (tn > 0.85 || to > 0.85) break
      const p = where(n, Math.max(0, tn)), q = where(o, Math.max(0, to))
      best = Math.min(best, Math.hypot(p[0] - q[0], p[1] - q[1]))
    }
    return best
  }
  const onText = (n: Cube) => [0, 0.12, 0.24].filter((s) => { const [x, y] = where(n, Math.min(1, Math.max(0, age(n)) + s)); return x > box.l && x < box.r && y > box.t && y < box.b }).length >= 2
  /** The first of 14 tries with enough room. `must` takes the roomiest one when none has. */
  function find(path: number, old: number, blue: boolean, must: boolean) {
    let best: Cube | null = null, most = -1
    for (let i = 0; i < 14; i++) {
      const n = dream(path, old, blue), r = room(n)
      if (blue && !must && !onText(n)) continue
      if (r >= LOOK.apart * LOOK.size) return n
      if (r > most) { most = r; best = n }
    }
    return must ? best : null
  }
  const showing = (floor: number, blue?: boolean) => cubes.filter((c) => (blue === undefined || c.blue === blue) && (age(c) < 0.06 || strength(age(c)) >= floor)).length
  const owed = () => showing(0.3, true) < LOOK.blue // a blue one is replaced while it still half shows, so there are always two

  function add(path: number, old = 0, must = false): Cube | null {
    const need = owed(), greyFull = () => !must && showing(0.1, false) >= LOOK.most - LOOK.blue
    if (!must && showing(need ? 0.3 : 0.1) >= LOOK.most) return null
    let made: Cube | null = null
    if (need || Math.random() < LOOK.extraBlue) {
      for (const p of [path, ...PATHS.keys()]) { made = find(p, old, true, false); if (made) break } // blue ones start over the words, on any path
      if (!made && need) { if (must) made = find(path, old, true, true); if (!made) return null }
    }
    if (!made && greyFull()) return null
    made ??= find(path, old, false, must)
    if (made) cubes.push(made)
    return made
  }

  function paint(c: Cube, t: number) {
    const [x, y, q] = where(c, t), alpha = strength(t), grow = cut((t - LOOK.grown[0]) / (LOOK.grown[1] - LOOK.grown[0])), deep = grow ? spring(grow) : 0
    const v = cut((t - LOOK.grown[0]) / (1 - LOOK.grown[0])), wound = (v - (1 - Math.exp(-5 * v)) / 5) / 0.8 // the turn winds up from rest, then stays even
    const [sx, cx, sy, cy, sz, cz] = c.spin.flatMap((a) => [Math.sin(a * wound), Math.cos(a * wound)])
    const turn = ([a, b, d]: P3): P3 => { const x1 = a * cy + d * sy, z1 = -a * sy + d * cy, y2 = b * cx - z1 * sx; return [x1 * cz - y2 * sz, x1 * sz + y2 * cz, b * sx + z1 * cx] }
    const h = (c.size / 2) * (1 + LOOK.grow * q), hz = h * deep
    const at = CORNERS.map(([a, b, d]) => { const p = turn([a * h, b * h, d * hz]), k = LOOK.eye / (LOOK.eye - p[2]); return [x + p[0] * k, y + p[1] * k] })
    const facing = SIDES.map(({ way }, i) => { // 1 when a side looks at you, 0 when it is turned away
      const n = turn(way), e = i < 4 ? h : hz, to = [-n[0] * e, -n[1] * e, LOOK.eye - n[2] * e]
      return cut(((n[0] * to[0] + n[1] * to[1] + n[2] * to[2]) / Math.hypot(...to) + 0.01) / 0.16)
    })
    const solid = soft(0, 0.06, deep), shade = grow > 0 && grow < 1 ? Math.sin(grow * Math.PI) : 0
    g.strokeStyle = c.blue ? colour.blue : `rgb(${colour.line.map((n, i) => Math.round(n + (colour.forming[i] - n) * shade)).join()})` // a touch darker while it forms
    g.lineWidth = LOOK.line; g.setLineDash(LOOK.dash)
    EDGES.forEach(([a, b, s1, s2], i) => {
      const seen = Math.max(facing[s1], facing[s2]) * (i < 4 ? 1 : solid), on = i < 4 ? cut((t / 0.01) * 4 - i) : 1 // the first square is drawn on edge by edge
      if (seen < 0.01 || !on) return
      g.globalAlpha = seen * alpha; g.beginPath(); g.moveTo(at[a][0], at[a][1]); g.lineTo(at[a][0] + (at[b][0] - at[a][0]) * on, at[a][1] + (at[b][1] - at[a][1]) * on); g.stroke()
    })
    if (!c.blue) return
    const ink = inks[c.mix]
    ink.fillStyle = colour.blue
    SIDES.forEach((s, i) => {
      const a = facing[i] * (i === 4 ? 1 : solid) * soft(0.55, 1, t / 0.01) * alpha
      if (a < 0.01) return
      ink.globalAlpha = a; ink.beginPath(); s.at.forEach((p) => ink.lineTo(at[p][0], at[p][1])); ink.fill()
    })
  }
  function draw(fixed?: number[]) {
    for (const c of [g, ...inks]) c.clearRect(0, 0, W, H)
    cubes.forEach((c, i) => paint(c, fixed ? fixed[i] : age(c)))
  }
  function tick(now: number) {
    raf = requestAnimationFrame(tick)
    clock += (Math.max(0, Math.min(50, now - last)) / 1000) * LOOK.pace; last = now
    if (clock >= blueAgain && owed()) { blueAgain = clock + 0.3; add(Math.floor(Math.random() * PATHS.length)) }
    PATHS.forEach((_, i) => { if (clock < next[i]) return; const c = add(i); next[i] = c ? clock + c.life * pick(LOOK.gap) : clock + 0.5 })
    cubes = cubes.filter((c) => age(c) < 1)
    draw()
  }
  return {
    /** Starts in the middle of the show: a cube already under way on each path, all of different ages. */
    restart() {
      measure(); cubes = []; clock = 0; blueAgain = 0
      next = PATHS.map((_, i) => { const c = showing(0.1) < LOOK.most ? add(i, (i * 0.17 + 0.04) % 0.5, true) : null; return c ? c.born + c.life * pick(LOOK.gap) : i * 0.7 })
      draw()
    },
    still() { measure(); cubes = []; for (const [p, , blue] of STILL) cubes.push(find(p, 0, blue, true)!); draw(STILL.map((s) => s[1])) },
    run(on: boolean) { if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick) } if (!on) { cancelAnimationFrame(raf); raf = 0 } },
  }
}
