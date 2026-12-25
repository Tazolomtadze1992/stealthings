import { useRef } from 'react'
import { DeadPhone, Watch } from './art'
import { useSequence } from './useSequence'
import './ag-watch.css'

export type SceneProps = { active: boolean; variant?: 0 | 1; rest?: 'start' | 'end' }

const EVEN = 'cubic-bezier(0.45, 0, 0.55, 1)', QUICK = 'cubic-bezier(0.22, 1, 0.36, 1)'
const POP = 'cubic-bezier(0.3, 1.35, 0.55, 1)' // a touch past full size, then back
// ms after the scene opens
const FLICKER = 450, FLICK = 620, TIMES = 2
const GO = FLICKER + FLICK * TIMES // the phone leaves the moment the last flicker is over
const COME = GO + 260 // the watch comes when the phone is half gone
const CARD = COME + 360, PING = CARD + 520 + 200
// px from the still layout (phone left, watch right) to the middle of the stage
const PHONE_X = 148, WATCH_X = -196, WATCH_Y = -36

// The site shows the very same picture for flats and for hotels, so both variants are this one.
export default function Scene({ active, variant = 0, rest = 'start' }: SceneProps) {
  const root = useRef<HTMLDivElement>(null)

  useSequence(root, active, rest, variant, (el) => {
    const q = (s: string) => el.querySelector(`.ag-watch-${s}`)!
    const phone = (y: number, s: number) => `translateX(${PHONE_X}px) translateY(${y}px) scale(${s})`
    const watch = (y: number, s: number) => `translate(${WATCH_X}px, ${WATCH_Y + y}px) scale(${s})`
    return [
      q('level').animate([{ opacity: 1, easing: EVEN }, { opacity: 0.12, offset: 0.45, easing: EVEN }, { opacity: 1 }], { duration: FLICK, delay: FLICKER, iterations: TIMES }),
      q('phone').animate([{ transform: phone(0, 1), opacity: 1 }, { transform: phone(-28, 0.98), opacity: 0 }], { duration: 640, delay: GO, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'both' }),
      q('watch').animate([{ transform: watch(44, 0.9), opacity: 0 }, { opacity: 1, offset: 0.45 }, { transform: watch(0, 1), opacity: 1 }], { duration: 560, delay: COME, easing: POP, fill: 'both' }),
      q('card').animate([{ transform: 'translateY(20px)', opacity: 0, filter: 'blur(4px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 520, delay: CARD, easing: QUICK, fill: 'backwards' }),
      q('ping').animate([{ transform: 'rotate(180deg) scale(1)', opacity: 0.7 }, { transform: 'rotate(180deg) scale(1.7)', opacity: 0 }], { duration: 700, delay: PING, easing: QUICK }),
    ]
  })

  return (
    <div className="ag-watch-scene" ref={root}>
      <div className="ag-watch-stage">
        <div className="ag-watch-phone"><DeadPhone /></div>
        <div className="ag-watch-watch"><Watch /></div>
      </div>
    </div>
  )
}
