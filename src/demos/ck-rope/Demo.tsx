import type { ReactNode } from 'react'
import { MARKS, MarkIcon } from './marks'
import './ck-rope.css'

/**
 * LOGOS ON A STRING
 * Eleven ways to sign in hang on one slack string. The one in the middle is heavier: it is opened into a full button.
 *
 * HOW IT WORKS
 * 1. The string is not a line. It is the shadow round the lower edge of a very flat ellipse, 1054 by 319px (519px high on a phone,
 *    so the string gets flatter there). A mask hides its upper half, and with it the ends of the string, so it comes out of nothing.
 * 2. The logos stand in one row with 24px between them, and each is lifted by hand so that it sits on the string:
 *    81, 53, 32, 16, 6 and 0px. The outer three also fade: 60, 85 and 95%.
 * 3. On a phone the row runs off both sides and only the button with its two neighbours is left.
 *
 * Nothing moves here, also not on the live page: it does not react to the pointer and the middle one never changes.
 * Differs from the original: own marks, names, words and icons, Inter Tight and Inter instead of Suisse.
 */
const LIFT = [81, 53, 32, 16, 6, 0], FADE = [0.6, 0.85, 0.95, 1, 1, 1], MIDDLE = 5
const I = { stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const FACTS: { title: string; text: ReactNode; icon: ReactNode }[] = [
  { title: 'Quicker than a password', text: 'A known account gets people in 1.3 times faster than typing, and 5.2 times faster than a link by mail.', icon: <circle cx="8" cy="8" r="6" {...I} strokeDasharray="1.250 3.460" strokeWidth="2" strokeLinecap="butt" /> },
  { title: 'One line to switch on', text: 'Tessera takes care of the awkward cases, so people get in at the first try.', icon: <path d="M9 1.500 3.500 9H8l-1 5.500L12.500 7H8z" {...I} /> },
  { title: 'Choose your own set', text: <>Tessera works with a growing list of accounts. If the one you need is not there yet, <a href="#ask" onClick={(e) => e.preventDefault()}>tell us</a>.</>, icon: <path d="M2.500 6a6 6 0 0 1 8-3.500 6 6 0 0 1 3 8M2 8.500 7.500 14M3 5.500l7.500 7.500M5 3.500l7.500 7.500M8 2l6 6" {...I} /> },
  { title: 'Accounts find each other', text: 'If someone comes back another way than the first time, both ways lead to the same account.', icon: <><circle cx="8" cy="8" r="6.250" {...I} /><circle cx="8" cy="6.500" r="2" {...I} /><path d="M4.500 12.500c1.500-2.300 5.500-2.300 7 0" {...I} /></> },
]

export default function Demo() {
  return (
    <div className="ck-rope">
      <section className="ck-rope-section">
        <header>
          <h2>Add quick and familiar social sign-in to your product</h2>
          <p>When it is there, <strong>53% of people</strong> pick an account they already have over making a new one.</p>
        </header>
        <div className="ck-rope-hang">
          <div className="ck-rope-string" aria-hidden="true"><span /></div>
          <ul>
            {MARKS.map((mark, i) => {
              const far = i > MIDDLE ? MARKS.length - 1 - i : i
              return (
                <li key={mark.name} className={i === MIDDLE ? 'is-open' : undefined} style={{ transform: `translateY(${-LIFT[far]}px)`, opacity: FADE[far] }}>
                  <MarkIcon mark={mark} />{i === MIDDLE ? <span>Sign in with {mark.name}</span> : <span className="ck-rope-name">{mark.name}</span>}
                </li>
              )
            })}
          </ul>
        </div>
        <ul className="ck-rope-facts">
          {FACTS.map((f) => <li key={f.title}><h3><svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">{f.icon}</svg>{f.title}</h3><p>{f.text}</p></li>)}
        </ul>
      </section>
    </div>
  )
}
