import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Meteor, type Run } from '../ck-join/Meteor'
import './ck-invite.css'

const LINE = 'M4 0v112c0 8.837 7.163 16 16 16h248c8.837 0 16 7.163 16 16v112'
const RUNS: Run[] = [{ d: LINE }]

/** `active` plays it without a pointer. A mouse over the card always plays it. */
export default function Card({ active }: { active: boolean }) {
  const still = !!useReducedMotion()
  const [over, setOver] = useState(false)
  const on = (active || over) && !still

  return (
    <article className="ck-invite-card" onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(true)} onPointerLeave={() => setOver(false)}>
      <div className="ck-invite-art" aria-hidden="true">
        <div className="ck-invite-button">
          <svg viewBox="0 0 16 16" fill="none"><rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" /><path d="M4.75 5.75 8 8.25l3.25-2.5" /></svg>
          Invite this person
          {[0, 1, 2].map((i) => (
            <motion.i key={i} initial={false}
              animate={on ? { transform: ['scale(1, 1)', 'scale(2, 2.5)'], opacity: [1, 0] } : { transform: 'scale(1, 1)', opacity: 0 }}
              transition={on ? { duration: 5, repeat: Infinity, delay: (5 * i) / 3 } : { duration: 0.25 }} />
          ))}
          <div className="ck-invite-line">
            <svg viewBox="0 0 288 256" fill="none"><path d={LINE} /></svg>
            <AnimatePresence>
              {on && <motion.div key="run" exit={{ opacity: 0 }}><Meteor width={288} height={256} runs={RUNS} /></motion.div>}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <div className="ck-invite-text">
        <h3>Invitations</h3>
        <p>Help your product spread by making it easy for your customers to bring in their team.</p>
      </div>
    </article>
  )
}
