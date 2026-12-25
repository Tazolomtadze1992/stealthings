import { motion, type Transition } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { signs } from './noise'

const HALF = 600, STILL = 'Tq7KwbN4xRmZs2'

/**
 * 600 random signs above the link, 600 below, and the link itself. While `on`, all of them change five times a second.
 * Nothing new is made up each time: one long row of signs is cut at another place, and the text nodes get the new words directly.
 */
export default function Signs({ on, wait }: { on: boolean; wait: number }) {
  const root = useRef<HTMLDivElement>(null), [row] = useState(() => signs(HALF * 2))
  useEffect(() => {
    if (!on) return
    const cut = (n: number) => { const from = Math.floor(Math.random() * HALF * 2); return (row + row).slice(from, from + n) }
    const mix = () => root.current!.querySelectorAll('[data-signs]').forEach((el) => { el.textContent = cut(Number(el.getAttribute('data-signs'))) })
    mix()
    const beat = setInterval(mix, 200)
    return () => clearInterval(beat)
  }, [on, row])
  // While it is on, a lighter band runs over the signs in step with the beam.
  const sweep = (t: Transition) => ({ animate: { backgroundPosition: on ? 'calc(-200% - 80px) 0%' : 'calc(-100% - 80px) 0%' }, transition: on ? t : { duration: 0 } })
  const band = sweep({ delay: wait + 0.5, duration: 3, ease: 'linear' })
  return (
    <div ref={root} style={{ display: 'contents' }}>
      <div className="ck-magic-signs"><motion.div className="ck-magic-sweep" data-signs={HALF} initial={false} {...band}>{row.slice(0, HALF)}</motion.div></div>
      <div className="ck-magic-signs is-low"><motion.div className="ck-magic-sweep" data-signs={HALF} initial={false} {...band}>{row.slice(HALF)}</motion.div></div>
      <div className="ck-magic-hole" />
      <div className="ck-magic-link" data-signs={STILL.length}>{STILL}</div>
    </div>
  )
}
