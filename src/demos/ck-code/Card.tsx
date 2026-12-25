import { useId, type ReactNode } from 'react'
import { Shell, type CardProps } from '../ck-bento/Shell'
import './ck-code.css'

const PHONE = <><path className="ck-code-line" d="M11.6 13C11.9 20.9 19.1 28.1 27 28.4" /><rect x="8.8" y="8.6" width="7.8" height="9" rx="2.3" transform="rotate(-32 12.7 13.1)" /><rect x="22.4" y="23.4" width="9" height="7.8" rx="2.3" transform="rotate(32 26.9 27.3)" /></>
const BUBBLE = 'M20 8a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm0 7c3.3 0 6 2.2 6 5s-2.7 5-6 5c-.7 0-1.4-.1-2-.3-.8.6-1.8.9-2.9.9.5-.7.7-1.4.6-2.2A4.6 4.6 0 0 1 14 20c0-2.8 2.7-5 6-5Z'
const APPS: [name: string, art?: ReactNode][] = [
  ['Phone', PHONE], ['SMS', <path fillRule="evenodd" d={BUBBLE} />],
  ['Books', <path d="M19 12.8V29c0 .8-1 1.3-1.8 1-2-.800-4.3-1.2-7.2-1.3a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1c4 .1 7 .900 8.7 2.2.2.2.3.4.3.6ZM21 12.8V29c0 .8 1 1.3 1.8 1 2-.800 4.3-1.2 7.2-1.3a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1c-4 .1-7 .900-8.7 2.2a.8.8 0 0 0-.3.6Z" />],
  ['TV', <><rect x="8" y="11" width="24" height="16" rx="2" /><rect x="14.5" y="29" width="11" height="2" rx="1" /></>],
  ['Mail'], ['Notes'], ['Music'], ['Maps'],
]
const LOCK = <><rect x="3" y="6" width="10" height="8" rx="2" /><path d="M5 8V5.5a3 3 0 0 1 6 0V8" /></>

/** All app signs get the same light from above. */
function App({ children }: { children: ReactNode }) {
  const id = useId()
  return (
    <svg viewBox="0 0 40 40" fill={`url(#${id})`} stroke={`url(#${id})`} strokeWidth="0">
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="9" y2="31"><stop stopColor="#7e7f8b" /><stop offset="1" stopColor="#5e5f6e" /></linearGradient></defs>{children}
    </svg>
  )
}

export default function Card(props: CardProps) {
  return (
    <Shell {...props} className="ck-code-card" title="Email and SMS one-time passcodes" text="Quick and dependable one-time codes, with guessing attacks stopped for you.">
      {() => (
        <div className="ck-code">
          <div className="ck-code-phone"><div className="ck-code-screen">
            <div className="ck-code-lock"><svg viewBox="0 0 16 16"><g className="ck-code-lock-rim">{LOCK}</g><g>{LOCK}</g></svg></div>
            <div className="ck-code-note">
              <span><svg viewBox="0 0 40 40"><path fillRule="evenodd" d={BUBBLE} /></svg></span>
              <div><b>Security alert</b><p>Your security passcode is <em>518204</em></p></div>
            </div>
            <div className="ck-code-apps">
              {APPS.map(([name, art]) => <div key={name}><span>{art && <App>{art}</App>}{name === 'SMS' && <i>1</i>}</span>{name}</div>)}
            </div>
          </div></div>
          <div className="ck-code-fade" />
        </div>
      )}
    </Shell>
  )
}
