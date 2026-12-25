import { useEffect, useRef, type CSSProperties } from 'react'
import { useReducedMotion } from 'motion/react'
import { Stage, type SceneProps } from '../ag-cards/card'
import { END, draw, makeSquares, paintCard } from './draw'
import './ag-ident.css'

// Four made-up systems the card works with.
const LOGOS = [
  <svg key="a" width="140" height="20" viewBox="0 0 140 20"><path d="M0 14.5 5.5 5h4L4 14.5zM7 14.5 12.5 5h4L11 14.5zM14 14.5 19.5 5h4L18 14.5z" /><text x="33" y="16" fontSize="17" fontWeight="600" textLength="107" lengthAdjust="spacingAndGlyphs">STRIDELY</text></svg>,
  <svg key="b" width="45" height="45" viewBox="0 0 45 45"><path d="M22.5 3 40 13v9L22.5 12z" opacity="0.95" /><path d="M22.5 3 5 13v19l8 4.5V17.5L22.5 12z" opacity="0.7" /><path d="M40 13v19L22.5 42 13 36.5l9.5-5.5 9.5-5.5v-8L22.5 12z" opacity="0.5" /></svg>,
  <svg key="c" width="69" height="26" viewBox="0 0 69 26"><text x="0" y="19" fontSize="25" fontWeight="600" textLength="69" lengthAdjust="spacingAndGlyphs">plumo</text></svg>,
  <svg key="d" width="85" height="28" viewBox="0 0 85 28">{Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="14" cy="4.5" rx="2.8" ry="4" transform={`rotate(${i * 45} 14 14)`} />)}<text x="35" y="21" fontSize="22" fontWeight="600" textLength="50" lengthAdjust="spacingAndGlyphs">oriel</text></svg>,
]

function Picture({ still }: { still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')!, dpr = Math.min(2, devicePixelRatio || 1), squares = makeSquares()
    cv.width = 1216 * dpr; cv.height = 600 * dpr
    let raf = 0, t = 0, last = 0, off = false
    document.fonts.load('500 15px Inter').catch(() => {}).then(() => {
      if (off) return
      const card = paintCard('Alexander Winterborn', 'Finance', dpr)
      if (still) { draw(g, squares, card, END, dpr); return }
      const tick = (now: number) => {
        if (last) t += Math.min(64, now - last) // a long gap does not skip ahead
        last = now
        draw(g, squares, card, t, dpr)
        if (t < END) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    })
    return () => { off = true; cancelAnimationFrame(raf) }
  }, [still])
  return (
    <>
      <div className={`ag-ident-logos ${still ? 'is-still' : ''}`}>{LOGOS.map((logo, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{logo}</span>)}</div>
      <canvas ref={ref} className="ag-ident-canvas" />
    </>
  )
}

export default function Scene({ active, rest = 'start' }: SceneProps) {
  const still = !!useReducedMotion() || !active
  return <Stage>{(active || rest === 'end') && <Picture key={`${still}`} still={still} />}</Stage>
}
