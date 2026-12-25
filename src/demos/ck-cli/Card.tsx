import { AnimatePresence, motion, useInView, useReducedMotion, type Transition } from 'motion/react'
import { useEffect, useId, useRef, useState, type PointerEvent } from 'react'
import Comets, { type Comet } from './Comets'
import './ck-cli.css'

const TOP = 'M0 .42H31.2C33.7 .42 36.1 1.4 37.6 3.06L75.5 44.8C77 46.48 79.4 47.46 81.85 47.46H99'
const LOW = 'M0 104.58H31.2C33.7 104.58 36.1 103.6 37.6 101.94L75.5 60.18C77 58.52 79.4 57.54 81.85 57.54H99'
/** Two lines come in together, the answer leaves to the right 850ms later. */
const RUNS: Comet[] = [{ path: TOP, delay: 500 }, { path: LOW, delay: 500 }, { path: 'M139 52.92H215', delay: 1350 }]
/** Six seats round the circle. Every beat each tool moves one seat on, in a straight line: the way is short enough. */
const SEATS = [[142, 13], [145, 125], [68, 161], [-13, 104], [-11, 31], [55, -20]]
const TOOLS = [
  'M3 2.5h14a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 16V4A1.5 1.5 0 0 1 3 2.5ZM5 6v2.3L7.3 10 5 11.7V14l5-4ZM10.5 12.3V14H15v-1.7Z',
  'M10 1a4 4 0 0 1 4 4v1h1a4 4 0 1 1-4 4H9a4 4 0 1 1-4-4h1V5a4 4 0 0 1 4-4Z',
  'M2 3h16v3.5H2ZM2 8.25h10.5v3.5H2ZM2 13.5h13.5V17H2Z',
  'M10 1a9 9 0 0 1 9 9h-4.5A4.5 4.5 0 0 0 10 5.5ZM10 19a9 9 0 0 1-9-9h4.5a4.5 4.5 0 0 0 4.5 4.5Z',
  'M8.7 1h2.6v5.7l4-4 1.9 1.9-4 4H19v2.7h-5.8l4 4-1.9 1.9-4-4V19H8.7v-5.8l-4 4-1.9-1.9 4-4H1V8.7h5.8l-4-4 1.9-1.9 4 4Z',
  'M10 .8 19.2 10 10 19.200.8 10ZM10 6.2 6.2 10 10 13.8 13.8 10Z',
]
const MARK = 'M7.5 3.5h5a4 4 0 0 1 4 3.4 4 4 0 0 1 3.6-3.4h4.9a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4h-5a4 4 0 0 1-3.6-2.4 4 4 0 0 1-2.9 2.9 4 4 0 0 1 2.5 3.7v4.8a4 4 0 0 1-4 4h-4.5a4 4 0 0 1-4-4v-4.8A4 4 0 0 1 6 16a4 4 0 0 1-2.5-3.7V7.5a4 4 0 0 1 4-4Z'

/** On = the pointer is over the card. Touch screens have no pointer, so there it is on while the card is in view. */
function useOn(active: boolean, play: boolean) {
  const ref = useRef<HTMLDivElement>(null), [over, setOver] = useState(false), seen = useInView(ref, { amount: 0.9 })
  const [touch] = useState(() => matchMedia('(hover: none)').matches)
  return { on: active && (over || play || (touch && seen)), hover: { ref, onPointerEnter: (e: PointerEvent) => { if (e.pointerType !== 'touch') setOver(true) }, onPointerLeave: () => setOver(false) } }
}

export default function Card({ active, play = false }: { active: boolean; play?: boolean }) {
  const { on, hover } = useOn(active, play), calm = useReducedMotion(), id = useId()
  const t = (x: Transition): Transition => (calm ? { duration: 0 } : x)
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (!on || calm) return
    let beat = 0
    const start = setTimeout(() => { beat = window.setInterval(() => setTurn((n) => n + 1), 1350) }, 550)
    return () => { clearTimeout(start); clearInterval(beat) }
  }, [on, calm])
  return (
    <div className="ck-cli-card" {...hover}>
      <div className="ck-cli-words"><h3>Tessera CLI</h3><p>Let your AI agents add Tessera from the command line. No more leaving the editor to look for API keys.</p></div>
      <div className="ck-cli-art" aria-hidden="true">
        <div className="ck-cli-scene">
          <svg className="ck-cli-panel" viewBox="0 0 75 145"><path d="M-8 2.5H59.2Q62.7 2.5 65 5.3L70.8 12.4Q72.5 14.4 72.5 17.1V160H-8Z" fill="#fff" fillOpacity=".04" stroke="#fff" strokeOpacity=".05" /></svg>
          <div className="ck-cli-wires">
            <svg width="239" height="105" fill="none" stroke="#fff" strokeOpacity=".06"><path d="M109 52.92H225" strokeDasharray="2 2" /><path d={TOP} /><path d={LOW} /></svg>
            <AnimatePresence>{on && !calm && <motion.div key="run" exit={{ opacity: 0 }}><Comets comets={RUNS} width={239} height={105} every={1500} speed={0.35} /></motion.div>}</AnimatePresence>
          </div>
          <div className="ck-cli-hub">
            <div className="ck-cli-plate" />
            <Mark fill="#212126" />
            <div className="ck-cli-light">
              <motion.div className="ck-cli-tint" initial={false} animate={{ opacity: on ? 1 : 0 }} transition={t({ duration: 0.3 })} />
              <motion.div className="ck-cli-gloss" initial={false} animate={{ transform: on ? 'translate(0px, 0px)' : 'translate(-64px, -64px)' }} transition={t({ duration: 0.5, ease: [0, 0.4, 0.2, 1] })} />
            </div>
            <motion.div initial={false} animate={{ opacity: on ? 1 : 0 }} transition={t({ duration: 0.2, ease: 'linear' })}><Mark lit fill={`url(#${id})`} id={id} /></motion.div>
          </div>
          <div className="ck-cli-orbit">
            <svg width="184" height="184" fill="none">
              <defs>
                <linearGradient id={id + 'a'} x1="1" x2="0" y1=".5" y2=".5"><stop stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" /></linearGradient>
                <linearGradient id={id + 'b'} x1=".11" x2=".69" y1="1" y2=".31"><stop stopColor="#64e5ff" /><stop offset="1" stopColor="#64e5ff" stopOpacity="0" /></linearGradient>
              </defs>
              <g opacity=".5"><circle cx="92" cy="92" r="92" fill={`url(#${id}a)`} fillOpacity=".02" /><circle cx="92" cy="92" r="91.5" stroke="#fff" strokeOpacity=".08" /><circle cx="92" cy="92" r="91.5" stroke={`url(#${id}b)`} strokeOpacity=".08" /></g>
            </svg>
            <motion.div initial={false} animate={{ opacity: on ? 1 : 0.7 }} transition={t({ duration: 0.3 })}>
              {TOOLS.map((d, i) => {
                const [x, y] = SEATS[(i + turn) % SEATS.length]
                return <motion.div key={d} className="ck-cli-moon" initial={false} animate={{ x, y }} transition={t({ duration: 1, ease: [0.7, 0, 0.3, 1] })}><svg viewBox="0 0 20 20"><path d={d} fillRule="evenodd" /></svg></motion.div>
              })}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Three rounded tiles joined together and one that stands alone. Dark and pressed in, or lit. */
function Mark({ fill, lit, id }: { fill: string; lit?: boolean; id?: string }) {
  return (
    <svg className={`ck-cli-mark ${lit ? 'is-lit' : ''}`} viewBox="0 0 32 32">
      {id && <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="32"><stop offset=".45" stopColor="#00c8ff" /><stop offset="1" stopColor="#5de3ff" /></linearGradient>}
      {!lit && <g fill="#fff" fillOpacity=".06" transform="translate(0 1)"><path d={MARK} /><rect x="18" y="18" width="10.5" height="10.5" rx="4" /></g>}
      <path d={MARK} fill={fill} /><rect x="18" y="18" width="10.5" height="10.5" rx="4" fill={fill} />
    </svg>
  )
}
