import { useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'

/**
 * Prev/next chevron.
 *
 * Two small tricks:
 *  1. The path itself changes shape with state: default → hover (taller,
 *     slightly pointier) → press (taller still, squashed against the tip).
 *  2. On click, the current chevron flies out (fade, shrink to 0.8, 15px in
 *     the arrow's direction) while a fresh one slides in from the other side.
 *     Click repeatedly and several chevrons are briefly in flight at once —
 *     each one is its own element with its own exit, so nothing is ever
 *     interrupted mid-animation.
 */

type Variant = 'default' | 'hover' | 'press'
const PATHS: Record<'next' | 'previous', Record<Variant, string>> = {
  next: { default: 'M0.5 2.5L6 11L0.5 19.5', hover: 'M1 2L6 11L1 20', press: 'M0.500244 1L4.00024 11L0.500244 21' },
  previous: { default: 'M6.5 2.5L1 11L6.5 19.5', hover: 'M6 2L1 11L6 20', press: 'M6.499756 1L2.99976 11L6.499756 21' },
}
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]
const T = { duration: 0.34, ease: EASE }

type Chevron = { id: number; variant: Variant; phase: 'current' | 'exiting'; animateIn: boolean }

function ChevronSvg({
  isPrevious,
  variant,
  phase,
  animateIn,
  onExited,
}: {
  isPrevious: boolean
  variant: Variant
  phase: Chevron['phase']
  animateIn: boolean
  onExited: () => void
}) {
  const push = isPrevious ? 2 : -2 // pressed: nudge back, away from the tip
  return (
    <motion.svg
      className="absolute inset-0 overflow-visible"
      width="7"
      height="22"
      viewBox="0 0 7 22"
      fill="none"
      style={{ transformOrigin: isPrevious ? '0% 50%' : '100% 50%' }}
      initial={animateIn ? { opacity: 0, scale: 1, x: isPrevious ? 15 : -15 } : false}
      animate={
        phase === 'current'
          ? { opacity: 1, scale: 1, x: variant === 'press' ? push : 0 }
          : { opacity: 0, scale: 0.8, x: isPrevious ? -15 : 15 }
      }
      transition={{ opacity: T, scale: T, x: T }}
      onAnimationComplete={phase === 'exiting' ? onExited : undefined}
    >
      <path d={PATHS[isPrevious ? 'previous' : 'next'][variant]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </motion.svg>
  )
}

export function NavArrow({ direction, onClick, className = '' }: { direction: -1 | 1; onClick: () => void; className?: string }) {
  const isPrevious = direction < 0
  const reduce = useReducedMotion()
  const [hover, setHover] = useState(false)
  const [press, setPress] = useState(false)
  const nextId = useRef(1)
  const [chevrons, setChevrons] = useState<Chevron[]>([{ id: 0, variant: 'default', phase: 'current', animateIn: false }])
  const variant: Variant = press ? 'press' : hover ? 'hover' : 'default'

  function cycle(v: Variant) {
    if (reduce) return
    setChevrons((list) => {
      let done = false
      const next = list.map((c) => (!done && c.phase === 'current' ? ((done = true), { ...c, variant: v, phase: 'exiting' as const }) : c))
      return [...next, { id: nextId.current++, variant: v, phase: 'current', animateIn: true }]
    })
  }

  return (
    <button
      type="button"
      aria-label={isPrevious ? 'Previous book' : 'Next book'}
      className={[
        'cursor-pointer rounded-full px-4 py-2 text-black outline-none',
        'focus-visible:ring-2 focus-visible:ring-black/15',
        // Stroke is light grey at rest, darkens on hover/focus.
        '[&_path]:stroke-[#cacaca] [&_path]:transition-[stroke] hover:[&_path]:stroke-current focus-visible:[&_path]:stroke-current',
        className,
      ].join(' ')}
      onClick={() => {
        cycle(hover ? 'hover' : 'default')
        onClick()
      }}
      onPointerDown={(e) => (e.pointerType !== 'mouse' || e.button === 0) && setPress(true)}
      onPointerUp={() => setPress(false)}
      onPointerCancel={() => setPress(false)}
      onLostPointerCapture={() => setPress(false)}
      onPointerEnter={(e) => e.pointerType !== 'touch' && setHover(true)}
      onPointerLeave={(e) => {
        if (e.pointerType === 'touch') return
        setHover(false)
        setPress(false)
      }}
    >
      <span aria-hidden="true" className="relative block h-[22px] w-[7px] overflow-visible">
        {chevrons.map((c) => (
          <ChevronSvg
            key={c.id}
            isPrevious={isPrevious}
            variant={c.phase === 'current' ? variant : c.variant}
            phase={c.phase}
            animateIn={c.animateIn}
            onExited={() => setChevrons((list) => list.filter((x) => x.id !== c.id))}
          />
        ))}
      </span>
    </button>
  )
}
