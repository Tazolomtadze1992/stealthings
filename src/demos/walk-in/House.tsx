import { memo } from 'react'
import { BOARD, DOOR } from './camera'

// The front of the house. The doorway is a real hole: whatever lies behind shows through.

const HOLE = `M${DOOR.x} ${DOOR.y}h${DOOR.w}v${DOOR.h}h-${DOOR.w}z`
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
/** Same "random" number every time, so the drawing never changes between visits. */
const dice = (i: number, salt = 1) => { const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return v - Math.floor(v) }
const n1 = (v: number) => v.toFixed(1)

/** One palm leaf: a bent spine with thin blades hanging off it. */
const frond = (x: number, y: number, angle: number, len: number) => {
  let d = ''
  const at = (t: number) => [x + Math.cos(angle) * len * t, y + Math.sin(angle) * len * t + len * 0.42 * t * t]
  for (let i = 1; i <= 16; i++) {
    const t = i / 16, [px, py] = at(t - 0.06), [qx, qy] = at(t), w = len * 0.32 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14))
    for (const side of [-1, 1]) d += `M${n1(px)} ${n1(py)}L${n1(qx + Math.cos(angle + side * 0.95) * w)} ${n1(qy + Math.sin(angle + side * 0.95) * w + w * 0.35)}L${n1(qx)} ${n1(qy)}Z`
  }
  return d
}
const crown = (x: number, y: number, len: number, count: number) => range(count).map((i) => frond(x, y, (i / count) * Math.PI * 2 + 0.2, len * (0.8 + dice(i, x) * 0.35))).join('')
const tuft = (x: number, y: number, s: number) => range(9).map((i) => { const a = -Math.PI * (0.08 + (0.84 * i) / 8), l = s * (0.75 + dice(i, x) * 0.4); return `M${n1(x - 3)} ${y}Q${n1(x + Math.cos(a) * l * 0.4)} ${n1(y + Math.sin(a) * l * 0.8)} ${n1(x + Math.cos(a) * l)} ${n1(y + Math.sin(a) * l)}Q${n1(x + Math.cos(a) * l * 0.5)} ${n1(y + Math.sin(a) * l * 0.6)} ${n1(x + 3)} ${y}Z` }).join('')

const WAVES = range(46).map((i) => { const x = 414 + i * 21, y = 196 + dice(i) * 46, w = 16 + dice(i, 2) * 34, h = 10 + dice(i, 3) * 20; return `M${n1(x)} ${n1(y)}q${n1(w / 3)} ${n1(-h)} ${n1(w)} ${n1(h * 0.2)}t${n1(w * 0.5)} ${n1(h * 0.7)}` }).join('')
const PANES = [[428, 177], [625, 265], [910, 250], [1180, 180]]
const WINDOWS = [[625, 335], [985, 370]]

export const House = memo(function House() {
  return (
    <svg className="walk-in-board" width={BOARD.w} height={BOARD.h} viewBox={`0 0 ${BOARD.w} ${BOARD.h}`} aria-hidden="true">
      <defs>
        <linearGradient id="walk-in-sky" x2="0" y2="1"><stop stopColor="#6d93bd" /><stop offset="0.6" stopColor="#b9bcc4" /><stop offset="1" stopColor="#f0c39c" /></linearGradient>
        <linearGradient id="walk-in-wall" x1="0" y1="0" x2="1" y2="0.35"><stop stopColor="#f0cda4" /><stop offset="0.45" stopColor="#e6bc90" /><stop offset="1" stopColor="#c99b74" /></linearGradient>
        <linearGradient id="walk-in-low" x2="0" y2="1"><stop offset="0.55" stopColor="#7a4526" stopOpacity="0" /><stop offset="1" stopColor="#7a4526" stopOpacity="0.34" /></linearGradient>
        <linearGradient id="walk-in-glass" x2="0.25" y2="1"><stop stopColor="#2b3a4d" /><stop offset="0.4" stopColor="#3d3531" /><stop offset="0.56" stopColor="#1d1a1a" /><stop offset="1" stopColor="#0f1316" /></linearGradient>
        <linearGradient id="walk-in-pane" x2="0" y2="1"><stop stopColor="#232c3a" /><stop offset="1" stopColor="#3f5069" /></linearGradient>
        <linearGradient id="walk-in-cloth" x2="1"><stop stopColor="#cdb69c" /><stop offset="0.3" stopColor="#f3e2cb" /><stop offset="0.55" stopColor="#c8ae92" /><stop offset="0.8" stopColor="#ecd8be" /><stop offset="1" stopColor="#a98f76" /></linearGradient>
        <linearGradient id="walk-in-path" x2="0" y2="1"><stop stopColor="#c98e60" /><stop offset="1" stopColor="#eab384" /></linearGradient>
        <linearGradient id="walk-in-trunk" x2="1"><stop stopColor="#4d3222" /><stop offset="0.35" stopColor="#b07a4d" /><stop offset="1" stopColor="#3c261b" /></linearGradient>
        <radialGradient id="walk-in-cloud"><stop stopColor="#ffd9bb" stopOpacity="0.85" /><stop offset="1" stopColor="#ffd9bb" stopOpacity="0" /></radialGradient>
        <radialGradient id="walk-in-bulb"><stop stopColor="#ffb25e" /><stop offset="1" stopColor="#ff8a2b" stopOpacity="0.2" /></radialGradient>
        <clipPath id="walk-in-front"><path d="M286 94H1600V742H286Z" /></clipPath>
      </defs>

      {/* Sky and what stands far away */}
      <rect width="1600" height="420" fill="url(#walk-in-sky)" />
      {[[330, 50, 190, 26], [560, 78, 170, 20], [820, 34, 240, 24], [1130, 66, 230, 26], [1380, 26, 200, 30], [210, 130, 130, 22]].map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill="url(#walk-in-cloud)" />)}
      <path d="M366 0h7v100h-7zM340 62h60v4h-60z" fill="#6b4a3a" />
      <path d="M990 46h7v60h-7zM196 186h6v70h-6zM250 196h5v60h-5z" fill="#4a3628" />
      <path d={crown(993, 46, 58, 11) + crown(199, 186, 50, 11) + crown(252, 196, 42, 10)} fill="#39402c" />

      {/* Neighbours on the left */}
      <path d="M0 0H128L138 22V250H0Z" fill="#e7c195" />
      <path d="M0 22H138V34H0ZM0 92H134V100H0Z" fill="#c4966c" />
      <path d="M40 118h46v112H40z" fill="#4b4a52" /><path d="M62 118h3v112h-3zM40 170h46v4H40z" fill="#d9b58b" />
      <path d="M0 246H286V744H0Z" fill="#dcb287" /><path d="M0 240H290V262H0Z" fill="#33291f" />
      <path d="M0 262H286V300L0 340Z" fill="#8f6a4c" opacity="0.4" />
      {range(15).map((i) => <path key={i} d={`M${i * 19} 744V${448 + dice(i) * 4}q9-9 18 0V744z`} fill={i % 3 ? '#6d6c70' : '#7b7778'} />)}
      {range(15).map((i) => <path key={i} d={`M${i * 19 + 17} 450h2V744h-2z`} fill="#3f3d42" />)}

      {/* Our house */}
      <path fillRule="evenodd" d={`M286 94H1600V742H286Z${HOLE}`} fill="url(#walk-in-wall)" />
      <path d="M280 88H1600V104H280Z" fill="#f3d6b0" /><path d="M286 104H1600V112H286Z" fill="#8d6242" opacity="0.5" />
      <g clipPath="url(#walk-in-front)">
        <path fillRule="evenodd" d={`M286 94H1600V742H286Z${HOLE}`} fill="url(#walk-in-low)" />
        {/* Long evening shadows across the wall, left of the door */}
        <path d="M286 420 420 330V392L286 486ZM286 560 420 462V520L286 622ZM286 676 420 580V606L286 706Z" fill="#8a5b3c" opacity="0.28" />
        <path d="M1362 150 1600 60V190L1362 300ZM1362 420 1600 300V360L1362 490Z" fill="#5a3626" opacity="0.3" />
        {range(60).map((i) => <path key={i} d={`M${n1(292 + dice(i, 5) * 122)} ${n1(300 + dice(i, 6) * 430)}q${n1(4 + dice(i, 7) * 8)} ${n1(-2 + dice(i, 8) * 5)} ${n1(8 + dice(i, 9) * 14)} ${n1(dice(i, 4) * 6)}`} fill="none" stroke={i % 2 ? '#fbe3c3' : '#a87b55'} strokeWidth="0.9" opacity="0.28" />)}
      </g>

      {/* Painted band and its lamps */}
      <path d="M405 178H1390V272H405Z" fill="#f2e3d2" /><path d="M405 178H1390V183H405ZM405 267H1390V272H405Z" fill="#b98f6b" />
      <path d={WAVES} fill="none" stroke="#5c82c4" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      <path d="M414 250C520 190 600 262 720 246S900 196 1010 236 1240 262 1382 200" fill="none" stroke="#dc9d58" strokeWidth="5" />
      {[470, 700, 930, 1150, 1360].map((x) => <g key={x}><path d={`M${x} 106v22`} stroke="#57504c" strokeWidth="4" /><path d={`M${x - 8} 126h16l12 34h-40z`} fill="#6f7a82" /><path d={`M${x - 20} 160h40v5h-40z`} fill="#39393c" /><path d={`M${x - 20} 165h40l16 14h-72z`} fill="#ffdf9e" opacity="0.35" /></g>)}

      {/* Upper panes, then the two big windows */}
      <path d="M414 290H1374V398H414Z" fill="#f0cfa6" /><path d="M414 392H1374V400H414Z" fill="#a67651" />
      {PANES.map(([x, w]) => <g key={x}><rect x={x} y="300" width={w} height="86" fill="#161b22" /><rect x={x + 8} y="308" width={w - 16} height="70" fill="url(#walk-in-pane)" /><path d={`M${x + w * 0.5} 308h4v70h-4z`} fill="#161b22" /></g>)}
      {WINDOWS.map(([x, w], i) => (
        <g key={x}>
          <rect x={x - 4} y="412" width={w + 8} height="276" fill="#f6dbb6" /><rect x={x} y="417" width={w} height="264" fill="#12171b" /><rect x={x + 9} y="426" width={w - 18} height="246" fill="url(#walk-in-glass)" />
          <path d={`M${x + 9} 590q60-26 120-12t100-18 ${w - 238} 6V672H${x + 9}z`} fill="#0b0f12" opacity="0.8" />
          <path d={crown(x + w * 0.55, 500, 40, 10) + `M${x + w * 0.55 - 3} 500h6v90h-6z`} fill="#0e1112" opacity="0.8" />
          <path d={`M${x + 80} 434l70-2v4l-70 2zM${x + 60} 462l58-1v3l-58 1z`} fill="#ffb457" /><ellipse cx={x + w * 0.72} cy="486" rx="17" ry="8" fill="url(#walk-in-bulb)" />
          <path d={`M${x + 9} 426h42q-4 70-26 130 12 60 12 116h-28z`} fill="url(#walk-in-cloth)" />
          {i === 1 && <path d={`M${x + w - 9} 426h-38q4 70 22 130-10 60-10 116h26z`} fill="url(#walk-in-cloth)" />}
          <text x={x + w / 2 + 12} y={i ? 540 : 552} textAnchor="middle" fontFamily="Georgia, serif" fontSize={i ? 21 : 25} fill="#fdf3e6">{i ? 'The studio at' : 'Northward'}</text>
          {i === 1 && <text x={x + w / 2 + 12} y="565" textAnchor="middle" fontFamily="Georgia, serif" fontSize="21" fill="#fdf3e6">the end of the road</text>}
          <path d={`M${x - 8} 688h${w + 16}v9h-${w + 16}z`} fill="#b9855c" />
        </g>
      ))}

      {/* Sign, number, door casing */}
      <path d="M300 316 334 306V312L302 322Z" fill="#2a2523" /><path d="M306 322 338 312V390L306 396Z" fill="#fbf1e2" /><path d="M313 374V346a9.5 10 0 0 1 18-4v27z" fill="none" stroke="#d9772e" strokeWidth="4" />
      <text x="509" y="409" textAnchor="middle" fontFamily="Georgia, serif" fontSize="14" letterSpacing="1.5" fill="#3c2a1e">27</text>
      <path fillRule="evenodd" d={`M418 412H600V742H418Z${HOLE}`} fill="#1b2225" /><path d="M418 412H600V414H418ZM418 412H420V742H418Z" fill="#54605f" />

      {/* Ground */}
      <path d="M0 738H1600V812H0Z" fill="url(#walk-in-path)" />
      <path d="M0 738H1600V746H0Z" fill="#7b4c2f" opacity="0.45" />
      {range(9).map((i) => <path key={i} d={`M${640 + i * 92} 750h26l26 56h-30z`} fill="#4d3524" opacity="0.75" />)}
      <path d="M0 776H600M150 746 96 812M380 746 350 812M560 746 556 812" stroke="#8a5b3a" strokeWidth="1.6" />
      <path d={range(13).map((i) => tuft(622 + i * 60 + dice(i) * 14, 746, 24 + dice(i, 3) * 12)).join('')} fill="#5c7234" /><path d={range(13).map((i) => tuft(634 + i * 60 + dice(i) * 14, 747, 15)).join('')} fill="#96a052" />
      <path d="M0 810H1600V852H0Z" fill="#7a2a22" /><path d="M0 810H1600V819H0Z" fill="#b4503a" />
      <path d="M0 850H1600V895H0Z" fill="#6f4a38" /><path d="M0 850H1600V860H0Z" fill="#2c1b17" opacity="0.6" /><path d="M180 895 520 866H980L800 895Z" fill="#c98255" opacity="0.4" />

      {/* Big palm in front */}
      <path d="M1492 -10H1576C1572 260 1584 520 1600 762H1478C1496 520 1500 260 1492 -10Z" fill="url(#walk-in-trunk)" />
      {range(38).map((i) => <path key={i} d={`M${1492 - (i > 28 ? (i - 28) * 1.4 : 0)} ${i * 20}q46 20 ${88 + (i > 26 ? (i - 26) * 2 : 0)}-4`} fill="none" stroke="#2c1a12" strokeWidth="3" opacity="0.55" />)}
      <path d={crown(1532, -12, 250, 17)} fill="#2f3320" /><path d={crown(1528, -20, 190, 11)} fill="#6d6231" opacity="0.8" />
    </svg>
  )
})
