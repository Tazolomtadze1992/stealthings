import { useEffect, useRef, type MouseEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { createSquares } from './squares'
import './ag-cta.css'

/**
 * LAST CALL: SQUARES THAT TURN THE HEADLINE INTO A DRAWING
 * Two lines, two buttons. Dashed squares fly over the headline and, where they land, the words are only an outline.
 *
 * HOW IT WORKS
 * 1. Everything that moves is on one canvas over the section (the buttons stay on top). The headline itself is
 *    normal text and never changes.
 * 2. The trick: a landed square is filled with the page's own white, which hides the words, and on top of that a
 *    second picture of the headline shows, drawn in 1px blue outline. That picture is made once, letter by letter, at
 *    the places the browser gave each letter, so the two always fit.
 * 3. Each line of the headline owns one square. It waits 64px big at a side, flies over (1.4s), grows to 80px,
 *    stays 2.8s, and flies to the nearer side (1.3s). After 0.7s the next flight starts. Line two begins 2.8s later
 *    than line one, so they take turns.
 * 4. In the air the square is a real cube: it gets depth in the first third, rolls over once like a die, comes 70px
 *    towards you, leans a little, and is flat again before it lands. It swings back a touch before the roll and a
 *    touch past flat at the end, which makes it feel like it has weight.
 * 5. The white fill comes in over the last fifth of the flight, so the outline is there the moment it lands.
 *
 * On a phone there is no room at the sides: cubes fade in near the headline and shoot off sideways afterwards.
 * Runs only while `active` and at least a quarter in view. A new width starts it over. Reduced motion: two squares,
 * standing still.
 * Differs from the original: Inter Tight instead of their font, with the letter spacing set so the lines are as wide.
 */
export default function Demo({ active = true }: DemoProps) {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const buttons = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const squares = createSquares(canvas.current!, title.current!, buttons.current!), calm = matchMedia('(prefers-reduced-motion: reduce)')
    let seen = false, ready = false, gone = false, later = 0
    const sync = () => squares.run(ready && seen && active && !calm.matches)
    const start = () => { if (gone) return; if (active && !calm.matches) squares.restart(); else squares.still(); ready = true; sync() }
    const see = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; sync() }, { threshold: 0.25 })
    const size = new ResizeObserver(() => { clearTimeout(later); later = window.setTimeout(start, 80) })
    document.fonts.load(`500 56px "Inter Tight"`).finally(() => { if (gone) return; start(); see.observe(root.current!); size.observe(root.current!) })
    calm.addEventListener('change', start)
    return () => { gone = true; clearTimeout(later); see.disconnect(); size.disconnect(); calm.removeEventListener('change', start); squares.run(false) }
  }, [active])

  const stay = (e: MouseEvent) => e.preventDefault()
  return (
    <div className="ag-cta">
      <section ref={root} className="ag-cta-section" aria-labelledby="ag-cta-title">
        <canvas ref={canvas} aria-hidden="true" />
        <h2 ref={title} id="ag-cta-title"><span>Mobile credentials.</span> <span>Zero complexity.</span></h2>
        <div ref={buttons} className="ag-cta-buttons">
          <a className="ag-cta-main" href="#ag-cta" onClick={stay}>Get started</a>
          <a className="ag-cta-second" href="#ag-cta" onClick={stay}>
            Contact sales
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><g><path pathLength="1" d="M8 8.5H2.5" /><path d="M6.5 11.5 9.5 8.5 6.5 5.5" /></g></svg>
          </a>
        </div>
      </section>
    </div>
  )
}
