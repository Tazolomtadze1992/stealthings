import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useDragControls, useReducedMotion, useTransform, type MotionValue } from 'motion/react'
import { MAX, spot } from './grab'

const digit = {
  in: (dir: number) => ({ y: `${dir * 70}%`, opacity: 0, filter: 'blur(1.5px)' }),
  on: { y: '0%', opacity: 1, filter: 'blur(0px)' },
  out: (dir: number) => ({ y: `${dir * -70}%`, opacity: 0, filter: 'blur(1.5px)' }),
}
/** A number whose digits roll one by one. `left`: count places from the left, for a number being typed. */
export function Roll({ text, dir = 1, left }: { text: string; dir?: number; left?: boolean }) {
  const still = useReducedMotion()
  const t = still ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const }
  return (
    <span className="limit-sheet-roll">
      <span className="sr-only">{text}</span>
      <AnimatePresence initial={false}>
        {[...text].map((c, i) => {
          const isDigit = /\d/.test(c)
          return (
            <motion.span key={`${left ? i : text.length - i}${isDigit ? '' : c}`} aria-hidden className="limit-sheet-slot" transition={t}
              initial={{ width: 0, opacity: 0 }} animate={{ width: isDigit ? '0.63em' : 'auto', opacity: 1 }} exit={{ width: 0, opacity: 0 }}>
              <AnimatePresence initial={false} custom={dir}>
                <motion.span key={c} custom={dir} variants={digit} initial="in" animate="on" exit="out" transition={t}>{c}</motion.span>
              </AnimatePresence>
            </motion.span>
          )
        })}
      </AnimatePresence>
    </span>
  )
}

/** The blue slider. It only draws; `useGrab` moves it. */
export function Track({ pos, held }: { pos: MotionValue<number>; held: boolean }) {
  const at = useTransform(pos, (v) => `${spot(v) * 100}%`)
  const deep = useTransform(pos, (v) => `${((v - 1) / (MAX - 1)) * 100}%`)
  return (
    <motion.span className="limit-sheet-track" data-held={held || undefined} style={{ '--at': at, '--deep': deep } as object} aria-hidden>
      {Array.from({ length: MAX }, (_, i) => <i key={i} className="limit-sheet-dot" style={{ left: `${spot(i + 1) * 100}%` }} />)}
      <span className="limit-sheet-fill"><i key={String(held)} /></span>
      <span className="limit-sheet-thumb" />
    </motion.span>
  )
}

/** A card that rises from the bottom. Pull its top down, tap outside or press Escape to close it. */
export function Sheet({ name, className, onClose, children }: { name: string; className: string; onClose: () => void; children: ReactNode }) {
  const still = useReducedMotion()
  const controls = useDragControls()
  const card = useRef<HTMLDivElement>(null)
  useEffect(() => card.current!.focus({ preventScroll: true }), [])
  const pull = (e: PointerEvent) => controls.start(e)
  const hidden = still ? { opacity: 0 } : { y: '104%' }
  return (
    <>
      <motion.div className="limit-sheet-scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />
      <motion.div ref={card} tabIndex={-1} role="dialog" aria-modal="true" aria-label={name} className={`limit-sheet-card ${className}`}
        initial={hidden} animate={{ y: 0, opacity: 1 }} exit={{ ...hidden, transition: still ? { duration: 0.15 } : { type: 'spring', stiffness: 320, damping: 36 } }} transition={still ? { duration: 0.15 } : { type: 'spring', stiffness: 210, damping: 27 }}
        drag="y" dragListener={false} dragControls={controls} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.04, bottom: 1 }}
        onDragEnd={(_, i) => { if (i.offset.y > 130 || i.velocity.y > 600) onClose() }}>
        <div className="limit-sheet-handle" onPointerDown={pull} />
        {children}
      </motion.div>
    </>
  )
}

export const Gauge = () => (
  <svg className="limit-sheet-gauge" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4.2 13.2A6.4 6.4 0 1 1 11.8 13.2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M8 8.6 10.4 6" stroke="var(--blue)" strokeWidth="1.8" strokeLinecap="round" /><circle cx="8" cy="8.8" r="1.4" fill="var(--blue)" />
  </svg>
)
export const Info = () => <svg className="limit-sheet-info" viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4.8" fill="none" stroke="currentColor" /><path d="M6 5.4v3M6 3.4v.6" stroke="currentColor" strokeWidth="1.1" /></svg>
export const Chev = ({ turn = 0 }: { turn?: number }) => <svg className="limit-sheet-chev" style={{ rotate: `${turn}deg` }} viewBox="0 0 12 12" aria-hidden="true"><path d="m4.4 2.6 3.4 3.4-3.4 3.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
/** Own coin mark: two teal halves that face each other. */
export const Coin = () => <svg className="limit-sheet-coin" viewBox="0 0 20 14" aria-hidden="true"><path d="M9 7C9 10.600 7 12.500 4.600 12.500S1 10 1 7s1.200-5.500 3.600-5.500S9 3.400 9 7ZM11 7c0 3.600 2 5.500 4.400 5.500S19 10 19 7s-1.200-5.500-3.600-5.500S11 3.400 11 7Z" /></svg>
