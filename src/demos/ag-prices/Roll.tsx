import { useState, type CSSProperties } from 'react'
import './roll.css'

/**
 * ROLLING NUMBER
 * Every place of the number (ones, tens, hundreds) is a small drum with the digits 0 to 9 on it. A new value only says
 * how far each drum has to turn, CSS does the turning. When the number goes up all drums turn up, when it goes down
 * they turn down, so 190 to 210 rolls through 200 and never backwards. Places that are not needed are there but zero
 * wide, so a longer number opens up smoothly and whatever stands next to it slides along.
 * A change in the middle of a turn carries on from where the drum is. Screen readers never see this: put the plain
 * number next to it.
 */
const PLACES = 8 // digits before the point

type Props = {
  value: number
  /** Dollars with commas, and cents only when there are some. Without it: plain digits. */
  money?: boolean
  /** How long the drums turn, in ms. Fades take half of it. */
  ms?: number
  className?: string
}

export function Roll({ value, money, ms = 900, className = '' }: Props) {
  const cents = Math.round(Math.abs(value) * 100)
  // Where each drum stands, counted on without ever going back to 0. The first two are the cents.
  const [state, setState] = useState(() => ({ cents, turns: digitsOf(cents) }))
  if (state.cents !== cents) {
    const up = cents > state.cents, next = digitsOf(cents), before = digitsOf(state.cents)
    setState({ cents, turns: state.turns.map((t, i) => t + (up ? (next[i] - before[i] + 10) % 10 : -((before[i] - next[i] + 10) % 10))) })
  }
  const whole = String(Math.floor(cents / 100)).length, showCents = !!money && cents % 100 !== 0

  const drum = (i: number, on: boolean) => (
    <span key={`d${i}`} className="ag-prices-roll-slot" data-on={on || undefined}>
      <span className="ag-prices-roll-drum" style={{ '--c': state.turns[i] } as CSSProperties}>
        <i>0</i>{Array.from({ length: 10 }, (_, n) => <b key={n} style={{ '--n': n } as CSSProperties}>{n}</b>)}
      </span>
    </span>
  )
  const sign = (key: string, text: string, on: boolean) => <span key={key} className="ag-prices-roll-slot" data-on={on || undefined}><span>{text}</span></span>

  const slots = []
  for (let p = PLACES - 1; p >= 0; p--) {
    slots.push(drum(p + 2, p < whole))
    if (money && p && p % 3 === 0) slots.push(sign(`c${p}`, ',', p < whole))
  }
  return (
    <span className={`ag-prices-roll ${className}`} style={{ '--ms': `${ms}ms` } as CSSProperties} aria-hidden="true">
      {money && <span>$</span>}{slots}{money && <>{sign('point', '.', showCents)}{drum(1, showCents)}{drum(0, showCents)}</>}
    </span>
  )
}

/** The digits from the last cent up: 12.34 is 4, 3, 2, 1, 0, 0 and so on. */
function digitsOf(cents: number) {
  return Array.from({ length: PLACES + 2 }, (_, i) => Math.floor(cents / 10 ** i) % 10)
}
