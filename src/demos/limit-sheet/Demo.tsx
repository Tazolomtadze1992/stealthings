import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { AutoClose, type Lines } from './AutoClose'
import { ENTRY, away, money, price } from './data'
import { LimitChart } from './LimitChart'
import { SETTLE, stepKey, useGrab } from './grab'
import { Chev, Coin, Gauge, Info, Roll, Sheet, Track } from './parts'
import './limit-sheet.css'

/**
 * LIMIT SHEET
 * An order screen with one risky setting, and two ways to reach it. Hold the pill and drag for a quick change. Tap it
 * for a sheet that shows on a chart what the setting does.
 *
 * HOW IT WORKS
 * 1. The pill and the wide slider are the same thing. The slider is already there, cut down to the size of the pill.
 *    Hold for 0.22s, or start moving, and the cut opens: the pill widens over its neighbour while the keypad fades to
 *    12% behind it. Let go and the cut closes again.
 * 2. The thumb moves by how far your finger moves, not to where the finger is. So taking hold never changes the value.
 *    It runs freely between the stops and settles on the nearest one when you let go.
 * 3. Digits roll one by one: the old one leaves upwards, the new one comes from below, and only where it changed.
 * 4. In the sheet one number drives the whole chart. A higher setting puts the red line closer to the price, so the
 *    chart can zoom in: fewer days, a tighter scale. Drag down and it pulls back until the red line fits again.
 * 5. The sheet edits a copy. Save (it turns from grey to white once something changed) puts it on the pill. Pulling
 *    the sheet down, tapping outside and Escape drop the copy.
 * 6. Auto-Close opens a taller sheet with a green and a red line you drag on the chart. When the green one reaches the
 *    top, the chart flattens instead.
 * 7. Type an amount and the line under it turns into position size and limit price. "Slide to long" then opens the end
 *    screen. All money is made up.
 *
 * TIMINGS read from the original: keypad away and slider open within 0.5s (the two frames there are, so about 0.3s is a
 * guess), sheet up in about 0.6s, a digit crosses in about 0.25s.
 * Keyboard: arrows change the setting on the pill and in the sheet, Enter opens the sheet, digits type the amount.
 * Differs from the original: own coin and own price history, Inter instead of their font, and the dots on the track sit
 * exactly on the stops (theirs are a little closer together). What happens between the frames is guessed.
 */

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '<']
const TICKS = [0, -0.048, -0.03, -0.001, 0.013, 0.011, -0.009]
const HOLD = 220

export default function Demo({ active = true, autoplay }: DemoProps) {
  const still = useReducedMotion()
  const [amount, setAmount] = useState('0')
  const [lever, setLever] = useState(3)
  const [dir, setDir] = useState(1) // which way the digits roll
  const [held, setHeld] = useState(false)
  const [sheet, setSheet] = useState<'limit' | 'close' | null>(null)
  const [lines, setLines] = useState<Lines | null>(null)
  const [done, setDone] = useState(false)
  const [tick, setTick] = useState(0)
  const pos = useMotionValue(3)
  const pill = useRef<HTMLButtonElement>(null), auto = useRef<HTMLButtonElement>(null)
  const press = useRef({ timer: 0, x: 0, on: false, skipClick: false })

  const now = ENTRY + TICKS[tick]
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => setTick((i) => (i + 1) % TICKS.length), 1600)
    return () => clearInterval(t)
  }, [active])
  useEffect(() => () => clearTimeout(press.current.timer), [])

  const change = (to: number) => { if (to !== lever) { setDir(to > lever ? 1 : -1); setLever(to) } }
  const grab = useGrab(pos, change)
  const open = (x: number) => { press.current.on = true; setHeld(true); grab.start(x, pill.current!.offsetWidth) }
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const x = e.clientX, p = press.current
    p.x = x; p.skipClick = false
    p.timer = window.setTimeout(() => open(p.x), HOLD)
  }
  const move = (e: PointerEvent) => {
    const p = press.current
    if (p.on) grab.move(e.clientX)
    else if (p.timer && Math.abs(e.clientX - p.x) > 8) { clearTimeout(p.timer); open(p.x) }
  }
  const up = () => {
    const p = press.current
    clearTimeout(p.timer); p.timer = 0
    if (!p.on) return
    p.on = false; p.skipClick = true
    setHeld(false); grab.end()
  }
  const keys = (e: KeyboardEvent) => {
    const to = stepKey(e, lever)
    if (to) { change(to); animate(pos, to, still ? { duration: 0 } : SETTLE) }
  }
  const type = (k: string) => setAmount((a) => {
    if (k === '<') return a.length > 1 ? a.slice(0, -1) : '0'
    const next = k === '.' ? (a.includes('.') ? a : a + '.') : a === '0' ? k : a + k
    return /^\d{0,4}(\.\d{0,2})?$/.test(next) && +next <= 9999 ? next : a
  })
  const close = () => setSheet(null)
  const last = useRef(sheet)
  useEffect(() => { // the screen can take the focus back only after it is switched on again
    if (!sheet && last.current) (last.current === 'limit' ? pill : auto).current?.focus({ preventScroll: true })
    last.current = sheet
  }, [sheet])

  useAutoplay(autoplay, async ({ wait }) => {
    setSheet(null); setHeld(false); pos.set(3); setLever(3)
    await wait(700); setHeld(true); await wait(550)
    animate(pos, 8, { duration: 1.3, ease: [0.45, 0, 0.3, 1], onUpdate: (v) => setLever(Math.round(v)) })
    await wait(1700); setHeld(false); await wait(900)
    setSheet('limit'); await wait(3400); setSheet(null); await wait(700)
  })

  const n = +amount || 0, size = (n || 10) * lever
  return (
    <div className="limit-sheet">
      <div className="limit-sheet-phone" onKeyDown={(e) => { if (!sheet && !done && /^[\d.]$/.test(e.key)) type(e.key); if (!sheet && e.key === 'Backspace') type('<'); if (sheet && e.key === 'Escape') close() }}>
        <div className="limit-sheet-screen" data-held={held || undefined} inert={!!sheet || done}>
          <div className="limit-sheet-status" aria-hidden="true"><b>09:39</b>
            <svg viewBox="0 0 17 11"><path d="M0 7h3v4H0zM4.500 5h3v6h-3zM9 2.500h3V11H9zM13.500 0h3v11h-3z" /></svg>
            <svg viewBox="0 0 25 12"><path d="M3 0h16a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3ZM23 4v4q1.500-.4 1.500-2T23 4Z" /></svg>
          </div>
          <header>
            <span className="limit-sheet-round"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2 2 8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg></span>
            <div><b>Long <Coin /> LUMO</b><span>Price {price(now)}</span></div>
            <span className="limit-sheet-market">Market <Chev turn={90} /></span>
          </header>
          <p className="limit-sheet-amount" data-empty={!n || undefined}>$<Roll text={amount} left /></p>
          {n ? (
            <p className="limit-sheet-line" key="size">Position Size <b>$<Roll text={(n * lever * 0.9904).toFixed(2)} dir={dir} /></b> · Liquidation at <b>$<Roll text={(now * (1 - away(lever))).toFixed(3)} dir={dir} /></b> <Chev /></p>
          ) : (
            <p className="limit-sheet-line" key="trade">Trade <b>$<Roll text={String(lever * 10)} dir={dir} /></b> with <b>$10</b> <Chev /></p>
          )}
          <p className="limit-sheet-balance"><b>Perps Balance</b> · $757.80 <Chev turn={90} /></p>
          <p className="limit-sheet-title" aria-hidden="true"><b><Roll text={String(lever)} dir={dir} />x</b> Leverage <Chev /></p>
          <button ref={pill} type="button" className="limit-sheet-pill" aria-haspopup="dialog" aria-label={`${lever}x leverage. Opens details, arrow keys change it`}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()} onKeyDown={keys}
            onClick={() => { if (press.current.skipClick) press.current.skipClick = false; else setSheet('limit') }}>
            <Track pos={pos} held={held} />
            <span className="limit-sheet-pill-label"><Gauge /> <Roll text={String(lever)} dir={dir} />x Leverage</span>
          </button>
          <button ref={auto} type="button" className="limit-sheet-auto" aria-haspopup="dialog" onClick={() => setSheet('close')}>
            {lines && (lines.tp ?? lines.sl) !== null ? <span className="limit-sheet-set">{lines.tp !== null && <span data-up>TP <b>{price(lines.tp)}</b></span>}{lines.sl !== null && <span data-down>SL <b>{price(lines.sl)}</b></span>}</span> : <>Auto-Close <i>+</i></>}
          </button>
          <div className="limit-sheet-keys">
            {KEYS.map((k) => <button key={k} type="button" aria-label={k === '<' ? 'Delete' : k} onClick={() => type(k)}>{k === '<' ? <Chev turn={180} /> : k}</button>)}
          </div>
          <SlideToLong ready={n > 0} onDone={() => setDone(true)} />
          <p className="limit-sheet-fee"><Info /> 0.0897% fee · View Disclosures</p>
        </div>

        <AnimatePresence>
          {sheet === 'limit' && <LimitSheet key="limit" lever={lever} now={now} demo={!!autoplay} onClose={close} onSave={(v) => { change(v); pos.set(v); close() }} />}
          {sheet === 'close' && <AutoClose key="close" saved={lines} size={size / ENTRY} now={now} onClose={close} onSave={(l) => { setLines(l); close() }} />}
          {done && (
            <motion.div key="done" className="limit-sheet-done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} role="status">
              <p>Opening {lever}x Long</p><strong>{money(n)}</strong><span><Coin /> LUMO</span>
              <button type="button" autoFocus onClick={() => { setDone(false); setAmount('0') }}>Close</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function LimitSheet({ lever, now, demo, onClose, onSave }: { lever: number; now: number; demo: boolean; onClose: () => void; onSave: (v: number) => void }) {
  const still = useReducedMotion()
  const [value, setValue] = useState(lever)
  const [dir, setDir] = useState(1)
  const [held, setHeld] = useState(false)
  const pos = useMotionValue(lever)
  const set = (to: number) => { if (to !== value) { setDir(to > value ? 1 : -1); setValue(to) } }
  const grab = useGrab(pos, set)
  const end = () => { if (held) { setHeld(false); grab.end() } }
  const start = useRef(lever)
  useEffect(() => { // only the gallery tile: drag it once by itself
    if (!demo) return
    const a = animate(pos, [start.current, 2, 6], { delay: 0.9, duration: 2.3, ease: 'easeInOut', onUpdate: (v) => setValue(Math.round(v)) })
    return () => a.stop()
  }, [demo, pos])
  return (
    <Sheet name="Leverage" className="limit-sheet-card-low" onClose={onClose}>
      <h3>Leverage <Info /></h3>
      <p className="limit-sheet-sub">You can only lose what you put in</p>
      <div className="limit-sheet-stats">
        <div data-up><p><b>+<Roll text={(value * 5).toFixed(1)} dir={dir} />%</b> on a 5% move</p><span>Potential profit</span></div>
        <div data-down><p><b><Roll text={(away(value) * 100).toFixed(1)} dir={-dir} />%</b> away</p><span>Liquidation distance <Info /></span></div>
      </div>
      <LimitChart pos={pos} now={now} />
      <p className="limit-sheet-now"><Gauge /> <b><Roll text={String(value)} dir={dir} />x</b> Leverage</p>
      <div className="limit-sheet-slider" role="slider" tabIndex={0} aria-label="Leverage" aria-valuemin={1} aria-valuemax={10} aria-valuenow={value} aria-valuetext={`${value}x, limit ${(away(value) * 100).toFixed(1)}% away`}
        onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setHeld(true); grab.start(e.clientX, e.currentTarget.offsetWidth) }}
        onPointerMove={(e) => { if (held) grab.move(e.clientX) }} onPointerUp={end} onPointerCancel={end}
        onKeyDown={(e) => { const to = stepKey(e, value); if (to) { set(to); animate(pos, to, still ? { duration: 0 } : SETTLE) } }}>
        <Track pos={pos} held={held} />
      </div>
      <button type="button" className="limit-sheet-save" data-ready={value !== lever || undefined} onClick={() => onSave(value)}>Save</button>
    </Sheet>
  )
}

/** Drag the bar to its end, or press Enter on it. */
function SlideToLong({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const x = useMotionValue(0), box = useRef<HTMLDivElement>(null)
  return (
    <div ref={box} className="limit-sheet-slide" data-ready={ready || undefined}>
      <motion.button type="button" disabled={!ready} style={{ x }} drag={ready ? 'x' : false} dragConstraints={box} dragElastic={0} dragMomentum={false}
        onDragEnd={() => { if (x.get() > (box.current!.offsetWidth - 244) * 0.8) onDone(); animate(x, 0, SETTLE) }} onClick={(e) => { if (e.detail === 0) onDone() }}>Slide to long <Chev /><Chev /></motion.button>
    </div>
  )
}
