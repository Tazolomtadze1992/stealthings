import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import './calculator.css'

/**
 * THE CALCULATOR
 * Pick a plan on top, set three amounts, read the sum on the right. The slider is one soft white block that grows from
 * the left, its thin grip is always 8px from its right end. The grip goes where you press, and turns blue while it has
 * focus. Underneath is a real range input, so arrows, Home and End work.
 * A field with a least amount only complains when you leave it: the message slides out from behind the field in 0.3s,
 * the sums that cannot be trusted go pale and the button fades. Fixing the number takes it all back while you type.
 * On a narrow page the summary is a sheet at the bottom of the screen that opens in 0.4s.
 */
type Row = { label: string; short: string; price: number; per: string; times: number; ask: string; slider?: boolean; start: number; min: number }
const template = (price: number): Row => ({ label: 'Card template fee', short: 'Card templates', price, per: 'mo', times: 12, ask: 'How many templates do you need?', slider: true, start: 1, min: 1 })
const passes = (name: string, price: number, start: number, min: number): Row => ({ label: `Per ${name} pass`, short: `${name[0].toUpperCase()}${name.slice(1)} passes`, price, per: 'yr', times: 1, ask: `How many ${name} passes do you need?`, start, min })
const PLANS: { name: string; rows: Row[] }[] = [
  { name: 'Partners', rows: [template(350), passes('standard', 4.5, 0, 0), passes('secure', 3.5, 2000, 2000)] },
  { name: 'Staff badges', rows: [template(420), passes('standard', 6.5, 0, 0), passes('secure', 5, 1000, 1000)] },
  { name: 'Hotel keys', rows: [template(280), passes('day', 0.4, 0, 0), passes('stay', 0.75, 5000, 5000)] },
  { name: 'Shared homes', rows: [template(310), passes('guest', 1.5, 0, 0), passes('resident', 4, 500, 500)] },
]
const commas = (n: number) => n.toLocaleString('en-US')
const BLOCK = 32, GRIP = 23, END = 9 // px: the smallest block, the grip's middle in it, and how far that is from the right end

function Slider({ id, value, onChange }: { id: string; value: number; onChange: (n: number) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const pointer = useRef<number | null>(null)
  const set = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), size = box.width / e.currentTarget.offsetWidth || 1
    const x = (e.clientX - box.left) / size, room = e.currentTarget.offsetWidth - GRIP - END
    onChange(Math.round(1 + Math.min(1, Math.max(0, (x - GRIP) / room)) * 99))
  }
  const drop = (e: PointerEvent) => { if (e.pointerId === pointer.current) pointer.current = null }
  return (
    <div className="ag-prices-slider" style={{ '--part': (value - 1) / 99, '--least': `${BLOCK}px` } as CSSProperties}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        pointer.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        input.current!.focus({ preventScroll: true })
        set(e)
      }}
      onPointerMove={(e) => e.pointerId === pointer.current && set(e)} onPointerUp={drop} onPointerCancel={drop}>
      <span><i /></span>
      <input ref={input} id={id} type="range" min={1} max={100} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}

function Amount({ id, row, value, onChange }: { id: string; row: Row; value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value))
  const [wrong, setWrong] = useState(false)
  const type = (t: string) => {
    const clean = t.replace(/\D+/g, '').replace(/^0+(?=\d)/, '').slice(0, 7)
    setText(clean)
    onChange(Number(clean))
    if (Number(clean) >= row.min) setWrong(false)
  }
  return (
    <div className="ag-prices-amount">
      <p id={`${id}e`} role="status" data-open={wrong || undefined}>{`Minimum for ${row.short.toLowerCase()} is ${commas(row.min)}`}</p>
      <input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder={String(row.start)} value={text} aria-invalid={wrong} aria-describedby={wrong ? `${id}e` : undefined}
        onChange={(e) => type(e.target.value)} onBlur={() => { if (!text) setText('0'); setWrong(value < row.min) }} />
    </div>
  )
}

function Plan({ rows }: { rows: Row[] }) {
  const id = useId()
  const [counts, setCounts] = useState(rows.map((r) => r.start))
  const [open, setOpen] = useState(false)
  const set = (i: number, n: number) => setCounts((now) => now.map((c, k) => (k === i ? n : c)))
  const sums = rows.map((r, i) => counts[i] * r.price * r.times), bad = rows.map((r, i) => counts[i] < r.min), anyBad = bad.includes(true)
  return (
    <div className="ag-prices-calc-body">
      <div className="ag-prices-calc-rows">
        {rows.map((r, i) => (
          <div key={r.label} className="ag-prices-calc-row">
            <div><span>{r.label}</span><b>${r.per === 'mo' ? r.price : r.price.toFixed(2)}/{r.per}</b></div>
            <div>
              <p><label htmlFor={`${id}${i}`}>{r.ask}</label>{r.slider && <output htmlFor={`${id}${i}`}>{counts[i]}</output>}</p>
              {r.slider ? <Slider id={`${id}${i}`} value={counts[i]} onChange={(n) => set(i, n)} /> : <Amount id={`${id}${i}`} row={r} value={counts[i]} onChange={(n) => set(i, n)} />}
            </div>
          </div>
        ))}
      </div>
      <div className="ag-prices-sum">
        <div>
          <button type="button" className="ag-prices-sum-open" aria-expanded={open} aria-controls={`${id}sum`} onClick={() => setOpen(!open)}>Summary <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 7l3 3 3-3" /></svg></button>
          <div id={`${id}sum`} className="ag-prices-sum-fold" data-open={open || undefined}>
            <ul>{rows.map((r, i) => <li key={r.short}><code>{counts[i]}x</code><span>{r.short}</span><b data-bad={bad[i] || undefined}>${commas(sums[i])}</b></li>)}</ul>
          </div>
          <p className="ag-prices-sum-total"><span>Total amount</span><strong data-bad={anyBad || undefined}>${commas(sums.reduce((a, b) => a + b))}</strong></p>
          <button type="button" className="ag-prices-button-blue" aria-disabled={anyBad}>Get started today <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 5l3 3-3 3" /></svg></button>
        </div>
      </div>
    </div>
  )
}

export function Calculator() {
  const id = useId()
  const [tab, setTab] = useState(1)
  const list = useRef<HTMLDivElement>(null)
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: (tab + 1) % PLANS.length, ArrowLeft: (tab + PLANS.length - 1) % PLANS.length, Home: 0, End: PLANS.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    setTab(to)
    ;(list.current!.children[to] as HTMLElement).focus()
  }
  return (
    <section className="ag-prices-calc">
      <div className="ag-prices-calc-page">
        <h2>Clear pricing that scales<br />with your business</h2>
        <p>Nothing hidden, change it any time.</p>
        <div className="ag-prices-tabs">
          <div ref={list} role="tablist" aria-label="Plan" onKeyDown={onKeyDown}>
            {PLANS.map((p, i) => <button key={p.name} id={`${id}t${i}`} type="button" role="tab" aria-selected={i === tab} aria-controls={`${id}p`} tabIndex={i === tab ? 0 : -1} onClick={() => setTab(i)}><span>{p.name}</span></button>)}
          </div>
        </div>
        <div role="tabpanel" id={`${id}p`} aria-labelledby={`${id}t${tab}`}><Plan key={tab} rows={PLANS[tab].rows} /></div>
      </div>
    </section>
  )
}
