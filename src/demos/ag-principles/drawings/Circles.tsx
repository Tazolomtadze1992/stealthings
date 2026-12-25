import { useId } from 'react'
import { Board, Keys, LINE, SOFT, UNDRAWN, type DrawingProps } from '../Board'

/** Looks are half the beauty: four dotted circles are drawn one by one, then one line finds the flower around them. */
const R = 56, OFF = 42, LOOP = 9.4
const CENTRES = [[160, 78], [202, 120], [160, 162], [118, 120]] // top, right, foot, left
const round = ([x, y]: number[]) => `M${x} ${y - R}A${R} ${R} 0 1 1 ${x} ${y + R}A${R} ${R} 0 1 1 ${x} ${y - R}`
// Where two neighbours cross on the outside, measured from the middle of the board.
const CROSS = OFF / 2 + Math.sqrt(R * R - (OFF * OFF) / 2) / Math.SQRT2
const arc = (x: number, y: number) => `A${R} ${R} 0 0 1 ${160 + x * CROSS} ${120 + y * CROSS}`
const FLOWER = `M160 ${78 - R}${arc(1, -1)}${arc(1, 1)}${arc(-1, 1)}${arc(-1, -1)}A${R} ${R} 0 0 1 160 ${78 - R}`

export function Circles(props: DrawingProps) {
  const id = useId()
  return (
    <Board still={7} {...props}>
      <g>
        <Keys of="opacity" at={[0, 8.4, 9, LOOP]} to={[1, 1, 0, 0]} />
        <g>
          <Keys of="opacity" at={[0, 4, 6, LOOP]} to={[1, 1, 0.5, 0.5]} />
          {CENTRES.map((c, i) => (
            <g key={i}>
              <mask id={`${id}${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="240">
                <path d={round(c)} stroke="#fff" strokeWidth="4" {...UNDRAWN}>
                  <Keys of="stroke-dashoffset" at={[0, i * 0.8, i * 0.8 + 0.8, LOOP]} to={[1, 1, 0, 0]} ease={[LINE, SOFT, LINE]} />
                </path>
              </mask>
              <path d={round(c)} pathLength="176" strokeDasharray="1 1" mask={`url(#${id}${i})`} />
            </g>
          ))}
        </g>
        <path d={FLOWER} {...UNDRAWN}>
          <Keys of="stroke-dashoffset" at={[0, 4, 6, LOOP]} to={[1, 1, 0, 0]} ease={[LINE, SOFT, LINE]} />
        </path>
      </g>
    </Board>
  )
}
