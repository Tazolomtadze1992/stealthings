import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { Board, Dust } from './Board'
import { Form } from './Form'
import { Tool } from './marks'
import { METHODS } from './methods'
import './ck-methods.css'

/**
 * NINE WAYS IN
 * A list of words on the left, one sign-in form on the right. Pick a word and the form becomes that way to sign in.
 *
 * HOW IT WORKS
 * 1. The white box behind the form never leaves. The old form fades out and the new one fades in, both in 0.3s and
 *    both centred on the same point, while the box changes height in 0.2s. So it grows and shrinks around its middle.
 * 2. A thin ring runs once around the picked word. It takes exactly as long as that way is shown, then the next word
 *    is picked. Pick a word yourself and the ring starts from there.
 * 3. A small cursor plays the form: about 1s rest, 1 to 1.5s typing, then it presses and waits for the ring. It
 *    glides in 0.6s and shrinks to 0.85 to press. For "Social SSO" and "Web3 Wallet" one wide button splits into two and then three (0.5s, no bounce).
 * 4. Click into the form and the show stops, you can type. Nothing is sent anywhere.
 * 5. On a narrow screen the form comes under the text, drawn at 400px and scaled to 300px.
 *
 * Sizes, colours and timings are the ones the site uses.
 * Differs from the original: on the live page the typing and the moving on by itself are switched off: the ring runs once and
 * the form only changes when you click. The show is in its code. I play its first three steps, the later screens are not built. My marks, names and words, and my own faint drawing behind.
 */
const EASE = [0.33, 1, 0.68, 1] as const
const rise = (delay: number) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay, ease: EASE } })

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [at, setAt] = useState({ method: 0, phase: 0, turn: 0 })
  const [mine, setMine] = useState(false) // someone is using the form
  const calm = useReducedMotion() ?? false
  const m = METHODS[at.method], playing = active && !mine && !calm
  const list = useRef<HTMLUListElement>(null)
  const pick = (method: number) => { setMine(false); setAt((a) => ({ method, phase: 0, turn: a.turn + 1 })) }

  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => setAt((a) => (a.phase < 2 ? { ...a, phase: a.phase + 1 } : { method: (a.method + 1) % METHODS.length, phase: 0, turn: a.turn + 1 })), m.ms[at.phase])
    return () => clearTimeout(t)
  }, [playing, at, m])

  // The box is as tall as the form in front.
  const [height, setHeight] = useState(486)
  const measure = useCallback((el: HTMLFormElement | null) => { if (el) setHeight(el.offsetHeight) }, [])
  const cursor = m.cursor[at.phase]

  return (
    <section className="ck-methods" data-tile={autoplay || undefined}>
      <Board />
      <div className="ck-methods-page">
        <div className="ck-methods-words">
          <motion.h2 {...rise(0)}>Sign in, made easy</motion.h2>
          <motion.p {...rise(0.05)}><code>&lt;SignIn/&gt;</code> brings every way to sign in together, from passwords and social accounts to the harder ones: second steps, passkeys, and company SSO.</motion.p>
          <motion.div {...rise(0.1)}><Prompt active={active && !calm} /></motion.div>
          <motion.div {...rise(0.15)}><a href="#docs" className="ck-methods-docs" onClick={(e) => e.preventDefault()}>Or view docs <svg viewBox="0 0 6 8" aria-hidden="true"><path d="M1 1.200v5.600c0 .4.400.6.700.4l3.600-2.800a.5.5 0 0 0 0-.8L1.700.8C1.400.6 1 .8 1 1.200Z" /></svg></a></motion.div>
          <motion.h3 id="ck-methods-label" {...rise(0.15)}>Sign in with:</motion.h3>
          <ul ref={list} role="radiogroup" aria-labelledby="ck-methods-label" onKeyDown={(e) => {
            const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
            if (!step) return
            e.preventDefault()
            const next = (at.method + step + METHODS.length) % METHODS.length
            pick(next); list.current?.querySelectorAll('button')[next].focus()
          }}>
            {METHODS.map((x, i) => (
              <motion.li key={x.label} role="none" {...rise(0.2 + i * 0.03)}>
                <button type="button" role="radio" aria-checked={i === at.method} tabIndex={i === at.method ? 0 : -1} onClick={() => pick(i)}>
                  {x.label}{i === at.method && playing && <Ring key={at.turn} ms={x.ms[0] + x.ms[1] + x.ms[2]} />}
                </button>
              </motion.li>
            ))}
          </ul>
        </div>
        <div className="ck-methods-side">
          <Dust />
          <div className="ck-methods-stage">
            <div className="ck-methods-box" style={{ height }} />
            <AnimatePresence initial={false}>
              <motion.div key={m.label} className="ck-methods-slot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, pointerEvents: 'none' }} transition={{ duration: calm ? 0.1 : 0.3 }}>
                <Form ref={measure} m={m} phase={at.phase} calm={calm} onTouch={() => setMine(true)} />
              </motion.div>
            </AnimatePresence>
            {!mine && !calm && (
              <div className="ck-methods-arrow" aria-hidden="true" style={{ transform: `translate3d(${cursor[0]}px, ${cursor[1]}px, 0)` }}>
                <svg viewBox="0 0 23 23" data-press={(at.phase === 2 && !!m.press) || undefined}><path d="M5.300 4.300 9 17.200c.3.9 1.500 1 1.900.200l2-3.800c.1-.3.4-.5.700-.6l4.100-1.100c.9-.3 1-1.500.2-1.900L6.700 3.200c-.8-.4-1.600.3-1.400 1.100Z" fill="#212126" stroke="#fff" strokeWidth="1.200" /></svg>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/** The ring starts at the top in the middle and runs clockwise, 4px outside the word. */
function Ring({ ms }: { ms: number }) {
  const ref = useRef<SVGSVGElement>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => setW(ref.current!.parentElement!.offsetWidth), [])
  const h = 34, r = h / 2
  return (
    <svg ref={ref} className="ck-methods-ring" width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" aria-hidden="true" style={{ animationDuration: `${ms}ms` }}>
      <defs><linearGradient id="ck-methods-line" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#5de3ff" /><stop offset="0.55" stopColor="#561ee3" /><stop offset="0.85" stopColor="#561ee3" /><stop offset="1" stopColor="#987fff" /></linearGradient></defs>
      {w > 0 && <path pathLength={100} stroke="url(#ck-methods-line)" d={`M${w / 2} 0H${w - r}a${r} ${r} 0 0 1 0 ${h}H${r}a${r} ${r} 0 0 1 0 ${-h}Z`} />}
    </svg>
  )
}

/** The pill with four round marks. Every 6 seconds the first one leaves and a new one joins at the end. */
function Prompt({ active }: { active: boolean }) {
  const [from, setFrom] = useState(0), [copied, setCopied] = useState(false)
  useEffect(() => { if (!active) return; const t = setInterval(() => setFrom((f) => f + 1), 6000); return () => clearInterval(t) }, [active])
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 2000); return () => clearTimeout(t) }, [copied])
  return (
    <div className="ck-methods-prompt">
      <span aria-hidden="true">
        <AnimatePresence initial={false}>
          {[0, 1, 2, 3].map((i) => { const n = from + i; return <motion.i key={n} style={{ zIndex: 10 - i }} initial={{ opacity: 0, scale: 0.8, x: 72 }} animate={{ opacity: 1, scale: 1, x: i * 20 }} exit={{ opacity: 0, scale: 0.8, x: -12 }} transition={{ duration: 0.5, ease: EASE }}><Tool n={n} /></motion.i> })}
        </AnimatePresence>
      </span>
      <button type="button" onClick={() => { navigator.clipboard?.writeText('Add Tessera sign-in to my app. Use the <SignIn/> component.').catch(() => {}); setCopied(true) }}><span aria-live="polite">{copied ? 'Copied' : 'Copy prompt'}</span></button>
    </div>
  )
}
