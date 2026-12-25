import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'

/**
 * PROGRESS STEPS
 * Three steps on a timer. The hairline above the active step fills up, then hands over to the next.
 *
 * HOW IT WORKS
 * 1. The line has two ends, a head and a tail, both from 0 to 1. Filling moves the head. That second
 *    end is what makes the exit possible.
 * 2. The exit depends on how far the line got when you leave:
 *      under half  → the head runs back to the start. It "changed its mind".
 *      over half   → the head finishes the trip and the tail follows it out. It "got there anyway".
 *    Either way the line takes the shorter way out, so it never looks like it is undoing its work.
 * 3. The fill is linear, because it is a clock. The exit is an ease-out over 800ms: 30% of the way in
 *    the first 80ms, then a long soft landing.
 * 4. Exit and entrance overlap. The next line starts filling while the last one is still leaving.
 *
 * Reduced motion: the timer stops, the active line is simply full, clicks still work.
 * Measured from his video: 64px rows, about 4 to 6s per step, the 800ms exit.
 */

const STEPS = [
  { text: 'Pick a record from the shelf by the window', seconds: 4.2 },
  { text: 'Wipe it clean with the soft side of the cloth', seconds: 6.2 },
  { text: 'Lower the needle, then turn the lights down', seconds: 5 },
]
const EXIT = { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const }

export default function Demo({ active: running = true, autoplay }: DemoProps) {
  const [step, setStep] = useState(0)
  useAutoplay(autoplay, async ({ wait }) => {
    setStep(1); await wait(1400) // under half: runs back
    setStep(2); await wait(3000) // over half: finishes and leaves
    setStep(0); await wait(1200)
  })
  return (
    <ol className="w-full max-w-[468px] px-5">
      {STEPS.map((s, i) => (
        <li key={i} className="relative border-t border-black/8">
          <Line on={i === step} running={running} seconds={s.seconds} onDone={() => setStep((i + 1) % STEPS.length)} />
          <button
            type="button"
            aria-current={i === step ? 'step' : undefined}
            onClick={() => setStep(i)}
            className="flex w-full cursor-pointer gap-[58px] rounded-md py-2.5 text-left text-base leading-[22px] text-black/40 outline-none transition-colors duration-150 hover:text-black/65 focus-visible:ring-2 focus-visible:ring-black/30 aria-[current]:text-black"
          >
            <span className="w-2 tabular-nums">{i + 1}</span>
            <span className="max-w-[260px]">{s.text}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}

function Line({ on, running, seconds, onDone }: { on: boolean; running: boolean; seconds: number; onDone: () => void }) {
  const head = useMotionValue(0)
  const tail = useMotionValue(0)
  const reduced = useReducedMotion()
  const wasOn = useRef(false)
  const done = useEffectEvent(onDone)
  const clipPath = useMotionTemplate`inset(0 calc(100% - ${head} * 100%) 0 calc(${tail} * 100%))`

  useEffect(() => {
    if (reduced) { head.set(on ? 1 : 0); return }
    if (on) {
      // Coming back mid-exit starts a fresh line; pausing (tile not hovered) resumes where it was.
      if (!wasOn.current) { head.set(0); tail.set(0) }
      wasOn.current = true
      if (!running) return
      const c = animate(head, 1, { duration: seconds * (1 - head.get()), ease: 'linear', onComplete: () => done() })
      return () => c.stop()
    }
    if (!wasOn.current) return
    wasOn.current = false
    if (head.get() < 0.5) {
      const c = animate(head, 0, EXIT)
      return () => c.stop()
    }
    const a = animate(head, 1, EXIT)
    const b = animate(tail, 1, EXIT)
    return () => { a.stop(); b.stop() }
  }, [on, running, reduced, seconds, head, tail])

  return <motion.span aria-hidden="true" className="absolute inset-x-0 -top-px h-px bg-black" style={{ clipPath }} />
}
