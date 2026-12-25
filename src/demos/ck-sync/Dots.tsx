import { useEffect, useRef } from 'react'

/**
 * The tiny lights under the glass of the left device. A square dot of 1.25px every 3px. Every dot keeps its colour (cyan or violet)
 * and every 5 seconds, at its own moment, it draws lots for how bright it is: 3 in 10 are faint (4%), the others 16%.
 * Only the dots that change are painted again, about 1000 a second out of 5500, so it costs almost nothing.
 */
const STEP = 3, DOT = 1.25, PERIOD = 5000, COLOURS = ['58 212 253', '98 72 246']

export function Dots({ active, className }: { active: boolean; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current!, ctx = el.getContext('2d')
    if (!ctx) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, last = performance.now(), dots: { x: number; y: number; colour: string; next: number }[] = []
    const paint = (d: (typeof dots)[number]) => { ctx.clearRect(d.x, d.y, STEP, STEP); ctx.fillStyle = `rgb(${d.colour} / ${Math.random() < 0.3 ? 0.04 : 0.16})`; ctx.fillRect(d.x, d.y, DOT, DOT) }
    const lay = () => {
      const w = el.offsetWidth, h = el.offsetHeight, dpr = Math.min(2, devicePixelRatio)
      if (!w || (el.width === Math.round(w * dpr) && dots.length)) return
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); ctx.scale(dpr, dpr)
      dots = []
      for (let y = 0; y < h; y += STEP) for (let x = 0; x < w; x += STEP) { const luck = Math.random(); dots.push({ x, y, colour: COLOURS[luck < 0.5 ? 0 : 1], next: luck * PERIOD }) }
      dots.forEach(paint)
    }
    lay()
    const watch = new ResizeObserver(lay); watch.observe(el)
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const passed = Math.min(100, now - last)
      if (passed < 33) return
      last = now
      for (const d of dots) if ((d.next -= passed) < 0) { d.next += PERIOD; paint(d) }
    }
    if (active && !still) raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); watch.disconnect() }
  }, [active])
  return <canvas ref={canvas} className={className} aria-hidden="true" />
}
