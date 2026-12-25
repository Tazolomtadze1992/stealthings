import { Panel } from '../ck-bento/Panel'
import { Shell, type CardProps } from '../ck-bento/Shell'
import { Trail, type Run } from '../ck-bento/Trail'
import './ck-session.css'

const WIRE = 'M0 86H136.7A8 8 0 0 0 142.3 83.7L222.7 3.3A8 8 0 0 1 228.3 1H371.7A8 8 0 0 1 377.3 3.3L457.7 83.7A8 8 0 0 0 463.3 86H600'
const RUNS: Run[] = [{ path: WIRE, repeat: 2000 }]
const ROWS = [['Device', 'Studio Laptop'], ['Browser', 'Compass'], ['Location', 'Lisbon, Portugal']]

/** Four rounded tiles joined together, the mark of our made-up company. */
const Mark = () => <svg className="ck-session-mark" viewBox="0 0 14 14"><path d="M1.6 0h3.8A1.6 1.6 0 0 1 7 1.6v3.8A1.6 1.6 0 0 0 8.6 7h3.8A1.6 1.6 0 0 1 14 8.6v3.8a1.6 1.6 0 0 1-1.6 1.6H8.6A1.6 1.6 0 0 1 7 12.4V8.6A1.6 1.6 0 0 0 5.4 7H1.6A1.6 1.6 0 0 1 0 5.4V1.6A1.6 1.6 0 0 1 1.6 0Z" /><rect x="9.4" width="4.6" height="4.6" rx="1.6" /><rect y="9.4" width="4.6" height="4.6" rx="1.6" /></svg>

export default function Card(props: CardProps) {
  return (
    <Shell {...props} tall className="ck-session-card" title="Session Management" text="Tessera looks after the full life of a session, including the critical parts such as watching active devices and signing them out.">
      {(on) => (
        <div className="ck-session">
          <div className="ck-session-block">
            <div className="ck-session-sheet">
              <div className="ck-session-laptop">
                <div className="ck-session-lid"><i className="ck-session-glow" /><i className="ck-session-sheen" /><span><Mark /></span></div>
                <div className="ck-session-base" />
              </div>
              {ROWS.map(([name, value]) => <div key={name} className="ck-session-row"><span>{name}</span><b>{value}</b></div>)}
              <div className="ck-session-out">Sign out of device</div>
            </div>
            <Panel width={208} height={248} cut={20} className="ck-session-side" />
            <Panel width={208} height={248} cut={20} className="ck-session-side" />
            <div className="ck-session-wire">
              <svg viewBox="0 0 600 87" fill="none"><path d={WIRE} /></svg>
              <Trail on={on} runs={RUNS} width={600} height={87} />
            </div>
          </div>
          <div className="ck-session-shade" />
        </div>
      )}
    </Shell>
  )
}
