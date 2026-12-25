import { AnimatePresence, motion, useInView, useReducedMotion, type Transition } from 'motion/react'
import { useRef, useState, type PointerEvent } from 'react'
import Comets, { type Comet } from './Comets'
import Rack from './Rack'
import './ck-keys.css'

const glide = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t)) // fast start, long soft end
const swing = (t: number) => (t < 0.5 ? 0.5 * 2 ** (16 * t - 8) : 1 - 0.5 * 2 ** (8 - 16 * t)) // waits, whips through the middle, settles
/** Laptop to the box, then three lines from the box to the servers. The box answers 550ms after the request left. */
const WIRES: Comet[] = [
  { path: 'M0 27.25H161', delay: 200 },
  { path: 'M289 23.5H349.4C352 23.5 354.6 22.2 356 19.9L366.6 4.1C368 1.8 370.5 .5 373.2 .5H394.6', delay: 750 },
  { path: 'M289 27.5H334.8C337.4 27.5 339.9 28.8 341.4 31L352.2 47C353.7 49.2 356.2 50.5 358.8 50.5H393.6', delay: 800 },
  { path: 'M289 31.5H321.6C324.3 31.5 326.7 32.8 328.2 35L364 87C365.5 89.2 368 90.5 370.6 90.5H375', delay: 850 },
]

/** On = the pointer is over the card. Touch screens have no pointer, so there it is on while the card is in view. */
function useOn(active: boolean, play: boolean) {
  const ref = useRef<HTMLDivElement>(null), [over, setOver] = useState(false), seen = useInView(ref, { amount: 0.9 })
  const [touch] = useState(() => matchMedia('(hover: none)').matches)
  return { on: active && (over || play || (touch && seen)), hover: { ref, onPointerEnter: (e: PointerEvent) => { if (e.pointerType !== 'touch') setOver(true) }, onPointerLeave: () => setOver(false) } }
}

export default function Card({ active, play = false }: { active: boolean; play?: boolean }) {
  const { on, hover } = useOn(active, play), calm = useReducedMotion()
  const t = (x: Transition): Transition => (calm ? { duration: 0 } : x)
  return (
    <div className={`ck-keys-card ${on ? 'is-on' : ''}`} {...hover}>
      <div className="ck-keys-words"><h3>API Keys</h3><p>Let every customer make safe, ready-to-use API keys while you skip all of the usual screens and server code.</p></div>
      <div className="ck-keys-art" aria-hidden="true">
        <div className="ck-keys-stage">
          <div className="ck-keys-wires">
            <svg width="410" height="91">{WIRES.map((w) => <path key={w.path} d={w.path} />)}</svg>
            <AnimatePresence>
              {on && !calm && <motion.div key="run" exit={{ opacity: 0 }}><Comets comets={WIRES} width={410} height={91} every={2000} /></motion.div>}
            </AnimatePresence>
          </div>
          <motion.div className="ck-keys-desk" initial={false} animate={{ y: on ? -30 : -50 }} transition={t({ duration: 0.4, ease: glide })}><Laptop on={on} t={t} /></motion.div>
          <div className="ck-keys-box">
            <motion.div className="ck-keys-spin" animate={{ rotate: on && !calm ? 360 : 0 }} transition={on && !calm ? { repeat: Infinity, ease: 'linear', duration: 2 } : t({ ease: glide, duration: 0.5 })}>
              <svg width="16" height="16" fill="none" stroke="#fff" strokeWidth="1.25" strokeLinecap="round">{Array.from({ length: 12 }, (_, i) => <path key={i} d="M8 1.75v1.04" transform={`rotate(${i * 30} 8 8)`} opacity={[1, 0.95, 0.85, 0.7, 0.55, 0.4, 0.3, 0.25, 0.3, 0.45, 0.65, 0.85][i]} />)}</svg>
            </motion.div>
            <span>Authenticating...</span>
          </div>
          <div className="ck-keys-rack"><Rack on={on && !calm} /></div>
        </div>
      </div>
    </div>
  )
}

/** The lid is one flat box that turns on its bottom edge: almost shut (-75 degrees), then leaning back (20 degrees). */
function Laptop({ on, t }: { on: boolean; t: (x: Transition) => Transition }) {
  return (
    <div className="ck-keys-laptop">
      <motion.div className="ck-keys-lid" initial={false} animate={{ transform: `rotateX(${on ? 20 : -75}deg) translateX(-50%)`, backgroundColor: on ? '#212126' : '#5e5f6e' }} transition={t({ duration: 1, ease: swing, backgroundColor: t(on ? { duration: 0.5 } : { delay: 0.3 }) })}>
        <motion.div className="ck-keys-spill" initial={false} animate={on ? { rotateX: 0, opacity: 0 } : { rotateX: 90, opacity: 1 }} transition={t(on ? { duration: 1 } : { duration: 2, ease: glide, delay: 0.4 })} />
        <div className="ck-keys-glare" />
        <motion.div className="ck-keys-screen" initial={false} animate={{ opacity: on ? 1 : 0 }} transition={t(on ? { duration: 0.7, ease: glide, delay: 0.45 } : { duration: 0.25, ease: glide })}>
          <svg width="27" height="29"><circle cx="13.4" cy="7.2" r="7" /><path d="M0 26c0-6.5 4.7-10 9-10 1.5 0 2.8 1.3 4.4 1.3S16.3 16 17.8 16c4.3 0 9 3.5 9 10 0 2-1.5 3-3.5 3H3.5C1.5 29 0 28 0 26Z" /></svg>
          <div className="ck-keys-bar"><motion.i initial={false} animate={{ width: on ? 15.2 : 0 }} transition={t(on ? { duration: 2.2, ease: swing } : { duration: 0.2 })} /></div>
        </motion.div>
      </motion.div>
      <div className="ck-keys-base" />
    </div>
  )
}
