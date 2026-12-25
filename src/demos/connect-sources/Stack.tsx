import { memo, useId, type ReactNode } from 'react'

export type Status = 'off' | 'busy' | 'on'

// Flat drawings are laid down with one matrix: a square becomes a 2:1 diamond around (x, y).
const floor = (x: number, y: number) => `matrix(1 .5 -1 .5 ${x} ${y})`
const CX = 259, HALF = 26, EDGE = HALF * 2
const leftWall = (y: number) => `matrix(1 .5 0 1 ${CX - EDGE} ${y})`, rightWall = (y: number) => `matrix(1 -.5 0 1 ${CX} ${y + HALF})`

/** The front rim of a plate: from the left corner, round the front, to the right corner, `h` deep. */
const rim = (y: number, h: number) => `M${CX - EDGE + 4} ${y}L${CX - 7} ${y + HALF - 3.5}Q${CX} ${y + HALF} ${CX + 7} ${y + HALF - 3.5}L${CX + EDGE - 4} ${y}V${y + h}L${CX + 7} ${y + h + HALF - 3.5}Q${CX} ${y + h + HALF} ${CX - 7} ${y + h + HALF - 3.5}L${CX - EDGE + 4} ${y + h}Z`
const Plate = ({ y, className, children }: { y: number; className?: string; children?: ReactNode }) => (
  <g transform={floor(CX, y)}><rect className={className} x={-HALF} y={-HALF} width={EDGE} height={EDGE} rx={7} />{children}</g>
)

// Four corners of the picture: tile, the line into the stack, its two colours, and the mark on the tile.
const LINKS = [
  { x: 89, y: 45, d: 'M106 43 154 18 208 46', ends: [106, 208], colors: ['#35c5a4', '#6aa9f4'], mark: <><circle r={7} /><path d="M-7 0H7M0-7V7M-5-5C-2-2-2 2-5 5M5-5C2-2 2 2 5 5" /></> },
  { x: 402, y: 51, d: 'M385 51 366 41 312 68', ends: [385, 312], colors: ['#ef3d5f', '#f7a3b5'], mark: <path d="M-3-6-8 0-3 6M3-6 8 0 3 6M1.5-7-1.5 7" /> },
  { x: 115, y: 118, d: 'M131 118 145 125 209 92', ends: [131, 209], colors: ['#46cf9a', '#7bb2f2'], mark: <><circle r={7} /><circle r={3} /><path d="M-5-5-2-2M5-5 2-2M-5 5-2 2M5 5 2 2" /></> },
  { x: 431, y: 120, d: 'M414 124 377 142 311 109', ends: [414, 311], colors: ['#e2457c', '#f39ab8'], mark: <><rect x={-6} y={-7} width={12} height={14} rx={2} /><path d="M-3-3H3M-3 0H3M-3 3H1" /></> },
]

/** The drawing at the top. It only knows the four statuses; every change is a CSS transition. */
export const Stack = memo(function Stack({ status }: { status: Status[] }) {
  const id = useId()
  const awake = status.some((s) => s !== 'off'), busy = status.includes('busy'), on = status.filter((s) => s === 'on').length
  const ticks = Array.from({ length: 9 }, (_, i) => i)
  return (
    <svg className="connect-sources-art" viewBox="0 0 519 170" data-awake={awake} data-busy={busy} style={{ '--on': on } as React.CSSProperties} aria-hidden>
      <defs>
        <linearGradient id={`${id}floor`}><stop offset="0" stopColor="#e3dcfb" /><stop offset="0.5" stopColor="#e6ddfb" /><stop offset="1" stopColor="#d8ebfb" /></linearGradient>
        {LINKS.map((l, i) => <linearGradient key={i} id={`${id}link${i}`} gradientUnits="userSpaceOnUse" x1={l.ends[0]} x2={l.ends[1]} y1={0} y2={0}><stop offset="0" stopColor={l.colors[0]} /><stop offset="1" stopColor={l.colors[1]} /></linearGradient>)}
      </defs>

      {LINKS.map((l, i) => (
        <g key={i} className="connect-sources-link" data-status={status[i]}>
          <path d={l.d} className="connect-sources-trace" />
          <path d={l.d} pathLength={100} className="connect-sources-wire" stroke={`url(#${id}link${i})`} />
          <path d={l.d} pathLength={100} className="connect-sources-packets" />
          <g transform={floor(l.x, l.y)}>
            <rect x={-12} y={-12} width={24} height={24} rx={5} transform="translate(2.5 2.5)" className="connect-sources-under" />
            <rect x={-12} y={-12} width={24} height={24} rx={5} className="connect-sources-top" />
            <g className="connect-sources-mark">{l.mark}</g>
          </g>
        </g>
      ))}

      <g className="connect-sources-layer" style={{ '--n': 0 } as React.CSSProperties}>
        <path d={rim(120, 13)} className="connect-sources-face" />
        <Plate y={120} className="connect-sources-face" />
        <g className="connect-sources-tint" fill={`url(#${id}floor)`}><path d={rim(120, 13)} opacity={0.55} /><Plate y={120} /></g>
        <g className="connect-sources-fine">
          <path transform={leftWall(120)} d={ticks.map((i) => `M${7 + i * 2.6 + (i > 4 ? 12 : 0)} 4v${i % 3 ? 5 : 7}`).join('')} />
          <path transform={rightWall(120)} d={ticks.map((i) => `M${9 + i * 2.6 + (i > 3 ? 9 : 0)} 4v${i % 2 ? 5 : 7}`).join('')} />
        </g>
        <path d={rim(120, 13)} className="connect-sources-line" /><Plate y={120} className="connect-sources-line" />
      </g>

      <g className="connect-sources-layer" style={{ '--n': 1 } as React.CSSProperties}>
        <path d={rim(97, 4)} className="connect-sources-face" /><Plate y={97} className="connect-sources-face" />
        <g className="connect-sources-fine connect-sources-dots" transform={floor(CX, 97)}><path d={Array.from({ length: 49 }, (_, i) => `M${-18 + (i % 7) * 6} ${-18 + Math.floor(i / 7) * 6}h.01`).join('')} /></g>
        <path d={rim(97, 4)} className="connect-sources-line" /><Plate y={97} className="connect-sources-line" />
      </g>

      <g className="connect-sources-layer" style={{ '--n': 2 } as React.CSSProperties}>
        <path d={rim(45, 28)} className="connect-sources-face" />
        <g className="connect-sources-fine">
          <g transform={leftWall(45)}>
            <path d="M6 6h9M6 22h14M19 6h5v8h6M36 5v7M40 5v7M44 5v7M32 22h14M6 11v6M12 14h5" /><circle cx={27} cy={20} r={3.4} /><circle cx={27} cy={20} r={1} /><circle cx={38} cy={17} r={2} /><rect x={8} y={12.5} width={3} height={3} />
          </g>
          <g transform={rightWall(45)}>
            <path d="M8 6v7M12 6v7M16 6v7M6 22h13M24 14h5V6h6M32 22h13M40 6h6M46 11v6M35 14h5" /><circle cx={25} cy={20} r={3.4} /><circle cx={25} cy={20} r={1} /><circle cx={14} cy={17.5} r={2} /><rect x={41} y={12.5} width={3} height={3} />
          </g>
          <path d={`M${CX - 8} ${45 + 26}v14l8 4 8-4V71`} /><circle cx={CX} cy={80} r={3} />
        </g>
        <path d={rim(45, 28)} className="connect-sources-line" />
        <Plate y={45} className="connect-sources-face" />
        <g transform={floor(CX, 45)}>
          <rect x={-14} y={-14} width={28} height={28} rx={4} className="connect-sources-line" />
          <g className="connect-sources-fine"><path className="connect-sources-code" d="M-9-8H2M5-8H9M-9-3H-4M-1-3H9M-9 2H5M-9 7H-2M1 7H7" /><path d="M-14-20H14M-14 20H14M-20-14V14M20-14V14" strokeDasharray="1.5 3" /></g>
        </g>
        <Plate y={45} className="connect-sources-line" />
      </g>
      <path className="connect-sources-edge" d={`M${CX - EDGE + 4} 48v24`} />
    </svg>
  )
})
