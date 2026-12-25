import { AnimatePresence, motion, useAnimate, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Shell, type CardProps } from '../ck-bento/Shell'
import './ck-otp.css'

const KEYS = [0, 1, 2, 3, 4, 5], PITCH = 44
const SWING = [0.7, 0, 0.3, 1] as const
const x = (i: number) => `translateX(${i * PITCH}px)`
type Animate = ReturnType<typeof useAnimate>[1]

/** One pass: the frame drops onto the first key, walks to the last one, and everything bursts outward. */
function Pass({ wait, onDone }: { wait: number; onDone: () => void }) {
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const [digits] = useState(() => KEYS.map(() => Math.floor(9 * Math.random() + 1)))
  useEffect(() => {
    let live = true, now: ReturnType<typeof animate> | undefined
    const play = (steps: unknown, options?: object) => (now = (animate as unknown as (s: unknown, o?: object) => ReturnType<Animate>)(steps, options))
    ;(async () => {
      await play([
        ['[data-frame]', { opacity: 1, transform: ['scale(1.5)', 'scale(0.9)', 'scale(1)'] }, { duration: 0.3, opacity: { duration: 0.1 } }],
        ['[data-fill]', { opacity: 1 }, { at: '<' }],
        ['[data-caret]', { opacity: 1, transform: ['scale(1.75)', 'scale(1)'] }, { at: '<' }],
        ['[data-digit="0"]', { opacity: 1, transform: 'scale(1)' }, { duration: 0.1 }],
      ], { delay: wait, defaultTransition: { duration: 0.3, ease: SWING } })
      if (!live) return
      await play(KEYS.slice(1).flatMap((i) => [
        ['[data-caret]', { transform: x(i) }, {}],
        ['[data-fill], [data-frame]', { transform: x(i) }, { at: '<' }],
        [`[data-digit="${i}"]`, { opacity: 1, transform: 'scale(1)' }, { duration: 0.1, at: '+0.1' }],
        ['[data-frame]', { transform: [`${x(i)} scale(0.9)`, `${x(i)} scale(1)`] }, { at: '<' }],
      ]), { defaultTransition: { duration: 0.15 } })
      if (!live) return
      await play([
        ['[data-frame]', { opacity: 0, transform: `${x(5)} scale(1.5)` }],
        ['[data-digit]', { opacity: 0, transform: ['scale(1)', 'scale(1.5)'] }, { at: '<' }],
        ['[data-echo]', { opacity: [1, 0], transform: ['scale(1)', 'scale(1.5)'] }, { at: '<' }],
        ['[data-fill]', { opacity: 0 }, { at: '<' }],
        ['[data-caret]', { opacity: 0, transform: `${x(5)} scale(1.5)` }, { at: '<' }],
      ])
      if (live) onDone()
    })()
    return () => { live = false; now?.cancel() }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one pass runs once, a new pass is a new element
  }, [animate])
  return (
    <motion.div ref={scope} className="ck-otp-pass" exit={{ opacity: 0 }}>
      <div className="ck-otp-row">{digits.map((d, i) => <span key={i}><b data-digit={i}>{d}</b></span>)}</div>
      <div className="ck-otp-inside"><i data-fill="" /><i data-caret="" /></div>
      <i className="ck-otp-frame" data-frame="" />
      {KEYS.slice(0, 5).map((i) => <i key={i} className="ck-otp-frame" data-echo="" style={{ left: i * PITCH }} />)}
    </motion.div>
  )
}

function Keys({ on }: { on: boolean }) {
  const calm = useReducedMotion(), [pass, setPass] = useState({ n: 0, wait: 0 }), [was, setWas] = useState(on)
  // Coming back always starts at once. Only a repeat waits 0.7s first.
  if (was !== on) { setWas(on); if (on) setPass((p) => ({ ...p, wait: 0 })) }
  return (
    <div className="ck-otp">
      <div className="ck-otp-row">{KEYS.map((i) => <span key={i} className="ck-otp-key" />)}</div>
      {calm ? <div className="ck-otp-pass ck-otp-still" data-on={on || undefined}><div className="ck-otp-row">{[4, 1, 8, 3, 6, 2].map((d, i) => <span key={i}><b>{d}</b></span>)}</div></div>
        : <AnimatePresence>{on && <Pass key={pass.n} wait={pass.wait} onDone={() => setPass((p) => ({ n: p.n + 1, wait: 0.7 }))} />}</AnimatePresence>}
    </div>
  )
}

export default function Card(props: CardProps) {
  return <Shell {...props} className="ck-otp-card" title="Multifactor Authentication" text="Each person's own multifactor choices are respected automatically during sign-in.">{(on) => <Keys on={on} />}</Shell>
}
