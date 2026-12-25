/** The corner of a status page behind the messages. Only a picture, hidden from screen readers. */
const UP = ['99.97%', '99.99%', '100%']
const Chevron = () => <svg viewBox="0 0 5 8"><path d="M1 1l3 3-3 3" /></svg>

export function Backdrop() {
  return (
    <div className="one-toast-table" aria-hidden="true">
      <div className="one-toast-head"><span>Last 30 days</span><span>Uptime</span><span>Checked</span></div>
      {UP.map((up) => <div key={up} className="one-toast-row"><span className="one-toast-bars" /><b>{up}</b><span>12s ago</span><Chevron /></div>)}
      <div className="one-toast-head" data-low="true"><span /><span>Result</span><span>Checked</span></div>
      {[0, 1, 2, 3].map((i) => <div key={i} className="one-toast-row"><span /><b>Passed</b><span>12s ago</span><Chevron /></div>)}
    </div>
  )
}
