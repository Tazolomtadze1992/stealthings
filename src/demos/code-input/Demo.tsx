import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './code-input.css'

/**
 * ONE-TIME CODE
 * Six boxes, one focus ring. Typing, checking, wrong and right all happen on those same six boxes.
 *
 * HOW IT WORKS
 * 1. The boxes are only drawings. One invisible text field lies over all six and does the real work, so typing, paste,
 *    backspace and the "code from messages" suggestion on phones come for free.
 * 2. There is one ring, not six. It belongs to the row, and it slides to the next empty box in 150ms. If you type
 *    faster than that, it simply heads for the newer box from where it is.
 * 3. Wrong: the border turns red box by box, 15ms apart, and the ring turns red where it stands. The digits stay
 *    readable, so you can fix the last one with backspace.
 * 4. Right: the check takes a moment. First the ring goes, then the digits dim while the line below counts the wait.
 *    Then green runs through the boxes, 28ms apart, and the digits come back to full strength.
 * 5. The answer bottom right is decoded: random signs settle into letters from left to right. It always takes 650ms,
 *    so a long answer types faster than a short one.
 *
 * The code that works is 482917. Any other six digits are rejected.
 * Timings read from the video: ring about 150ms, rejected after about 80ms, accepted after about 700ms, green for
 * about 2.4s, then empty again. The grey loading shapes at the start stay for about half a second.
 * Reduced motion: the ring jumps, colours swap at once, the answer is written straight away.
 * Differs from the original: my own mark, address and font (Inter). The wrong answer stays until you type. Clicking
 * always puts you at the next empty box, the original does not show what a click does. Exact greys are guesses.
 */

const CODE = '482917', N = CODE.length
const SAY = { wrong: 'rejected', right: 'User authenticated' }
const SIGNS = '-_=+*/\\<>[]{}();:%#&'
const DECODE = 650, REJECT = 80, ACCEPT = 700, STAY = 2400

type Status = 'idle' | 'pending' | 'wrong' | 'right'

/** Signs turn into the real words from left to right. */
function Decoded({ text, run }: { text: string; run: boolean }) {
  const el = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const out = el.current!
    if (!run) { out.textContent = text; return }
    const t0 = performance.now()
    let raf = 0, last = -1
    const frame = (t: number) => {
      const p = Math.max(0, t - t0) / DECODE, beat = Math.floor((t - t0) / 45)
      if (beat !== last) { // new signs about 22 times a second, not on every frame
        last = beat
        const done = Math.min(text.length, Math.floor(p * (text.length + 1)))
        out.textContent = text.slice(0, done) + Array.from(text.slice(done), () => SIGNS[Math.floor(Math.random() * SIGNS.length)]).join('')
      }
      if (p < 1) raf = requestAnimationFrame(frame)
      else out.textContent = text
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [text, run])
  return <span ref={el} aria-hidden="true" />
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const still = !!useReducedMotion()
  const input = useRef<HTMLInputElement>(null)
  const [{ value, status }, set] = useState<{ value: string; status: Status }>({ value: '', status: 'idle' })
  const [ms, setMs] = useState(0)
  const [loaded, setLoaded] = useState(!active || autoplay || still)

  const change = (raw: string) => set((now) => {
    if (now.status === 'pending' || now.status === 'right') return now
    let next = raw.replace(/\D/g, '')
    if (now.value.length === N && next.length > N && next.startsWith(now.value)) next = next.slice(N) // typing on after a wrong code starts a new one
    next = next.slice(0, N)
    if (next === now.value) return now
    return { value: next, status: next.length === N ? 'pending' : 'idle' }
  })
  const clear = () => set({ value: '', status: 'idle' })

  useEffect(() => {
    if (loaded || !active) return
    const t = setTimeout(() => setLoaded(true), 500)
    return () => clearTimeout(t)
  }, [loaded, active])

  // The check. A real one would ask a server here.
  useEffect(() => {
    if (status !== 'pending' || !active) return
    const t0 = performance.now(), good = value === CODE
    let raf = 0
    const frame = (t: number) => {
      const past = Math.max(0, Math.round(t - t0))
      setMs(past)
      if (past < (good ? ACCEPT : REJECT)) raf = requestAnimationFrame(frame)
      else { setMs(0); set((s) => ({ ...s, status: good ? 'right' : 'wrong' })) }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [status, value, active])

  useEffect(() => {
    if (status !== 'right' || !active) return
    const t = setTimeout(clear, STAY)
    return () => clearTimeout(t)
  }, [status, active])

  useAutoplay(autoplay, async ({ wait }) => {
    clear()
    await wait(500)
    for (let i = 1; i < N; i++) { change(CODE.slice(0, i)); await wait(190) }
    change(CODE.slice(0, 5) + '6'); await wait(1900)
    change(CODE.slice(0, 5)); await wait(450)
    change(CODE); await wait(ACCEPT + STAY + 500)
  })

  const box = Math.min(value.length, N - 1)
  const slow = status === 'right' || (status === 'pending' && ms > 150)
  const busy = status === 'wrong' || (!slow && value.length > 0)

  return (
    <div className="code-input" data-status={status} data-dim={(status === 'pending' && ms > 220) || undefined} data-loading={!loaded || undefined}>
      <div className="code-input-frame">
        <div className="code-input-top"><i aria-hidden="true" />OTP input</div>
        <div className="code-input-main">
          <span className="code-input-logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6c2 3 5.9 5.3 6.8 9.2.4 1.8-.3 3.2-1.5 3.2-.6 0-1-.5-1.1-1.2-.3-2-2-3.3-4.2-3.3s-3.9 1.3-4.2 3.3c-.1.7-.5 1.2-1.1 1.2-1.2 0-1.9-1.4-1.5-3.2C6.1 7.9 10 5.6 12 2.6Z" /><path d="M8.8 13.2h1.5v5.3H8.8zM11.25 12.2h1.5v9.2h-1.5zM13.7 13.2h1.5v5.3h-1.5z" /></svg>
          </span>
          <h2>Check your email</h2>
          <p className="code-input-sub">Enter the code we sent to <b>account@example.com</b></p>
          <div className="code-input-row">
            {Array.from({ length: N }, (_, i) => (
              <span key={i} className="code-input-box" style={{ '--i': i } as CSSProperties} aria-hidden="true">{value[i] && <span>{value[i]}</span>}</span>
            ))}
            <span className="code-input-ring" style={{ '--i': box } as CSSProperties} aria-hidden="true" />
            <input ref={input} value={value} onChange={(e) => change(e.target.value)} inputMode="numeric" autoComplete="one-time-code" aria-label="Six digit code"
              aria-invalid={status === 'wrong'} onSelect={(e) => { const el = e.currentTarget, n = el.value.length; if (el.selectionEnd !== n || el.selectionStart !== n) el.setSelectionRange(n, n) }} />
          </div>
          <p className="code-input-again">Didn’t receive a code? <button type="button" onClick={() => { clear(); input.current?.focus() }}>Resend</button></p>
          <button type="button" className="code-input-other">Sign in another way</button>
        </div>
        <div className="code-input-foot">
          <span className={busy ? 'is-lit' : ''} aria-hidden="true">{slow ? 'ring · hidden' : `ring · box ${box + 1}${value ? ' · glide 150ms' : ''}`}</span>
          <span className="code-input-answer">
            {status === 'pending' && ms > 40 ? `pending ${ms}ms` : status === 'wrong' || status === 'right' ? <Decoded key={status + value} text={SAY[status]} run={active && !still} /> : '-'}
          </span>
        </div>
        <div className="code-input-skeleton" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
      </div>
      <span className="code-input-live" role="status">{status === 'wrong' || status === 'right' ? SAY[status] : ''}</span>
    </div>
  )
}
