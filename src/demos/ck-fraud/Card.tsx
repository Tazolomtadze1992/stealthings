import { motion, useReducedMotion } from 'motion/react'
import type { CSSProperties } from 'react'
import { Shell, type CardProps } from '../ck-bento/Shell'
import { Trail, type Run, type Stop } from '../ck-bento/Trail'
import './ck-fraud.css'

const PATH = 'M2 0V34.7C2 36.8 2.8 38.8 4.3 40.3L34.7 70.7C36.2 72.2 37 74.2 37 76.3V393'
/** Tail to head: see-through, dark red, orange. */
const HOT: Stop[] = [[0, 185, 28, 28, 0], [0.5, 185, 28, 28, 1], [1, 243, 107, 22, 1]]
const RUNS: Run[] = [{ path: PATH, repeat: 3000 }]
const CAUGHT = [['fake_name+1@example.com', '14:09'], ['fake_name+2@example.com', '14:10'], ['some.other.fake@example.com', '14:12'], ['fake_name+3@example.com', '14:16']]
const easeOut = (t: number) => (t === 1 ? 1 : 1 - 2 ** (-10 * t))

export default function Card(props: CardProps) {
  const calm = useReducedMotion()
  return (
    <Shell {...props} tall className="ck-fraud-card" title="Fraud and Abuse Prevention" text="Cut down fake sign-ups and people who take the free trial twice: throwaway mail domains are blocked, and so are the extra addresses made by putting a “+” in front of the @ sign.">
      {(on) => (
        <div className="ck-fraud">
          <div className="ck-fraud-bar">
            <motion.svg viewBox="0 0 16 16" initial={false} animate={{ rotate: on && !calm ? 360 : 0 }} transition={on && !calm ? { repeat: Infinity, ease: 'linear', duration: 2 } : { ease: easeOut, duration: 0.5 }}>
              {Array.from({ length: 12 }, (_, i) => <path key={i} d="M8 1.75v1.042" transform={`rotate(${i * 30} 8 8)`} opacity={1 - Math.min(i, 12 - i) * 0.13} />)}
            </motion.svg>
            <span>Fraudulent sign-ups detected</span><time>14:09</time>
          </div>
          <div className="ck-fraud-way">
            <svg viewBox="0 0 39 393" fill="none"><path d={PATH} /></svg>
            <Trail on={on} runs={RUNS} width={39} height={393} stops={HOT} />
          </div>
          <div className="ck-fraud-list">
            {CAUGHT.map(([who, when], i) => (
              <div key={who} style={{ '--late': `${0.25 + i * 0.2}s` } as CSSProperties}>
                <span><svg viewBox="0 0 16 16"><path d="m5 5 6 6M11 5l-6 6" /></svg></span>
                <div><b>{who}</b><small>Blocked Aug 4 at {when}</small></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Shell>
  )
}
