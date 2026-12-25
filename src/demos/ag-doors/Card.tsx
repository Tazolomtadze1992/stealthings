/** The resident's key card: a light rising from the foot, three big rings, a mark, a name and the tap icon. 300 by 199. */
export default function Card() {
  return (
    <div className="ag-doors-card">
      <svg className="ag-doors-rings" width="300" height="199" fill="#fff" stroke="#fff" strokeWidth=".5">
        <g fillOpacity=".05" strokeOpacity=".3"><circle cx="265" cy="-16" r="177.75" /><circle cx="35" cy="-16" r="177.75" /></g>
        <circle cx="150" cy="216" r="177.75" opacity=".3" fillOpacity=".1" strokeOpacity=".3" />
      </svg>
      <svg className="ag-doors-mark" width="54" height="49" fill="#fff">
        <rect x="16" width="22" height="24" rx="6" /><rect y="25" width="26" height="24" rx="6" /><rect x="28" y="25" width="26" height="24" rx="6" />
        <path d="M20 19h14v6c0 3.5 2.5 6 6 6v10H28V36.5a1 1 0 0 0-2 0V41H14V31c3.5 0 6-2.5 6-6Z" />
      </svg>
      <b className="ag-doors-place">Elm Court</b>
      <i className="ag-doors-line" />
      <svg className="ag-doors-tap" width="16.7" height="31.42" viewBox="0 0 16.7 31.42" fill="none" stroke="#fff" strokeWidth="2">
        {/* Three arcs round one point, from the inner one out. */}
        <path d="M16 9.28a9.03 9.03 0 0 0 0 12.86" /><path d="M11.65 26.43a15.04 15.04 0 0 1 0-21.43" /><path d="M7.3.71a21.06 21.06 0 0 0 0 30" />
      </svg>
      <b className="ag-doors-name">Hannah Whitfield</b>
      <b className="ag-doors-address">318 E 46TH STREET, NEW YORK, NY 10017</b>
    </div>
  )
}
