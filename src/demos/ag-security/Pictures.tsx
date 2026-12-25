/** The three small pictures under "Reporting a problem". Plain HTML, faded out with masks. 336 x 276 each. */

/** A letter with parts blacked out, and a lens that reads one of them. */
export const Redacted = () => (
  <div className="ag-security__pic ag-security__letter" aria-hidden="true">
    <div className="ag-security__fade"><div className="ag-security__sheet"><i /><p>
      During a routine check, we noticed a small<br /><mark style={{ width: 176 }} />. The issue allows<br />elevation of access, under special cases of<br />session handling and credential reuse.
      <br /><br />The affected parts include the reader app<br />and <mark style={{ width: 79, margin: 0, opacity: 0.45 }} /> responsible for this, and it<br />requires prior authentication to be used<br />unaddressed.
    </p></div></div>
    <div className="ag-security__lens"><span>ing, We</span><span>ntrol flow</span><span>ions, u</span></div>
  </div>
)

/** A pointer in rings, on a page that is being looked after. */
export const Pointer = () => (
  <div className="ag-security__pic" aria-hidden="true">
    <div className="ag-security__panes"><i /><i /><i /><b /></div>
    <svg width="336" height="276" fill="none">
      <g className="ag-security__rings" stroke="var(--ags-blue)"><circle cx="138" cy="195" r="36.5" strokeWidth="2" opacity="0.17" /><circle cx="138" cy="195" r="69" strokeWidth="3" opacity="0.06" /><circle cx="138" cy="195" r="99" strokeWidth="1.5" opacity="0.07" /></g>
      <path d="m129.8 186.9 5.2 16.1c.2.7 1.2.7 1.5.1l3.2-6.6 6.7-2.7c.7-.3.7-1.2 0-1.5l-15.7-6.3c-.6-.2-1.1.3-.9.9Z" stroke="var(--ags-blue)" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="200.5" y="135.5" width="22" height="21" rx="4.5" fill="#e9f0fe" stroke="#dce7fd" />
      <circle cx="212" cy="146" r="5" stroke="#c3d6fb" strokeWidth="2" /><path d="M212 141a5 5 0 0 1 4.9 4" stroke="var(--ags-blue)" strokeWidth="2" />
    </svg>
  </div>
)

/** The same letter from its right side, with a warning. */
export const Warning = () => (
  <div className="ag-security__pic ag-security__letter" data-warning aria-hidden="true">
    <div className="ag-security__fade"><div className="ag-security__sheet"><i /><p>
      We would like to report a possible weakness<br />in the code affecting sign in flows within your<br />platform (Issue 418). During testing, I<br />noticed that under special conditions,<br />authenticated users may be able to open<br />doors beyond their intended rights.
    </p></div></div>
    <svg width="14" height="13" viewBox="0 0 14 13"><path d="M5.7 1.2a1.5 1.5 0 0 1 2.6 0l4.7 8.5a1.5 1.5 0 0 1-1.3 2.3H2.3A1.5 1.5 0 0 1 1 9.7Z" fill="#ea5455" /><path d="M7 4.5v3m0 2v.1" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /></svg>
  </div>
)
