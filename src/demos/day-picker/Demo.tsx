import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { FlipNumber } from './FlipNumber'
import './day-picker.css'

/**
 * DAY OF THE MONTH
 * A payment sheet in two steps: how much, then on which day. You pick the day by flipping a small paper calendar
 * with a slider, so a long drag also feels long.
 *
 * HOW IT WORKS
 * 1. The calendar is a real pile of pages on one hinge (FlipNumber.tsx). Each page you pass falls by itself and takes
 *    about 300ms, but a drag passes a new one every 60ms. That is why four or five are in the air together, and why
 *    the number is always a little behind your finger.
 * 2. Change direction and the falling pages turn around where they are. Jump far and they follow each other quicker,
 *    so even the whole month is over in well under a second.
 * 3. The end of the slider is not 29 or 31 but "Last Day", one word on each half of the page. It is true in every month.
 * 4. The slider is the browser's own range field, made invisible. The drawn button sits under it, follows your finger
 *    exactly, and slides onto the nearest day when you let go.
 * 5. Both steps live in one sheet. The sheet slides down to its new height in about 250ms while the two contents fade
 *    through each other. Contents hang from the top edge, the Continue button stands on the bottom and never moves.
 *
 * Works: number pad, One-Off / Monthly, slider, keys (arrows, Page Up and Down for a week, Home, End), back, Continue.
 * Reduced motion: the number changes at once, the sheet swaps without sliding.
 * Differs from the original: you see the whole first sheet, the video cuts it off above the amount. Its title is
 * hardly readable there, "Add Money" is my reading. The slider ends are 1 to 28 and then Last Day, worked out from
 * where the button stands. The cross on the first sheet puts everything back to the start.
 */

const LAST = 28 // pages 0 to 27 are the days 1 to 28, page 28 is the last day
const PAGES = [
  ...Array.from({ length: LAST }, (_, i) => <span key={i} className="day-picker-number">{i + 1}</span>),
  <span key="last" className="day-picker-last"><b>Last</b><i /><i /><b>Day</b></span>,
]
const ending = (n: number) => (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th')
const say = (page: number) => (page === LAST ? 'On the last day' : `On the ${page + 1}${ending(page + 1)}`)
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '<']
const Arrow = () => <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.6 2 3.8 6l3.8 4" /></svg>

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const still = !!useReducedMotion()
  const go = useRef<HTMLButtonElement>(null)
  const held = useRef(false)
  const [step, setStep] = useState(0)
  const [monthly, setMonthly] = useState(true)
  const [amount, setAmount] = useState('100')
  const [page, setPage] = useState(0)
  const [finger, setFinger] = useState<number | null>(null) // where the button is while you hold it, 0 to 1

  const press = (k: string) => setAmount((a) => {
    if (k === '<') return a.slice(0, -1)
    if (k === '.' ? a.includes('.') : a.length > 6 || /\.\d\d$/.test(a)) return a
    return (a === '0' && k !== '.' ? '' : a || (k === '.' ? '0' : '')) + k
  })
  const follow = (e: PointerEvent<HTMLInputElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), half = (16 * r.width) / e.currentTarget.offsetWidth
    const p = Math.min(1, Math.max(0, (e.clientX - r.left - half) / (r.width - 2 * half)))
    held.current = true
    setFinger(p)
    setPage(Math.round(p * LAST))
  }
  const letGo = () => { held.current = false; setFinger(null) }
  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: page + 1, ArrowUp: page + 1, ArrowLeft: page - 1, ArrowDown: page - 1, PageUp: page + 7, PageDown: page - 7, Home: 0, End: LAST }[e.key]
    if (to === undefined) return
    e.preventDefault()
    setPage(Math.min(LAST, Math.max(0, to)))
  }

  useAutoplay(autoplay, async ({ wait }) => {
    const slide = async (from: number, to: number) => { for (let i = from; i !== to; i += Math.sign(to - from)) { setPage(i + Math.sign(to - from)); await wait(60) } }
    setPage(0); setStep(1)
    await wait(900); await slide(0, 19); await wait(700); await slide(19, LAST); await wait(1100); await slide(LAST, 0); await wait(900)
    setStep(0); await wait(1300)
  })

  return (
    <div className="day-picker">
      <div className="day-picker-phone">
        <div className="day-picker-screen">
          <span className="day-picker-behind" aria-hidden="true" />
          <div className="day-picker-sheet" data-step={step}>
            <div className="day-picker-paper">
              <section className="day-picker-step" inert={step !== 0} aria-label="Amount">
                <header><h2>Add Money</h2><button type="button" className="day-picker-round is-right" aria-label="Start over" onClick={() => { setAmount('100'); setMonthly(true); setPage(0) }}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2.5 2.5 7 7m0-7-7 7" /></svg></button></header>
                <output className="day-picker-amount" style={{ fontSize: amount.length > 5 ? 46 : undefined }}>${amount || '0'}</output>
                <div className="day-picker-switch" role="group" aria-label="How often" data-right={monthly || undefined}>
                  <button type="button" aria-pressed={!monthly} onClick={() => setMonthly(false)}>One-Off</button>
                  <button type="button" aria-pressed={monthly} onClick={() => setMonthly(true)}>Monthly<svg viewBox="0 0 8 12" aria-hidden="true"><path d="M1.5 4.3 4 1.8l2.5 2.5M1.5 7.7 4 10.2l2.5-2.5" /></svg></button>
                </div>
                <div className="day-picker-keys">
                  {KEYS.map((k) => <button key={k} type="button" aria-label={k === '<' ? 'Delete' : k === '.' ? 'Point' : k} onClick={() => press(k)}>{k === '<' ? <Arrow /> : k}</button>)}
                </div>
              </section>

              <section className="day-picker-step" inert={step !== 1} aria-label="Day of month">
                <header><button type="button" className="day-picker-round" aria-label="Back" onClick={() => { setStep(0); go.current?.focus({ preventScroll: true }) }}><Arrow /></button><h2>Day of Month</h2></header>
                <div className="day-picker-tile">
                  <div className="day-picker-red" aria-hidden="true">ON THE</div>
                  <FlipNumber pages={PAGES} page={page} active={active} still={still} />
                </div>
                <div className="day-picker-slider" data-held={finger !== null || undefined} style={{ '--p': finger ?? page / LAST } as CSSProperties}>
                  <i className="day-picker-fill" /><i className="day-picker-thumb" />
                  <input type="range" min={0} max={LAST} step={1} value={page} aria-label="Day of month" aria-valuetext={say(page)} onChange={(e) => { if (!held.current) setPage(+e.target.value) }} onKeyDown={onKeyDown}
                    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); follow(e) }} onPointerMove={(e) => { if (held.current) follow(e) }} onPointerUp={letGo} onPointerCancel={letGo} onLostPointerCapture={letGo} />
                </div>
                <div className="day-picker-ends" aria-hidden="true"><span>First Day</span><span>Last Day</span></div>
              </section>
            </div>
            <button ref={go} type="button" className="day-picker-go" onClick={() => setStep((s) => 1 - s)}>Continue</button>
          </div>
        </div>
      </div>
    </div>
  )
}
