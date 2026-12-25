import { useRef, type KeyboardEvent } from 'react'
import { animate, type MotionValue } from 'motion/react'

export const MAX = 10
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
/** Where the thumb sits on the track for a setting, as a share of the track. */
export const spot = (lev: number) => 0.06 + ((lev - 1) * 0.885) / (MAX - 1)
const PER_STEP = 0.885 / (MAX - 1)
export const SETTLE = { type: 'spring', stiffness: 420, damping: 36 } as const

/** Moves `pos` by how far the finger travels, not to where it lands, so nothing jumps on touch. */
export function useGrab(pos: MotionValue<number>, onStop: (lev: number) => void) {
  const from = useRef<{ x: number; pos: number; width: number } | null>(null)
  return {
    start: (x: number, width: number) => { pos.stop(); from.current = { x, pos: pos.get(), width } },
    move: (x: number) => {
      const f = from.current
      if (!f) return
      const v = clamp(f.pos + (x - f.x) / (f.width * PER_STEP), 1, MAX)
      pos.set(v)
      onStop(Math.round(v))
    },
    end: () => { if (from.current) { from.current = null; animate(pos, Math.round(pos.get()), SETTLE) } },
  }
}

/** Arrow keys for anything that holds a setting from 1 to 10. */
export function stepKey(e: KeyboardEvent, value: number) {
  const to = { ArrowRight: value + 1, ArrowUp: value + 1, ArrowLeft: value - 1, ArrowDown: value - 1, Home: 1, End: MAX }[e.key]
  if (to === undefined) return
  e.preventDefault()
  return clamp(to, 1, MAX)
}
