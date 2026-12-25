import { useAnimate, type AnimationSequence, useInView, useMotionTemplate, useMotionValue, useReducedMotion, useTransform, motion } from 'motion/react'
import { useEffect, useId, useRef, useState, type PointerEvent } from 'react'
import './ck-bots.css'

/** Two crowds of eight, they take turns. x from the middle, y from the top, seconds of delay: the further out, the later. */
const CROWDS = [
  [[-2, 64, 0], [52, 81, 0.1], [-68, 68, 0.1], [102, 79, 0.2], [39, 122, 0.2], [-52, 117, 0.2], [-20, 159, 0.3], [-105, 121, 0.3]],
  [[-42, 48, 0], [30, 57, 0], [70, 66, 0.1], [-21, 94, 0.1], [-78, 102, 0.2], [71, 107, 0.2], [-54, 151, 0.3], [43, 154, 0.3]],
]
const DISCS = [[128, '#313136'], [192, '#2d2d32'], [256, '#29292e'], [320, '#25252a']] as const
const GREY = '#747686', LIT = '#5de3ff', GLIDE = [0.7, 0, 0.3, 1] as const
const at = (x: number, y: number) => `translate(${x}px, ${y}px)`
const START = at(CROWDS[0][0][0], CROWDS[0][0][1])

/** On = the pointer is over the card. Touch screens have no pointer, so there it is on while the card is in view. */
function useOn(active: boolean, play: boolean) {
  const ref = useRef<HTMLDivElement>(null), [over, setOver] = useState(false), seen = useInView(ref, { amount: 0.9 })
  const [touch] = useState(() => matchMedia('(hover: none)').matches)
  return { on: active && (over || play || (touch && seen)), hover: { ref, onPointerEnter: (e: PointerEvent) => { if (e.pointerType !== 'touch') setOver(true) }, onPointerLeave: () => setOver(false) } }
}

export default function Card({ active, play = false }: { active: boolean; play?: boolean }) {
  const { on, hover } = useOn(active, play), calm = useReducedMotion(), id = useId()
  const [scope, animate] = useAnimate<HTMLDivElement>()
  // The aim is one circle drawn as four dashes. gap 0 closes it into a full ring.
  const r = useMotionValue(7), gap = useMotionValue(2)
  const dash = useTransform(() => (Math.PI * r.get()) / 2 - gap.get()), shift = useTransform(() => -gap.get() / 2)
  const dashes = useMotionTemplate`${dash} ${gap}`
  const want = useRef(false), busy = useRef(false), life = useRef(0), crowd = useRef(0)

  useEffect(() => {
    want.current = on
    const tint = (c: string) => animate(scope.current, { '--ck-aim': c } as Record<string, string>, { duration: 0.3 })
    if (calm) { tint(on ? LIT : GREY); return }
    const mine = life.current, gone = () => mine !== life.current || !scope.current
    async function round() {
      busy.current = true
      crowd.current = (crowd.current + 1) % CROWDS.length
      const people = CROWDS[crowd.current], [x, y] = people[Math.floor(Math.random() * people.length)]
      tint(LIT)
      await animate([['.ck-bots-disc', { opacity: 0.2 }, { duration: 1 }], ['.ck-bots-dot', { opacity: 0 }, { duration: 1, at: '<' }]] as AnimationSequence)
      if (gone()) return
      const dots = scope.current.querySelectorAll<HTMLElement>('.ck-bots-dot')
      people.forEach(([px, py], i) => { dots[i].style.top = `${py}px`; dots[i].style.left = `calc(50% + ${px}px)` })
      const move = animate([
        ...people.map((p, i) => [dots[i], { opacity: 1 }, { duration: 1, at: 0, delay: p[2] }] as const),
        ...[...scope.current.querySelectorAll('.ck-bots-disc')].map((d, i) => [d, { opacity: 1 }, { duration: 1, at: 0, delay: i * 0.1 }] as const),
        ['.ck-bots-aim, .ck-bots-seat', { transform: at(x, y) }, { duration: 0.8, at: 0, ease: GLIDE }],
        ['.ck-bots-lamp', { transform: `rotate(${-Math.atan(x / (y + 76))}rad)` }, { duration: 0.8, at: 0, ease: GLIDE }],
        // The dot in the middle does not travel. It goes out here and lights up there.
        ['.ck-bots-found', { opacity: 0 }, { duration: 0.15, at: 0.2 }],
        ['.ck-bots-found', { transform: at(x, y) }, { duration: 0.01, at: 0.36 }],
        ['.ck-bots-found', { opacity: 1 }, { duration: 0.15, at: 0.9 }],
      ] as unknown as AnimationSequence)
      const lock = animate([[r, 10.5], [gap, 0, { at: '<' }], [r, 7, { at: '+0.4' }], [gap, 2, { at: '<' }]] as AnimationSequence, { delay: 1 })
      await move
      if (gone()) return
      if (want.current) return void round()
      busy.current = false
      await lock
      if (!gone() && !want.current) tint(GREY)
    }
    if (on && !busy.current) round()
  }, [on, calm, animate, scope, r, gap])
  useEffect(() => () => { life.current++; busy.current = false }, [])

  return (
    <div className="ck-bots-card" {...hover}>
      <div className="ck-bots-words"><h3>Bot Detection</h3><p>Keep automated sign-ups out of your product with checks that learn and are always up to date.</p></div>
      <div className="ck-bots-art" aria-hidden="true">
        <div className="ck-bots-field" ref={scope}>
          <div className="ck-bots-rings">
            {DISCS.map(([size, color], i) => <div key={size} className="ck-bots-disc" style={{ width: size, background: color, zIndex: 4 - i }} />)}
            <svg className="ck-bots-arcs" viewBox="0 0 320 320">{DISCS.map(([size]) => <circle key={size} cx="160" cy="0" r={size / 2} />)}</svg>
          </div>
          {CROWDS[0].map(([x, y], i) => <div key={i} className="ck-bots-dot" style={{ top: y, left: `calc(50% + ${x}px)` }} />)}
          <svg className="ck-bots-wedges" viewBox="0 0 500 250"><path d="M250 0h250v250ZM250 0H0v250Z" /></svg>
          <svg className="ck-bots-lamp" viewBox="0 0 232 168">
            <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="5" y2="168"><stop stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
            <path fill={`url(#${id})`} d="M85-11h62l85 179H0Z" />
          </svg>
          <div className="ck-bots-shade" />
          <div className="ck-bots-aim" style={{ transform: START }}><svg viewBox="0 0 24 24"><motion.circle cx="12" cy="12" r={r} strokeDasharray={dashes} strokeDashoffset={shift} /></svg></div>
          <div className="ck-bots-seat" style={{ transform: START }} />
          <div className="ck-bots-found" style={{ transform: START }} />
        </div>
      </div>
    </div>
  )
}
