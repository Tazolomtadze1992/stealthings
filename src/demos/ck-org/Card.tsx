import { useState, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { people } from '../../shared/photos'
import { Mark } from './Mark'
import './ck-org.css'

const expoOut = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t))
const Leaf = () => <svg viewBox="0 0 36 36"><path d="M18 8.5C18 13.75 13.75 18 8.5 18 8.5 12.75 12.75 8.5 18 8.5ZM27.5 18C27.5 23.25 23.25 27.5 18 27.5 18 22.25 22.25 18 27.5 18Z" fill="#22c543" /><path d="M18 8.5C23.25 8.5 27.5 12.75 27.5 18 22.25 18 18 13.75 18 8.5ZM8.5 18C13.75 18 18 22.25 18 27.5 12.75 27.5 8.5 23.25 8.5 18Z" fill="#22c543" opacity="0.45" /></svg>
const Waves = () => <svg viewBox="0 0 36 36" fill="none" strokeWidth="3.5" strokeLinecap="round"><path d="M9.5 12.5c4.25-4 7 4 11 0 2.2-2 4-1.5 6 0" stroke="#5e5f6e" /><path d="M9.5 18.75c4.25-4 7 4 11 0 2.2-2 4-1.5 6 0M9.5 25c4.25-4 7 4 11 0 2.2-2 4-1.5 6 0" stroke="#2f3037" /></svg>
const Gear = () => <svg viewBox="0 0 24 24" fill="none" stroke="#5e5f6e"><circle cx="12" cy="12" r="3.35" strokeWidth="2.7" /><path d="M12 6v2M12 16v2M6.8 9l1.75 1M15.45 14l1.75 1M6.8 15l1.75-1M15.45 10l1.75-1" strokeWidth="2.7" /></svg>

function Line({ icon, title, note, children }: { icon: ReactNode; title: string; note?: string; children?: ReactNode }) {
  return <div className="ck-org-line">{icon}<div>{title}{note && <span>{note}</span>}</div>{children}</div>
}

/** `active` opens it without a pointer. A mouse over the card always opens it. */
export default function Card({ active }: { active: boolean }) {
  const still = !!useReducedMotion()
  const [over, setOver] = useState(false)
  const on = active || over
  const closed = still ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.95)', filter: 'blur(8px)' }
  const open = still ? { opacity: 1 } : { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' }

  return (
    <article className="ck-org-card" onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(true)} onPointerLeave={() => setOver(false)}>
      <div className="ck-org-text">
        <h3>Organization UI Components</h3>
        <p>Tessera’s ready-made parts keep even complex Organization settings simple.</p>
      </div>
      <div className="ck-org-art" aria-hidden="true">
        <div className="ck-org-switch">
          <Mark />Tessera
          <svg viewBox="0 0 16 16" fill="none" stroke="#9394a1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4.75 6.75 8 10.25l3.25-3.5" /></svg>
        </div>
        <div className="ck-org-place">
          <motion.div className="ck-org-pop" initial={false} animate={on ? open : closed} transition={{ duration: still ? 0.2 : on ? 1 : 0.5, ease: expoOut }}>
            <i />
            <div className="ck-org-panel">
              <div className="ck-org-list">
                <Line icon={<b><Leaf /></b>} title="Garden Company" note="Site manager"><em><Gear /></em></Line>
                <Line icon={<b><Waves /></b>} title="Marlow & Finch" note="Assistant to the area manager" />
                <Line icon={<b><i style={{ backgroundImage: `url(${people[3].thumb})` }} /></b>} title="Personal account" />
                <Line icon={<svg className="ck-org-plus" viewBox="0 0 40 40" fill="none"><circle cx="20" cy="20" r="11" fill="#eeeef0" /><path d="M20 16v8M16 20h8" stroke="#9394a1" strokeWidth="1.25" strokeLinecap="round" /></svg>} title="Create organization" />
              </div>
              <div className="ck-org-foot">Secured by <span><Mark flat />tessera</span></div>
            </div>
          </motion.div>
        </div>
      </div>
    </article>
  )
}
