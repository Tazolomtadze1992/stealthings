import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'

/**
 * DICTATION STRIP
 * Text that arrives as if it is being spoken. The caret stretches over each new word, then shrinks back
 * to a caret at the end of it, uncovering the word on the way.
 *
 * HOW IT WORKS
 * 1. The caret and the strip are the same thing: a box with a left and a right edge that move separately.
 *      right edge  shoots to the end of the word in 60ms, so the word's space is claimed at once
 *      left edge   catches up over 190ms with an ease-out, and stops 2px short. That 2px is the caret.
 * 2. The left edge is soft (a 22px gradient) and the right edge is hard with rounded corners. So the word
 *    fades in from the left, in reading order, and the front of the strip stays crisp.
 * 3. Under the strip the word is already there at 12%. You sense it before you can read it.
 * 4. Colour is tempo. Slow speech is pale blue, fast speech heats up to violet, and a pause cools it down
 *    again over about half a second. You can see the rhythm without reading.
 * 5. "Fade" is his second version: the strip covers the whole word and dissolves instead of sliding off.
 *    When you talk fast several strips overlap, each one fading on its own.
 * 6. Only the last word moves. Finished words are plain text, so long text costs nothing.
 *
 * Reduced motion: words appear without the strip.
 * Differs from his: there is no microphone. A script plays with a speaker's pauses. Click the sheet to restart.
 */

const TEXT =
  "Okay, so the record starts with rain. Then a piano, very quiet, like someone's playing in the next room. Nobody sings for a whole minute, and it's the best part."
const WORDS = TEXT.split(' ')
const GROW = 60, SHRINK = 190, SOFT = 22, CARET = 2

/** Milliseconds from one word to the next: long words take longer, commas and full stops breathe. */
const gapAfter = (w: string, i: number) => 70 + w.length * 22 + (/[.]$/.test(w) ? 620 : /,$/.test(w) ? 340 : 0) + ((i * 37) % 5) * 26
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const mix = (heat: number) => {
  const a = [164, 182, 255], b = [145, 48, 255]
  return a.map((v, i) => Math.round(v + (b[i] - v) * heat)).join(' ')
}

type Mode = 'slide' | 'fade'
type Strip = { el: HTMLElement; word: HTMLElement; x: number; y: number; w: number; h: number; t0: number }

export default function Demo({ active = true }: DemoProps) {
  const [mode, setMode] = useState<Mode>('slide')
  const [take, setTake] = useState(0)
  return (
    <div className="flex w-full max-w-[640px] flex-col items-center gap-5 px-4">
      <div className="flex rounded-full bg-black/5 p-1 text-sm" role="radiogroup" aria-label="Reveal">
        {(['slide', 'fade'] as const).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={m === mode} onClick={() => { setMode(m); setTake((n) => n + 1) }}
            className="h-8 cursor-pointer rounded-full px-4 capitalize outline-none focus-visible:ring-2 focus-visible:ring-black/40 aria-checked:bg-black aria-checked:text-white">{m}</button>
        ))}
      </div>
      <Sheet key={`${mode}${take}`} mode={mode} active={active} onRestart={() => setTake((n) => n + 1)} />
    </div>
  )
}

function Sheet({ mode, active, onRestart }: { mode: Mode; active: boolean; onRestart: () => void }) {
  const [count, setCount] = useState(active ? 0 : WORDS.length)
  const reduced = useReducedMotion()
  const sheet = useRef<HTMLButtonElement>(null)
  const caret = useRef<HTMLElement>(null)
  const heat = useRef(0)
  const goal = useRef(0)
  const strips = useRef<Strip[]>([])
  const raf = useRef(0)

  // The speaker.
  useEffect(() => {
    if (!active || count >= WORDS.length) return
    const gap = count === 0 ? 450 : gapAfter(WORDS[count - 1], count)
    // Tempo: 90ms between words is as hot as it gets, 420ms is cold.
    goal.current = Math.max(0, Math.min(1, (420 - gap) / 330))
    const t = setTimeout(() => setCount((c) => c + 1), gap)
    return () => clearTimeout(t)
  }, [active, count])

  // One loop draws every strip, then parks itself.
  useEffect(() => {
    const frame = (now: number) => {
      heat.current += (goal.current - heat.current) * 0.09
      const colour = mix(heat.current)
      strips.current = strips.current.filter((s) => {
        const t = now - s.t0
        const right = s.w * Math.min(1, t / GROW)
        if (mode === 'fade') {
          const out = Math.max(0, Math.min(1, (t - GROW) / 380))
          s.el.style.cssText = `left:${s.x}px;top:${s.y}px;width:${right}px;height:${s.h}px;opacity:${0.85 * (1 - out)};background:rgb(${colour})`
          s.word.style.opacity = String(0.12 + 0.88 * easeOut(out))
          s.word.style.maskImage = `linear-gradient(90deg, #000 ${right}px, transparent ${right}px)`
          if (out < 1) return true
        } else {
          const k = easeOut(Math.max(0, Math.min(1, (t - GROW) / SHRINK)))
          const left = (s.w - CARET) * k
          const soft = Math.min(SOFT, right - left - CARET)
          s.el.style.cssText = `left:${s.x + left}px;top:${s.y}px;width:${Math.max(right - left, CARET)}px;height:${s.h}px;background:linear-gradient(90deg, rgb(${colour} / ${soft > 1 && k > 0 ? 0.15 : 1}), rgb(${colour}) ${Math.max(soft, 0)}px)`
          const m = `linear-gradient(90deg, #000 ${left}px, rgb(0 0 0 / 0.12) ${left + Math.max(soft, 1)}px, rgb(0 0 0 / 0.12) ${right}px, transparent ${right}px)`
          s.word.style.maskImage = m
          if (k < 1) return true
        }
        s.word.style.maskImage = ''
        s.word.style.opacity = ''
        s.el.remove()
        return false
      })
      if (caret.current) {
        caret.current.style.background = `rgb(${colour})`
        caret.current.style.visibility = mode === 'slide' && strips.current.length ? 'hidden' : 'visible'
      }
      const cooling = Math.abs(heat.current - goal.current) > 0.01
      raf.current = strips.current.length || cooling ? requestAnimationFrame(frame) : 0
    }
    if (!raf.current) raf.current = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf.current); raf.current = 0 }
  }, [count, mode])

  // A new word landed: measure it before paint, put the caret at its end, start its strip.
  useLayoutEffect(() => {
    const word = sheet.current?.querySelector<HTMLElement>(`[data-i="${count - 1}"]`)
    const bar = caret.current
    if (!bar || !sheet.current) return
    // Layout offsets, not getBoundingClientRect: those stay true when a parent is zoomed. 24 is the padding.
    const x = word ? word.offsetLeft + 24 : 24, y = word ? word.offsetTop + 24 : 26
    const w = word?.offsetWidth ?? 0, h = word?.offsetHeight ?? 26
    bar.style.left = `${x + w + 1}px`
    bar.style.top = `${y}px`
    bar.style.height = `${h}px`
    bar.animate([{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0, offset: 0.65 }, { opacity: 0 }], { duration: 1060, iterations: Infinity, delay: 0 })
    if (!word || reduced || !active) return
    const el = document.createElement('i')
    el.className = 'pointer-events-none absolute rounded-r-[3px]'
    sheet.current.append(el)
    strips.current.push({ el, word, x, y, w: w + 1 + CARET, h, t0: performance.now() })
    return () => bar.getAnimations().forEach((a) => a.cancel())
  }, [count, reduced, active])

  return (
    <button type="button" ref={sheet} onClick={onRestart} aria-label={`Dictated text: ${TEXT}. Restart`}
      className="relative block h-[230px] w-full cursor-pointer rounded-2xl bg-white p-6 text-left align-top text-[19px] leading-[30px] shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_3px_rgba(0,0,0,0.04)] outline-none focus-visible:ring-2 focus-visible:ring-black/40">
      <span aria-hidden="true" className="absolute inset-6">
        {WORDS.slice(0, count).map((w, i) => <span key={i}><span data-i={i} className="inline-block leading-[26px]">{w}</span>{' '}</span>)}
      </span>
      <i ref={caret} aria-hidden="true" className="absolute w-0.5 rounded-full" />
    </button>
  )
}
