import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { playDots } from './dots'
import { FRAMEWORKS, TOOLS, type Logo } from './logos'
import './ck-frameworks.css'

/**
 * OUTLINED LOGOS
 * Two grids of logos drawn as thin outlines on a dark page. Point at one and it becomes itself: filled, coloured, with its name
 * and a field of tiny dots in its own colour behind it.
 *
 * HOW IT WORKS
 * 1. At rest every logo is only a one pixel white outline. Nine different brands look like one set, nothing shouts.
 * 2. Under the pointer the outline fades out and the coloured logo fades in on the same spot (0.5s). The logo also moves up 16px
 *    (0.3s) to make room for the name, which fades in 0.075s later (0.3s).
 * 3. Dots grow out of the middle in a ragged circle: a dot appears 0.01s later per dot of distance, plus up to 0.15s of luck, and is
 *    a quarter brighter for its first 0.1s. After that each dot takes a new strength every 5s. On the way out the field fades in 0.3s.
 * 4. The dots are darker behind the logo and fade to nothing at the bottom, so logo and name stay easy to read.
 * 5. The cell's border gets lighter at once, and waits 0.15s before it goes back. The cells share their borders (each draws a line
 *    around itself, into the one pixel gap), so the pointed cell comes to the front to show all four sides.
 * 6. The dotted lines run 80px past the grid and fade away. They make the grid look like a piece of a bigger one.
 *
 * Measured on the live site: sizes, colours, timings and the way the dots come in. On a touch screen (no pointer) all names are
 * shown and nothing moves, like the original. The arrow after "All frameworks" flies out on the right and a new one follows.
 * Differs from the original: our own logos and names; the logos do not trade places, on the site they do not either. The dots are
 * painted on a plain canvas instead of the graphics card.
 */
function Dots({ colors }: { colors: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null), still = !!useReducedMotion()
  useEffect(() => playDots(canvas.current!, { colors, opacities: [0.3, 0.3, 0.3, 0.5, 0.5, 0.5, 0.8, 0.8, 0.8, 1], intro: true, still }), [colors, still])
  return <motion.span className="ck-frameworks-dots" initial={false} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.3 }}><canvas ref={canvas} /></motion.span>
}

function Cell({ logo, lit, onLit }: { logo: Logo; lit: boolean; onLit: (on: boolean) => void }) {
  return (
    <a href="#ck-frameworks" className="ck-frameworks-cell" data-lit={lit} onClick={(e) => e.preventDefault()}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onLit(true)} onPointerLeave={() => onLit(false)} onFocus={(e) => e.currentTarget.matches(':focus-visible') && onLit(true)} onBlur={() => onLit(false)}>
      <AnimatePresence>{lit && <Dots colors={logo.dots} />}</AnimatePresence>
      <span className="ck-frameworks-shade" />
      <span className="ck-frameworks-in">
        <span className="ck-frameworks-logo" aria-hidden="true">
          <svg viewBox="0 0 104 42" fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth="0.9" strokeLinejoin="round">{logo.art}</svg>
          <svg viewBox="0 0 104 42" fill={logo.color} fillRule="evenodd">{logo.ink ?? logo.art}</svg>
        </span>
        <span className="ck-frameworks-name">{logo.name}</span>
      </span>
    </a>
  )
}

type Side = { label: string; title: string; text: string; link: string; logos: Logo[] }
const SIDES: Side[] = [
  { label: 'Frameworks', title: 'Build with SDKs for modern frameworks', text: 'Tessera keeps developer experience up front by offering handy SDKs for most frameworks on web and mobile.', link: 'All frameworks', logos: FRAMEWORKS },
  { label: 'Integrations', title: 'Integrate with the tools you love', text: 'Use Tessera as the source of truth for your user data and connect it with the tools that you already depend on.', link: 'All integrations', logos: TOOLS },
]
const ARROW = <svg viewBox="0 0 10 10" aria-hidden="true"><path fill="currentColor" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.500" d="m7.250 5-3.500-2.250v4.500L7.250 5Z" /></svg>

export default function Demo({ autoplay }: DemoProps) {
  const [lit, setLit] = useState<string | null>(null)
  // One off, the next on: a leaving cell may not switch off the one that was entered just before.
  const set = (name: string, on: boolean) => setLit((now) => (on ? name : now === name ? null : now))
  useAutoplay(autoplay, async ({ wait }) => { for (const l of [FRAMEWORKS[1], FRAMEWORKS[4], FRAMEWORKS[5], TOOLS[1], TOOLS[0], FRAMEWORKS[3]]) { setLit(l.name); await wait(1500) } })
  
  return (
    <section className="ck-frameworks" id="ck-frameworks">
      <div className="ck-frameworks-notch" aria-hidden="true" /><div className="ck-frameworks-notch is-low" aria-hidden="true" />
      <div className="ck-frameworks-page">
        {SIDES.map((s, i) => (
          <div key={s.label} className="ck-frameworks-side" data-side={i}>
            <header>
              <h2>{s.label}</h2>
              <p className="ck-frameworks-title">{s.title}</p>
              <p className="ck-frameworks-text">{s.text}</p>
              <a className="ck-frameworks-more" href="#ck-frameworks" onClick={(e) => e.preventDefault()}>{s.link}{ARROW}{ARROW}</a>
            </header>
            <div className="ck-frameworks-grid">
              {s.logos.map((l) => <Cell key={l.name} logo={l} lit={lit === l.name} onLit={(on) => set(l.name, on)} />)}
              <span className="ck-frameworks-rules" aria-hidden="true"><i /><i /><i /><i /></span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
