import { useEffect, useRef } from 'react'

export type Run = { path: string; delay?: number; repeat: number; skip?: number; onStart?: () => void }
export type Stop = [at: number, r: number, g: number, b: number, alpha: number]
/** Tail to head: the tail is see-through. */
const COOL: Stop[] = [[0, 108, 71, 255, 0], [0.5, 108, 71, 255, 1], [1, 93, 227, 255, 1]]
const DOTS = 20, DOT = 1.25, STEP = 3.75, LONG = DOTS * DOT + (DOTS - 1) * 2.5, SPEED = 0.3

/** Colour at one place of the tail. Mixed through squares, that keeps the middle from going muddy. */
function tint(stops: Stop[], at: number) {
  const i = Math.max(1, stops.findIndex((s) => s[0] >= at)), a = stops[i - 1], b = stops[i], k = (at - a[0]) / (b[0] - a[0])
  const mix = (x: number, y: number) => Math.round(Math.sqrt(x * x + k * (y * y - x * x)))
  return `rgb(${mix(a[1], b[1])} ${mix(a[2], b[2])} ${mix(a[3], b[3])} / ${a[4] + k * (b[4] - a[4])})`
}

/**
 * A string of twenty tiny dots that runs along a line at 300px a second, dim at the tail and bright at the head.
 * Several lines can share one clock. When `on` goes away the string fades; with `finish` it first runs its round to the end.
 */
export function Trail({ on, runs, width, height, stops = COOL, finish = false }: { on: boolean; runs: Run[]; width: number; height: number; stops?: Stop[]; finish?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), latest = useRef({ on, runs })
  useEffect(() => { latest.current = { on, runs } })
  const clock = useRef<{ frame: number; from: number } | null>(null)

  useEffect(() => () => { if (clock.current) cancelAnimationFrame(clock.current.frame); clock.current = null }, [])
  useEffect(() => {
    const canvas = ref.current, g = canvas?.getContext('2d')
    if (!canvas || !g || !on || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (clock.current) { if (finish) return; cancelAnimationFrame(clock.current.frame) }
    const dpr = Math.max(1, Math.min(devicePixelRatio, 2))
    canvas.width = width * dpr; canvas.height = height * dpr
    const lines = latest.current.runs.map(({ path }) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', path)
      return { el, total: el.getTotalLength(), going: false }
    })
    const colors = Array.from({ length: DOTS }, (_, i) => tint(stops, (i + 1) / DOTS))
    const my = clock.current = { frame: 0, from: performance.now() }
    const wipe = () => g.clearRect(0, 0, canvas.width, canvas.height)
    let quiet = 0
    const draw = (now: number) => {
      const { on: still, runs: list } = latest.current
      quiet = still ? 0 : quiet || now
      wipe(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineWidth = DOT
      let busy = false
      lines.forEach((line, n) => {
        const { delay = 0, repeat, skip = 0, onStart } = list[n], t = (now - my.from - delay) % repeat
        const d = skip - LONG + t * SPEED
        if (now - my.from < delay || d > line.total) { line.going = false; return }
        // A line that would only start now stays quiet once nobody is looking any more.
        if (!line.going) { if (!still) return; line.going = true; onStart?.() }
        busy = true
        for (let i = 0; i < DOTS; i++) {
          const s = d + i * STEP
          if (s < 0 || s > line.total) continue
          const a = line.el.getPointAtLength(s), b = line.el.getPointAtLength(s + DOT)
          g.strokeStyle = g.fillStyle = colors[i]
          g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke()
          g.globalAlpha = 0.09; g.beginPath(); g.arc((a.x + b.x) / 2, (a.y + b.y) / 2, 1.6, 0, 7); g.fill(); g.globalAlpha = 1
        }
      })
      g.setTransform(1, 0, 0, 1, 0, 0)
      if (!still && (finish ? !busy : now - quiet > 320)) { wipe(); clock.current = null; return }
      my.frame = requestAnimationFrame(draw)
    }
    my.frame = requestAnimationFrame(draw)
  }, [on, width, height, stops, finish])
  return <canvas ref={ref} className="ck-bento-trail" style={{ opacity: on || finish ? 1 : 0 }} />
}
