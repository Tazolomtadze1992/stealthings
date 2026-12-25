import { AnimatePresence, motion, useInView, useReducedMotion, type Transition } from 'motion/react'
import { useRef, useState, type PointerEvent } from 'react'
import { signs } from './noise'
import Signs from './Signs'
import './ck-magic.css'

const SCAN = 3, LINEAR = 'linear' as const, GLIDE: [number, number, number, number] = [0.7, 0, 0.3, 1]
const NAMES = ['Nora Whitcomb', 'Felix Arden', 'Ines Calloway', 'Tobias Renner', 'Maya Lindqvist', 'Hugo Bellamy', 'Lena Osterberg', 'Caleb Winslow', 'Ada Merriweather', 'Jonas Thorne', 'Vera Castellan', 'Milo Hathaway']
const mail = (name: string) => `${name[0]}.${name.split(' ')[1]}@example.com`.toLowerCase()
const next = (now: string) => { const others = NAMES.filter((n) => n !== now); return others[Math.floor(Math.random() * others.length)] }

const HEAD = 'M25.5 79C28 75 27.2 66 26.9 61.5 25.6 59.2 24.7 56.8 24.3 54.5 21.2 54 20.9 47.5 20.7 45.2 20.6 43.6 21.7 43.5 22.6 43.9 22.1 41 21.8 38 21.8 33.5 21.9 23.5 30.2 16.8 40 16.8S58.1 23.5 58.2 33.5C58.2 38 57.9 41 57.4 43.9 58.3 43.5 59.4 43.6 59.3 45.2 59.1 47.5 58.8 54 55.7 54.5 55.3 56.8 54.4 59.2 53.1 61.5 52.8 66 52 75 54.5 79'
const CHIN = 'M26.9 61.5C29.5 66 34 70.5 40 70.5S50.5 66 53.1 61.5'

/** On = the pointer is over the card. Touch screens have no pointer, so there it is on while the card is in view. */
function useOn(active: boolean, play: boolean) {
  const ref = useRef<HTMLDivElement>(null), [over, setOver] = useState(false), seen = useInView(ref, { amount: 0.9 })
  const [touch] = useState(() => matchMedia('(hover: none)').matches)
  return { on: active && (over || play || (touch && seen)), hover: { ref, onPointerEnter: (e: PointerEvent) => { if (e.pointerType !== 'touch') setOver(true) }, onPointerLeave: () => setOver(false) } }
}

export default function Card({ active, play = false }: { active: boolean; play?: boolean }) {
  const { on, hover } = useOn(active, play), calm = useReducedMotion()
  const [who, setWho] = useState({ name: 'Jonas Thorne', code: 'Tq7KwbN4xRmZs2', wait: 0 })
  // Everybody after the first one has to wait 1.6s: that is how long the wheel needs to bring them in.
  if (!on && who.wait) setWho({ ...who, wait: 0 })
  const { name, code, wait } = who, t = (x: Transition): Transition => (calm ? { duration: 0 } : x)
  const swap = () => setWho({ name: next(name), code: signs(14), wait: 1.6 })
  return (
    <div className="ck-magic-card" {...hover}>
      <div className="ck-magic-words"><h3>Magic Links</h3><p>One tap in an email and people are in. More of them finish, and fake accounts stay out.</p></div>
      <div className="ck-magic-art" aria-hidden="true">
        <div className="ck-magic-middle">
          <div className="ck-magic-field">
            <Signs key={name} on={on && !calm} wait={wait} />
            <AnimatePresence initial={false}>
              {on && (
                <motion.div key="over" className="ck-magic-over" exit={{ opacity: 0 }}>
                  <span>{code}</span>
                  <AnimatePresence>
                    <motion.div key={name} className="ck-magic-read" initial={{ clipPath: 'polygon(-10% 0%, -10% 0%, -10% 110%, -10% 110%)' }}
                      animate={{ clipPath: 'polygon(-10% 0%, 110% 0%, 110% 110%, -10% 110%)', transition: t({ delay: wait, duration: SCAN, ease: LINEAR }) }}
                      exit={{ clipPath: 'polygon(110% 0%, 110% 0%, 110% 110%, 110% 110%)', transition: { delay: 0.5, duration: 1, ease: GLIDE } }}>{code}</motion.div>
                  </AnimatePresence>
                  {!calm && <Beam key={`${name}-beam`} wait={wait} />}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="ck-magic-wheel">
            <div className="ck-magic-hill is-glass" /><div className="ck-magic-hill is-edge" />
            {/* The people sit on a wheel whose middle is far below the card, so changing them is a turn, not a slide. */}
            <AnimatePresence initial={false} mode="popLayout">
              <motion.div key={name} className="ck-magic-person" initial={{ transform: 'rotate(-45deg)', opacity: 0 }} animate={{ transform: 'rotate(0deg)', opacity: 1 }} exit={{ transform: 'rotate(45deg)', opacity: 0 }} transition={t({ delay: 0.5, duration: 1, ease: GLIDE })}>
                <div className="ck-magic-tile">
                  <svg viewBox="0 0 80 96"><g stroke="#fff" strokeOpacity=".05" transform="translate(0 1)"><path d={HEAD} /><path d={CHIN} /></g><g stroke="#26262c"><path d={HEAD} /><path d={CHIN} /></g></svg>
                  <AnimatePresence>
                    {on && (
                      <motion.svg key="lit" className="is-lit" viewBox="0 0 80 96">
                        {[[HEAD, 0, SCAN], [CHIN, 0.2, 2.7]].map(([d, late, long]) => (
                          <motion.path key={d} d={d as string} initial={{ pathLength: 0, opacity: 0 }} exit={{ pathLength: 0, opacity: 0 }}
                            animate={{ pathLength: 1, opacity: 1, transition: t({ delay: wait + (late as number), duration: long as number, opacity: { delay: wait + (late as number) + 0.01, duration: 0 } }) }} />
                        ))}
                      </motion.svg>
                    )}
                  </AnimatePresence>
                </div>
                <div className="ck-magic-name">
                  <motion.div initial={false} animate={{ transform: on ? 'translate(-9px, 0px)' : 'translate(0px, 0px)' }} transition={t(on ? { delay: wait + SCAN } : {})}>{name}</motion.div>
                  <AnimatePresence>{on && <Tick key="tick" at={wait + SCAN + 0.1} calm={!!calm} done={swap} />}</AnimatePresence>
                </div>
                <div className="ck-magic-mail">{mail(name)}</div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}

/** The reading line. It stands on the edge of the part that is already read and pulls a flare and sixteen sparks behind it. */
function Beam({ wait }: { wait: number }) {
  const [sparks] = useState(() => Array.from({ length: 16 }, () => ({ top: `${100 * Math.random()}%`, delay: Math.random(), duration: 1 + Math.random() })))
  const along = (times: number[]): Transition => ({ delay: wait, duration: SCAN, ease: LINEAR, times: times.map((s) => s / SCAN) })
  return (
    <motion.div className="ck-magic-beam" initial={{ transform: 'translateX(-110%)' }} animate={{ transform: 'translateX(10%)' }} transition={{ delay: wait, duration: SCAN, ease: LINEAR }}>
      <div className="ck-magic-flare">
        <motion.div initial={{ transform: 'translateX(28px)' }} animate={{ transform: ['translateX(28px)', 'translateX(0px)', 'translateX(0px)', 'translateX(28px)'] }} transition={along([0, 0.8, 2.6, 3])} />
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={along([0, 0.2, 2.6, 3])}>
          {sparks.map(({ top, delay, duration }, i) => (
            <motion.i key={i} style={{ top }} initial={{ transform: 'translateX(0px)', opacity: 0 }} animate={{ transform: 'translateX(-16px)', opacity: [0, 1, 0] }}
              transition={{ delay: wait + delay, duration, repeat: 2, opacity: { delay: wait + delay, duration, times: [0, 0.1, 1], repeat: 2 } }} />
          ))}
        </motion.div>
      </div>
      <motion.div className="ck-magic-line" initial={{ transform: 'scaleY(0.5)', opacity: 0 }} animate={{ transform: ['scaleY(0.5)', 'scaleY(1)', 'scaleY(1)', 'scaleY(0.5)'], opacity: [0, 1, 1, 0] }} transition={along([0, 0.2, 2.6, 3])} />
    </motion.div>
  )
}

/** The tick closes the round: when it is drawn, the next person is called. */
function Tick({ at, calm, done }: { at: number; calm: boolean; done: () => void }) {
  return (
    <motion.div className="ck-magic-tick" initial={{ opacity: 0, transform: 'scale(0.5)' }} animate={{ opacity: 1, transform: 'scale(1)', transition: calm ? { duration: 0 } : { delay: at } }} exit={{ opacity: 0, transform: 'scale(0.5)' }}>
      <svg viewBox="0 0 12 12"><motion.path d="M3.75 6.56 5.44 8.25l2.81-4.5" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1, transition: calm ? { duration: 0 } : { delay: at + 0.3, duration: 0.2, opacity: { delay: at + 0.3, duration: 0 } } }}
        onAnimationComplete={(to) => { if (!calm && (to as { pathLength?: number }).pathLength === 1) done() }} /></svg>
    </motion.div>
  )
}
