import { useEffect, useRef } from 'react'

/** One comet: a row of 20 dots that runs along a path. `back` = the path was drawn from its end to its start. */
export type Comet = { path: string; delay: number; back?: boolean }
const DOTS = 20, DOT = 1.25, STEP = 3.75, TAIL = DOTS * DOT + (DOTS - 1) * 2.5
const VIOLET = [108, 71, 255], CYAN = [93, 227, 255]
/** 0 = end of the tail, 1 = the head. The tail fades in to violet, the front half turns to cyan. */
const tint = (t: number) => {
  if (t < 0.5) return `rgb(${VIOLET.join(' ')} / ${t * 2})`
  const k = t * 2 - 1
  return `rgb(${VIOLET.map((v, i) => Math.sqrt(v * v + k * (CYAN[i] ** 2 - v * v))).join(' ')})`
}

/** speed in px per ms, `every` = ms between two starts of the same comet. Runs only while it is on the page. */
export default function Comets({ comets, width, height, every, speed = 0.3 }: { comets: Comet[]; width: number; height: number; every: number; speed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!, c = canvas.getContext('2d')!, dpr = Math.min(devicePixelRatio, 2)
    canvas.width = width * dpr; canvas.height = height * dpr
    const lines = comets.map((m) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', m.path); return { ...m, p, long: p.getTotalLength() } })
    const t0 = performance.now()
    let raf = requestAnimationFrame(function draw(now) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, width, height)
      for (const { p, long, delay, back } of lines) {
        const t = now - t0 - delay
        if (t <= 0) continue
        const head = (t % every) * speed
        if (head - TAIL > long) continue
        for (let i = 0; i < DOTS; i++) {
          const d = head - TAIL + i * STEP + DOT
          if (d < 0 || d > long) continue
          const a = p.getPointAtLength(back ? long - d : d), b = p.getPointAtLength(back ? long - d + 0.5 : d - 0.5)
          c.save(); c.translate(a.x, a.y); c.rotate(Math.atan2(a.y - b.y, a.x - b.x))
          c.fillStyle = tint((i + 1) / DOTS); c.fillRect(-DOT, -DOT / 2, DOT, DOT)
          c.globalAlpha = 0.2; c.fillRect(-DOT * 1.5, -DOT, DOT * 2, DOT * 2); c.restore()
        }
      }
      raf = requestAnimationFrame(draw)
    })
    return () => cancelAnimationFrame(raf)
  }, [comets, width, height, every, speed])
  return <canvas ref={ref} style={{ width, height }} />
}
