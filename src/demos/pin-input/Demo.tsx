/**
 * PIN input, after Lorenzo Dossi (designengineer.lorenzodossi.com/pin). Rebuilt from his shipped code.
 *
 * Six slots. Type six digits and it submits by itself: the slots flip to grey while it "authenticates",
 * then the row swings away and "Authenticated" or "Authentication failed" takes its place for 2 seconds.
 *
 * HOW IT WORKS
 * 1. There is ONE real <input>, invisible, stretched over the slots. It owns focus, typing and paste, and
 *    always holds the full value. The slots are decoration (aria-hidden) that mirror value and cursor.
 * 2. React only sets three attributes on the root: data-status (idle / loading / success / fail),
 *    data-alert and, per slot, data-active. Every animation is CSS reacting to those (see pin-input.css).
 * 3. Each slot is a prism with two faces: white in front, and a grey one pre-turned 90° to the top or
 *    bottom. Both turn around a line half a slot (30px) behind the front. Loading turns the slot 90°, odd
 *    slots one way and even slots the other, 1s with cubic-bezier(.73,0,0,1). Because the grey face repeats
 *    the digit, the code stays readable while it flips.
 * 4. Result: the row moves 35px left, turns 20° around Y and fades in 0.4s. "Authenticated" comes 35px from
 *    the right over 1s while a gradient wipes through its letters. Failure just fades in and shakes (0.25s).
 * 5. "Authenticating…" is parked behind the slots at 95% and rises one line + 20px above them (1.5s).
 * 6. A wrong key (anything that is not a digit) and a bad paste set data-alert for 250ms: the row shakes
 *    and the focus ring turns red. Going back to idle switches the slot transition off, so the slots are
 *    simply white again when the row fades back in.
 *
 * Keys: digits overwrite the slot under the cursor; ←/→ move; Backspace deletes here or the one before;
 * Escape clears the slot, then everything, then blurs; Enter submits; paste needs exactly six digits.
 * Reduced motion: his CSS puts every transition behind `prefers-reduced-motion: no-preference`, so states
 * simply swap.
 *
 * Differs from his: no sound. No Slots / Dash position / Border radius dials (his gallery menu), so always
 * six slots without a dash. Takes focus on load only on devices with a hover pointer, so phones do not get
 * a keyboard in the face. The theme switch is his, moved into the demo.
 */
import { useCallback, useEffect, useId, useImperativeHandle, useRef, useState, type ClipboardEvent, type KeyboardEvent, type Ref } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { ThemeSwitch, type Theme } from '../elastic-slider/ThemeSwitch'
import './pin-input.css'

const LENGTH = 6
type Status = 'idle' | 'loading' | 'success' | 'fail'
type PinHandle = { press: (key: string) => void }
type PinProps = {
  /** Resolves to true (authenticated) or false (failed). */
  check: (pin: string) => Promise<boolean>
  focusOnMount?: boolean
  /** Draw the cursor even without real focus (scripted tile demo). */
  showCursor?: boolean
  ref?: Ref<PinHandle>
}

function PinInput({ check, focusOnMount, showCursor, ref }: PinProps) {
  const [value, setValue] = useState('')
  const [cursor, setCursor] = useState(0)
  const [status, setStatus] = useState<Status>('idle')
  const [focused, setFocused] = useState(false)
  const [alert, setAlert] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const alertTimer = useRef(0)
  const resetTimer = useRef(0)
  const alive = useRef(true)
  const hintId = useId()

  useEffect(() => {
    alive.current = true
    if (focusOnMount) input.current?.focus({ preventScroll: true })
    return () => { alive.current = false; clearTimeout(alertTimer.current); clearTimeout(resetTimer.current) }
  }, [focusOnMount])

  const complain = () => {
    clearTimeout(alertTimer.current)
    setAlert(true)
    alertTimer.current = window.setTimeout(() => setAlert(false), 250)
  }
  const clear = () => { setValue(''); setCursor(0); setStatus('idle') }

  const submit = async (pin: string) => {
    if (status !== 'idle') return
    if (pin.length !== LENGTH || !/^\d+$/.test(pin)) return complain()
    setStatus('loading')
    let ok: boolean
    try { ok = await check(pin) } catch { if (alive.current) clear(); return }
    if (!alive.current) return
    setStatus(ok ? 'success' : 'fail')
    resetTimer.current = window.setTimeout(clear, 2000)
  }

  /** Returns true when the key was handled (so the caller can preventDefault). */
  const press = (key: string) => {
    if (status !== 'idle') return false
    if (/^\d$/.test(key)) {
      const next = value.slice(0, cursor) + key + value.slice(cursor + 1)
      setValue(next)
      setCursor(Math.min(cursor + 1, LENGTH - 1))
      if (next.length === LENGTH) submit(next)
      return true
    }
    if (key.length === 1) { complain(); return true }
    const here = value[cursor]
    switch (key) {
      case 'ArrowLeft': setCursor(Math.max(0, cursor - 1)); return true
      case 'ArrowRight': setCursor(Math.min(value.length, LENGTH - 1, cursor + 1)); return true
      case 'Backspace':
        if (here) setValue(value.slice(0, cursor) + value.slice(cursor + 1))
        else if (cursor > 0) { setValue(value.slice(0, cursor - 1) + value.slice(cursor)); setCursor(cursor - 1) }
        return true
      case 'Escape':
        if (here && here !== ' ') setValue(value.slice(0, cursor) + ' ' + value.slice(cursor + 1))
        else if (value.trim()) { setValue(''); setCursor(0) }
        else input.current?.blur()
        return true
      case 'Enter': submit(value); return true
    }
    return false
  }
  useImperativeHandle(ref, () => ({ press }))

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (press(e.key)) e.preventDefault()
  }
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    if (status !== 'idle') return
    const digits = e.clipboardData.getData('text').replace(/\D+/g, '')
    if (digits.length !== LENGTH) return complain()
    setValue(digits)
    setCursor(LENGTH - 1)
    submit(digits)
  }

  return (
    <div className="pin-input" data-status={status} data-alert={alert}>
      <span className="pin-input-loading" aria-hidden="true"><Spinner /><span>Authenticating…</span></span>

      <div className="pin-input-body">
        <div className="pin-input-field">
          <div className="pin-input-slots" aria-hidden="true">
            {Array.from({ length: LENGTH }, (_, i) => {
              const char = value[i]
              return (
                <div key={i} className="pin-input-slot" data-active={status === 'idle' && (focused || !!showCursor) && cursor === i} data-parity={i % 2 === 0 ? 'odd' : 'even'}>
                  <div className="pin-input-face"><span className="pin-input-char" data-empty={!char || char === ' '}>{char}</span></div>
                  <div className="pin-input-face"><span className="pin-input-char">{char}</span></div>
                </div>
              )
            })}
          </div>
          {/* Each keystroke lands here: the value is written to this input, the handlers above decide what it becomes. */}
          <input
            ref={input}
            className="pin-input-native"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            data-1p-ignore
            data-lpignore="true"
            maxLength={LENGTH}
            value={value}
            onChange={(e) => {
              // Phone keyboards do not always send usable keydown events: take what they typed as digits.
              if (status !== 'idle') return
              const digits = e.target.value.replace(/\D+/g, '').slice(0, LENGTH)
              if (digits === value.replace(/\D+/g, '')) return
              setValue(digits); setCursor(Math.min(digits.length, LENGTH - 1))
              if (digits.length === LENGTH) submit(digits)
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            aria-label={`Enter the ${LENGTH} digits PIN code`}
            aria-invalid={alert}
            aria-describedby={hintId}
            aria-busy={status === 'loading'}
          />
        </div>
        <span className="pin-input-success" aria-hidden="true">
          <svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="var(--pin-blue)" /><path fill="#fff" d="M11.53,6.53l.53-.53-1.061-1.061-.53.53-3.97,3.97-.97-.97-.53-.53-1.061,1.061.53.53,1.5,1.5c.293.293.768.293,1.061,0l4.5-4.5Z" /></svg>
          <span>Authenticated</span>
        </span>
        <span className="pin-input-fail" aria-hidden="true">
          <svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="var(--pin-red)" /><rect fill="#fff" x="4.7" y="7.25" width="6.6" height="1.5" rx="0.75" /></svg>
          <span>Authentication failed</span>
        </span>
      </div>

      <div role="alert" aria-live="assertive" className="pin-input-sr" id={hintId}>{alert && 'Only digits are allowed'}</div>
      <div aria-live="polite" className="pin-input-sr">{status === 'loading' && 'Authenticating…'}{status === 'success' && 'Authenticated'}{status === 'fail' && 'Authentication failed'}</div>
    </div>
  )
}

/** Ten spokes, each fading 1 → 0 over 0.8s, started 80ms apart (SMIL, like his). */
const SPOKES = ['M7.99805 0V4', 'M12.7969 1.52734L10.3978 4.76341', 'M15.7637 5.52734L11.8819 6.76341', 'M15.7637 10.4727L11.8819 9.23659', 'M12.7969 14.4727L10.3978 11.2366', 'M7.99805 16V12', 'M3.20117 14.4727L5.60023 11.2366', 'M0.236328 10.4727L4.11808 9.23659', 'M0.236328 5.52734L4.11808 6.76341', 'M3.20117 1.52734L5.60023 4.76341']
function Spinner() {
  return (
    <svg viewBox="0 0 16 16" fill="none">
      <g stroke="var(--pin-spinner)" strokeWidth={1.5}>
        {SPOKES.map((d, i) => (
          <path key={i} d={d} opacity={0}>
            <animate attributeName="opacity" values="1;0" dur="0.8s" repeatCount="indefinite" begin={`${i * 0.08}s`} calcMode="spline" keySplines="0.2 0 0.8 1" keyTimes="0; 1" />
          </path>
        ))}
      </g>
    </svg>
  )
}

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))

export default function PinInputDemo({ active = true, autoplay }: DemoProps) {
  const [theme, setTheme] = useState<Theme>('light')
  const pin = useRef<PinHandle>(null)
  const scripted = useRef(false)
  const scriptedResult = useRef(false)
  const [canFocus] = useState(() => active && !autoplay && matchMedia('(hover: hover)').matches)

  // His stand-in for a server: 0.5 to 2s, then success 6 times out of 10.
  const check = useCallback(async () => {
    if (scripted.current) { await sleep(900); return (scriptedResult.current = !scriptedResult.current) }
    await sleep(500 + 1500 * Math.random())
    return Math.random() < 0.6
  }, [])

  useAutoplay(autoplay, async ({ wait }) => {
    scripted.current = true
    try {
      await wait(300)
      for (const digit of '402918') { pin.current?.press(digit); await wait(110) }
      await wait(900 + 2000 + 500)
    } finally {
      scripted.current = false
    }
  })

  return (
    <div className="pin-input-stage" data-theme={theme}>
      <div className="pin-input-stage-switch"><ThemeSwitch onTheme={setTheme} /></div>
      <div className="pin-input-sheet">
        <PinInput ref={pin} check={check} focusOnMount={canFocus} showCursor={autoplay} />
      </div>
    </div>
  )
}
