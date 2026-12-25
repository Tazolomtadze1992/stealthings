import { useId, useMemo } from 'react'
import { Signals, type Signal } from './signals'
import './board.css'

/**
 * THE CIRCUIT BOARD, ready to lift out alone.
 *   <div style={{ position: 'relative', height: 640, overflow: 'hidden' }}><Board tone="light" active /></div>
 *
 * It is one half, 969 by 887, and its mirror image, joined in the middle of the parent. All lines are written as lists of corners
 * in a 1938 by 1774 drawing (so two units are one pixel) and `road` rounds the corners. Three layers: lines, signals, parts.
 * The parts lie above the signals, so a signal runs in under a chip and comes out on the other side.
 *
 * tone    'light' or 'dark', changes the variables in board.css
 * active  signals run only while true
 * top     how far the board sits below the top edge of the parent, in px or as a CSS length
 */
type Props = { tone?: 'light' | 'dark'; active?: boolean; top?: number | string; className?: string }

const THICK = ['32,270 662,270 662,660', '998,412 880,412 880,847 966,847 1046,768 1046,354 1080,316 1504,316', '1046,632 1288,632', '806,660 806,893 1160,893 1218,948 1456,948', '612,1097 650,1097 714,1034 954,1034', '1272,948 1272,1256', '1102,1504 1073,1504 1073,1257 1288,1257', '1374,1264 1374,1301 1656,1301 1656,1114', '1406,1414 1406,1568 1353,1620 1353,1742', '1656,92 1656,192', '1710,234 1710,506', '1882,550 1648,550 1648,782', '1666,788 1882,788 1882,952 1840,952', '1656,810 1656,864 1733,936 1733,1014']
const THIN = ['36,472 414,472 606,660 880,660', '642,660 642,234 670,206 1330,206 1440,316', '642,312 616,312 616,458 642,458', '998,80 998,192', '998,210 998,536 1046,536', '1190,82 1190,240 1116,314 1116,632', '700,380 1002,380', '662,576 880,576', '700,576 700,660', '726,660 726,860', '806,676 880,676', '806,774 880,774', '806,860 640,860 612,888 612,1178 473,1317', '752,860 752,1102 799,1102', '736,1034 736,1118 799,1118', '810,1034 810,1094', '828,1034 828,1184 920,1276 1288,1276', '846,1034 846,1200', '810,1130 810,1190 914,1295 1288,1295', '850,1102 886,1102 902,1118', '850,1118 966,1118', '1280,862 1052,862 966,946 966,1024', '966,1046 966,1176 1058,1176 1136,1254', '1288,862 1456,862', '1046,598 1116,598', '1212,566 1212,632', '1046,745 1176,745 1420,502 1882,502', '1240,428 1504,428', '1288,632 1288,1414 1452,1414 1452,1304', '1158,1516 1158,1440 1406,1440', '1158,1520 1158,1580', '1176,1520 1176,1562 1132,1606', '1406,1512 1641,1512', '1556,1512 1556,1718', '1641,1724 1641,1462 1802,1300 1802,1012', '1504,502 1504,192 1882,192 1882,502', '1641,93 1641,132 1581,192', '1546,192 1546,222', '1564,192 1564,222', '1582,192 1582,222', '1504,234 1534,234', '1504,250 1536,250', '1594,234 1778,234 1778,300', '1594,250 1614,250 1614,354', '1546,262 1546,502', '1564,262 1564,304 1638,380', '1582,262 1582,322', '1882,300 1718,300 1600,418 1600,632', '1600,600 1514,600 1514,1061', '1456,648 1648,648', '1648,632 1456,632 1456,948 1374,1030 1374,1256', '1456,744 1610,744 1656,788', '1710,550 1769,608 1769,788', '1850,550 1850,720 1769,720', '1882,550 1882,788', '1840,788 1840,1014 1664,1014 1420,1257 1288,1257', '1770,1014 1770,1114 1646,1114 1582,1176', '1656,1176 1802,1176']
const SHADE = [[836, 250, 160, 84], [1508, 254, 34, 244], [664, 578, 36, 82], [1218, 952, 52, 302], [1556, 1514, 84, 70]]
const NODES = [[794, 206], [1504, 192], [1882, 192], [1778, 300], [1600, 502], [1456, 648], [642, 660], [1882, 788], [1456, 948], [1770, 1014], [1802, 1014], [1132, 1606]]
const SQUARES = [[998, 207, 13], [1046, 537, 13], [966, 1035, 13], [806, 775, 9], [1456, 745, 9], [1374, 1257, 9]]
const SCREWS = [[1224, 173], [1854, 329], [1582, 1177]], CHIPS = [[1564, 243], [828, 1111]], SWITCHES = [[788, 364], [1422, 1460]]
// How strong each of the 5 by 5 dots of the big chip is, and of the 4 by 4 of the memory stick.
const GRID = '1115555611222525222229692', STICK = '4947949629496644'

const SIGNALS: Signal[] = [
  { d: 'M296 224V187.300q0-3.300 2.350-5.650l54.300-54.300q2.350-2.350 5.650-2.350H383', repeat: 2000 },
  { d: 'M294 226h-84.700q-3.300 0-5.650 2.350L86.850 345.150q-2.350 2.350-5.650 2.350H20', repeat: 1500, delay: 400 },
  { d: 'M54 290V133.650q0-1.650 1.170-2.830l34.660-34.660Q91 95 91 93.350V16', repeat: 2300, delay: 500 },
  { d: 'M287 89V70.500l27.150-27.150q2.350-2.350 2.350-5.650V21', repeat: 1700, delay: 600 },
]
const RHYTHM = [[1500, 250], [1200, 300], [1000, 4000], [2000, 500]]
const MIRRORED = SIGNALS.map((s, i) => ({ ...s, repeat: RHYTHM[i][0], delay: RHYTHM[i][1] }))

/** Corners in, rounded path out. The radius is 16 units (8px), less where the pieces are short. */
export function road(corners: string, radius = 16) {
  const p = corners.split(' ').map((c) => c.split(',').map(Number))
  return p.map(([x, y], i) => {
    if (i === 0) return `M${x} ${y}`
    if (i === p.length - 1) return `L${x} ${y}`
    const [ax, ay] = p[i - 1], [bx, by] = p[i + 1], a = Math.hypot(ax - x, ay - y), b = Math.hypot(bx - x, by - y)
    const open = Math.acos(((ax - x) * (bx - x) + (ay - y) * (by - y)) / (a * b)), cut = Math.min(radius / Math.tan(open / 2), a / 2, b / 2)
    return `L${x + ((ax - x) / a) * cut} ${y + ((ay - y) / a) * cut}Q${x} ${y} ${x + ((bx - x) / b) * cut} ${y + ((by - y) / b) * cut}`
  }).join('')
}
const pins = (list: number[][]) => list.map(([x, y]) => `M${x - 2} ${y - 2}h4v4h-4z`).join('')
const star = (x: number, y: number, r: number) => `M${x} ${y - r}v${r * 2}M${x - r} ${y}h${r * 2}`

function Half({ mirrored, active }: { mirrored?: boolean; active: boolean }) {
  const id = useId()
  const [thick, thin] = useMemo(() => [THICK, THIN].map((l) => l.map((c) => road(c)).join('')), [])
  const face = `url(#${id}face)`
  return (
    <div className={`ck-board-half${mirrored ? ' is-mirrored' : ''}`}>
      <svg viewBox="0 0 1938 1774" fill="none">
        <defs><pattern id={`${id}hatch`} width="8" height="8" patternUnits="userSpaceOnUse"><path d="M-2 0 8 10M-2-8 10 4M6 0l4 4" className="ck-board-hatch" /></pattern></defs>
        {SHADE.map(([x, y, w, h]) => <rect key={x} x={x} y={y} width={w} height={h} fill={`url(#${id}hatch)`} />)}
        <path d="M1270 948v308" className="ck-board-shine" />
        <path d={thick} className="ck-board-thick" /><path d={thin} className="ck-board-thin" />
      </svg>
      <Signals signals={mirrored ? MIRRORED : SIGNALS} width={403} height={363} active={active} style={{ position: 'absolute', left: 504, top: 25 }} />
      <svg viewBox="0 0 1938 1774" fill="none" className="ck-board-parts">
        <defs>
          <linearGradient id={`${id}face`} x1="0" y1="0" x2="0" y2="1"><stop className="ck-board-face-a" /><stop offset="1" className="ck-board-face-b" /></linearGradient>
          <linearGradient id={`${id}shut`} x1="0" y1="0" x2="1" y2="0"><stop className="ck-board-shade" stopOpacity="0" /><stop offset="1" className="ck-board-shade" /></linearGradient>
        </defs>
        <path className="ck-board-node" d={NODES.map(([x, y]) => `M${x - 3} ${y - 4}h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1z`).join('')} />
        <path className="ck-board-node-low" d={NODES.map(([x, y]) => `M${x - 3} ${y + 3.5}h6`).join('')} />
        <g className="ck-board-flat">
          <rect x="1623" y="34" width="50" height="59" rx="3" fill={face} /><path d="M1632 82.500h32" className="ck-board-mark" />
          <rect x="896" y="587" width="32" height="59" rx="4" fill={face} />
          <rect x="903" y="592" width="18" height="46" className="ck-board-well" /><path d="M921 599v34q-6-5-6-17t6-17z" className="ck-board-shade" />
          <path className="ck-board-pin" d={pins([[1158, 1477], [1109, 1504], [1158, 1531], [1176, 1531]])} />
          <rect x="1112" y="1480" width="160" height="49" rx="4" fill={face} />
          <g className="ck-board-mark-fill">{[...STICK].map((v, i) => <rect key={i} x={1122 + (i % 4) * 8} y={1490.5 + (i >> 2) * 8} width="4" height="4" opacity={+v / 9} />)}</g>
          <rect x="1228" y="1486.500" width="36" height="36" rx="9" className="ck-board-well" /><circle cx="1246" cy="1504.500" r="13" fill={face} /><path d={star(1246, 1504.5, 3.5)} className="ck-board-star" strokeWidth="4.500" />
        </g>
        <g className="ck-board-disc"><circle cx="1288" cy="862" r="21" className="ck-board-round" /><path d="M1288 862 1267.500 849v26zM1288 862l20.500-13v26z" className="ck-board-cone" /><circle cx="1288" cy="862" r="21" className="ck-board-rim" /><path d="m1280.500 854.500 15 15" className="ck-board-slot" /></g>
        <g className="ck-board-raised">
          {SCREWS.map(([x, y]) => <circle key={x} cx={x} cy={y - 1} r="18" className="ck-board-ring" />)}
          {SWITCHES.map(([x, y]) => <g key={x}><rect x={x} y={y} width="32" height="37" rx="4" className="ck-board-ring" /><rect x={x + 12} y={y} width="20" height="37" rx="4" fill={`url(#${id}shut)`} opacity="0.500" /></g>)}
          {CHIPS.map(([x, y]) => <path key={x} className="ck-board-pin" d={pins([-18, 0, 18].flatMap((dx) => [[x + dx, y - 19], [x + dx, y + 17]]).concat([[-28, -9], [28, -9], [-28, 7], [28, 7]].map(([dx, dy]) => [x + dx, y + dy])))} />)}
        </g>
        <g className="ck-board-raised is-solid">
          {SCREWS.map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="12.500" fill={face} /><path d={star(x, y - 1, 5)} className="ck-board-star" strokeWidth="6.500" /></g>)}
          {SQUARES.map(([x, y, r]) => <g key={x}><rect x={x - r + 0.5} y={y - r + 0.5} width={r * 2 - 1} height={r * 2 - 1} rx="3.500" fill={face} /><rect x={x - r * 0.45} y={y - r * 0.5} width={r * 0.9} height={r * 0.9} className="ck-board-dent" /></g>)}
          {CHIPS.map(([x, y]) => <g key={x}><rect x={x - 24.5} y={y - 15.5} width="49" height="31" rx="4" fill={face} /><path d={`M${x - 16} ${y - 8}h32m-32 14h32`} className="ck-board-mark" /></g>)}
          {SWITCHES.map(([x, y]) => <g key={x}><rect x={x} y={y + 1} width="16" height="35" rx="3.500" fill={face} /><path d={`M${x + 8} ${y + 12}v13`} className="ck-board-mark" /></g>)}
          <path d="M1236 418.500h8l6.500 6.500v7l-6.500 6.500h-8l-6.500-6.500v-7z" fill={face} strokeLinejoin="round" /><path d="m1240 422.500 6 6-6 6-6-6z" className="ck-board-dent" />
          <rect x="1692" y="485" width="37" height="36" rx="6" fill={face} /><rect x="1697.500" y="490" width="26" height="26" rx="4" className="ck-board-frame" />
          <rect x="1632" y="764.500" width="49" height="49" rx="6" fill={face} />
          <g className="ck-board-mark-fill">{[...GRID].map((v, i) => <rect key={i} x={1638 + (i % 5) * 8} y={772 + Math.floor(i / 5) * 8} width="4" height="4" opacity={+v / 9} />)}</g>
        </g>
      </svg>
    </div>
  )
}

export function Board({ tone = 'light', active = true, top = 20, className = '' }: Props) {
  return <div className={`ck-board is-${tone} ${className}`} style={{ top }} aria-hidden="true"><Half active={active} /><Half mirrored active={active} /></div>
}
