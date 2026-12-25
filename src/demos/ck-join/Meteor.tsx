import { useEffect, useRef } from 'react'

/**
 * A short row of square dots that runs along a line: 20 dots of 1.25px, 2.5px apart, 0.3px per millisecond.
 * The tail is clear, the middle light blue, the head violet. `onEnd` says which run has just left its line.
 */
export type Run = { d: string; delay?: number }
const DOTS = 20, SIZE = 1.25, GAP = 2.5, SPEED = 0.3
const LENGTH = DOTS * SIZE + (DOTS - 1) * GAP
const STOPS = [[93, 227, 255, 0], [93, 227, 255, 1], [108, 71, 255, 1]]

const colour = (t: number, alpha = 1) => {
  const i = t < 0.5 ? 0 : 1, k = t * 2 - i
  const [r, g, b, a] = STOPS[i].map((v, n) => v + (STOPS[i + 1][n] - v) * k)
  return `rgb(${r} ${g} ${b} / ${a * alpha})`
}

export function Meteor({ width, height, runs, every = 3000, onEnd }: { width: number; height: number; runs: Run[]; every?: number; onEnd?: (run: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const ended = useRef(onEnd)
  useEffect(() => { ended.current = onEnd })

  useEffect(() => {
    const el = canvas.current!, ctx = el.getContext('2d')!, dpr = Math.min(devicePixelRatio, 3)
    el.width = width * dpr
    el.height = height * dpr
    const lines = runs.map(({ d, delay = 0 }) => {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path.setAttribute('d', d)
      return { path: new Path2D(d), length: path.getTotalLength(), delay, running: false }
    })
    let frame = 0, start = 0
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      start ||= now
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      lines.forEach((line, i) => {
        const time = now - start - line.delay
        if (time <= 0) return
        const tail = (time % every) * SPEED - LENGTH
        if (tail > line.length) {
          if (line.running) { line.running = false; ended.current?.(i) }
          return
        }
        line.running = true
        for (let n = 0; n < DOTS; n++) {
          const at = tail + (n + 1) * SIZE + n * GAP
          if (at < 0 || at > line.length) continue
          // One dot is a dashed line with a single dash. Below it the same dash, twice as thick, as a faint glow.
          ctx.setLineDash([0, at, SIZE, 9999])
          for (const [thick, alpha] of [[SIZE * 2, 0.18], [SIZE, 1]]) {
            ctx.lineWidth = thick
            ctx.strokeStyle = colour((n + 1) / DOTS, alpha)
            ctx.stroke(line.path)
          }
        }
      })
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [width, height, runs, every])

  return <canvas ref={canvas} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
}
