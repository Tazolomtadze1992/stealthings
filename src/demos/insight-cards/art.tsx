import { useEffect } from 'react'
import { animate, motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'motion/react'
import { PIE, SEA } from './point'

// The three drawings. Each is 300 x 370, the size of a card, and is worked out from one number: a day or an angle.
// `still` is true when the visitor asked for less movement: then the drawing jumps straight to the answer.

type Pt = readonly [x: number, y: number]
type Art = { value: number; still: boolean }
const path = (pts: Pt[]) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z'
const add = (...pts: Pt[]): Pt => [pts.reduce((s, p) => s + p[0], 0), pts.reduce((s, p) => s + p[1], 0)]

/** Follows `value` softly, from wherever it is now. */
function useFollow(value: number, still: boolean): MotionValue<number> {
  const v = useSpring(value, { stiffness: 190, damping: 24 })
  useEffect(() => { if (still) v.jump(value); else v.set(value) }, [value, still, v])
  return v
}

/* ---------- 1. Bars ---------- */

const DAYS = [57, 72, 58, 84, 48, 28, 17]
const ALONG: Pt = [20, 7], BACK: Pt = [17, -9] // the two floor directions, seen from above at an angle
const foot = (i: number): Pt => [62 + 23.4 * i, 256 + 8 * i]
const up = (h: number): Pt => [0, -h]
const ballAt = (i: number): Pt => add(foot(i), up(DAYS[i] + 32), [18.5, -1])

export function Bars({ value, still }: Art) {
  const [tx, ty] = ballAt(value)
  const x = useMotionValue(tx), y = useMotionValue(ty)
  useEffect(() => {
    if (still) { x.jump(tx); y.jump(ty); return }
    if (x.get() === tx && y.get() === ty) return
    // A hop: sideways in one go, upwards first and then down onto the new bar.
    const a = animate(x, tx, { duration: 0.42, ease: [0.3, 0, 0.3, 1] })
    const b = animate(y, [y.get(), Math.min(y.get(), ty) - 20, ty], { duration: 0.46, times: [0, 0.45, 1], ease: ['easeOut', 'easeIn'] })
    return () => { a.stop(); b.stop() }
  }, [tx, ty, still, x, y])
  return (
    <>
      <radialGradient id="insight-cards-glow"><stop offset="0.2" stopColor="var(--hot)" stopOpacity="0.5" /><stop offset="1" stopColor="var(--hot)" stopOpacity="0" /></radialGradient>
      {DAYS.map((h, i) => {
        const a = foot(i), b = add(a, ALONG), c = add(b, BACK), t = up(h)
        return (
          <g key={i} className="insight-cards-solid" data-on={i === value}>
            <path d={path([a, b, add(b, t), add(a, t)])} />
            <path d={path([b, c, add(c, t), add(b, t)])} />
            <path className="insight-cards-top" d={path([add(a, t), add(b, t), add(c, t), add(a, BACK, t)])} />
          </g>
        )
      })}
      <motion.g style={{ x, y }}>
        <circle r="24" fill="url(#insight-cards-glow)" />
        <circle r="8.5" fill="var(--hot)" />
      </motion.g>
    </>
  )
}

/* ---------- 2. Pie ---------- */

const onPie = (a: number, dy = 0): Pt => [PIE.x + PIE.rx * Math.cos(a), PIE.y + PIE.ry * Math.sin(a) + dy]

/** Four corners, always listed the same way round, so overlapping pieces add up instead of making holes. */
const quad = (pts: Pt[]) => {
  const area = pts.reduce((s, [x, y], i) => { const [nx, ny] = pts[(i + 1) % pts.length]; return s + x * ny - nx * y }, 0)
  return path(area < 0 ? [...pts].reverse() : pts)
}

/** The raised slice around angle `a`: its flat top, and its sides (the shape pushed down by the thickness). */
function slice(a: number) {
  const move: Pt = [Math.cos(a) * PIE.out, Math.sin(a) * PIE.out * (PIE.ry / PIE.rx) - PIE.lift]
  const rim = Array.from({ length: 17 }, (_, i) => add(onPie(a - PIE.half + (PIE.half * 2 * i) / 16), move))
  const shape = [add([PIE.x, PIE.y], move), ...rim]
  const down = (p: Pt): Pt => [p[0], p[1] + PIE.thick + 7]
  return { top: path(shape), side: shape.map((p, i) => { const q = shape[(i + 1) % shape.length]; return quad([p, q, down(q), down(p)]) }).join('') + quad(shape.map(down)) }
}

export function Pie({ value, still }: Art) {
  const a = useFollow(value, still)
  const top = useTransform(a, (v) => slice(v).top), side = useTransform(a, (v) => slice(v).side)
  const gx = useTransform(a, (v) => PIE.x + Math.cos(v) * 44), gy = useTransform(a, (v) => PIE.y + 50 + Math.sin(v) * 14)
  return (
    <>
      <radialGradient id="insight-cards-floor"><stop stopColor="var(--hot)" stopOpacity="0.34" /><stop offset="1" stopColor="var(--hot)" stopOpacity="0" /></radialGradient>
      <motion.ellipse cx={gx} cy={gy} rx="52" ry="17" fill="url(#insight-cards-floor)" />
      <ellipse className="insight-cards-line insight-cards-faint" cx={PIE.x} cy={PIE.y + 48} rx="84" ry="27" />
      <g className="insight-cards-solid">
        <path d={`M${PIE.x - PIE.rx} ${PIE.y}v${PIE.thick}a${PIE.rx} ${PIE.ry} 0 0 0 ${PIE.rx * 2} 0v-${PIE.thick}`} />
        <ellipse className="insight-cards-dash" cx={PIE.x} cy={PIE.y} rx={PIE.rx} ry={PIE.ry} />
        {Array.from({ length: 8 }, (_, i) => { const [x, y] = onPie((i * Math.PI) / 4 + 0.06); return <path key={i} d={`M${PIE.x} ${PIE.y}L${x} ${y}`} /> })}
      </g>
      <motion.path d={side} fill="var(--hot-side)" />
      <motion.path d={top} fill="var(--hot)" />
    </>
  )
}

/* ---------- 3. Lighthouse ---------- */

const LAMP: Pt = [149, 180]

/** Rubber band around a set of points. */
function wrap(pts: Pt[]) {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: Pt[]) => list.reduce<Pt[]>((h, p) => {
    while (h.length > 1) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; h.pop() }
    return [...h, p]
  }, [])
  return path([...half(s).slice(0, -1), ...half(s.reverse()).slice(0, -1)])
}
/** The light: from the lamp down to a piece of the outer ring, and along the ground back to the tower. */
const beam = (a: number) => wrap([LAMP, [SEA.x, SEA.y], ...Array.from({ length: 9 }, (_, i): Pt => { const t = a - 0.24 + i * 0.06; return [SEA.x + SEA.rx * Math.cos(t), SEA.y + SEA.ry * Math.sin(t)] })])

export function Lighthouse({ value, still }: Art) {
  const a = useFollow(value, still)
  const d = useTransform(a, beam)
  // Pointing away from you, the light passes behind the tower. Pointing towards you, in front of it.
  const behind = useTransform(a, (v) => (Math.sin(v) < 0 ? 1 : 0)), before = useTransform(a, (v) => (Math.sin(v) < 0 ? 0 : 1))
  return (
    <>
      <linearGradient id="insight-cards-beam" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="178" y2="306"><stop stopColor="var(--hot)" stopOpacity="0.75" /><stop offset="1" stopColor="var(--hot)" stopOpacity="0.3" /></linearGradient>
      <ellipse className="insight-cards-line insight-cards-dash" cx={SEA.x} cy={SEA.y} rx={SEA.rx} ry={SEA.ry} />
      <ellipse className="insight-cards-line insight-cards-faint" cx={SEA.x} cy={SEA.y} rx={SEA.rx * 0.42} ry={SEA.ry * 0.42} />
      <motion.path d={d} style={{ opacity: behind }} fill="url(#insight-cards-beam)" />
      <circle cx={LAMP[0]} cy={LAMP[1]} r="30" fill="url(#insight-cards-glow)" opacity="0.8" />
      <g className="insight-cards-solid">
        <path d="M133 190V278a16 5.5 0 0 0 32 0V190" />
        <path className="insight-cards-faint" d="M143 195V283M157 222V283" />
        <path d="M130 187v4a19 6 0 0 0 38 0v-4" />
        <ellipse cx="149" cy="187" rx="19" ry="6" />
        <path className="insight-cards-lamp" d="M137.5 171v15a11.5 4 0 0 0 23 0v-15z" />
        <path d="M134.5 170L149 150l14.5 20a14.5 4.6 0 0 1-29 0z" />
        <path d="M149 150v-6" />
      </g>
      <motion.path d={d} style={{ opacity: before }} fill="url(#insight-cards-beam)" />
    </>
  )
}
