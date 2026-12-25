import { useId } from 'react'
import { Board, DASH, Keys, LINE, type DrawingProps } from '../Board'

/** Write it down: the search field stays, the pages roll through it one step at a time. */
const PAGES = ['Door template', 'Guest pass', 'Tenant profile', 'Event log', 'Webhook', 'Landing page', 'Order item', 'Pass balances']
// The eight places a page can be in, from the field downwards and round to just above it.
const PLACES = [[0, 1], [44.46, 0.5], [70.11, 0.5], [95.76, 0], [-121.41, 0], [-95.76, 0.5], [-70.11, 0.5], [-44.46, 0.5]]
const HOLD = 1.5, STEP = 0.5, N = PAGES.length
const AT = [...Array.from({ length: N }, (_, i) => [i * (HOLD + STEP), i * (HOLD + STEP) + HOLD]).flat(), N * (HOLD + STEP)]
const EASE = Array.from({ length: N }, () => [LINE, '0.5 0 0.1 1']).flat()

export function Search(props: DrawingProps) {
  const id = useId()
  return (
    <Board still={0.5} {...props}>
      <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="240" gradientUnits="userSpaceOnUse">
        <stop offset="0.04" stopColor="#000" /><stop offset="0.5" stopColor="#fff" /><stop offset="0.96" stopColor="#000" />
      </linearGradient>
      <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="240"><rect width="320" height="240" fill={`url(#${id}f)`} stroke="none" /></mask>
      <rect x="37.31" y="96.49" width="245.39" height="47.03" rx="23.51" strokeDasharray={DASH} />
      <circle cx="62.1" cy="118.72" r="7.7" />
      <path d="m67.66 124.28 5.56 5.55" />
      <g mask={`url(#${id}m)`} className="ag-principles__display" fontSize="13.68" letterSpacing="-0.137" fill="currentColor" stroke="none">
        {PAGES.map((page, p) => {
          // After s steps, page p has moved s places up the list. Each place is held, then left: two keys per step.
          const path = [...Array.from({ length: N }, (_, s) => PLACES[(p - s + N) % N]).flatMap((x) => [x, x]), PLACES[p]]
          return (
            <text key={page} x="89.89" y="120" dominantBaseline="central">
              {page}
              <Keys of="move" at={AT} to={path.map(([y]) => `0 ${y}`)} ease={EASE} />
              <Keys of="opacity" at={AT} to={path.map(([, o]) => o)} ease={EASE} />
            </text>
          )
        })}
      </g>
    </Board>
  )
}
