import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Roll } from './Roll'
import './estimate.css'

/**
 * THE ESTIMATE TABLE
 * One number at the top, and every price that depends on it rolls to its new total. Minus and plus go to the next
 * hundred, the arrow keys do the same, or you type. Rows are the amounts, columns the plans. The total of a plan is its
 * yearly fee plus its rate times your number. Below 1280px each plan gets its own block with its own number.
 */
const PLANS = [
  { name: 'Staff badges', line: 'Straight from your staff list', fee: 480, rate: 9 },
  { name: 'Shared homes', line: 'One card for every door you use', fee: 360, rate: 7.5 },
  { name: 'Hotel keys', line: 'Keys from arrival to checkout', fee: 1200, rate: 0.75 },
]
const STEP = 100, MAX = 1_000_000
const dollars = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
const nextStep = (now: number, way: number) => Math.min(MAX, Math.max(0, way > 0 ? Math.floor(now / STEP) * STEP + STEP : Math.ceil(now / STEP) * STEP - STEP))

/** The field with minus and plus. A field cannot hold rolling digits, so a rolling copy covers it while it changes. */
function Stepper({ id, value, small, onChange }: { id: string; value: number; small?: boolean; onChange: (n: number) => void }) {
  const [typing, setTyping] = useState<string | null>(null)
  const [rolling, setRolling] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  // The table's own demo changes the number from outside, so rolling is decided by what changed, not by who changed it.
  const [seen, setSeen] = useState(value)
  if (seen !== value) { setSeen(value); setRolling(typing === null) }
  useEffect(() => {
    if (!rolling) return
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setRolling(false), 470)
  }, [rolling, value])

  const step = (way: number) => { setTyping(null); onChange(nextStep(value, way)) }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    step(e.key === 'ArrowUp' ? 1 : -1)
  }
  const button = (way: number) => (
    <button type="button" tabIndex={-1} aria-hidden="true" onPointerDown={(e) => e.preventDefault()} onClick={() => step(way)}>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={way > 0 ? 'M6 10h8M10 6v8' : 'M6 10h8'} /></svg>
    </button>
  )
  return (
    <span className="ag-prices-stepper" data-small={small || undefined} data-rolling={rolling || undefined}>
      {button(-1)}
      <span>
        <input id={id} type="text" inputMode="numeric" autoComplete="off" aria-label="Number of cards" value={typing ?? value}
          onChange={(e) => { const digits = e.target.value.replace(/\D/g, '').slice(0, 7); setTyping(digits); onChange(Math.min(MAX, Number(digits))) }}
          onBlur={() => setTyping(null)} onKeyDown={onKeyDown} />
        <Roll value={value} ms={450} />
      </span>
      {button(1)}
    </span>
  )
}

const Price = ({ value, big }: { value: number; big?: boolean }) => <><span className="ag-prices-hear" aria-live={big ? 'polite' : undefined}>{dollars(value)}</span><Roll value={value} money /></>

function Block({ plan, id, from }: { plan: (typeof PLANS)[number]; id: string; from: number }) {
  const [count, setCount] = useState(from)
  // Each block has its own number, but a new number in the table goes to all of them.
  const [seen, setSeen] = useState(from)
  if (seen !== from) { setSeen(from); setCount(from) }
  return (
    <div role="group" aria-labelledby={`${id}name`} className="ag-prices-block">
      <div className="ag-prices-block-head">
        <div><h3 id={`${id}name`}>{plan.name}</h3><p>{plan.line}</p></div>
        <div><span className="ag-prices-total"><Price value={plan.fee + plan.rate * count} big /><small>per year</small></span><button type="button" className="ag-prices-button">Get started</button></div>
      </div>
      <div className="ag-prices-block-row"><b>Yearly fee</b><span>{dollars(plan.fee)} per year</span></div>
      <div className="ag-prices-block-row">
        <label htmlFor={id}>Per card</label>
        <Stepper small id={id} value={count} onChange={setCount} />
        <span><Price value={plan.rate * count} /> per year</span>
      </div>
    </div>
  )
}

export function Estimate({ count, onCount }: { count: number; onCount: (n: number) => void }) {
  const id = useId()
  return (
    <section className="ag-prices-estimate" aria-label="Prices">
      <div className="ag-prices-table" role="table" aria-label="Estimate your yearly cost">
        <div role="row" className="ag-prices-row ag-prices-row-head">
          <div role="columnheader" className="ag-prices-ask">
            <b>Estimate your yearly cost</b><span>Set how many cards you need</span>
            <div><Stepper id={id} value={count} onChange={onCount} /></div>
            <p>Still need help? <button type="button">Contact us</button></p>
          </div>
          {PLANS.map((p) => (
            <div role="columnheader" key={p.name} className="ag-prices-plan">
              <b>{p.name}</b><span>{p.line}</span>
              <span className="ag-prices-total"><Price value={p.fee + p.rate * count} big /><small>per year</small></span>
              <button type="button" className="ag-prices-button">Get started</button>
            </div>
          ))}
        </div>
        <div role="row" className="ag-prices-row"><b role="rowheader">Yearly fee</b>{PLANS.map((p) => <span role="cell" key={p.name}>{dollars(p.fee)} per year</span>)}</div>
        <div role="row" className="ag-prices-row"><label role="rowheader" htmlFor={id}>Per card</label>{PLANS.map((p) => <span role="cell" key={p.name}><Price value={p.rate * count} /> per year</span>)}</div>
      </div>
      <div className="ag-prices-blocks">{PLANS.map((p, i) => <Block key={p.name} plan={p} id={`${id}${i}`} from={count} />)}</div>
    </section>
  )
}
