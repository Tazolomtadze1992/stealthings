/** The dead phone, the watch and the key card on it. Drawn at the stage's own size. */

// A corner that tightens little by little instead of starting at once (the shape phones have), as shares of its reach `e`.
const C = [[1, 0], [0.65, 0], [0.475, 0], [0.3414, 0.0681], [0.2237, 0.128], [0.128, 0.2237], [0.0681, 0.3414], [0, 0.475], [0, 0.65], [0, 1]]
function soft(x: number, y: number, w: number, h: number, e: number) {
  const side = (pts: number[][], right: boolean, low: boolean) => pts.map(([a, b]) => `${(right ? x + w - a * e : x + a * e).toFixed(2)} ${(low ? y + h - b * e : y + b * e).toFixed(2)}`)
  const back = [...C].reverse()
  return [side(C, false, false), side(back, false, true), side(C, true, true), side(back, true, false)]
    .map(([from, ...rest], i) => `${i ? 'L' : 'M'}${from}C${rest.join(' ')}`).join('') + 'Z'
}

const Waves = ({ className, w, h, line }: { className?: string; w: number; h: number; line: number }) => (
  <svg className={className} width={w} height={h} viewBox="0 0 16.7 31.42" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth={line}>
    <path d="M16 9.28a9.03 9.03 0 0 0 0 12.86M11.65 26.43a15.04 15.04 0 0 1 0-21.43M7.3.71a21.06 21.06 0 0 0 0 30" />
  </svg>
)

export function DeadPhone() {
  return (
    <>
      <svg className="ag-watch-outline" width="454" height="814" viewBox="0 0 454 814" fill="none">
        <path className="ag-watch-shade" d={soft(58, 50, 338, 702, 96)} fill="#42424a" />
        <g fill="#3a3a40"><rect x="56" y="251" width="2" height="51" rx="1" /><rect x="56" y="318" width="2" height="51" rx="1" /><rect x="396" y="269" width="2" height="84" rx="1" /></g>
        <path d={soft(61.25, 53.25, 331.5, 695.5, 92.5)} fill="#26262b" stroke="#5e5f6b" strokeWidth=".5" />
        <path d={soft(63.75, 55.75, 326.5, 690.5, 89)} stroke="#42424a" strokeWidth="1.5" />
      </svg>
      <svg className="ag-watch-battery" width="93" height="41.83" viewBox="0 0 93 41.83" fill="none">
        <path d={soft(2.18, 2.18, 78.22, 37.47, 16.4)} stroke="#42424a" strokeWidth="4.36" />
        <path d="M86.49 13.03v15.79c2.43-.15 5.65-3.25 5.65-7.89s-3.22-7.75-5.65-7.9Z" fill="#42424a" />
        <path className="ag-watch-level" d={soft(7.77, 7.8, 18.1, 26.26, 7.2)} fill="#d51717" />
      </svg>
      <div className="ag-watch-notes">
        <p><svg width="17" height="15.7" viewBox="0 0 17 15.7" fill="currentColor"><path d="M1 8.27h6.2c.2 0 .3.1.3.3v6.2c0 1.1 1.35 1.3 1.82.26L15.6 1.5C16.1.4 15.2-.26 14.2.2L.6 6.5c-.95.45-.75 1.77.4 1.77Z" /></svg>Phone is findable</p>
        <p><Waves className="ag-watch-express" w={11.86} h={20.24} line={2.1} />Express Cards and Keys Available</p>
      </div>
    </>
  )
}

const Band = ({ low }: { low?: boolean }) => (
  <svg className="ag-watch-band" data-low={low || undefined} width="181" height="88.5" viewBox="0 0 181 88.5">
    <path d="M48.6 2.5c26-3.3 58-3.3 84 0 16.4 4.2 14.9 10.6 18 33 3.1 22.2 11.4 26.7 29.4 41.5 18 14.7-196.5 16-179 0C18.5 61 27.3 57.7 30.6 35.5c3.3-22.4 1.6-28.8 18-33Z" fill="url(#ag-watch-band)" stroke="#fff" strokeOpacity=".06" strokeWidth=".75" />
  </svg>
)

export function Watch() {
  return (
    <>
      <svg width="0" height="0"><defs>
        <linearGradient id="ag-watch-band" x1="0" y1="1" x2="0" y2="0"><stop offset=".195" stopColor="#3b3b43" /><stop offset=".86" stopColor="#42424a" /></linearGradient>
        <linearGradient id="ag-watch-crown"><stop offset=".06" stopColor="#35353b" /><stop offset=".5" stopColor="#42424a" /></linearGradient>
      </defs></svg>
      <svg className="ag-watch-crown" width="16" height="39"><rect x=".25" y=".25" width="13.5" height="38.5" rx="6.75" fill="url(#ag-watch-crown)" stroke="#fff" strokeOpacity=".05" strokeWidth=".5" /><ellipse cx="13.95" cy="19.5" rx="1.75" ry="13.5" fill="#4d4d55" /></svg>
      <Band /><Band low />
      <i className="ag-watch-case" />
      <svg className="ag-watch-glass" width="205" height="239"><path d={soft(0.75, 0.75, 203.5, 237.5, 90.35)} fill="#26262b" stroke="#5e5f6b" strokeWidth="1.5" opacity=".8" /></svg>
      <div className="ag-watch-card">
        <svg className="ag-watch-rings" width="178" height="120" fill="#fff" stroke="#fff" strokeWidth=".5">
          <g fillOpacity=".05" strokeOpacity=".3"><circle cx="157.55" cy="-9.28" r="105.36" /><circle cx="21.08" cy="-9.28" r="105.36" /></g>
          <circle cx="89.32" cy="128.37" r="105.36" opacity=".3" fillOpacity=".1" strokeOpacity=".3" />
        </svg>
        <Waves className="ag-watch-tap" w={11.04} h={18.94} line={2} />
        <Waves className="ag-watch-tap ag-watch-ping" w={11.04} h={18.94} line={2} />
        <b className="ag-watch-name">Hannah Whitfield</b>
        <b className="ag-watch-address">318 E 46TH STREET, NEW YORK, NY 10017</b>
      </div>
    </>
  )
}
