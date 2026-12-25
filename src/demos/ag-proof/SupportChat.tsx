import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useSeen } from './useSeen'
import './support-chat.css'

/**
 * A chat that plays itself, the way a messaging app would show it.
 * The thread hangs from its bottom edge. When a row arrives everything above jumps up to make room, so each row is
 * slid from where it was to where it is now. The row and its bubble move at the same time but separately.
 * The customer's bubbles come in from below left (8px, 0.46s). Replies are sent: up 40px, tilted 5 degrees and at 90%
 * size, straightening in one 0.65s movement, and the whole thread travels on that same curve.
 * Typing dots fade away in 0.16s as the reply takes their place. The name follows late, from under the bubble.
 * The finished thread waits 5.5s, flicks up and out row by row, and starts again.
 */
const AT = [150, 1900, 3000, 3900, 6150] // question, typing, first reply, second reply with the name, answer
const LAST = AT.length - 1
const SEND = { duration: 650, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
const POP = 'cubic-bezier(0.2, 0.8, 0.2, 1)'
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

type Row = { step: number; kind: 'them' | 'typing' | 'us' | 'name'; text?: string[]; tail?: boolean; pill?: boolean }
const ROWS: Row[] = [
  { step: 0, kind: 'them', text: ["We're opening the Lisbon", 'office next week. Any gotchas', 'with Slim readers on Seal?'] },
  { step: 1, kind: 'typing' },
  { step: 2, kind: 'us', text: ["None for the Slim 40K. I'll send", 'the reader config profile and a short', 'install guide for your site team now.'] },
  { step: 3, kind: 'us', text: ['Want me on the go-live call?', 'Happy to sit in.'], tail: true },
  { step: 3, kind: 'name' },
  { step: 4, kind: 'them', text: ['Yes, let’s do it!'], pill: true },
]

export default function SupportChat({ active }: { active: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const rows = useRef<(HTMLDivElement | null)[]>([])
  const before = useRef<(number | null)[]>([]) // how far each row's top was from the bottom of the thread
  const seen = useSeen(root, 0.5)
  const on = active && seen
  const [step, setStep] = useState(LAST) // -1 is an empty thread

  // The clock. Switched off it rests on the finished thread.
  useEffect(() => {
    if (!on || still()) return
    const timers: number[] = []
    let outs: Animation[] = []
    const play = () => {
      outs.forEach((a) => a.cancel())
      setStep(-1)
      AT.forEach((ms, n) => timers.push(window.setTimeout(() => setStep(n), ms)))
      timers.push(window.setTimeout(leave, AT[LAST] + 460 + 5500))
    }
    const leave = () => {
      timers.length = 0
      outs = rows.current.filter((r, i) => r && ROWS[i].kind !== 'typing').map((r, i) => r!.animate(
        [{ offset: 0, transform: 'none', opacity: 1, filter: 'blur(0)' }, { offset: 0.7, opacity: 0 }, { offset: 1, transform: 'translateY(-90px)', opacity: 0, filter: 'blur(6px)' }],
        { delay: i * 45, duration: 420, easing: 'cubic-bezier(0.55, 0, 0.85, 0.3)', fill: 'forwards' }))
      outs[outs.length - 1].finished.then(play, () => {})
    }
    play()
    return () => { timers.forEach(clearTimeout); outs.forEach((a) => a.cancel()); setStep(LAST) }
  }, [on])

  // Every arrival: slide the rows that were there, then bring the new one in.
  useLayoutEffect(() => {
    const thread = root.current!.firstElementChild as HTMLElement
    const place = rows.current.map((r) => (r && r.offsetParent && !r.classList.contains('is-later') && !r.classList.contains('is-gone') ? thread.offsetHeight - r.offsetTop : null))
    const was = before.current
    before.current = place
    if (still() || !on || step < 0) return
    const anims: Animation[] = []
    const sent = ROWS.some((r) => r.step === step && r.kind === 'us')
    rows.current.forEach((r, i) => {
      if (!r || place[i] === null) return
      const bubble = r.firstElementChild as HTMLElement, { kind } = ROWS[i]
      if (ROWS[i].step < step) {
        const by = was[i] === null || was[i] === undefined ? 0 : place[i]! - was[i]!
        const timing = sent ? SEND : Math.abs(by) > 80 ? { duration: 620, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' } : { duration: 270, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)' }
        if (by) anims.push(r.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], timing))
      } else if (kind === 'us') {
        anims.push(bubble.animate([{ transform: 'translateY(40px) rotate(-5deg) scale(0.9)' }, { transform: 'none' }], { ...SEND, fill: 'backwards' }))
        anims.push(bubble.animate([{ opacity: 0, filter: 'blur(3px)' }, { offset: 0.35, opacity: 1, filter: 'blur(0)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 650, easing: 'ease-out', fill: 'backwards' }))
      } else if (kind === 'name') {
        anims.push(r.animate([{ opacity: 0, filter: 'blur(8px)', transform: 'translateY(-3px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 850, delay: 820, easing: POP, fill: 'backwards' }))
      } else {
        const typing = kind === 'typing'
        anims.push(bubble.animate([
          { offset: 0, opacity: 0, filter: 'blur(3px)', transform: `translate(${typing ? 8 : -8}px, 8px)` }, { offset: typing ? 0.81 : 0.85, opacity: 1, filter: 'blur(0)' }, { offset: 1, opacity: 1, filter: 'blur(0)', transform: 'none' },
        ], { duration: typing ? 650 : 460, easing: typing ? 'cubic-bezier(0.25, 0.8, 0.3, 1)' : POP, fill: 'backwards' }))
      }
    })
    return () => anims.forEach((a) => a.cancel())
  }, [step, on])

  return (
    <div ref={root} className={`ag-proof-chat ${on ? '' : 'is-resting'}`} role="img" aria-label="A support chat: a question about readers is answered within seconds">
      <div className="ag-proof-thread" aria-hidden="true">
        {ROWS.map((r, i) => (
          <div key={i} ref={(el) => { rows.current[i] = el }} className={`ag-proof-line is-${r.kind} ${r.tail ? 'is-second' : ''} ${step < r.step ? 'is-later' : ''} ${r.kind === 'typing' && step > 1 ? 'is-gone' : ''}`}>
            {r.kind === 'typing' && <div className="ag-proof-bubble"><i /><i /><i /></div>}
            {r.kind === 'name' && <><span>Ida</span><Face /></>}
            {r.text && <div className={`ag-proof-bubble ${r.pill ? 'is-pill' : ''}`}>{r.kind === 'us' && <Blue tail={r.tail} />}<p>{r.text.map((t) => <span key={t}>{t}</span>)}</p></div>}
          </div>
        ))}
      </div>
    </div>
  )
}

/** The blue shape behind a reply. The second one has a tail that points at the name. */
function Blue({ tail }: { tail?: boolean }) {
  const [w, h] = tail ? [194, 56] : [264, 76]
  const foot = tail ? `H176c-13 0-11 8-16 8s-3-8-16-8H16` : 'H16'
  const shape = `M16 0H${w - 16}a16 16 0 0 1 16 16V${h - 16}a16 16 0 0 1-16 16${foot}a16 16 0 0 1-16-16V16A16 16 0 0 1 16 0Z`
  return (
    <svg className="ag-proof-blue" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs>
        <linearGradient id={`ag-proof-b${h}`} x2="0" y2="1"><stop stopColor="var(--blue-a)" /><stop offset="1" stopColor="var(--blue-b)" /></linearGradient>
        <linearGradient id={`ag-proof-w${h}`} x2="0" y2="1"><stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity=".28" /></linearGradient>
      </defs>
      <path d={shape} fill={`url(#ag-proof-b${h})`} /><path d={shape} fill={`url(#ag-proof-w${h})`} />
    </svg>
  )
}

/** A small drawn face, so no real person is needed. */
const Face = () => (
  <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
    <clipPath id="ag-proof-face"><circle cx="14" cy="14" r="14" /></clipPath>
    <g clipPath="url(#ag-proof-face)"><rect width="28" height="28" fill="#c9b8a8" /><path d="M5 28V13a9 9 0 0 1 18 0v15Z" fill="#3b2a24" /><path d="M6 30c0-6 4-8 8-8s8 2 8 8Z" fill="#e9e6e1" /><path d="M11.5 18h5v5a2.5 2.5 0 0 1-5 0Z" fill="#d79f82" /><ellipse cx="14" cy="14" rx="5" ry="6.2" fill="#e8b698" /><path d="M8.5 14c0-6 3-7.5 5.5-7.5s5.5 1.5 5.5 7.5c-1-3-3-4.5-6-5-1 2.5-3 3.5-5 5Z" fill="#3b2a24" /></g>
  </svg>
)
