import { useRef, useState, type ComponentType, type KeyboardEvent, type PointerEvent } from 'react'
import { motion, useReducedMotion, useSpring } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { Bars, Lighthouse, Pie } from './art'
import { beamAngle, dayAt, pieAngle } from './point'
import './insight-cards.css'

/**
 * INSIGHT CARDS
 * Three dark cards with a line drawing each. The card under your pointer turns cream, and its drawing plays with you.
 *
 * HOW IT WORKS
 * 1. Every drawing is worked out from one number. The bars know a day, the pie and the lighthouse know an angle. The
 *    pointer only changes that number, the drawing follows it softly. That is why nothing can get out of step.
 * 2. The ground in the drawings is a circle seen from the side, so it looks flat and wide. The pointer's position is
 *    stretched back to a real circle before its angle is read. So the slice and the light really go where you point.
 * 3. An angle always takes the short way round: from 350 to 10 degrees is 20 forward, not 340 back.
 * 4. The light passes behind the tower when it points away from you and in front of it when it points at you.
 * 5. Leaving a card only takes the light off. The drawing stays where you left it, so the row keeps a trace of you.
 * 6. Going dark and cream is a plain colour fade on the paper and the lines at the same time (about 0.4s). Half-way,
 *    both are the same grey and the drawing nearly disappears, exactly as in the video.
 * 7. The card leans a few degrees towards the pointer, with the same soft follow.
 *
 * Keyboard: Tab to a card, arrow keys move the day, the slice or the light. Touch: press and slide sideways.
 * Reduced motion: no lean, no hop, the drawing jumps to the answer, colours still change.
 * Differs from the original: the drawings are my own reading of small frames, so line details, bar heights and the size
 * of the slice are guesses. The softness of the follow and the amount of lean are too.
 */

const W = 300, H = 370, DEG = Math.PI / 180
const turn = (from: number, to: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) // short way round
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const SPEND = ['Travel', 'Food', 'Home', 'Health', 'Fun', 'Gifts', 'Savings', 'Fees']
const part = (angle: number, n: number) => ((Math.round((angle / (2 * Math.PI)) * n) % n) + n) % n

type CardInfo = {
  title: string; Art: ComponentType<{ value: number; still: boolean }>; start: number; steps: number
  read: (x: number, y: number, now: number) => number; nudge: (now: number, by: number) => number
  step: (v: number) => number; say: (step: number) => string
}
const CARDS: CardInfo[] = [
  { title: 'Productive days', Art: Bars, start: 3, steps: 7, read: dayAt, nudge: (v, by) => Math.max(0, Math.min(6, v + by)), step: (v) => v, say: (s) => WEEK[s] },
  { title: 'Spending patterns', Art: Pie, start: -35 * DEG, steps: 8, read: (x, y, v) => turn(v, pieAngle(x, y)), nudge: (v, by) => v + by * 45 * DEG, step: (v) => part(v, 8), say: (s) => SPEND[s] },
  { title: 'Busiest hours', Art: Lighthouse, start: 165 * DEG, steps: 24, read: (x, y, v) => turn(v, beamAngle(x, y)), nudge: (v, by) => v + by * 15 * DEG, step: (v) => part(v, 24), say: (s) => `${s}:00` },
]

type Spot = { x: number; y: number } | null

function Card({ info, ghost }: { info: CardInfo; ghost: Spot }) {
  const { title, Art, start, steps, read, nudge, step, say } = info
  const still = !!useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState(start)
  const [over, setOver] = useState(false)
  const [seen, setSeen] = useState<Spot>(null) // the pretend pointer of the gallery tile
  const lean = { stiffness: 220, damping: 26 }
  const rotateX = useSpring(0, lean), rotateY = useSpring(0, lean)

  if (ghost !== seen) { setSeen(ghost); if (ghost) setValue((v) => read(ghost.x, ghost.y, v)) }

  const follow = (e: PointerEvent) => {
    // Measured on the outer box, which does not lean. Otherwise the card would chase its own tail.
    const r = box.current!.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height
    setOver(true)
    setValue((v) => read(fx * W, fy * H, v))
    if (!still) { rotateY.set((fx - 0.5) * 11); rotateX.set((0.5 - fy) * 9) }
  }
  const leave = () => { setOver(false); rotateX.set(0); rotateY.set(0) }
  const onKeyDown = (e: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    setValue((v) => nudge(v, by))
  }

  return (
    <div ref={box} className="insight-cards-spot" onPointerEnter={follow} onPointerMove={follow} onPointerLeave={leave} onPointerCancel={leave}>
      <motion.div className="insight-cards-card" data-on={over || !!ghost} style={{ rotateX, rotateY }} tabIndex={0} onKeyDown={onKeyDown}
        role="slider" aria-label={title} aria-valuemin={0} aria-valuemax={steps - 1} aria-valuenow={step(value)} aria-valuetext={say(step(value))}>
        <h3>{title}</h3>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <path className="insight-cards-more" d="M247 44h.01M254 44h.01M261 44h.01" />
          <path className="insight-cards-corner" d="M35 98v-9h9M256 89h9v9M265 324v9h-9M44 333h-9v-9" />
          <Art value={value} still={still} />
        </svg>
      </motion.div>
    </div>
  )
}

export default function Demo({ autoplay }: DemoProps) {
  const [ghost, setGhost] = useState<{ card: number; x: number; y: number } | null>(null)
  useAutoplay(autoplay, async ({ wait }) => {
    const tour = [[0, 90], [0, 165], [0, 225], [1, 0.4], [1, 1.6], [1, 2.8], [2, 2.6], [2, 1.4], [2, 0.3]]
    for (const [card, at] of tour) {
      setGhost({ card, ...(card ? { x: 150 + 80 * Math.cos(at), y: (card === 1 ? 213 : 281) + 28 * Math.sin(at) } : { x: at, y: 240 }) })
      await wait(750)
    }
    setGhost(null); await wait(700)
  })
  // Leaving the tile in the middle of the tour takes the pretend pointer away.
  if (!autoplay && ghost) setGhost(null)

  return (
    <div className="insight-cards">
      <div className="insight-cards-row">{CARDS.map((info, i) => <Card key={info.title} info={info} ghost={ghost?.card === i ? ghost : null} />)}</div>
    </div>
  )
}
