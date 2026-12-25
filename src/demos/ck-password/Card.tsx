import { AnimatePresence, motion, useInView, useReducedMotion, type Transition } from 'motion/react'
import { useRef, useState, type PointerEvent } from 'react'
import './ck-password.css'

const glide = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t)) // fast start, long soft end
const swing = (t: number) => (t < 0.5 ? 0.5 * 2 ** (16 * t - 8) : 1 - 0.5 * 2 ** (8 - 16 * t)) // waits, whips through the middle, settles

/** On = the pointer is over the card. Touch screens have no pointer, so there it is on while the card is in view. */
function useOn(active: boolean, play: boolean) {
  const ref = useRef<HTMLDivElement>(null), [over, setOver] = useState(false), seen = useInView(ref, { amount: 0.9 })
  const [touch] = useState(() => matchMedia('(hover: none)').matches)
  return { on: active && (over || play || (touch && seen)), hover: { ref, onPointerEnter: (e: PointerEvent) => { if (e.pointerType !== 'touch') setOver(true) }, onPointerLeave: () => setOver(false) } }
}

export default function Card({ active, play = false }: { active: boolean; play?: boolean }) {
  const { on, hover } = useOn(active, play), calm = useReducedMotion()
  const t = (x: Transition): Transition => (calm ? { duration: 0 } : x)
  const lift = t({ ease: glide, duration: 1 })
  // The lock only turns when all ten dots are typed (2s). On the way out it snaps back in half a second.
  const turn = t(on ? { ease: swing, duration: 1, delay: 2 } : { ease: glide, duration: 0.5 })
  return (
    <div className="ck-password-card" {...hover}>
      <div className="ck-password-words"><h3>Passwords</h3><p>Password sign-in that is simple and safe, with leak checks and account recovery already built in.</p></div>
      <div className="ck-password-art" aria-hidden="true">
        <motion.div className="ck-password-lift" initial={false} animate={{ transform: on ? 'translateY(-32px)' : 'translateY(0px)' }} transition={lift}>
          <div className="ck-password-plate">
            <svg width="317" height="214" fill="none"><path d="M21.6 2.4 2.3 22Q0 24.3 0 27.6V214h317V27.6q0-3.3-2.3-5.6L295.4 2.4Q293 0 289.7 0H27.3Q24 0 21.6 2.4Z" fill="#2b2b30" stroke="#fff" strokeOpacity=".04" /></svg>
          </div>
          <div className="ck-password-dial">
            <div className="ck-password-face">
              <div className="ck-password-core" />
              <div className="ck-password-rings">
                <div className="ck-password-slot">
                  <motion.div initial={false} animate={{ transform: on ? 'rotate(90deg)' : 'rotate(0deg)' }} transition={turn}>
                    <svg width="8" height="36"><path d="M3 0h2a3 3 0 0 1 3 3v4.6q0 .5-.3.8L4.6 11.5q-.5.5 0 1l3.1 3.1q.3.3.3.8V33a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3v-4.6q0-.5.3-.8l3.1-3.1q.5-.5 0-1L.3 20.4Q0 20 0 19.6V3a3 3 0 0 1 3-3Z" /></svg>
                  </motion.div>
                </div>
              </div>
              <motion.div className="ck-password-edge" initial={false} animate={{ transform: on ? 'rotate(0deg)' : 'rotate(90deg)', opacity: on ? 1 : 0 }} transition={turn} />
              <motion.div className="ck-password-edge is-far" initial={false} animate={{ transform: on ? 'rotate(0deg)' : 'rotate(-90deg)', opacity: on ? 1 : 0 }} transition={turn} />
              <motion.div className="ck-password-shine" initial={false} animate={{ transform: `${on ? 'translateX(-50%) translateY(0%)' : 'translateX(-125%) translateY(-75%)'} rotate(45deg) scaleY(1.2)` }} transition={turn} />
            </div>
          </div>
          <motion.div className="ck-password-field" initial={false} animate={{ transform: on ? 'translateY(16px)' : 'translateY(0px)', opacity: on ? 1 : 0.5 }} transition={lift}>
            <motion.div className="ck-password-focus" initial={false} animate={{ opacity: on ? 1 : 0 }} transition={lift}>
              <AnimatePresence>
                {on && Array.from({ length: 10 }, (_, i) => (
                  <motion.i key={i} initial={{ opacity: 0, filter: 'blur(8px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} transition={t({ ease: glide, duration: 1, delay: 0.75 + i * 0.1 })} />
                ))}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}
