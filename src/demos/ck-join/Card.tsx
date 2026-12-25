import { useEffect, useState } from 'react'
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { people } from '../../shared/photos'
import { Meteor, type Run } from './Meteor'
import './ck-join.css'

const FACES = [
  { photo: people[0], size: '100%', at: '50% 42%' },
  { photo: people[2], size: '230%', at: '54% 13%' },
  { photo: people[3], size: '100%', at: '50% 50%' },
]
const RINGS = [216, 280, 344, 408]
// Left, then right, then the middle. Each one that arrives wakes the face whose turn is next.
const RUNS: Run[] = [
  { d: 'M8 0v8c0 8.837 7.163 16 16 16h24c8.837 0 16 7.163 16 16v15' },
  { d: 'M120 0v8c0 8.837-7.163 16-16 16H80c-8.837 0-16 7.163-16 16v15', delay: 1000 },
  { d: 'M64 0v55', delay: 2000 },
]
const NEXT = [2, 1, 0]
const expoInOut = (t: number) => (t < 0.5 ? 0.5 * 2 ** (16 * t - 8) : 1 - 0.5 * 2 ** (8 - 16 * t))
const expoOut = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t))

/** `active` plays it without a pointer. A mouse over the card always plays it. */
export default function Card({ active }: { active: boolean }) {
  const still = !!useReducedMotion()
  const [over, setOver] = useState(false)
  const on = active || over
  const [face, setFace] = useState(0)
  const glow = useMotionValue(0.25)
  const [was, setWas] = useState(on)
  if (was !== on) { setWas(on); if (!on) setFace(0) }

  // Reduced motion: the faces still take turns, nothing travels.
  useEffect(() => {
    if (!on || !still) return
    const id = setInterval(() => setFace((f) => (f + 2) % 3), 2000)
    return () => clearInterval(id)
  }, [on, still])

  const arrive = (run: number) => { setFace(NEXT[run]); animate(glow, [0.25, 0.6, 0.25], { duration: 0.5 }) }

  return (
    <article className="ck-join-card" onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(true)} onPointerLeave={() => setOver(false)}>
      <div className="ck-join-art" aria-hidden="true">
        <div className="ck-join-rings">
          {RINGS.map((d, i) => (
            <motion.i key={d} style={{ width: d, height: d, margin: -d / 2, opacity: 0.15 - i * 0.025 }} initial={false}
              animate={{ scale: on && !still ? [1, 1.1, 1] : 1 }}
              transition={on && !still ? { duration: 3, repeat: Infinity, ease: expoInOut, delay: i * 0.2 } : { duration: 1.5, ease: expoOut }} />
          ))}
        </div>
        <div className="ck-join-faces">
          {FACES.map(({ photo, size, at }, i) => (
            <span key={photo.src} className={face === i ? 'is-on' : ''}><i style={{ backgroundImage: `url(${photo.thumb})`, backgroundSize: size, backgroundPosition: at }} /></span>
          ))}
        </div>
        <div className="ck-join-lines">
          <svg viewBox="0 0 128 55" fill="none"><path d="M64 0v25M8 0v8c0 8.837 7.163 16 16 16h24c8.837 0 16 7.163 16 16v15M120 0v8c0 8.837-7.163 16-16 16H80c-5.922 0-11.093 3.218-13.86 8" /></svg>
          <AnimatePresence>
            {on && !still && <motion.div key="run" exit={{ opacity: 0 }}><Meteor width={128} height={55} runs={RUNS} onEnd={arrive} /></motion.div>}
          </AnimatePresence>
        </div>
        <div className="ck-join-button">
          <motion.i style={{ opacity: glow }} />
          <svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.25" /><path d="M8 5v6M5 8h6" /></svg>
          Auto-join
        </div>
      </div>
      <div className="ck-join-text">
        <h3>Auto-join</h3>
        <p>Let people find and join the right team just from their work email address.</p>
      </div>
    </article>
  )
}
