import { useId } from 'react'
import { Board, DASH, DROP, Keys, LINE, SOFT, UNDRAWN, type DrawingProps } from '../Board'

/** Leave the old way: eight dotted lines close ranks, and one solid line starts among them and climbs out. */
const X = 13.8, W = 292.41, GAP = 20.52, FIRST = 48.18
const CLOSE = 6.84 // how much nearer each line moves to its neighbour
const LOOP = [0, 0.5, 1.3, 4.1, 6.9, 7.7, 8.2]
const EASE = [LINE, SOFT, LINE, LINE, DROP, LINE]

export function Lines(props: DrawingProps) {
  const id = useId()
  return (
    <Board still={4.6} {...props}>
      {Array.from({ length: 8 }, (_, i) => {
        const y = FIRST + i * GAP, shift = `0 ${(3.5 - i) * CLOSE}`
        return (
          <g key={i}>
            <Keys of="move" begin={1.06} at={LOOP} to={['0 0', '0 0', shift, shift, shift, '0 0', '0 0']} ease={EASE} />
            <mask id={`${id}${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="240">
              <rect x={X} y={y - 1.71} width="0" height="3.42" fill="#fff" stroke="none">
                <Keys of="width" once begin={i * 0.08} at={[0, 0.5]} to={[0, W]} ease={[SOFT]} />
              </rect>
            </mask>
            <path d={`M${X} ${y}h${W}`} strokeDasharray={DASH} mask={`url(#${id}${i})`} />
          </g>
        )
      })}
      <path d={`M${X} 126.84H84.76C218.14 126.84 183.09 54.17 ${X + W} 54.17`} {...UNDRAWN}>
        <Keys of="stroke-dashoffset" begin={1.06} at={[0, 1.5, 2.9, 4.1, 5.3, 6.7, 8.2]} to={[1, 1, 0, 0, 0, 1, 1]} ease={EASE} />
      </path>
    </Board>
  )
}
