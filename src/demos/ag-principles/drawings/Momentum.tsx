import { Fragment } from 'react'
import { Board, Keys, LINE, POP, UNDRAWN, type DrawingProps } from '../Board'

/** Ride the momentum: thirteen dotted lines meet in one point, one of them fires, and the dot shoots away. */
const LANES = [1, 0, 6, -6, 4, 3, -5, -4, -2, -1, -3, 2, 5] // the order they fire in, counted up and down from the middle one
const TURN = 3.8, ALL = TURN * LANES.length, DASH = '1.71 2.56'
const lane = (n: number) => {
  const y = 120 - Math.sign(n) * (n ? 15.37 + (Math.abs(n) - 1) * 13.66 : 0)
  return `M8 ${y}C107.06 ${y} 70.76 120 146.34 120`
}

export function Momentum(props: DrawingProps) {
  return (
    <Board still={0} {...props}>
      <g>
        <Keys of="opacity" at={[0, 0.3, 2.4, 2.8, TURN]} to={[1, 0.3, 0.3, 1, 1]} />
        {LANES.map((n) => <path key={n} d={lane(n)} strokeDasharray={DASH} />)}
      </g>
      <path d="M173.66 120H312" strokeDasharray={DASH} />
      {LANES.map((n, i) => (
        <Fragment key={n}>
          <path d={lane(n)} strokeDasharray={DASH} opacity="0"><Keys of="opacity" jump begin={i * TURN} at={[0, 2.4, ALL]} to={[1, 0, 0]} /></path>
          <path d={`${lane(n)}H156.58`} {...UNDRAWN} opacity="0">
            <Keys of="stroke-dashoffset" begin={i * TURN} at={[0, 0.2, 1.1, 1.9, 2.3, ALL]} to={[1, 1, 0, 0, -1, -1]} ease={[LINE, '0.5 0 0.9 0.6', LINE, '0.5 0 1 1', LINE]} />
            <Keys of="opacity" jump begin={i * TURN} at={[0, 2.4, ALL]} to={[1, 0, 0]} />
          </path>
        </Fragment>
      ))}
      <path d="M156.58 120H309.42" {...UNDRAWN}>
        <Keys of="stroke-dashoffset" at={[0, 1.1, 1.9, 1.905, 2.3, 2.6, TURN]} to={[1, 1, 0.0448, 0, 0, -1, -1]} ease={[LINE, '0.2 0.6 0.4 1', LINE, LINE, '0 0 0.5 1', LINE]} />
      </path>
      {/* The dot goes flat as it flies, like something too fast to see, and grows back in the middle from just below. */}
      <ellipse cx="160" cy="120" rx="3.42" ry="3.42" fill="currentColor" stroke="none">
        <Keys of="move" at={[0, 1.1, 1.9, 3.1, 3.5, TURN]} to={['0 0', '0 0', '146 0', '0 8', '0 0', '0 0']} ease={[LINE, '0.2 0.6 0.4 1', LINE, POP, LINE]} />
        <Keys of="ry" at={[0, 1.5, 1.9, 3, TURN]} to={[3.42, 3.42, 0.5, 3.42, 3.42]} ease={[LINE, '0.5 0 0.75 0.4', LINE, LINE]} />
        <Keys of="opacity" at={[0, 1.9, 1.905, 3.1, 3.5, TURN]} to={[1, 1, 0, 0, 1, 1]} ease={[LINE, LINE, LINE, POP, LINE]} />
      </ellipse>
    </Board>
  )
}
