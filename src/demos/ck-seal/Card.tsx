import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type Transition } from 'motion/react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import Dust from './Dust'
import './ck-seal.css'

const glide = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t)) // fast start, long soft end
/** The print: five lines from the outside in. Each one is drawn from its first point. */
const LINES = [
  'M33.8 5.9C26.5 2 17.5 2 10.2 5.9',
  'M39.2 17.2C35.5 11.3 29.2 7.7 22 7.7S8.5 11.3 4.8 17.2',
  'M8.7 34.3C7.3 31.8 6.6 29.6 6.6 26.9 6.6 18.9 13.5 12.6 22 12.6S37.4 18.9 37.4 26.9C37.4 30.1 35.2 32.3 32.3 32.3S27.1 30.1 27.1 27.3 24.9 22.6 22.1 22.6 17 24.7 17 27.5C17 33.8 21.7 39.2 27.9 40.3',
  'M32 27.2C32 21.8 27.6 17.6 22 17.6S11.9 21.8 11.9 27.3C11.9 32.3 14.2 36.7 17.9 39.9',
  'M22 27.4C22 32.5 26.3 36.8 31.6 36.8 32.5 36.8 33.3 36.7 34.1 36.5',
]
const PLATE = 'M8 .5H316a7.5 7.5 0 0 1 7.5 7.5V272a7.5 7.5 0 0 1-7.5 7.5H8A7.5 7.5 0 0 1 .5 272V179.5Q.5 176.2 3 174L13.7 164.2Q16.5 161.7 16.5 158V121.5Q16.5 117.8 13.7 115.3L3 105.5Q.5 103.3 .5 100V8A7.5 7.5 0 0 1 8 .5Z'

/** On = the pointer is over the card. Touch screens have no pointer, so there it is on while the card is in view. */
function useOn(active: boolean, play: boolean) {
  const ref = useRef<HTMLDivElement>(null), [over, setOver] = useState(false), seen = useInView(ref, { amount: 0.9 })
  const [touch] = useState(() => matchMedia('(hover: none)').matches)
  return { on: active && (over || play || (touch && seen)), hover: { ref, onPointerEnter: (e: PointerEvent) => { if (e.pointerType !== 'touch') setOver(true) }, onPointerLeave: () => setOver(false) } }
}

export default function Card({ active, play = false }: { active: boolean; play?: boolean }) {
  const { on, hover } = useOn(active, play), calm = useReducedMotion()
  const t = (x: Transition): Transition => (calm ? { duration: 0 } : x)
  // One number draws all the lines. At zero they are hidden, because the round line ends would still show as dots.
  const drawn = useMotionValue(0), seen = useTransform(drawn, (v) => (v > 0.001 ? 1 : 0))
  useEffect(() => {
    const move = animate(drawn, on ? 1 : 0, calm ? { duration: 0 } : on ? { duration: 0.75, ease: [0.25, 0.75, 0, 1] } : { duration: 0.3 })
    return () => move.stop()
  }, [on, calm, drawn])
  // Shut, the two plates meet behind the seal with a 2px seam. The print is read first, then they slide 83px apart.
  const slide = t(on ? { delay: 0.8, duration: 0.8, ease: glide } : { duration: 0.6, ease: glide })
  return (
    <div className="ck-seal-card" {...hover}>
      <div className="ck-seal-words"><h3>Advanced security</h3><p>Tessera is checked by outside auditors every year. We also pay experts to try to break in, all year long.</p></div>
      <div className="ck-seal-art" aria-hidden="true">
        <div className="ck-seal-shade" /><div className="ck-seal-floor" />
        <div className="ck-seal-middle">
          <AnimatePresence>{on && !calm && <motion.div key="dust" className="ck-seal-dust" exit={{ opacity: 0 }}><Dust /></motion.div>}</AnimatePresence>
          <div className="ck-seal-core">
            {[-1, 1].map((side) => (
              <motion.div key={side} className={`ck-seal-plate ${side < 0 ? 'is-left' : ''}`} initial={false} animate={{ x: on ? 0 : side * -83 }} transition={slide}>
                <div><svg viewBox="0 0 224 280"><path d={PLATE} fill="#fff" fillOpacity=".05" stroke="#fff" strokeOpacity=".05" /></svg><i className="ck-seal-spark" /></div>
              </motion.div>
            ))}
            <div className="ck-seal-well" /><div className="ck-seal-metal" />
            <motion.div className="ck-seal-tint" initial={false} animate={{ opacity: on ? 1 : 0 }} transition={t({ duration: 0.3 })} />
            <div className="ck-seal-face" />
            <div className="ck-seal-print">
              <svg viewBox="0 0 44 44">
                <g stroke="#fff" strokeOpacity=".06" transform="translate(0 1)">{LINES.map((d) => <path key={d} d={d} />)}</g>
                <g stroke="#212126">{LINES.map((d) => <path key={d} d={d} />)}</g>
                {LINES.map((d) => <motion.path key={d} d={d} stroke="#5de3ff" style={{ pathLength: drawn, opacity: seen }} />)}
              </svg>
            </div>
            <div className="ck-seal-gloss"><motion.div initial={false} animate={{ transform: on ? 'translate(0px, 0px)' : 'translate(-44px, -44px)' }} transition={t({ duration: 0.5, ease: [0, 0.4, 0.2, 1] })} /></div>
            <AnimatePresence>
              {on && (
                <motion.div key="halo" className="ck-seal-halo" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: t({ duration: 0.8, ease: 'linear' }) }} exit={{ opacity: 0 }}>
                  <motion.div animate={calm ? undefined : { opacity: [0.6, 1, 0.6] }} transition={{ duration: 2, ease: [0.7, 0, 0.3, 1], repeat: Infinity }}><i /><i /></motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}
