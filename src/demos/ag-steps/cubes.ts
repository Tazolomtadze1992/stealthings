/**
 * Dashed cubes that drift out from behind the open picture.
 * Each one starts as a flat dashed square near the middle, gets depth while it begins to turn, and is gone before it
 * reaches the edge of the panel. They are real boxes: eight corners, turned, drawn with a little perspective. Only
 * edges of a side that faces you are drawn, so a cube looks solid and not like a cage.
 * At most four at once, and a new one waits until there is room. Drawn on one canvas.
 */
const SET = { most: 4, size: 40, vary: 0.2, life: [7.5, 11.5], speed: 1.65, gap: [0.4, 0.7], focal: 520, start: 0.1, side: 12, apart: 2.45, formed: 0.7, spring: 2.25, edge: 56, grow: 0.2, ink: '#92939e' }
// From x, y to x, y, counted from the middle of the picture.
const RAYS = [[80, -60, 380, -360], [90, 40, 400, 110], [-90, -40, -400, -130], [-60, -80, -300, -420], [-80, 60, -390, 260], [60, 80, 300, 420]]
const CORNERS = Array.from({ length: 8 }, (_, i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1])
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
// Two corners, and the two sides that meet in that edge. The first four are the front square.
const EDGES = [[4, 5, 3, 4], [5, 7, 0, 4], [7, 6, 2, 4], [6, 4, 1, 4], [0, 1, 3, 5], [1, 3, 0, 5], [3, 2, 2, 5], [2, 0, 1, 5], [0, 4, 1, 3], [1, 5, 0, 3], [3, 7, 0, 2], [2, 6, 1, 2]]

type Cube = { born: number; life: number; q: number; path: number[]; size: number; spin: number[] }
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const coin = () => (Math.random() < 0.5 ? -1 : 1)

export function cubes(canvas: HTMLCanvasElement, middle: () => [number, number]) {
  const pen = canvas.getContext('2d')!
  let out: Cube[] = [], clock = 0, last = 0, raf = 0, w = 0, h = 0
  const next = RAYS.map(() => 0)

  // A bend in the path is one extra point, pulled to the side.
  const at = (c: Cube, t: number) => {
    const q = c.q + (1 - c.q) * (0.75 * t + 0.25 * t * t), u = 1 - q, [ax, ay, mx, my, bx, by] = c.path
    return [u * u * ax + 2 * u * q * mx + q * q * bx, u * u * ay + 2 * u * q * my + q * q * by, q]
  }
  const make = (ray: number, age: number): Cube => {
    const [cx, cy] = middle(), [x0, y0, x1, y1] = RAYS[ray]
    const bx = cx + x1 + rand(-36, 36), by = cy + y1 + rand(-24, 24), dx = bx - cx - x0, dy = by - cy - y0, len = Math.hypot(dx, dy)
    const off = rand(-SET.side, SET.side) / len, ax = cx + x0 - dy * off, ay = cy + y0 + dx * off
    const bow = Math.random() < 0.35 ? rand(0.08, 0.19) * coin() : 0, life = rand(SET.life[0], SET.life[1])
    return {
      born: clock - age * life, life, q: rand(0, SET.start), path: [ax, ay, (ax + bx) / 2 - dy * bow, (ay + by) / 2 + dx * bow, bx, by],
      size: SET.size * rand(1 - SET.vary, 1 + SET.vary), spin: [rand(110, 200) * coin(), rand(45, 105) * coin(), rand(-102, 24)].map((d) => (d * Math.PI) / 180),
    }
  }
  // Looks ahead along both paths: would these two ever come too close?
  const free = (c: Cube) => out.every((o) => {
    for (let s = 0; s < 8; s += 1.1) {
      const a = (clock + s - c.born) / c.life, b = (clock + s - o.born) / o.life
      if (a > 0.85 || b > 0.85) return true
      const p = at(c, Math.max(0, a)), r = at(o, Math.max(0, b))
      if (Math.hypot(p[0] - r[0], p[1] - r[1]) < SET.apart * SET.size) return false
    }
    return true
  })
  const strength = (c: Cube, t: number) => {
    const [x, y] = at(c, t)
    return smooth(0, 0.05, t) * (1 - smooth(0.9, 1, t)) * smooth(0, SET.edge, Math.min(x, w - x, y, h - y) - c.size * 0.7)
  }
  const add = (ray: number, age = 0) => {
    if (out.filter((c) => { const t = (clock - c.born) / c.life; return t < 0.06 || strength(c, t) > 0.1 }).length >= SET.most) return
    for (let i = 0; i < 14; i++) { const c = make(ray, age); if (free(c)) { out.push(c); return c } }
  }

  const draw = (c: Cube, t: number) => {
    const [x, y, q] = at(c, t), f = SET.focal, form = clamp((t - 0.03) / (SET.formed - 0.03)) - 1
    const depth = form <= -1 ? 0 : form * form * ((SET.spring + 1) * form + SET.spring) + 1 // a little past full, then back
    const v = clamp((t - 0.03) / 0.97), turn = (v - (1 - Math.exp(-5 * v)) / 5) / 0.8 // starts slowly, then steady
    const [sy, sx, sz] = c.spin.map((a) => Math.sin(a * turn)), [cy, cx, cz] = c.spin.map((a) => Math.cos(a * turn))
    const rot = ([a, b, d]: number[]) => {
      const x1 = a * cy + d * sy, z1 = d * cy - a * sy, y2 = b * cx - z1 * sx, z2 = b * sx + z1 * cx
      return [x1 * cz - y2 * sz, x1 * sz + y2 * cz, z2]
    }
    const half = (c.size / 2) * (1 + SET.grow * q), deep = half * depth
    const pts = CORNERS.map((p) => { const r = rot([p[0] * half, p[1] * half, p[2] * deep]), k = f / (f - r[2]); return [x + r[0] * k, y + r[1] * k] })
    const facing = SIDES.map((n, i) => {
      const r = rot(n), e = i < 4 ? half : deep, to = [-r[0] * e, -r[1] * e, f - r[2] * e]
      return clamp(((r[0] * to[0] + r[1] * to[1] + r[2] * to[2]) / Math.hypot(...to) + 0.01) / 0.16)
    })
    const shown = strength(c, t)
    EDGES.forEach(([a, b, s1, s2], i) => {
      const alpha = Math.max(facing[s1], facing[s2]) * (i < 4 ? 1 : smooth(0, 0.06, depth)) * shown
      if (alpha < 0.01) return
      pen.globalAlpha = alpha
      pen.beginPath(); pen.moveTo(pts[a][0], pts[a][1]); pen.lineTo(pts[b][0], pts[b][1]); pen.stroke()
    })
  }
  const size = () => {
    const k = Math.max(2, devicePixelRatio)
    w = canvas.offsetWidth; h = canvas.offsetHeight
    canvas.width = w * k; canvas.height = h * k
    pen.setTransform(k, 0, 0, k, 0, 0); pen.strokeStyle = SET.ink; pen.lineWidth = 0.5; pen.lineCap = 'square'; pen.setLineDash([3, 4])
  }
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!w) return
    clock += (last ? Math.min(50, now - last) : 16) * 0.001 * SET.speed
    last = now
    RAYS.forEach((_, r) => { if (clock >= next[r]) { const c = add(r); next[r] = clock + (c ? c.life * rand(SET.gap[0], SET.gap[1]) : 0.5) } })
    out = out.filter((c) => clock - c.born < c.life)
    pen.clearRect(0, 0, w, h)
    for (const c of out) draw(c, (clock - c.born) / c.life)
  }
  const watch = new ResizeObserver(size)
  watch.observe(canvas)
  size()
  // Begin in the middle of things: a few are already on their way.
  if (w) RAYS.forEach((_, r) => { const c = add(r, (r * 0.17 + 0.04) % 0.5); next[r] = c ? c.born + c.life * rand(SET.gap[0], SET.gap[1]) : r * 0.7 })
  raf = requestAnimationFrame(frame)
  return () => { cancelAnimationFrame(raf); watch.disconnect(); out = [] }
}
