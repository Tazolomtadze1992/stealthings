import { inside, MARK_H, MARK_W, OUTLINES } from './mark'

export const Mark = ({ className }: { className?: string }) => (
  <svg className={className} viewBox={`0 0 ${MARK_W} ${MARK_H}`} fill="currentColor" aria-hidden="true"><path d={OUTLINES.join('')} /></svg>
)

/* The phone, drawn at its real size: body 337 x 702, of which the top 618 are used. */

/** The body, `gap` px in from its edge. The corner starts to bend 96px before the corner and is made of three curves, like a phone's. */
function body(gap: number) {
  const k = (96 - gap * 1.07) / 96, bend = [[96, 0], [62.4, 0], [45.6, 0], [32.76, 6.54], [21.47, 12.29], [12.29, 21.47], [6.54, 32.76], [0, 45.6], [0, 62.4], [0, 96]]
  const at = (x: number, y: number) => `${(x < 0 ? 337 - gap + x * k : gap + x * k).toFixed(2)} ${(y < 0 ? 702 - gap + y * k : gap + y * k).toFixed(2)}`
  const corner = (sx: number, sy: number, back: boolean) => (back ? [...bend].reverse() : bend).map(([x, y], i) => (i === 0 ? '' : i % 3 === 1 ? 'C' : ' ') + at(sx * (x || 1e-9), sy * (y || 1e-9))).join('')
  return `M${corner(-1, 1, false)}L${corner(-1, -1, true)}L${corner(1, -1, false)}L${corner(1, 1, true)}Z`
}

/** Thin lines across the card that sink where the big mark lies under them. */
const W = 299, WIDE = 205, K = WIDE / MARK_W, LEFT = (W - WIDE) / 2, TOP = 96 - (MARK_H * K) / 2
const LINES = Array.from({ length: 59 }, (_, i) => {
  const y = 2.9 + i * 3.33
  if (y < TOP - 8 || y > TOP + MARK_H * K + 8) return `M3 ${y.toFixed(2)}H296`
  let d = `M3 ${y.toFixed(2)}`
  for (let x = LEFT - 8; x <= LEFT + WIDE + 8; x += 2) d += `L${x.toFixed(1)} ${(y + 7 * inside((x - LEFT) / K, (y + 3 - TOP) / K, 18)).toFixed(2)}`
  return d + 'H296'
}).join('')

export const Phone = () => (
  <div className="ag-hero-phone">
    <svg className="ag-hero-art" width="337" height="618" viewBox="0 0 337 618" fill="none">
      <path d={body(0)} fill="#fff" stroke="#000" strokeOpacity="0.21" strokeWidth="1.5" />
      <path d={body(3.25)} fill="#f7f7f8" stroke="#d9d9de" strokeWidth="0.5" />
      <path d={body(5.75)} stroke="#b8b9c1" strokeWidth="1.5" />
      <path d="M-1 144v33M-1 201v51M-1 268v51M338 219v84" stroke="#dedede" strokeWidth="2" strokeLinecap="round" />
      <path d="M-2.1 144v33M-2.1 201v51M-2.1 268v51M339.1 219v84" stroke="#000" strokeOpacity="0.21" strokeLinecap="round" />
      <rect x="121" y="19" width="96" height="28" rx="14" fill="#d9d9de" />
      <text x="49" y="38" fill="#b8b9c1" fontSize="13.5" fontWeight="500">9:41</text>
      <path d="M246.7 35.7v2.2M251.8 33.8v4.1M256.9 31v6.9M262 28.2v9.7" stroke="#d9d9de" strokeWidth="3.3" strokeLinecap="round" />
      <rect x="271.6" y="26.6" width="21.5" height="12.4" rx="4" stroke="#d9d9de" /><rect x="273.3" y="28.3" width="18.1" height="9" rx="2.3" fill="#d9d9de" /><path d="M295.6 31.4v2.8" stroke="#d9d9de" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
    <svg className="ag-hero-hold" width="337" height="618" viewBox="0 0 337 618" fill="none">
      <circle cx="168.5" cy="350" r="23" strokeWidth="2" />
      <path className="ag-hero-tint" d="M150.4 334.3a24 24 0 0 1 36.2 31.4Z" stroke="none" />
      <path className="ag-hero-tint" d="M157.2 342a3 3 0 0 1 3-3h16.6a3 3 0 0 1 3 3v25.8a2.8 2.8 0 0 1-1.5 2.5c-2 1-5.7 2.4-9.8 2.4s-7.8-1.4-9.8-2.4a2.8 2.8 0 0 1-1.5-2.5Z" strokeWidth="1.5" />
      <path d="M165.2 343.7h6.6" strokeWidth="1.5" strokeLinecap="round" />
      <text x="168.5" y="401" textAnchor="middle" fill="#26262b" fontSize="14" letterSpacing="-0.15">Hold near reader</text>
    </svg>
    <div className="ag-hero-card">
      <svg width={W} height="199" viewBox={`0 0 ${W} 199`} fill="none"><path d={LINES} stroke="url(#ag-hero-lines)" strokeOpacity="0.7" strokeWidth="0.5" /><defs><radialGradient id="ag-hero-lines" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(149 72) rotate(90) scale(206 338)"><stop stopColor="#fff" /><stop offset="0.52" stopColor="#fff" stopOpacity="0" /></radialGradient></defs></svg>
      <Mark className="ag-hero-chip" /><small>Name</small><b>Guest Twelve</b>
      <i className="ag-hero-shine" />
    </div>
  </div>
)
