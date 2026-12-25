/** The grey phone outline: body, screen, rim, four side buttons, clock, island and status icons. Drawn at the stage's own size. */

// A corner that tightens little by little instead of starting at once (the shape phones have), as shares of its reach `e`.
const C = [[1, 0], [0.65, 0], [0.475, 0], [0.3414, 0.0681], [0.2237, 0.128], [0.128, 0.2237], [0.0681, 0.3414], [0, 0.475], [0, 0.65], [0, 1]]
function soft(x: number, y: number, w: number, h: number, e: number) {
  const side = (pts: number[][], right: boolean, low: boolean) => pts.map(([a, b]) => `${(right ? x + w - a * e : x + a * e).toFixed(2)} ${(low ? y + h - b * e : y + b * e).toFixed(2)}`)
  const back = [...C].reverse()
  return [side(C, false, false), side(back, false, true), side(C, true, true), side(back, true, false)]
    .map(([from, ...rest], i) => `${i ? 'L' : 'M'}${from}C${rest.join(' ')}`).join('') + 'Z'
}

export default function Phone() {
  return (
    <svg className="ag-hotel-phone" width="454" height="814" viewBox="0 0 454 814" fill="none">
      <path className="ag-hotel-body" d={soft(58, 50, 338, 702, 96)} fill="#42424a" />
      <path d={soft(61.25, 53.25, 331.5, 695.5, 92.5)} fill="#26262b" stroke="#5e5f6b" strokeWidth=".5" />
      <path d={soft(63.75, 55.75, 326.5, 690.5, 89)} stroke="#42424a" strokeWidth="1.5" />
      <g fill="#3a3a40">
        <rect x="56" y="194" width="2" height="33" rx="1" /><rect x="56" y="251" width="2" height="51" rx="1" /><rect x="56" y="318" width="2" height="51" rx="1" /><rect x="396" y="269" width="2" height="84" rx="1" />
        <text x="107.15" y="86.8">9:41</text>
        <rect x="303.7" y="83.9" width="3.4" height="5.7" rx="1.1" /><rect x="308.8" y="81.7" width="3.4" height="7.9" rx="1.1" /><rect x="313.9" y="78.8" width="3.4" height="10.8" rx="1.1" /><rect x="319" y="76" width="3.4" height="13.6" rx="1.1" />
        <rect x="332.1" y="78.3" width="18.2" height="9" rx="2.3" /><rect x="353.7" y="80.5" width="1.7" height="4.5" rx=".85" />
      </g>
      <rect x="330.4" y="76.6" width="21.6" height="12.4" rx="4" stroke="#3a3a40" />
      <rect x="179.9" y="69.5" width="95.3" height="27" rx="13.5" stroke="#3a3a40" />
    </svg>
  )
}
