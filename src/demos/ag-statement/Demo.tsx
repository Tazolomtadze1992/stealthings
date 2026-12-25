import { useEffect, useRef } from 'react'
import type { DemoProps } from '../../shell/registry'
import { createCubes } from './cubes'
import './ag-statement.css'

/**
 * STATEMENT WITH CUBES BEHIND IT
 * One long sentence in the middle of an empty section. Dashed squares form behind it, drift out and become cubes.
 * Where a blue one passes the words, the words change colour. The white around them never does.
 *
 * HOW IT WORKS
 * 1. A cube is eight points turned in space and flattened by hand, drawn with 0.5px dashes. Only edges of sides that
 *    look at you are drawn, and an edge fades as its side turns away, so it reads as a solid thing, not as a cage.
 * 2. Five invisible paths lead out from the text. Each cube starts as a flat square, gets its depth over the first
 *    70% of its life with a spring that goes past full and comes back, turns all the way, and fades slowly from 10% on.
 * 3. Never a crowd: four at most. Before one is born it looks ahead along its path and waits when it would come closer
 *    than two and a half cubes to another one.
 * 4. Two of them are always blue, and those are born over the text. Their sides lie IN FRONT of the words with a mixing
 *    mode (color, color-burn or lighten, by chance). On pure white all three give white again, on grey letters they
 *    give blue. That is why only the letters change and the text stays easy to read.
 *
 * Runs only while `active` and near the screen. Reduced motion: three finished cubes, standing still.
 * Differs from the original: it is built from the site's own script and numbers, but they have this scene switched off
 * right now, so there was nothing live to compare the cubes with. The columns that follow the sentence are not here.
 */
const MIX = ['color', 'color-burn', 'lighten'] as const

export default function Demo({ active = true }: DemoProps) {
  const root = useRef<HTMLElement>(null)
  const lines = useRef<HTMLCanvasElement>(null)
  const fills = useRef<(HTMLCanvasElement | null)[]>([])
  const text = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const cubes = createCubes(lines.current!, [...fills.current] as HTMLCanvasElement[], text.current!), calm = matchMedia('(prefers-reduced-motion: reduce)')
    const el = root.current!
    let seen = false, width = 0, gone = false
    const sync = () => cubes.run(width > 0 && seen && active && !calm.matches)
    const start = () => { if (active && !calm.matches) cubes.restart(); else cubes.still(); sync() }
    const see = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; sync() }, { rootMargin: '120px' })
    const size = new ResizeObserver(() => { const w = el.offsetWidth; if (w === width) return; width = w; start() })
    // The cubes are placed by the size of the text, so wait for its font.
    document.fonts.load('400 36px "Inter Tight"').finally(() => { if (gone) return; see.observe(el); size.observe(el) })
    calm.addEventListener('change', start)
    return () => { gone = true; see.disconnect(); size.disconnect(); calm.removeEventListener('change', start); cubes.run(false) }
  }, [active])

  return (
    <div className="ag-statement">
      <section ref={root} className="ag-statement-section">
        <canvas ref={lines} aria-hidden="true" />
        <h2 ref={text}>
          <span>We've done the hard work</span> of getting widespread hardware manufacturer support for our credential, and built
          integrations to the most popular systems and programming languages, <span>so you don't have to.</span>
        </h2>
        {MIX.map((mode, i) => <canvas key={mode} ref={(el) => { fills.current[i] = el }} style={{ mixBlendMode: mode }} aria-hidden="true" />)}
      </section>
    </div>
  )
}
