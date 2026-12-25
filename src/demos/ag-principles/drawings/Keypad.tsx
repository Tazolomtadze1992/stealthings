import { useId } from 'react'
import { After, Board, Keys, LINE, POP, SOFT, UNDRAWN, type DrawingProps } from '../Board'

/** Always learning: one device keeps its outline and relearns its keys. Slim remote, wide panel, round handset. */
const LOOP = 9.6
// The shape is slim until 2.0, wide from 2.7 to 5.2, round from 5.9 to 8.4, and slim again from 9.1.
const AT = [0, 2, 2.7, 5.2, 5.9, 8.4, 9.1, LOOP]
const EASE = [LINE, SOFT, LINE, SOFT, LINE, SOFT, LINE]
const hold = <T,>(slim: T, wide: T, handset: T) => [slim, slim, wide, wide, handset, handset, slim, slim]

// All three outlines have the same commands in the same order, so the browser can bend one into the next.
const box = (x: number, y: number, r: number, b: number) =>
  `M${x + 10} ${y}C${x + 4.48} ${y} ${x} ${y + 4.48} ${x} ${y + 10}V${b - 10}C${x} ${b - 4.48} ${x + 4.48} ${b} ${x + 10} ${b}C${x + 10} ${b} ${x + 10} ${b} ${x + 10} ${b}` +
  `H${r - 10}C${r - 10} ${b} ${r - 10} ${b} ${r - 10} ${b}C${r - 4.48} ${b} ${r} ${b - 4.48} ${r} ${b - 10}V${y + 10}C${r} ${y + 4.48} ${r - 4.48} ${y} ${r - 10} ${y}Z`
const SLIM = box(131, 37, 189, 203), WIDE = box(110, 41, 210, 199)
const HANDSET = 'M130 35C125 37 116 54 116 102V151C116 167 127.5 188 134 198C137 202.5 142 205 147 205H173C178 205 183 202.5 186 198C192.5 188 204 167 204 151V102C204 54 195 37 190 35Z'

const rows = (xs: number[], ys: number[]) => ys.flatMap((y) => xs.map((x) => [x, y]))
const SETS = [
  { keys: rows([148, 172], [73, 90, 108, 125, 143, 160]), w: 14, h: 8, r: 3 },
  { keys: rows([132, 160, 188], [84, 107, 129, 152]), w: 22, h: 9, r: 3, on: 2.7, off: 5 },
  { keys: rows([142, 160, 178], [66, 84, 102, 120]), w: 13, h: 13, r: 6.5, on: 5.9, off: 8.2 },
]

/** A bar or button that slides and resizes with the body, and is away while the handset is up. */
function Slot({ x, y, w, h, rx, begin }: { x: number[]; y: number[]; w: number[]; h: number[]; rx: number; begin: number }) {
  return (
    <rect x={x[0]} y={y[0]} width={w[0]} height={h[0]} rx={rx} {...UNDRAWN} opacity="0">
      <Keys of="opacity" once jump begin={begin} at={[0, 0.01]} to={[1, 1]} />
      <Keys of="stroke-dashoffset" once begin={begin} at={[0, 0.3]} to={[1, 0]} ease={[SOFT]} />
      <After value={1.6}>
        {Object.entries({ x, y, width: w, height: h }).map(([of, v]) => <Keys key={of} of={of} at={AT} to={hold(v[0], v[1], v[2])} ease={EASE} />)}
        <Keys of="opacity" at={[0, 5.2, 5.6, 8.4, 9.1, LOOP]} to={[1, 1, 0, 0, 1, 1]} />
      </After>
    </rect>
  )
}

export function Keypad(props: DrawingProps) {
  const id = useId()
  const bend = <Keys of="d" begin={1.6} at={AT} to={hold(SLIM, WIDE, HANDSET)} ease={EASE} />
  return (
    <Board still={5.1} {...props}>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="240">
        <path d={SLIM} stroke="#fff" strokeWidth="4" {...UNDRAWN}>
          <Keys of="stroke-dashoffset" once at={[0, 0.9]} to={[1, 0]} ease={[SOFT]} />
          {bend}
        </path>
      </mask>
      <path d={SLIM} pathLength="112" strokeDasharray="0.4 0.6" mask={`url(#${id})`}>{bend}</path>
      <Slot x={[142, 128, 160]} y={[48, 52, 52]} w={[36, 64, 0]} h={[4, 4, 4]} rx={2} begin={0.6} />
      <Slot x={[151, 149, 160]} y={[182, 176.5, 176.5]} w={[18, 22, 0]} h={[6, 7, 7]} rx={1.5} begin={1.1} />
      <path d="M116 142H204" opacity="0"><Keys of="opacity" begin={1.6} at={[0, 5.7, 6, 8.2, 8.4, LOOP]} to={[0, 0, 1, 1, 0, 0]} /></path>
      {SETS.map(({ keys, w, h, r, on, off }, s) => keys.map(([x, y], i) => (
        <g key={`${s}-${i}`} transform={`translate(${x} ${y})`}>
          <g transform="scale(0)">
            {on
              ? <Keys of="scale" begin={1.6} at={[0, on + i * 0.025, on + i * 0.025 + 0.2, off, off + 0.15, LOOP]} to={[0, 0, 1, 1, 0, 0]} ease={[LINE, POP, LINE, '0.5 0 1 1', LINE]} />
              : <>
                  <Keys of="scale" once begin={0.7 + i * 0.03} at={[0, 0.2]} to={[0, 1]} ease={[POP]} />
                  <Keys of="scale" begin={1.6} at={[0, 1.8, 1.95, 9.1 + i * 0.025, 9.3 + i * 0.025, LOOP]} to={[1, 1, 0, 0, 1, 1]} ease={[LINE, '0.5 0 1 1', LINE, POP, LINE]} />
                </>}
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} />
          </g>
        </g>
      )))}
    </Board>
  )
}
