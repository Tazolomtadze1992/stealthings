/** Four 16px icons. The parts with a class name are the ones that move when the mode is picked (see trip-modes.css). */
const line = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const ICONS = {
  drive: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <g className="trip-modes-car">
        <path fill="currentColor" fillRule="evenodd" d="M4.6 3.2h6.8c.6 0 1.1.4 1.3.9l1 2.7c.8.3 1.3 1 1.3 1.9v2.5c0 .4-.3.7-.7.7H1.7a.7.7 0 0 1-.7-.7V8.7c0-.9.5-1.6 1.3-1.9l1-2.7c.2-.5.7-.9 1.3-.9Zm.2 1.3-.8 2.2h8l-.8-2.2H4.8ZM3.9 10.2a.85.85 0 1 0 0-1.7.85.85 0 0 0 0 1.7Zm8.2 0a.85.85 0 1 0 0-1.7.85.85 0 0 0 0 1.7Z" />
      </g>
      <path className="trip-modes-tyres" fill="currentColor" d="M2.3 11.5h2.2v1.7c0 .3-.2.5-.5.5H2.8a.5.5 0 0 1-.5-.5v-1.7Zm9.2 0h2.2v1.7c0 .3-.2.5-.5.5H12a.5.5 0 0 1-.5-.5v-1.7Z" />
    </svg>
  ),
  transit: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <g className="trip-modes-train">
        <path fill="currentColor" fillRule="evenodd" d="M5.2 1.5h5.6c1.3 0 2.3 1 2.3 2.3v6.5c0 1.3-1 2.3-2.3 2.3H5.2a2.3 2.3 0 0 1-2.3-2.3V3.8c0-1.3 1-2.3 2.3-2.3Zm-.9 3v3.2h7.4V4.5H4.3Zm1.3 6.5a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8Zm4.8 0a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8Z" />
      </g>
      <path {...line} strokeWidth="1.3" d="m4.7 13.2-1 1.5m7.6-1.5 1 1.5" />
    </svg>
  ),
  walk: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8.3" cy="2.3" r="1.5" fill="currentColor" />
      <path {...line} strokeWidth="1.7" d="M8.1 5.5v4" />
      <path {...line} strokeWidth="1.2" className="trip-modes-arm" d="M8.1 5.4 5.7 7v1.8M8.1 5.4l1.6 2 1.6.6" />
      <path {...line} strokeWidth="1.5" className="trip-modes-leg" d="M8.1 9.5 8 12l-2 2.7" />
      <path {...line} strokeWidth="1.5" className="trip-modes-leg is-other" d="m8.1 9.5 1.5 2 .7 3.2" />
    </svg>
  ),
  bike: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <g className="trip-modes-cycle">
        <circle {...line} strokeWidth="1.4" cx="3.7" cy="10.6" r="2.7" />
        <circle {...line} strokeWidth="1.4" cx="12.3" cy="10.6" r="2.7" />
        <path {...line} strokeWidth="1.4" d="m3.7 10.6 2.5-4.4h4l2.1 4.4M6.2 6.2l1.9 4.4 2.1-4.4-.8-2.4h1.9M5.2 4.3h2" />
        <path fill="currentColor" d="M5.9 6h4.4l-2.2 4.8z" opacity=".55" />
      </g>
    </svg>
  ),
}
