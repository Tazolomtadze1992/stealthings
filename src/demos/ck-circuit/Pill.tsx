import { useEffect, useId, useReducer, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { motion, spring, useReducedMotion } from 'motion/react'
import './pill.css'

/**
 * The "copy prompt" pill. Shared by ck-circuit and ck-providers.
 *
 * Rest: a row of four round marks and a dark button, 239px wide. Every 6s (the first time after 3s) the row moves one place:
 * the first mark slides out on the left and a new one comes in on the right.
 * Pointer over it for 100ms: the bar stretches to 294px, the marks fold into one pile, the text that will be copied shows, and
 * the button shrinks to a round one with a copy icon. Pressing copies, the icon turns into a tick for 2s.
 */
// Springs as CSS curves, all critically damped or nearly. "Shut" is quick and firm, "open" has a trace of bounce.
const css = (duration: number, bounce: number) => String(spring(duration, bounce))
const stiff = (stiffness: number, damping: number) => String(spring({ keyframes: [0, 1], stiffness, damping }))
const SHUT = { stiffness: 1406, damping: 78 }, OPEN = { visualDuration: 0.144, bounce: 0.18 }
const CURVE = { shut: stiff(1406, 78), open: css(0.144, 0.18), stretch: stiff(812, 62), back: css(0.176, 0.18), fade: css(0.15, 0), slide: css(0.22, 0.075) }
const FAN = [0, 1, 2, 3].map((i) => css(0.144 + 0.026 * i, 0.18 + 0.025 * i))
const MARKS: { dark?: boolean; tint?: string; art: ReactNode }[] = [
  { tint: 'linear-gradient(#e0876a, #d97757)', art: <path d="M9 2c.6 4.400 2.600 6.400 7 7-4.400.6-6.400 2.600-7 7-.6-4.400-2.600-6.400-7-7 4.400-.6 6.400-2.600 7-7Z" fill="#fff" /> },
  { art: <><rect x="1.500" y="3" width="15" height="12" rx="4" fill="#4a7cff" /><path d="m5.500 7 2 2-2 2M9.500 11h3" stroke="#fff" strokeWidth="1.400" strokeLinecap="round" strokeLinejoin="round" /></> },
  { dark: true, art: <path d="M3 5h7M3 9h12M3 13h5" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" /> },
  { art: <path d="M12.500 3.500 5.500 9l7 5.500" stroke="#4fb8ff" strokeWidth="3.600" strokeLinejoin="round" strokeLinecap="round" /> },
  { dark: true, art: <><rect x="2.500" y="2.500" width="13" height="13" rx="2" stroke="#fff" strokeWidth="1.500" /><path d="M6 6h6l-6 6h6" stroke="#fff" strokeWidth="1.500" strokeLinejoin="round" /></> },
]
const step = (n: number) => n + 1

function Marks({ stacked, active }: { stacked: boolean; active: boolean }) {
  const [turn, next] = useReducer(step, 0), still = useReducedMotion()
  useEffect(() => {
    if (!active || still) return
    let every = 0
    const first = window.setTimeout(() => { next(); every = window.setInterval(next, 6000) }, 3000)
    return () => { clearTimeout(first); clearInterval(every) }
  }, [active, still])
  return (
    <span className="ck-pill-marks" aria-hidden="true">
      {MARKS.map((m, i) => {
        const place = (((i - turn) % MARKS.length) + MARKS.length) % MARKS.length, at = place === MARKS.length - 1 ? -1 : place
        return (
          <span key={i} className="ck-pill-slot" style={{ translate: `calc(${at} * var(--step))`, opacity: at < 0 ? 0 : 1, scale: at < 0 ? '0.8' : '1', zIndex: MARKS.length - at, transition: ['translate', 'opacity', 'scale'].map((p) => `${p} ${CURVE.slide}`).join(', ') }}>
            <span className={`ck-pill-mark${m.dark ? ' is-dark' : ''}`} style={{ backgroundImage: m.tint, transform: stacked ? `translateX(calc(${-at} * var(--step) + ${Math.max(at, 0) * 1.75}px))` : 'translateX(0px)', transition: `transform ${stacked ? CURVE.shut : FAN[at] ?? CURVE.open}` }}>
              <svg viewBox="0 0 18 18" width="18" height="18" fill="none">{m.art}</svg>
            </span>
          </span>
        )
      })}
    </span>
  )
}

export function Pill({ text, active = true, open: forced = false }: { text: string; active?: boolean; open?: boolean }) {
  const [hover, setHover] = useState(false), [focus, setFocus] = useState(false), [down, setDown] = useState(false), [copied, setCopied] = useState(0)
  const timer = useRef(0), done = useRef(0), line = useRef<HTMLSpanElement>(null), id = useId(), still = useReducedMotion()
  const open = hover || focus || forced || copied > 0
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(done.current) }, [])
  useEffect(() => { if (open) line.current?.scrollTo({ left: 0 }) }, [open])
  const over = (on: boolean) => { clearTimeout(timer.current); if (on) timer.current = window.setTimeout(() => setHover(true), 100); else { setHover(false); setDown(false) } }
  const copy = () => {
    navigator.clipboard?.writeText(text).catch(() => {})
    setCopied((n) => n + 1); clearTimeout(done.current); done.current = window.setTimeout(() => setCopied(0), 2000)
  }
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault(); line.current?.scrollBy({ left: line.current.clientWidth * (e.key === 'ArrowLeft' ? -0.5 : 0.5), behavior: still ? 'instant' : 'smooth' })
  }
  const swap = (on: boolean): CSSProperties => ({ opacity: on ? 1 : 0, filter: on ? 'blur(0px)' : 'blur(4px)' })
  const move = open ? CURVE.shut : CURVE.open
  return (
    <div className="ck-pill" style={{ width: open ? 294 : 239.2, transition: `width ${open ? CURVE.stretch : CURVE.back}` }}>
      <button type="button" aria-label="Copy prompt" aria-describedby={id} onClick={copy} onKeyDown={keys}
        onPointerEnter={(e) => e.pointerType === 'mouse' && over(true)} onPointerLeave={() => over(false)} onPointerDown={() => setDown(true)} onPointerUp={() => setDown(false)}
        onFocus={(e) => setFocus(e.target.matches(':focus-visible'))} onBlur={() => setFocus(false)}>
        <span className="ck-pill-text" style={{ opacity: open ? 1 : 0, transition: `opacity ${CURVE.fade} ${open ? '80ms' : '0ms'}` }}><span ref={line}>{text}</span></span>
        <Marks stacked={open} active={active} />
        <motion.span className="ck-pill-go" initial={false} animate={{ width: open ? 30 : 109.8 }} transition={still ? { duration: 0 } : { type: 'spring', ...(open ? SHUT : OPEN) }}
          style={{ scale: down ? 0.94 : 1, transition: `scale ${down ? CURVE.shut : CURVE.open}` }}>
          <span className="ck-pill-label" style={{ ...swap(!open), transform: `translateX(${open ? 12 : 0}px) scaleX(${open ? 0.95 : 1})`, transition: `opacity ${CURVE.fade}, filter ${CURVE.fade}, transform ${move}` }}>Copy prompt</span>
          <span className="ck-pill-icon" style={{ ...swap(open), transform: open ? 'none' : 'translateX(-12px) scale(0.88, 1.04)', transition: `opacity ${CURVE.fade}, filter ${CURVE.fade}, transform ${move}` }}>
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round">
              <g style={{ opacity: copied ? 0 : 1, transition: `opacity ${CURVE.fade}` }}><rect x="5.750" y="5.750" width="7.500" height="7.500" rx="1.750" /><path d="M10.250 3.250a1.500 1.500 0 0 0-1.500-1H4.250a2 2 0 0 0-2 2v4.500a1.500 1.500 0 0 0 1 1.500" /></g>
              <path d="m3.750 8.500 2.750 2.750 5.750-6.250" pathLength="1" strokeDasharray="1" className="ck-pill-tick" style={{ strokeDashoffset: copied ? 0 : 1, opacity: copied ? 1 : 0 }} />
            </svg>
          </span>
        </motion.span>
      </button>
      <span id={id} className="ck-pill-hidden">{text}</span>
      <span className="ck-pill-hidden" aria-live="polite">{copied > 0 && <span key={copied}>Prompt copied</span>}</span>
    </div>
  )
}
