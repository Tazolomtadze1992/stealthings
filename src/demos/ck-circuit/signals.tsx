import { useEffect, useRef, type CSSProperties } from 'react'

/**
 * The little trains of dots that run along the lines of a board. Shared by ck-circuit, ck-providers and ck-sync.
 *
 * One train is 20 square dots of 1.25px with 2.5px between them, 72.5px long. It moves 0.3px per millisecond (300px a second).
 * The tail is see-through cyan, the middle is cyan, the head is violet. Every line has its own rhythm (`repeat`) and its own
 * start (`delay`), so they never fire together in a way you could predict. The dots can grow towards the head (`endSize`).
 */
export type Signal = { d: string; repeat: number; delay?: number; reverse?: boolean }
export type Rgb = [number, number, number]
type Props = { signals: Signal[]; width: number; height: number; active: boolean; tail?: Rgb; head?: Rgb; dots?: number; size?: number; endSize?: number; gap?: number; speed?: number; className?: string; style?: CSSProperties }

export const CYAN: Rgb = [93, 227, 255], VIOLET: Rgb = [108, 71, 255]

export function Signals({ signals, width, height, active, tail = CYAN, head = VIOLET, dots = 20, size = 1.25, endSize = size, gap = 2.5, speed = 0.3, className, style }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const clock = useRef(0)
  useEffect(() => {
    const el = canvas.current!, ctx = el.getContext('2d')
    if (!ctx || !active || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const dpr = Math.min(2, Math.max(1, devicePixelRatio))
    el.width = width * dpr; el.height = height * dpr
    // Mix the squares of the colours, not the colours: the middle stays bright instead of going grey.
    const mix = (a: number, b: number, p: number) => Math.round(Math.sqrt(a * a + (b * b - a * a) * p))
    const colours = Array.from({ length: dots }, (_, i) => {
      const p = (i + 1) / dots, k = Math.max(0, p * 2 - 1)
      return `rgb(${tail.map((c, n) => mix(c, head[n], k)).join(' ')} / ${Math.min(1, p * 2)})`
    })
    const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    const lines = signals.map((s) => { ruler.setAttribute('d', s.d); return { ...s, path: new Path2D(s.d), long: ruler.getTotalLength() } })
    // Where every dot of the train starts, and how large it is. They may grow towards the head.
    const wide = Array.from({ length: dots }, (_, i) => size + (i / Math.max(1, dots - 1)) * (endSize - size))
    const starts = wide.map((_, i) => wide.slice(0, i).reduce((sum, w) => sum + w + gap, 0)), train = starts[dots - 1] + endSize
    let raf = 0, last = performance.now()
    const frame = (now: number) => {
      clock.current += Math.min(100, now - last); last = now
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, width, height)
      for (const line of lines) {
        const t = clock.current - (line.delay ?? 0)
        if (t <= 0) continue
        const front = (t % line.repeat) * speed
        if (front - train > line.long) continue
        for (let i = 0; i < dots; i++) {
          const along = front - train + starts[i], w = wide[i]
          if (along < 0 || along > line.long) continue
          const at = line.reverse ? line.long - along - w : along
          ctx.strokeStyle = colours[i]
          // A dash as long as one dot, moved to its place on the line. Drawn twice: wide and faint is the glow, thin is the dot.
          ctx.setLineDash([w, 99999]); ctx.lineDashOffset = -at
          ctx.globalAlpha = 0.12; ctx.lineWidth = w * 3; ctx.stroke(line.path)
          ctx.globalAlpha = 1; ctx.lineWidth = w; ctx.stroke(line.path)
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf) }
  }, [active, signals, width, height, tail, head, dots, size, endSize, gap, speed])
  return <canvas ref={canvas} className={className} style={{ width, height, ...style }} aria-hidden="true" />
}
