import { useState, type CSSProperties } from 'react'
import './price.css'

/**
 * ROLLING PRICE
 * Every place (ones, tens, hundreds) is a drum with the digits 0 to 9. A new value only says how far each drum turns,
 * CSS does the turning. All places below the highest changed one turn too, at least once around, as if the number was
 * counting. Up turns up, down turns down.
 */
const digits = (n: number) => String(n).split('').reverse().map(Number)

export function Price({ value }: { value: number }) {
  // Where each drum stands, counted on without ever going back to 0.
  const [state, setState] = useState(() => ({ value, turns: digits(value) }))
  if (state.value !== value) {
    const a = digits(state.value), b = digits(value), up = value > state.value, top = b.reduce((m, d, i) => (d !== a[i] ? i : m), 0)
    setState({ value, turns: state.turns.map((t, i) => { const step = up ? (b[i] - a[i] + 10) % 10 : (a[i] - b[i] + 10) % 10, full = step || (i < top ? 10 : 0); return up ? t + full : t - full }) })
  }
  return (
    <>
      <span className="ck-plans-roll" aria-hidden="true">
        <span>$</span>
        {state.turns.map((c, i) => (
          <span key={i} className="ck-plans-drum" style={{ '--c': c } as CSSProperties}>
            <i>0</i>{Array.from({ length: 10 }, (_, n) => <b key={n} style={{ '--n': n } as CSSProperties}>{n}</b>)}
          </span>
        )).reverse()}
      </span>
      <span className="ck-plans-hear">${value}</span>
    </>
  )
}
