import { Fragment, useId } from 'react'
import { After, Board, DASH, Keys, LINE, POP, SOFT, UNDRAWN, type DrawingProps } from '../Board'

/** Steady progress: six points land on a dotted chart, a line joins them, the area fills. Then the next chart. */
const W = 34.2, LEFT = 40.3, TOP = 34.5, COLS = 7, ROWS = 5, FLOOR = TOP + ROWS * W, EDGE = LEFT + COLS * W
// How high each point is, in rows from the floor. Four charts take turns, seven seconds each.
const CHARTS = [[1, 2, 2, 2, 3, 4], [1, 1, 2, 3, 3, 5], [2, 2, 3, 3, 4, 5], [1, 2, 3, 3, 4, 4]]
const TURN = 7, ALL = TURN * CHARTS.length

const Grid = () => (
  <>
    {Array.from({ length: ROWS + 1 }, (_, i) => <path key={`r${i}`} d={`M${LEFT} ${TOP + i * W}H${EDGE}`} strokeDasharray={DASH} />)}
    {Array.from({ length: COLS + 1 }, (_, i) => <path key={`c${i}`} d={`M${LEFT + i * W} ${TOP}V${FLOOR}`} strokeDasharray={DASH} />)}
  </>
)

export function Growth(props: DrawingProps) {
  const id = useId()
  const charts = CHARTS.map((heights) => {
    const points = heights.map((h, i) => [LEFT + (i + 1) * W, FLOOR - h * W])
    const line = `M${LEFT} ${FLOOR}${points.map((p) => `L${p}`).join('')}L${EDGE} ${points[5][1]}`
    return { points, line, area: `${line}L${EDGE} ${FLOOR}Z` }
  })
  return (
    <Board still={3.8} {...props}>
      <After value={0.3}>
        {/* The grid steps back to light blue while the area is up, except under the line, where it stays white. */}
        <g>
          <Keys of="stroke" at={[0, 2.2, 2.9, 4.6, 5.1, TURN]} to={['#fff', '#fff', '#599bff', '#599bff', '#fff', '#fff']} />
          <Grid />
        </g>
        {charts.map(({ points, line, area }, c) => (
          <Fragment key={c}>
            <clipPath id={`${id}${c}`}><path d={area} /></clipPath>
            <g clipPath={`url(#${id}${c})`} opacity="0">
              <Keys of="opacity" jump begin={c * TURN} at={[0, TURN, ALL]} to={[1, 0, 0]} />
              <Grid />
            </g>
            <path d={area} fill="currentColor" fillOpacity="0.1" opacity="0">
              <Keys of="opacity" begin={c * TURN} at={[0, 2.2, 2.9, 4.6, 5.1, ALL]} to={[0, 0, 1, 1, 0, 0]} />
            </path>
            <path d={line} {...UNDRAWN}>
              <Keys of="stroke-dashoffset" begin={c * TURN} at={[0, 1.2, 2.6, 4.9, 5.9, ALL]} to={[1, 1, 0, 0, 1, 1]} ease={[LINE, SOFT, LINE, SOFT, LINE]} />
            </path>
            {points.map(([x, y], i) => (
              <g key={i} transform={`translate(${x} ${y})`}>
                <circle r="4.28" fill="currentColor" stroke="var(--agp-blue)" strokeWidth="1.71" transform="scale(0)">
                  <Keys of="scale" begin={c * TURN} at={[0, 0.12 * i, 0.12 * i + 0.35, 5.7 - 0.15 * i, 5.95 - 0.15 * i, ALL]} to={[0, 0, 1, 1, 0, 0]}
                    ease={[LINE, POP, LINE, '0.5 0 0.9 0.5', LINE]} />
                </circle>
              </g>
            ))}
          </Fragment>
        ))}
      </After>
    </Board>
  )
}
