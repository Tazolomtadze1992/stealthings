// Where every tile is at a given moment. Nothing is remembered between frames: ask for any time, get the same picture.
import type { Picture } from './pictures'

export const END = 2.2 // seconds: the wall stands still from here on
const PILE = 6, BEAT = 0.148 // photos in the pile, and the time between two of them
const BURST = 0.97, FLIGHT = 1.15 // when they fly off, and how long they travel

type Tile = { pic: Picture; u: number; v: number; w: number; h: number; tilt: number; dx: number; dy: number; pile: number }
export type Wall = { tiles: Tile[]; W: number; H: number; unit: number }

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const soft = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x) }
const out = (x: number, p: number) => 1 - (1 - clamp(x)) ** p

// The pile, from the first photo to the last: turn in degrees, and how far from the middle.
const POSE = [[33, 0.02, 0.05], [-20, -0.035, -0.02], [-7, 0.015, -0.015], [28, -0.005, -0.03], [-13, 0.012, -0.012], [34, -0.012, -0.008]]

/** Columns of tiles with even gaps, like bricks standing up. The middle six are the ones from the pile. */
export function buildWall(pics: Picture[], W: number, H: number): Wall {
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5
  const unit = Math.max(W, 640), w = unit * 0.128, gap = unit * 0.026, tiles: Tile[] = []
  const cols = Math.ceil((W * 0.85) / (w + gap)) + 1
  for (let c = -cols; c <= cols; c++) {
    let v = -H * 1.05 - (0.5 + random()) * w
    for (let r = 0; v < H * 0.95; r++) {
      const pic = pics[(((c + 20) * 13 + r * 5) % pics.length + pics.length) % pics.length], h = w * pic.tall
      tiles.push({ pic, u: c * (w + gap), v: v + h / 2, w, h, tilt: random() * 0.7, dx: random() * unit * 0.07, dy: random() * unit * 0.07, pile: -1 })
      v += h + gap
    }
  }
  const near = [...tiles].sort((a, b) => Math.hypot(a.u, a.v * 1.3) - Math.hypot(b.u, b.v * 1.3)).slice(0, PILE * 2).filter((_, i) => i % 2)
  near.forEach((t, i) => { t.pile = i })
  return { tiles: [...tiles.filter((t) => t.pile < 0), ...near], W, H, unit }
}

/** The six numbers canvas wants for "draw here, turned and slanted like this". */
function place(t: Tile, time: number, { W, H, unit }: Wall): number[] | null {
  const fly = out((time - BURST) / FLIGHT, 2) // 0 in the pile, 1 in the wall
  if (t.pile < 0 ? fly <= 0 : time < t.pile * BEAT) return null
  const loose = 1 - soft(time, BURST + 0.35, BURST + 1.08) // tiles stay crooked while they fly and only then line up
  const turn = -0.46 * (1 - soft(time, BURST + 0.1, BURST + 1.02)) // the whole wall arrives turned and swings into place
  const { u, v } = t, sin = Math.sin(turn), cos = Math.cos(turn)
  // The finished wall: leaning back (narrow at the top), rising to the left, and bent a little like a dome.
  // It starts as a plain flat grid and takes this shape while the tiles line up.
  const k = 1 - loose, x = u * (1 + ((0.24 * v) / H) * k) + 0.1 * v * k, y = v * (1 + ((0.1 * v) / H) * k) + (-0.13 * u + (0.15 * u * u) / unit) * k
  let X = (x * cos - y * sin + t.dx * loose) * fly, Y = (x * sin + y * cos + t.dy * loose) * fly
  let angle = turn + t.tilt * loose, size = 1 + 0.2 * loose
  if (t.pile >= 0) {
    const [deg, ox, oy] = POSE[t.pile], land = out((time - t.pile * BEAT) / 0.13, 3), tight = 1 - 0.24 * soft(time, 0.72, 1.06)
    const big = ((unit * 0.21) / t.w) * tight * (1.16 - 0.16 * land), still = clamp(fly * 1.25)
    X += ox * unit * tight * (1 - fly); Y += oy * unit * tight * (1 - fly)
    angle = (deg / 57.3) * (1 - still) + angle * still
    size = big * (1 - still) + size * still
  }
  // How the wall slants right here, coming in as the tiles line up.
  const a = 1 + ((0.24 * v) / H) * k, c = ((0.24 * u) / H + 0.1) * k, b = (-0.13 + (0.3 * u) / unit) * k, d = 1 + ((0.2 * v) / H) * k
  const sn = Math.sin(angle) * size, cs = Math.cos(angle) * size
  return [cs * a - sn * b, sn * a + cs * b, cs * c - sn * d, sn * c + cs * d, W / 2 + X, H / 2 + Y]
}

/**
 * Motion blur by hand: a fast tile is drawn a few times along the last bit of its way. The second copy at 1/2, the third
 * at 1/3 and so on, which adds up to an even mix of all of them.
 */
export function drawWall(g: CanvasRenderingContext2D, wall: Wall, time: number, scale: number) {
  const { W, H, tiles } = wall
  g.setTransform(scale, 0, 0, scale, 0, 0)
  g.globalAlpha = 1
  g.fillStyle = '#050505'
  g.fillRect(0, 0, W, H)
  for (const t of tiles) {
    const now = place(t, time, wall)
    if (!now) continue
    const reach = Math.max(t.w, t.h) * 1.6
    if (now[4] < -reach || now[4] > W + reach || now[5] < -reach || now[5] > H + reach) continue
    const before = time < END ? place(t, time - 0.026, wall) : null
    const far = before ? Math.hypot(now[4] - before[4], now[5] - before[5]) + Math.abs(now[1] - before[1]) * t.w * 0.5 : 0
    const copies = Math.min(6, 1 + Math.floor(far / 3.5))
    for (let i = 0; i < copies; i++) {
      const m = i === copies - 1 ? now : place(t, time - 0.026 * (1 - i / (copies - 1)), wall)
      if (!m) continue
      g.globalAlpha = 1 / (i + 1)
      g.setTransform(m[0] * scale, m[1] * scale, m[2] * scale, m[3] * scale, m[4] * scale, m[5] * scale)
      g.drawImage(t.pic.canvas, -t.w / 2, -t.h / 2, t.w, t.h)
    }
  }
}
