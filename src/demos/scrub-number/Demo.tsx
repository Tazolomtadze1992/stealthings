import { useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './scrub-number.css'

/**
 * SCRUB A NUMBER
 * Three rows with a number. You change a number by dragging anywhere on its row, left for less and right for more.
 *
 * HOW IT WORKS
 * 1. The whole row is the handle. Nothing to aim at: the two-way cursor and the small arrows beside the number say so,
 *    and they only show up under your pointer.
 * 2. One tick on the ruler is one step of the number, 7 pixels. The tick you press on becomes the number you have, so
 *    the ruler stands still and you walk along it. Five ticks further is five more.
 * 3. While you drag, the ticks near you grow in a soft hump and the one you are on is the tallest, thick and white.
 *    Each tick works out its own height from how far away it is, nothing travels.
 * 4. The label and number step up 8 pixels to make room for the ruler.
 * 5. At the end of the range the ruler simply ends, and the white tick waits at the last one.
 * 6. Press and let go without moving: the number is a text field now. Enter keeps what you typed, Escape does not.
 *
 * Keyboard: arrows change the number by one step, with Shift by ten. Home and End go to the limits. Enter, or any
 * digit, starts typing.
 * Timings read from the video: the faint ruler and arrows fade in over about 150ms, the step up takes about 150ms.
 * Reduced motion: the same states, without the travel in between.
 * Differs from the original: font is Inter. The limits of Width (0 to 1000) and Rotation (-180 to 180) are guesses,
 * and so is everything about typing, the video only shows the text cursor and the new number.
 */

const PITCH = 7, FIRST = 11, TICKS = 45
const FIELDS = [
  { label: 'Width', unit: 'px', start: 320, min: 0, max: 1000, step: 1, digits: 0 },
  { label: 'Opacity', unit: '%', start: 80, min: 0, max: 100, step: 1, digits: 0 },
  { label: 'Rotation', unit: '°', start: 12.5, min: -180, max: 180, step: 0.5, digits: 1 },
]
type Field = (typeof FIELDS)[number]
type Handle = { hover: (on: boolean) => void; press: (x: number) => void; move: (x: number) => void; release: () => void; reset: () => void }

function Row({ field, ref }: { field: Field; ref: Ref<Handle> }) {
  const { label, unit, min, max, step, digits } = field
  const row = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState(field.start)
  const [hover, setHover] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [draft, setDraft] = useState<string | null>(null) // text while typing, null when not
  // Which tick stands for which number. Empty until the first drag, then the ruler is just decoration.
  const [anchor, setAnchor] = useState<{ tick: number; value: number } | null>(null)
  const left = useRef(0) // where the row starts on the page, read once per press
  const dropped = useRef(false) // Escape was pressed, do not keep the typing
  const down = useRef<{ x: number; tick: number; value: number; moved: boolean } | null>(null)

  const fit = (v: number) => Number(Math.min(max, Math.max(min, Math.round(v / step) * step)).toFixed(digits))
  const tickAt = (x: number) => Math.round((x - FIRST) / PITCH)

  const press = (x: number) => { down.current = { x, tick: tickAt(x), value, moved: false } }
  const move = (x: number) => {
    const d = down.current
    if (!d) return
    if (!d.moved) {
      if (Math.abs(x - d.x) < 3) return
      d.moved = true
      setAnchor({ tick: d.tick, value: d.value })
      setDragging(true)
    }
    setValue(fit(d.value + (tickAt(x) - d.tick) * step))
  }
  /** Returns true when it was a click, not a drag. */
  const release = () => { const click = !!down.current && !down.current.moved; down.current = null; setDragging(false); return click }
  useImperativeHandle(ref, () => ({ hover: setHover, press, move, release, reset: () => { setValue(field.start); setAnchor(null) } }))

  const save = () => {
    const typed = dropped.current ? NaN : parseFloat((draft ?? '').replace(',', '.'))
    dropped.current = false
    if (Number.isFinite(typed)) { setValue(fit(typed)); setAnchor(null) }
    setDraft(null)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (draft !== null) {
      if (e.key !== 'Enter' && e.key !== 'Escape') return
      e.preventDefault()
      dropped.current = e.key === 'Escape'
      row.current!.focus({ preventScroll: true }) // leaving the field is what saves it
      return
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const by = e.shiftKey ? 10 : 1
    const to = { ArrowRight: value + step * by, ArrowUp: value + step * by, ArrowLeft: value - step * by, ArrowDown: value - step * by, PageUp: value + step * 10, PageDown: value - step * 10, Home: min, End: max }[e.key]
    if (to !== undefined) { e.preventDefault(); setValue(fit(to)); setAnchor((a) => a && { ...a, value: fit(to) }) }
    else if (e.key === 'Enter') { e.preventDefault(); setDraft(value.toFixed(digits)) }
    else if (/^[\d.-]$/.test(e.key)) { e.preventDefault(); setDraft(e.key) }
  }

  const editing = draft !== null
  const here = anchor ? anchor.tick + Math.round((value - anchor.value) / step) : 0
  const ticks = Array.from({ length: TICKS }, (_, k) => {
    const stands = anchor ? anchor.value + (k - anchor.tick) * step : null
    if (stands !== null && (stands < min - 0.001 || stands > max + 0.001)) return { opacity: 0, transform: 'translateY(0px) scale(1, 0.3)' }
    const big = stands === null ? k % 5 === 3 : Math.round(stands / step) % 5 === 0
    let tall = big ? 12 : 7, bright = big ? 0.2 : 0.1, wide = 1
    if (dragging) {
      const near = Math.exp(-((k - here) ** 2) / 8) // 1 here, about 0.6 two ticks away, 0 from six on
      tall += near * 4
      bright = (big ? 0.5 : 0.28) + near * 0.35
      if (k === here) { tall = 17; bright = 1; wide = 2.5 }
    }
    return { opacity: bright, transform: `translateY(${wide > 1 ? 2 : 0}px) scale(${wide}, ${tall / 17})` }
  })

  return (
    <div ref={row} className="scrub-number-row" data-hover={hover && !editing} data-drag={dragging} data-edit={editing} onKeyDown={onKeyDown}
      {...(editing ? { role: 'group' } : { role: 'spinbutton', 'aria-valuenow': value, 'aria-valuemin': min, 'aria-valuemax': max, 'aria-valuetext': `${value.toFixed(digits)}${unit}` })} aria-label={label} tabIndex={editing ? -1 : 0}
      onMouseDown={(e) => { if (editing && !(e.target instanceof HTMLInputElement)) e.preventDefault() }}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)} onPointerLeave={() => setHover(false)}
      onPointerDown={(e) => { if (editing || e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); left.current = e.currentTarget.getBoundingClientRect().left; press(e.clientX - left.current) }}
      onPointerMove={(e) => move(e.clientX - left.current)}
      onPointerUp={() => { if (release()) setDraft(value.toFixed(digits)) }}
      onPointerCancel={release}>
      <div className="scrub-number-ruler" aria-hidden="true">{ticks.map((style, k) => <i key={k} style={{ left: FIRST + k * PITCH, ...style }} />)}</div>
      <div className="scrub-number-line">
        <span className="scrub-number-label">{label}</span>
        <span className="scrub-number-value">
          <svg viewBox="0 0 5 8" aria-hidden="true"><path d="M4 1L1 4l3 3" /></svg>
          {editing
            ? <Typing value={draft} label={label} onChange={setDraft} onBlur={save} />
            : <b>{value.toFixed(digits)}</b>}
          <span>{unit}</span>
          <svg viewBox="0 0 5 8" aria-hidden="true"><path d="M1 1l3 3-3 3" /></svg>
        </span>
      </div>
    </div>
  )
}

function Typing({ value, label, onChange, onBlur }: { value: string; label: string; onChange: (v: string) => void; onBlur: () => void }) {
  const el = useRef<HTMLInputElement>(null)
  // All selected after a click, so the next key replaces it. Started with a digit: the cursor goes after that digit.
  useEffect(() => { const i = el.current!; i.focus({ preventScroll: true }); if (i.value.length > 1) i.select() }, [])
  return <input ref={el} aria-label={label} inputMode="decimal" autoComplete="off" value={value} style={{ width: `${Math.max(1, value.length)}ch` }} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
}

export default function Demo({ autoplay }: DemoProps) {
  const rows = useRef<(Handle | null)[]>([])
  useAutoplay(autoplay, async ({ wait }) => {
    try {
      for (const [i, from, to] of [[0, 200, 108], [2, 120, 170], [1, 110, 270]]) {
        const r = () => rows.current[i]!
        r().hover(true); await wait(600); r().press(from)
        for (let k = 1; k <= 45; k++) { const t = k / 45; r().move(from + (to - from) * t * t * (3 - 2 * t)); await wait(22) }
        await wait(350); r().release(); await wait(450); r().hover(false); await wait(150)
      }
      await wait(500)
    } finally { rows.current.forEach((r) => { r?.release(); r?.hover(false); r?.reset() }) }
  })
  return (
    <div className="scrub-number">
      {FIELDS.map((f, i) => <Row key={f.label} field={f} ref={(h) => { rows.current[i] = h }} />)}
    </div>
  )
}
