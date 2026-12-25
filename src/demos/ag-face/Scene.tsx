import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import { Stage, type SceneProps } from '../ag-cards/card'
import { draw, makeLuck } from './draw'
import { makeHead } from './head'

let kept: { head: ReturnType<typeof makeHead>; luck: ReturnType<typeof makeLuck> } | undefined // worked out once, the first time it is needed
const face = () => { if (!kept) { const head = makeHead(); kept = { head, luck: makeLuck(head) } } return kept }

function Picture({ still }: { still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')!, { head, luck } = face()
    let raf = 0, t = 0, last = 0, shown = 1
    const paint = () => draw(g, head, luck, t, still, cv.width / 1216, 1 / shown)
    const fit = () => {
      shown = cv.getBoundingClientRect().width / 1216 || 1
      const w = Math.round(1216 * Math.min(1, shown) * Math.min(2, devicePixelRatio || 1))
      if (cv.width !== w) { cv.width = w; cv.height = Math.round((w * 600) / 1216) }
      paint()
    }
    const watch = new ResizeObserver(fit)
    watch.observe(cv.parentElement!.parentElement!)
    fit()
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - last < 12) return // fast screens: 60 drawings a second are enough
      if (last) t += Math.min(0.1, (now - last) / 1000)
      last = now
      paint()
    }
    if (!still) raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); watch.disconnect() }
  }, [still])
  return <canvas ref={ref} style={{ position: 'absolute', left: 0, top: 0, width: 1216, height: 600 }} />
}

export default function Scene({ active, rest = 'start' }: SceneProps) {
  const still = !!useReducedMotion() || !active
  return <Stage small={0.45}>{(active || rest === 'end') && <Picture key={`${still}`} still={still} />}</Stage>
}
