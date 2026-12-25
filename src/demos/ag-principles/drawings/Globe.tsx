import { useEffect, useRef } from 'react'
import type { DrawingProps } from '../Board'
import { isLand } from './land'

/**
 * Residents first: a globe of square dots that turns by itself. Drag it with a mouse and it follows, throw it and it
 * spins on, then eases back to its own slow turn. Four dots in ten swell for a moment now and then, each in its own beat.
 * A canvas, because it is about 2,600 dots a frame.
 */
const RAD = Math.PI / 180
const CX = 160, CY = 200, R = 160 // on the 320 x 240 board: the top half shows, the rest fades away
const STEP = 2.8 // degrees between dots
const LAND = (0.22 * R * STEP * RAD) / 2, SEA = LAND * 0.48 // half the side of a dot
const SPIN = -8 // degrees a second
const FACING = 10, TILT = 31, LEAN = -9 // where it starts, how far the north pole tips to us and to the side

const DOTS: { v: [number, number, number]; land: boolean; seed: number }[] = []
const ROWS = Math.round(180 / STEP)
for (let row = 0, n = 0; row < ROWS; row++) {
  const lat = -90 + ((row + 0.5) * 180) / ROWS, count = Math.max(1, Math.round((360 * Math.cos(lat * RAD)) / STEP))
  for (let k = 0; k < count; k++, n++) {
    const lon = -180 + ((k + 0.5) * 360) / count, noise = Math.sin(n * 12.9898 + 78.233) * 43758.5453
    DOTS.push({
      v: [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)],
      land: isLand(lon, lat), seed: noise - Math.floor(noise),
    })
  }
}

export function Globe({ active }: DrawingProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  // Kept between runs, so stopping and starting again never jumps.
  const at = useRef({ turn: 0, tilt: 0, speed: SPIN, time: 0, drag: null as null | { x: number; y: number; t: number; fling: number } })

  useEffect(() => {
    const canvas = ref.current!, c = canvas.getContext('2d')!, g = at.current
    let frame = 0, last = 0, seen = false

    const draw = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight, s = Math.min(w / 320, h / 240), dpr = devicePixelRatio
      if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr)
      if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr)
      c.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w / 2 - 160 * s), 0)
      c.clearRect(-w, 0, w * 3, h * 2)
      c.fillStyle = getComputedStyle(canvas).color
      const lon = (FACING - g.turn) * RAD, tilt = Math.max(-89, Math.min(89, TILT + g.tilt)) * RAD, lean = LEAN * RAD
      const [cl, sl, ct, st, cn, sn] = [Math.cos(lon), Math.sin(lon), Math.cos(tilt), Math.sin(tilt), Math.cos(lean), Math.sin(lean)]
      for (const { v: [x, y, z], land, seed } of DOTS) {
        const x1 = x * cl - z * sl, z1 = z * cl + x * sl
        if (y * st + z1 * ct < 0) continue // on the far side
        const y1 = y * ct - z1 * st, up = x1 * sn + y1 * cn
        if (up < -0.28) continue // below the board
        const wave = seed > 0.4 ? 0 : Math.sin(g.time * 0.8 * (1 + seed * 3) + seed * 150)
        const half = (land ? LAND : SEA) * (1 + (wave > 0 ? wave ** 40 : 0))
        c.globalAlpha = land ? 1 : 0.23
        c.fillRect(CX + R * (x1 * cn - y1 * sn) - half, CY - R * up - half, half * 2, half * 2)
      }
    }
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      if (!g.drag) {
        g.speed += (SPIN - g.speed) * (1 - Math.exp(-dt / 0.8))
        g.turn += g.speed * dt
        g.tilt *= Math.exp(-dt * 1.2)
      }
      g.time += dt
      draw()
      frame = requestAnimationFrame(tick)
    }
    const resize = new ResizeObserver(draw)
    resize.observe(canvas)
    const run = active && !matchMedia('(prefers-reduced-motion: reduce)').matches
    const watch = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === seen || !run) return
      seen = e.isIntersecting
      cancelAnimationFrame(frame)
      last = 0
      if (seen) frame = requestAnimationFrame(tick)
    })
    watch.observe(canvas)

    const down = (e: PointerEvent) => {
      if (!run || e.pointerType === 'touch' || e.button) return // a finger scrolls the page
      g.drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, fling: 0 }
      canvas.setPointerCapture(e.pointerId)
      canvas.style.cursor = 'grabbing'
    }
    const move = (e: PointerEvent) => {
      const d = g.drag
      if (!d) return
      const degrees = 1 / (Math.min(canvas.clientWidth / 320, canvas.clientHeight / 240) * R * RAD)
      const dx = (e.clientX - d.x) * degrees, dt = (e.timeStamp - d.t) / 1000
      g.turn += dx
      g.tilt = Math.max(-89 - TILT, Math.min(89 - TILT, g.tilt + (e.clientY - d.y) * degrees))
      g.drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, fling: dt > 0 ? d.fling * 0.6 + (dx / dt) * 0.4 : d.fling }
    }
    const up = (e: PointerEvent) => {
      if (!g.drag) return
      // Held still before letting go: no throw.
      g.speed = e.timeStamp - g.drag.t > 90 ? 0 : Math.max(-900, Math.min(900, g.drag.fling))
      g.drag = null
      canvas.style.cursor = ''
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(frame); resize.disconnect(); watch.disconnect(); g.drag = null
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up)
    }
  }, [active])

  return <canvas ref={ref} className="ag-principles__board ag-principles__globe" aria-hidden="true" />
}
