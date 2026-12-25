import { useEffect } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'

const clamp = (v: number) => Math.min(1, Math.max(0, v))

/** Counts from 0 to a whole number below 100. Each digit is a strip that slides up, blurred while it moves. */
export function Amount({ value, run }: { value: number; run: boolean }) {
  const still = !!useReducedMotion()
  const n = useMotionValue(0)
  useEffect(() => {
    if (!run) return
    if (still) { n.jump(value); return }
    n.set(0)
    const a = animate(n, value, { delay: 0.1, duration: 0.42, ease: [0.3, 0.4, 0.2, 1] })
    return () => a.stop()
  }, [run, n, value, still])

  const tens = useTransform(n, (v) => Math.floor(v / 10) + clamp((v % 10) - 9)) // turns only while the ones go from 9 to 0
  const onesY = useTransform(n, (v) => `${-v}em`), tensY = useTransform(tens, (v) => `${-v}em`)
  const room = useTransform(tens, (v) => `${0.63 * clamp(v)}em`), seen = useTransform(tens, (v) => clamp(v))
  const filter = useTransform(n, () => { const b = Math.min(2.5, Math.abs(n.getVelocity()) / 28); return b < 0.15 ? 'none' : `blur(${b}px)` })
  const strip = (count: number, text: (i: number) => string | number) => Array.from({ length: count }, (_, i) => <i key={i}>{text(i)}</i>)

  return (
    <div className="grow-cards-amount" role="text" aria-label={`$${value}.00`}>
      <span aria-hidden="true">$</span>
      <motion.span aria-hidden="true" className="grow-cards-digit" style={{ width: room, opacity: seen }}><motion.b style={{ y: tensY, filter }}>{strip(Math.floor(value / 10) + 1, (i) => i || '')}</motion.b></motion.span>
      <span aria-hidden="true" className="grow-cards-digit"><motion.b style={{ y: onesY, filter }}>{strip(value + 1, (i) => i % 10)}</motion.b></span>
      <span aria-hidden="true">.00</span>
    </div>
  )
}

/** The flight: two places, the curve between them and a plane halfway. */
export function Flight() {
  return (
    <>
      <div className="grow-cards-meta"><span>MI765</span><span>Sky Line</span><span>SKYLINE</span></div>
      <div className="grow-cards-from"><b>NYC</b><span>3.30 pm</span></div>
      <svg className="grow-cards-arc" viewBox="0 0 160 34" aria-hidden="true">
        <path d="M5 25Q42 10 80 10" stroke="#f2f2f3" strokeWidth="1.7" fill="none" />
        <path d="M80 10Q118 10 155 25" stroke="#85868a" strokeWidth="1.4" strokeDasharray="4.5 4.5" fill="none" />
        <circle cx="5" cy="25" r="4" fill="#f2f2f3" />
        <circle cx="155" cy="25" r="3.6" fill="#1f2025" stroke="#f2f2f3" strokeWidth="2" />
        <path transform="translate(73.5 10)" fill="#f2f2f3" d="M9 0c0-.8-.9-1.3-2-1.3H2.7L-1-8h-1.7l1.6 6.7h-3.8L-6.500-3.700h-1.300L-7 0l-.8 3.700h1.300L-4.900 1.300h3.800L-2.700 8H-1l3.700-6.7H7C8.100 1.300 9 .8 9 0z" />
      </svg>
      <span className="grow-cards-direct">Direct Flight</span>
      <div className="grow-cards-to"><b>LON</b><span>5.00 pm</span></div>
      <div className="grow-cards-left"><em>On Time</em><strong>Landing in 24 min</strong></div>
      <div className="grow-cards-right">
        <span aria-label="4 bags"><svg viewBox="0 0 14 12" aria-hidden="true"><rect x="1" y="3" width="12" height="8" rx="2" /><path d="M4.7 3V2.2c0-.7.5-1.2 1.2-1.2h2.2c.7 0 1.2.5 1.2 1.2V3" /></svg>4</span>
        <strong>1h 30min</strong>
      </div>
    </>
  )
}
