import { useEffect, useRef } from 'react'

const CELLS = 67, STEP = 3, STRENGTHS = [0.4, 0.4, 0.6, 0.6, 0.6, 0.8, 0.8, 0.8, 0.8, 1], BEAT = 5000

/**
 * 200 x 200px of one-pixel dots, 3px apart. They light up from the middle outwards, from 0.5s to about 1.7s. After that every dot
 * picks a new strength once in five seconds, each at its own moment. Only dots that change are painted again, ten times a second.
 */
export default function Dust() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!, c = canvas.getContext('2d')!, dpr = Math.min(Math.ceil(devicePixelRatio), 2)
    canvas.width = canvas.height = 200 * dpr; c.scale(dpr, dpr)
    const dots = Array.from({ length: CELLS * CELLS }, (_, i) => {
      const x = i % CELLS, y = Math.floor(i / CELLS), out = Math.hypot(x - 33, y - 33)
      return { x, y, next: 500 + out * 20 + Math.random() * 300, first: true, out }
    }).filter((d) => d.out < 34)
    const t0 = performance.now()
    let raf = 0, last = 0
    raf = requestAnimationFrame(function draw(now) {
      raf = requestAnimationFrame(draw)
      const t = now - t0
      if (t > 1700 && now - last < 100) return
      last = now
      for (const d of dots) {
        if (t < d.next) continue
        c.clearRect(d.x * STEP, d.y * STEP, 1, 1)
        c.fillStyle = `rgb(93 227 255 / ${STRENGTHS[Math.floor(Math.random() * 10)]})`
        c.fillRect(d.x * STEP, d.y * STEP, 1, 1)
        d.next += d.first ? Math.random() * BEAT : BEAT
        d.first = false
      }
    })
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} />
}
