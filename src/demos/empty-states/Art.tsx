/** The three little pictures. Plain SVG, sizes in real pixels. Each part that moves has its own class. */

/** A small app window in front of a grey circle. */
export const WindowArt = () => (
  <svg className="empty-states-art" width="153" height="148" viewBox="0 0 153 148" aria-hidden="true" style={{ top: 19 }}>
    <circle className="empty-states-circle" cx="76.5" cy="74" r="73.5" fill="var(--empty-tint)" />
    <g className="empty-states-window">
      <rect x=".5" y="18.5" width="152" height="112" rx="3" fill="#fff" stroke="#f0f0f0" />
      <path d="M1 21.5a2.5 2.5 0 0 1 2.5-2.5h146a2.5 2.5 0 0 1 2.5 2.5V35H1z" fill="#f5f5f5" />
      <path d="M31.5 35v95M31.5 50h121" stroke="#f4f4f4" />
      <circle cx="8" cy="27" r="1.5" fill="#f0796f" /><circle cx="12.3" cy="27" r="1.5" fill="#e9b1a5" /><circle cx="16.6" cy="27" r="1.5" fill="#7fb59a" />
      <text x="76.5" y="28.8" textAnchor="middle" fontSize="5.2" fontWeight="500" fill="#8c8c8c">Folio</text>
      <g fill="#efefef">
        <rect x="6" y="42" width="21" height="3.2" rx="1.6" />
        {[55, 60.5, 66, 71.5, 83, 88.5].map((y) => <rect key={y} x="6" y={y} width="21" height="2.2" rx="1.1" />)}
        <circle cx="39" cy="42.5" r="2.4" /><rect x="43" y="41.2" width="20" height="2.6" rx="1.3" />
        <rect x="112" y="41.2" width="14" height="2.6" rx="1.3" /><rect x="129" y="41.2" width="18" height="2.6" rx="1.3" />
        <circle cx="8.5" cy="122.5" r="2.6" /><rect x="13" y="121.2" width="15" height="2.6" rx="1.3" />
      </g>
      <circle cx="76.5" cy="75" r="17" fill="var(--empty-mark)" />
      <path fillRule="evenodd" d="M70 66h13a2.5 2.5 0 0 1 2.5 2.5v13A2.5 2.5 0 0 1 83 84H70a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1 70 66zM76.5 69.5v11h5.5v-5.5a5.5 5.5 0 0 0-5.5-5.5z" fill="#0c0f0e" />
    </g>
  </svg>
)

/** A folder with a plus. */
export const FolderArt = () => (
  <svg className="empty-states-art" width="101" height="74" viewBox="0 0 101 74" fill="none" aria-hidden="true" style={{ top: 46 }}>
    <g className="empty-states-folder">
      <path d="M1 13C1 5.8 6.8 1 13.5 1h11c4 0 6.5 1 9 3.8l4.3 5.2c1.8 2.2 3.7 3 6.5 3h42.2C94 13 100 18.5 100 25.5V60c0 7.5-5.5 12.5-12.5 12.5h-74C6.5 72.5 1 67.5 1 60z" fill="#f6f6f6" stroke="#e7e7e7" />
      <path className="empty-states-plus" d="M86 54v8.4M81.8 58.2h8.4" stroke="#9a9a9a" strokeWidth="1.4" />
    </g>
  </svg>
)

// Only the edges you would see: the back row shows its top, the front row its bottom. So no row covers another's text.
const EDGE = ['M.5 17V8.5a8 8 0 0 1 8-8h244a8 8 0 0 1 8 8V17', 'M.5 19V9a7 7 0 0 1 5-7M260.5 19V9a7 7 0 0 0-5-7', 'M.5 9v9.5a8 8 0 0 0 8 8h244a8 8 0 0 0 8-8V9']

/** Three list rows, one behind the other. */
export const ListArt = () => (
  <div className="empty-states-art empty-states-rows" aria-hidden="true">
    {[0, 1, 2].map((i) => (
      <svg key={i} style={{ '--row': i } as React.CSSProperties} width="261" height="27" viewBox="0 0 261 27" fill="none">
        <path d={EDGE[i]} stroke="#ededed" />
        <path d="M12.5 10.5v6M9.5 13.5h6" stroke="#dcdcdc" strokeWidth="1.6" /><rect x="21" y="9.5" width="42" height="8" rx="4" fill="#d9d9d9" />
        <circle cx="219" cy="13.5" r="3.2" fill="#cfcfcf" /><circle cx="228" cy="13.5" r="3.2" fill="#dedede" /><rect x="234" y="12" width="18" height="3" rx="1.5" fill="#e6e6e6" />
      </svg>
    ))}
  </div>
)
