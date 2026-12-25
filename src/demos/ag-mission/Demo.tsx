import { useEffect, useRef } from 'react'
import type { DemoProps } from '../../shell/registry'
import { createConstruct, type Colors } from './construct'
import './ag-mission.css'

/**
 * A LOGO BEING CONSTRUCTED
 * A camera travels over the construction drawing of a mark, very close. Wherever it stops, a circle draws itself with
 * its own measurements, and the circles join up into the mark.
 *
 * HOW IT WORKS
 * 1. You never see the whole mark. The camera is 2.4 to 3 times too close and a little tilted, so a simple logo becomes a
 *    place to travel through. It holds 2.6s on a circle, then glides 1.1s to its neighbour. Eleven stops, about 41s.
 * 2. Every circle arrives in a different way: swept by a clock hand, from both sides, spinning to a stop, as a square
 *    that rounds off, small and then swelling to size. Tiny live numbers follow each one, and they are the true numbers.
 * 3. Lines stay hairlines however close the camera is: the thickness is divided by the zoom. Text too. That is why it
 *    feels like a drawing under a lens and not like an enlarged picture.
 * 4. One accent: when a circle is complete a blue line with a soft glow runs round it in 0.7s and cools down to grey.
 * 5. It loops for ever with no visible reset. Each group of circles has to disappear before the camera comes back to it,
 *    so the code looks through the whole tour for the second in which that group is the least visible, and takes it away
 *    right then.
 * 6. An oval fade keeps the drawing strong in the middle and gone at the sides, so the headline stays easy to read.
 *
 * `construct.ts` is the drawing, as one function of time. The mark is a short list of grid cells at its top.
 * Reduced motion: the finished mark, level and still. The same picture rests in the gallery tile.
 * Differs from the original: my own mark (two corners, two bars and a centre on a 5 x 5 grid), so the route is mine too.
 * Order of events, timings, zooms, tilts and colours are the original's.
 */
const COLORS: Colors = {
  guide: 'rgb(58 58 64 / 0.1)', dash: '#d9d9de', solid: '#b8b9c1', note: '#a1a1aa',
  trace: '#285df5', rest: '#d9d9de', // the running line, hot and cooled down (both as #rrggbb)
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const clock = useRef(0) // kept while paused, so it carries on where it was

  useEffect(() => { if (autoplay) clock.current = 0 }, [autoplay])

  useEffect(() => {
    const canvas = ref.current!, drawing = createConstruct(canvas, COLORS)
    const run = active && !matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0, last = 0, seen = false
    const show = () => (run ? drawing.draw(clock.current) : drawing.still())
    const tick = (now: number) => {
      clock.current += last ? Math.min(100, now - last) : 0
      last = now
      show()
      frame = requestAnimationFrame(tick)
    }
    const resizer = new ResizeObserver(() => { drawing.resize(); show() })
    resizer.observe(canvas)
    const watch = new IntersectionObserver(([e]) => {
      if (!run || e.isIntersecting === seen) return
      seen = e.isIntersecting
      cancelAnimationFrame(frame)
      last = 0
      if (seen) frame = requestAnimationFrame(tick)
    })
    watch.observe(canvas)
    return () => { cancelAnimationFrame(frame); resizer.disconnect(); watch.disconnect() }
  }, [active])

  return (
    <div className="ag-mission">
      <section className="ag-mission__hero">
        <canvas ref={ref} aria-hidden="true" />
        <div className="ag-mission__text">
          <h1>Our promise: <span>Open every door</span></h1>
          <p>The way home should start with a phone, not a key.</p>
        </div>
      </section>
    </div>
  )
}
