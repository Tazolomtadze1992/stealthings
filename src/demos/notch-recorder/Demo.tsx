import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './notch-recorder.css'

/**
 * NOTCH RECORDER
 * A dictation pill that drips out of the laptop's notch, changes shape for every state and gets swallowed again.
 *
 * HOW IT WORKS
 * 1. The drip is two black shapes and a filter. Blur them, then push the blurry edge back to sharp, and shapes that
 *    are close enough grow a neck between them. Nobody draws the neck. The sharp shapes go back on top, so the notch
 *    and the pill keep their exact corners.
 * 2. Out: first a ball, then a pill. The ball drops on a spring that overshoots by 5%, and it only starts to widen
 *    160ms in, right after it has let go. In: the reverse order. Collapse to a ball first, then get sucked up.
 * 3. One pill, never replaced. Every state only changes its width, from the middle, on a spring without bounce
 *    (about 0.25s). The old words blur out in 80ms and the new ones blur in over the moving shape.
 * 4. Words age. A new word arrives dim, turns white in 0.1s, and dims again after about a second. So the brightest
 *    part of the line is always what you just said.
 * 5. The ring is the level meter. Louder means longer, brighter dashes, until they nearly close into a circle.
 *
 * Click the hint to run the whole flow. Escape hides the pill, like his.
 * Spam-safe: every state change drops the timers of the one before and starts from where the pill is now.
 * Reduced motion: the pill fades in place and swaps its text, no drip, no moving ring.
 * Differs from his: no microphone (the level is simulated), a simple row of buttons instead of his debug panel, and
 * his result and error states are left out because the video never shows them.
 */

const STATES = ['hint', 'listening', 'speaking', 'processing'] as const
type State = (typeof STATES)[number]
const LABEL = { hint: 'Click to start dictating', listening: 'Listening', processing: 'Turning speech into text' }
const WORDS = 'start with the rain then bring the piano in slowly'.split(' ')
const WORD_MS = 230

// Geometry, in px. The notch hangs from the bezel; the pill rests 38px below it.
const TOP = 24, NOTCH = { w: 200, h: 38 }, BALL = 40, GAP = 38
const INSIDE = TOP + NOTCH.h - BALL / 2 - 1 // centre of the ball when it is hidden in the notch
const heightOf = (s: State) => (s === 'hint' ? 48 : 40)
const restOf = (s: State) => TOP + NOTCH.h + GAP + heightOf(s) / 2

const DROP = { type: 'spring', stiffness: 225, damping: 21 } as const
const WIDEN = { type: 'spring', stiffness: 256, damping: 32 } as const // the first time, behind the drop
const RESIZE = { type: 'spring', stiffness: 1200, damping: 66 } as const // between states

export default function Demo({ active, autoplay }: DemoProps) {
  const reduced = !!useReducedMotion()
  const [state, setState] = useState<State | null>('hint')
  const [count, setCount] = useState(0)
  const stage = useRef<HTMLDivElement>(null)
  const ruler = useRef<HTMLSpanElement>(null)
  const ring = useRef<SVGCircleElement>(null)
  const m = useRef({ shown: 'hint' as State | null, timers: [] as number[], moves: [] as AnimationPlaybackControls[], max: 600 })

  const cy = useMotionValue(restOf('hint'))
  const w = useMotionValue(230)
  const h = useMotionValue(48)
  const alpha = useMotionValue(1)
  const slide = useMotionValue(0)
  const top = useTransform(() => cy.get() - h.get() / 2)
  const left = useTransform(() => -w.get() / 2)
  const fade = useTransform(slide, (x) => (x < -1 ? 'linear-gradient(90deg, transparent, #000 18px)' : 'none')) // narrow screens: old words run out on the left

  /** Width the pill needs for a state. Read from an invisible copy of the text, in unzoomed pixels. */
  const widthFor = useCallback((s: State, words = 0) => {
    ruler.current!.className = `notch-recorder-ruler ${s === 'hint' ? 'notch-recorder-hint' : ''}`
    ruler.current!.textContent = s === 'speaking' ? WORDS.slice(0, words).join(' ') : LABEL[s]
    const text = ruler.current!.offsetWidth + 1
    const need = s === 'hint' ? text + 48 : 10 + 20 + 10 + text + 22
    const fits = Math.min(need, m.current.max)
    return { fits, over: need - fits }
  }, [])

  const stop = useCallback(() => {
    m.current.timers.forEach(clearTimeout)
    m.current.moves.forEach((c) => c.stop())
    m.current.timers = []
    m.current.moves = []
  }, [])
  const later = (ms: number, fn: () => void) => { m.current.timers.push(window.setTimeout(fn, ms)) }
  const move = (...c: AnimationPlaybackControls[]) => { m.current.moves.push(...c) }

  const resize = useCallback((s: State, words: number, how: typeof WIDEN | typeof RESIZE) => {
    const { fits, over } = widthFor(s, words)
    if (reduced) { w.jump(fits); h.jump(heightOf(s)); slide.jump(-over); return }
    move(animate(w, fits, how), animate(h, heightOf(s), how), animate(slide, -over, how))
  }, [widthFor, reduced, w, h, slide])

  const speak = useCallback((done?: () => void) => {
    WORDS.forEach((_, i) => later(i * WORD_MS, () => { setCount(i + 1); resize('speaking', i + 1, RESIZE) }))
    if (done) later(WORDS.length * WORD_MS + 450, done)
  }, [resize])

  const show = useCallback((s: State) => {
    const was = m.current.shown
    stop()
    m.current.shown = s
    setCount(s === 'speaking' ? 1 : 0)
    if (reduced) {
      cy.jump(restOf(s)); resize(s, 1, RESIZE); alpha.set(1); setState(s)
    } else if (was === null) {
      // Out of the notch: drop as a ball, then widen. If it was still on its way in, it turns around where it is.
      alpha.jump(1)
      if (cy.get() <= INSIDE) { w.jump(BALL); h.jump(BALL) }
      move(animate(cy, restOf(s), DROP))
      later(160, () => resize(s, 1, WIDEN))
      later(200, () => setState(s))
    } else {
      setState(s)
      move(animate(cy, restOf(s), RESIZE))
      resize(s, 1, RESIZE)
    }
    if (s === 'speaking') later(was === null ? 450 : 60, () => speak())
  }, [stop, reduced, cy, w, h, alpha, resize, speak])

  const hide = useCallback(() => {
    if (m.current.shown === null) return
    stop()
    m.current.shown = null
    setState(null)
    if (reduced) { alpha.set(0); return }
    move(animate(w, BALL, { duration: 0.18, ease: [0.5, 0, 0.8, 0.6] }), animate(h, BALL, { duration: 0.18 }))
    later(120, () => move(animate(cy, INSIDE, { duration: 0.22, ease: [0.5, 0, 0.9, 0.7] })))
  }, [stop, reduced, alpha, w, h, cy])

  const flow = useCallback(() => {
    show('listening')
    later(1300, () => {
      m.current.shown = 'speaking'
      setState('speaking')
      speak(() => {
        show('processing')
        later(1700, () => { hide(); later(1100, () => show('hint')) })
      })
    })
  }, [show, hide, speak])

  // Fit the pill to its text, and again when the stage changes size or the font arrives.
  useLayoutEffect(() => {
    const fit = () => {
      m.current.max = stage.current!.offsetWidth - 24
      if (m.current.shown === 'hint') { const { fits } = widthFor('hint'); w.jump(fits) }
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(stage.current!)
    document.fonts.ready.then(fit)
    return () => { watch.disconnect(); stop() }
  }, [widthFor, stop, w])

  // The level meter. Listening breathes, speaking jumps around, everything else is quiet.
  const talking = state === 'speaking', hearing = state === 'listening'
  useEffect(() => {
    const draw = (level: number) => {
      ring.current?.style.setProperty('stroke-dasharray', `${1.2 + 1.9 * level} ${3.338 - (1.2 + 1.9 * level)}`)
      ring.current?.style.setProperty('opacity', `${0.45 + 0.55 * level}`)
    }
    draw(talking ? 0.6 : 0)
    if (!active || reduced || !(talking || hearing)) return
    let id = 0, level = 0
    const tick = (t: number) => {
      const target = talking ? 0.6 + 0.4 * Math.sin(t / 130) * Math.sin(t / 310) : 0.4 - 0.4 * Math.cos(t / 260)
      level += (target - level) * 0.25
      draw(level)
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [active, reduced, talking, hearing])

  // Escape hides the pill first. Pressed again, it belongs to the page.
  useEffect(() => {
    if (!active || autoplay) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && m.current.shown !== null) { e.preventDefault(); hide() } }
    addEventListener('keydown', onKey, true)
    return () => removeEventListener('keydown', onKey, true)
  }, [active, autoplay, hide])

  useAutoplay(autoplay, async ({ wait }) => { await wait(400); flow(); await wait(8200) })
  useEffect(() => { if (autoplay) return () => { show('hint') } }, [autoplay, show])

  return (
    <div ref={stage} className="notch-recorder relative h-[min(60vh,420px)] max-h-full w-[calc(100%-2rem)] max-w-[900px] overflow-hidden rounded-2xl select-none">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-6 bg-[#0c0c0c]" />
      <div aria-hidden="true" className="absolute inset-x-0 top-6 flex h-[38px] items-center justify-between bg-white/8 px-5 text-[13px] text-white/85">
        <span className="flex gap-4"><b className="font-semibold">Notes</b><span className="max-md:hidden">File</span><span className="max-md:hidden">Edit</span><span className="max-md:hidden">View</span></span>
        <span>09:41</span>
      </div>

      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="notch-recorder-goo" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="soft" />
          <feColorMatrix in="soft" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -12.2" result="goo" />
          <feMerge><feMergeNode in="goo" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </svg>

      {/* The black shapes, melted together. */}
      <div aria-hidden="true" className="notch-recorder-goo">
        <div className="absolute left-1/2 -translate-x-1/2 rounded-b-[10px] bg-black" style={{ top: TOP - 40, width: NOTCH.w, height: NOTCH.h + 40 }} />
        <motion.div className="absolute left-1/2 rounded-full bg-black" style={{ top, marginLeft: left, width: w, height: h, opacity: alpha }} />
      </div>

      {/* The words, sharp, riding on top. */}
      <motion.div className="absolute left-1/2 overflow-hidden rounded-full text-white" style={{ top, marginLeft: left, width: w, height: h }}>
        <div className="absolute inset-y-0 left-2.5 grid place-items-center transition-opacity duration-100" style={{ opacity: state && state !== 'hint' ? 1 : 0 }}>
          <svg viewBox="0 0 20 20" className="size-5" fill="none" aria-hidden="true">
            <circle cx="10" cy="10" r="2" fill="currentColor" />
            <circle ref={ring} cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="butt" />
          </svg>
        </div>
        <motion.div className={`absolute inset-y-0 right-0 overflow-hidden ${state === 'hint' ? 'left-0' : 'left-10'}`} style={{ maskImage: fade }} aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            {state && (
              <motion.div key={state} className={`absolute inset-0 flex items-center whitespace-nowrap ${state === 'hint' ? 'notch-recorder-hint justify-center' : 'notch-recorder-text'}`}
                initial={{ opacity: 0, filter: 'blur(4px)' }} animate={{ opacity: 1, filter: 'blur(0px)', transition: { duration: 0.14 } }} exit={{ opacity: 0, filter: 'blur(4px)', transition: { duration: 0.08 } }}>
                {state === 'speaking'
                  ? <motion.span style={{ x: slide }}>{WORDS.slice(0, count).map((word, i) => <span key={i} className="notch-recorder-word">{word} </span>)}</motion.span>
                  : <span className={state === 'processing' ? 'notch-recorder-shimmer' : ''}>{LABEL[state]}</span>}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
        {state === 'hint' && <button type="button" aria-label={LABEL.hint} onClick={flow} className="absolute inset-0 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-inset" />}
      </motion.div>
      <span ref={ruler} aria-hidden="true" className="notch-recorder-ruler" />

      <div className="absolute inset-x-0 bottom-5 flex flex-wrap justify-center gap-1.5 px-4">
        {STATES.map((s) => <Chip key={s} on={state === s} onClick={() => show(s)}>{s[0].toUpperCase() + s.slice(1)}</Chip>)}
        <Chip on={state === null} onClick={hide}>Hide</Chip>
      </div>
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className="cursor-pointer rounded-full bg-white/8 px-3 py-1.5 text-[13px] leading-5 text-white/70 outline-none hover:bg-white/14 focus-visible:ring-2 focus-visible:ring-white/60 aria-pressed:bg-white/22 aria-pressed:text-white">{children}</button>
  )
}
