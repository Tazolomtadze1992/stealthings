import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './pattern-sliders.css'

/**
 * PATTERN SLIDERS
 * Four sliders. The empty part is a pattern (bars, crossing dots, fine dots, slanted lines), the filled part is solid.
 * Drag fast and the edge between the two breaks up into dots over a long stretch. Stop and it closes to a clean edge.
 *
 * HOW IT WORKS
 * 1. The fill is not a box that changes width. The bar is a grid of tiny squares, and every column has its own "how
 *    full am I" number from 0 to 1. The slider value only says where each column should end up.
 * 2. Each column walks to its goal on its own, quickly at first and then slower (about 90% of the way in 0.17s). Columns
 *    you passed first are nearly full, columns you passed just now are nearly empty. So the faster you drag, the more
 *    columns are still on their way and the longer the broken-up stretch. Nothing measures the speed.
 * 3. A half-full column has to be drawn with only "on" and "off" squares. A small 4 by 4 table of numbers (the old
 *    newspaper trick, called ordered dither) says which square switches on first, so the holes come in a regular order:
 *    a hole every fourth square, then every second, then half of them.
 * 4. The pattern is just the squares that never switch off. The volume bars do the same with width: each bar grows from
 *    2 to 7 pixels until the gaps are gone.
 * 5. Pulled past the end, the whole bar stretches by a few pixels, less and less, and springs back when you let go.
 *
 * Read off the frames: bar 280 by 24, one every 96 pixels, squares of 3, 1.5 and 1.7 pixels, a bar every 7 pixels.
 * Keyboard: arrows 1%, Page Up and Page Down 10%, Home and End. Reduced motion: the edge jumps, no breaking up, no stretch.
 * Differs from the original: the video is small, so the exact dot layout in the second slider and the dimness of the
 * patterns are my reading. The spring back after pulling past the end is a guess.
 */

const W = 280, H = 24
const CLOSE = 0.073 // seconds: how fast a column walks to its goal
const STRETCH = 12 // the most the bar can stretch, in pixels
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16)

type Kind = { label: string; start: number; cell: number; soft: number; dim: number; on: (x: number, y: number) => boolean }
const KINDS: Kind[] = [
  { label: 'Volume', start: 0.33, cell: 7, soft: 8, dim: 1, on: () => false },
  { label: 'Brightness', start: 0.04, cell: 3, soft: 6, dim: 0.32, on: (x, y) => (x + y + 1) % 4 === 0 || (x - y + 99) % 4 === 0 },
  { label: 'Contrast', start: 0.09, cell: 1.5, soft: 20, dim: 0.8, on: (x, y) => BAYER[(y % 4) * 4 + (x % 4)] < 0.1 },
  { label: 'Sharpness', start: 0.09, cell: H / 14, soft: 18, dim: 0.48, on: (x, y) => (x + y) % 4 === 0 },
]
const clamp = (v: number) => Math.min(1, Math.max(0, v))

function Slider({ kind, value, onChange, live }: { kind: Kind; value: number; onChange: (v: number) => void; live: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const full = useRef<Float32Array>(null) // how full each column is right now
  const held = useRef(false)

  const draw = useCallback(() => {
    const el = canvas.current
    if (!el) return // being taken off the page
    const g = el.getContext('2d')!, r = Math.min(3, Math.max(2, devicePixelRatio)), c = full.current!
    if (el.width !== W * r) { el.width = W * r; el.height = H * r }
    g.clearRect(0, 0, el.width, el.height)
    g.fillStyle = getComputedStyle(el).getPropertyValue('--ps-fill')
    const s = kind.cell * r, px = Math.round
    c.forEach((f, x) => {
      if (kind.cell === 7) { const w = px((2 + 5 * f) * r); g.fillRect(px((x + 0.5) * s - w / 2), 0, w, el.height); return }
      if (f > 0.97) { g.fillRect(px(x * s), 0, px((x + 1) * s) - px(x * s), el.height); return }
      for (let y = 0; y * kind.cell < H - 0.01; y++) {
        const solid = f > BAYER[(y % 4) * 4 + (x % 4)]
        if (!solid && !kind.on(x, y)) continue
        g.globalAlpha = solid ? 1 : kind.dim
        g.fillRect(px(x * s), px(y * s), px((x + 1) * s) - px(x * s), px((y + 1) * s) - px(y * s))
        g.globalAlpha = 1
      }
    })
  }, [kind])

  // Every change starts from whatever the columns are showing now, so a drag can turn around at any moment.
  useEffect(() => {
    const n = Math.round(W / kind.cell)
    // At 0 and at 100 the soft edge has to be completely outside the bar.
    const at = value * (W + kind.soft) - kind.soft / 2
    const goal = (x: number) => clamp((at - (x + 0.5) * kind.cell) / kind.soft + 0.5)
    const jump = !full.current || !live || matchMedia('(prefers-reduced-motion: reduce)').matches
    full.current ??= new Float32Array(n)
    const c = full.current
    if (jump) { c.forEach((_, x) => { c[x] = goal(x) }); draw(); return }
    let last = performance.now(), id = 0
    const step = (now: number) => {
      const k = 1 - Math.exp(-Math.min(0.05, Math.max(0, now - last) / 1000) / CLOSE)
      last = now
      let busy = false
      c.forEach((f, x) => { const to = goal(x); if (Math.abs(to - f) > 0.012) { c[x] = f + (to - f) * k; busy = true } else c[x] = to })
      draw()
      if (busy) id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [value, kind, live, draw])

  const stretch = (over: number) => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, far = Math.abs(over)
    canvas.current!.style.transformOrigin = over < 0 ? '100% 50%' : '0% 50%'
    canvas.current!.style.transform = far && !still ? `scaleX(${1 + (STRETCH * far) / (far + 20) / W})` : ''
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!held.current) return
    const box = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - box.left) / box.width) * W
    onChange(clamp(x / W))
    stretch(x < 0 ? x : Math.max(0, x - W))
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    held.current = true
    e.currentTarget.dataset.held = ''
    move(e)
  }
  const up = (e: PointerEvent<HTMLDivElement>) => { held.current = false; delete e.currentTarget.dataset.held; stretch(0) }
  const key = (e: KeyboardEvent) => {
    const by = { ArrowRight: 0.01, ArrowUp: 0.01, ArrowLeft: -0.01, ArrowDown: -0.01, PageUp: 0.1, PageDown: -0.1, Home: -1, End: 1 }[e.key]
    if (!by) return
    e.preventDefault()
    onChange(clamp(value + by))
  }

  return (
    <div>
      <span className="pattern-sliders-label" aria-hidden="true">{kind.label}</span>
      <div className="pattern-sliders-track" role="slider" tabIndex={0} aria-label={kind.label} aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onKeyDown={key}>
        <canvas ref={canvas} />
      </div>
    </div>
  )
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [values, setValues] = useState(() => KINDS.map((k) => k.start))
  const set = (i: number, v: number) => setValues((now) => now.map((old, j) => (j === i ? v : old)))

  // The tile drags by itself: an even glide in small steps, as a hand would do it.
  const shown = useRef(values)
  useEffect(() => { shown.current = values })
  useAutoplay(autoplay, async ({ wait }) => {
    const glide = async (i: number, to: number, ms: number) => {
      const from = shown.current[i], t0 = performance.now()
      for (let t = 0; t < 1;) {
        await wait(16)
        t = Math.min(1, (performance.now() - t0) / ms)
        set(i, from + (to - from) * (t * t * (3 - 2 * t)))
      }
    }
    const route: [number, number, number][] = [[0, 0.7, 450], [1, 0.78, 500], [2, 0.6, 450], [3, 0.92, 500], [1, 0.25, 380], [0, 0.33, 400], [1, 0.7, 380], [2, 0.07, 450], [3, 0.07, 500], [1, 0.04, 500]]
    for (const [i, to, ms] of route) { await glide(i, to, ms); await wait(380) }
  })

  return (
    <div className="pattern-sliders">
      <div className="pattern-sliders-list">
        {KINDS.map((k, i) => <Slider key={k.label} kind={k} value={values[i]} onChange={(v) => set(i, v)} live={active} />)}
      </div>
    </div>
  )
}
