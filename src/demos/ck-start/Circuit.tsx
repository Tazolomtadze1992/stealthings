/** Faint circuit lines on the right half of the card. Everything is drawn in card pixels, counted from the card's top right corner. */
const LINES = [
  'M-267 66V97M-267 66H-78V221', 'M-153 16V38L-117 66V83M-108 66V83M-99 66V83', 'M-215 120V95a8 8 0 0 1 8-8H-121M-93 87H-78M-93 95H-78',
  'M-215 120H-187a12 12 0 0 1 8 4L-130 173a9 9 0 0 1 3 6V286M-133 148V99a4 4 0 0 1 4-4H-121M-145 159 -111 128a5 5 0 0 0 3-4V99M-117 99V132',
  'M-99 99V221', 'M-46 128 0 82M-78 184H0', 'M-250 221H-38a8 8 0 0 1 6 2L0 256', 'M-251 246V275M-185 246-200 262',
  'M-127 270H-92a8 8 0 0 1 8 8V340M-151 286H-62a7 7 0 0 1 7 7V340M-151 294H-55', 'M-267 225V275',
]
const THICK = ['M-154 16V66', 'M-181 87V212', 'M-78 128H0', 'M-267 245H-158a8 8 0 0 1 8 8V350']
const DOTS = [[-267, 66], [-78, 66], [-215, 120], [-126, 221], [-55, 294]]

export function Circuit() {
  return (
    <svg className="ck-start-circuit" viewBox="-542 0 542 374" fill="none" aria-hidden="true">
      <defs>
        <pattern id="ck-start-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0.500 0V4" stroke="#6f6f8c" strokeOpacity="0.13" /></pattern>
        <filter id="ck-start-chip" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#36274d" floodOpacity="0.14" /></filter>
      </defs>
      <g stroke="#78788c" strokeOpacity="0.13" strokeWidth="0.75">{LINES.map((d) => <path key={d} d={d} />)}</g>
      <g stroke="#78788c" strokeOpacity="0.11" strokeWidth="1.75">{THICK.map((d) => <path key={d} d={d} />)}</g>
      <rect x="-97" y="97" width="17" height="122" fill="url(#ck-start-hatch)" />
      <g fill="#d4d2e0" stroke="#9b98b4" strokeOpacity="0.5" strokeWidth="0.500">{DOTS.map(([x, y]) => <rect key={x + y * 1000} x={x - 1.75} y={y - 1.75} width="3.500" height="3.500" rx="0.750" />)}</g>
      <path d="M-117 81v20M-108 81v20M-99 81v20M-123 87h30M-123 95h30" stroke="#8f8ab8" strokeOpacity="0.6" strokeWidth="2" />
      <g filter="url(#ck-start-chip)" fill="#fdfdfe" stroke="#78788c" strokeOpacity="0.16" strokeWidth="0.500">
        <rect x="-120" y="84" width="24" height="14" rx="1.500" /><rect x="-190" y="212" width="18" height="18" rx="3" /><rect x="-162" y="-4" width="25" height="20" rx="1.500" /><rect x="-59" y="338" width="8" height="8" rx="1.500" />
      </g>
      <path d="M-116 87.500h16M-116 94.500h16M-188 215.500a1.500 1.500 0 0 1 1.500-1.500h11a1.500 1.500 0 0 1 1.500 1.500v11a1.500 1.500 0 0 1-1.500 1.500h-11a1.500 1.500 0 0 1-1.500-1.500zM-157 11h16" stroke="#78788c" strokeOpacity="0.16" strokeWidth="0.500" />
    </svg>
  )
}
