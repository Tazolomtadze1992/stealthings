import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionStyle, type MotionValue } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { Amount, Flight } from './parts'
import './grow-cards.css'

/**
 * BUTTON THAT BECOMES THE CARD
 * Three buttons. Each one grows into its own card: a flight, a question, a payment. Nothing pops up next to the button,
 * the button itself is the card, only small.
 *
 * HOW IT WORKS
 * 1. One number per card runs from 0 (button) to 1 (card). Width, height, corners, colour, the place of the words and
 *    the fading of the content are all worked out from that one number. So you can change your mind halfway: the number
 *    just turns round, from where it is and at the speed it has.
 * 2. The words on the button never leave. They slide to the top left corner, grow by a tenth and are now the title.
 *    "Delete project" melts into "Delete this project?" on the way.
 * 3. The content is always laid out at the size of the finished card, centred in it. While the card is small you look
 *    at it through a small window, a bit shrunk and blurred. That is why no line of text ever wraps differently.
 * 4. The content does not arrive in one go: top first, then the rows, the buttons last.
 * 5. The price counts up from $0 as the card opens, its digits roll like a counter.
 *
 * Each card has a reserved place of the full size, so nothing around it moves.
 * Keyboard: Enter opens and moves you into the card, Escape closes it and puts you back on the button.
 * Timings read from the video: about 90% open after 150ms, at rest after about 400ms. Closing about 350ms.
 * The price needs about 400ms.
 * Reduced motion: the card is there at once, with a short fade.
 * Differs from the original: the video shows the three one after another, here they stand side by side and each keeps
 * its own open state. Confirm, Delete and Keep it only close the card, the video does not show what they do.
 * My own names, flight numbers and words. Font is Inter.
 */

const OPEN = { type: 'spring', visualDuration: 0.28, bounce: 0 } as const
const CLOSE = { type: 'spring', visualDuration: 0.24, bounce: 0 } as const
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const part = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)))

/** A piece of the content: invisible and blurred until `from`, sharp at `to`. */
function Reveal({ p, from, to, className, children }: { p: MotionValue<number>; from: number; to: number; className?: string; children: ReactNode }) {
  const opacity = useTransform(p, (v) => part(v, from, to))
  const filter = useTransform(p, (v) => { const b = 5 * (1 - part(v, from, to)); return b < 0.05 ? 'none' : `blur(${b}px)` })
  return <motion.div className={className} style={{ opacity, filter }}>{children}</motion.div>
}

type Look = { w: number; h: number; pad: number; btn: string; tint: string; card: string; ink: string; title: string }
const LOOKS: Record<'flight' | 'ask' | 'pay', Look> = {
  flight: { w: 360, h: 246, pad: 21, btn: '#1f2025', tint: '#1f2025', card: '#1f2025', ink: '#f2f2f3', title: '#f2f2f3' },
  ask: { w: 347, h: 166, pad: 19, btn: '#dcdcda', tint: '#e2d9d8', card: '#dcdcda', ink: '#c3524c', title: '#1f2025' },
  pay: { w: 318, h: 302, pad: 18, btn: '#1f2025', tint: '#8b8b8d', card: '#dcdcda', ink: '#f2f2f3', title: '#1f2025' },
}

type GrowProps = { look: Look; label: string; title?: string; open: boolean; setOpen: (v: boolean) => void; children: (p: MotionValue<number>, close: () => void) => ReactNode }

function Grow({ look, label, title = label, open, setOpen, children }: GrowProps) {
  const still = !!useReducedMotion()
  const slot = useRef<HTMLDivElement>(null), words = useRef<HTMLSpanElement>(null)
  const card = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), was = useRef(open)
  const p = useMotionValue(open ? 1 : 0)
  const full = useMotionValue(look.w), word = useMotionValue(80) // the room for the card, and the width of the words

  useLayoutEffect(() => {
    const read = () => { full.set(slot.current!.offsetWidth); word.set(words.current!.offsetWidth) }
    const watch = new ResizeObserver(read)
    watch.observe(slot.current!); watch.observe(words.current!); read()
    return () => watch.disconnect()
  }, [full, word])

  useLayoutEffect(() => {
    if (was.current === open) return
    was.current = open
    if (open) card.current!.focus({ preventScroll: true })
    else if (!document.activeElement || document.activeElement === document.body || slot.current!.contains(document.activeElement)) button.current!.focus({ preventScroll: true })
    const run = animate(p, open ? 1 : 0, still ? { duration: 0 } : open ? OPEN : CLOSE)
    return () => run.stop()
  }, [open, p, still])

  // Everything below is a plain function of p. The words are drawn at title size and are 0.91 of it on the button.
  const small = useTransform(word, (w) => w * 0.91 + 25)
  const width = useTransform(() => mix(small.get(), full.get(), p.get()))
  const height = useTransform(p, (v) => mix(32, look.h, v))
  const borderRadius = useTransform(p, (v) => mix(16, 20, v))
  const backgroundColor = useTransform(p, [0, 0.25, 0.7], [look.btn, look.tint, look.card])
  const x = useTransform(p, (v) => mix(12.5, look.pad, v)), y = useTransform(p, (v) => mix(16, 30, v) - 10)
  const scale = useTransform(p, (v) => mix(0.91, 1, v))
  const color = useTransform(p, [0, 0.25, 0.5], [look.ink, look.ink, look.title])
  const inside = useTransform(p, (v) => `translate(-50%, -50%) scale(${mix(0.7, 1, v)})`)
  const same = label === title
  const oldOpacity = useTransform(p, (v) => (same ? 1 : 1 - part(v, 0.35, 0.95))), newOpacity = useTransform(p, (v) => part(v, 0.5, 1))
  const melt = useTransform(p, (v) => { const b = same ? 0 : 3.5 * Math.sin(Math.PI * part(v, 0.3, 1)); return b < 0.05 ? 'none' : `blur(${b}px)` })

  const close = () => setOpen(false)
  const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); close() } }

  return (
    <div ref={slot} className="grow-cards-slot" style={{ '--w': `${look.w}px`, height: look.h } as CSSProperties} onKeyDown={onKeyDown}>
      <motion.div className="grow-cards-shell" data-open={open} style={{ width, height, borderRadius, backgroundColor }}>
        <div ref={card} role="dialog" aria-label={title} tabIndex={-1} inert={!open} className="grow-cards-card">
          <motion.div className="grow-cards-inside" style={{ width: full, height: look.h, '--pad': `${look.pad}px`, transform: inside } as MotionStyle}>
            {children(p, close)}
            <Reveal p={p} from={0.75} to={1} className="grow-cards-x"><button type="button" aria-label="Close" onClick={close}><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" /></svg></button></Reveal>
          </motion.div>
        </div>
        <motion.span aria-hidden="true" className="grow-cards-words" style={{ x, y, scale, color, filter: melt }}>
          <motion.span ref={words} style={{ opacity: oldOpacity }}>{label}</motion.span>
          {!same && <motion.span style={{ opacity: newOpacity }}>{title}</motion.span>}
        </motion.span>
        <button ref={button} type="button" className="grow-cards-button" aria-label={label} aria-haspopup="dialog" aria-expanded={open} inert={open} onClick={() => setOpen(true)} />
      </motion.div>
    </div>
  )
}

export default function Demo({ autoplay }: DemoProps) {
  const [open, set] = useState([false, false, false])
  const put = useCallback((i: number, v: boolean) => set((o) => o.map((old, k) => (k === i ? v : old))), [])
  useAutoplay(autoplay, async ({ wait }) => {
    for (const i of [0, 1, 2]) { await wait(500); put(i, true); await wait(1500); put(i, false) }
    await wait(500)
  })

  return (
    <div className="grow-cards">
      <Grow look={LOOKS.flight} label="Track my flight" open={open[0]} setOpen={(v) => put(0, v)}>
        {(p) => <Reveal p={p} from={0.45} to={0.95} className="grow-cards-flight"><Flight /></Reveal>}
      </Grow>
      <Grow look={LOOKS.ask} label="Delete project" title="Delete this project?" open={open[1]} setOpen={(v) => put(1, v)}>
        {(p, close) => <>
          <Reveal p={p} from={0.45} to={0.95} className="grow-cards-text">Every version and every shared link goes away with it. This cannot be undone.</Reveal>
          <Reveal p={p} from={0.6} to={1} className="grow-cards-actions">
            <button type="button" onClick={close}>Keep it</button><button type="button" data-kind="danger" onClick={close}>Delete</button>
          </Reveal>
        </>}
      </Grow>
      <Grow look={LOOKS.pay} label="Pay $24.00" open={open[2]} setOpen={(v) => put(2, v)}>
        {(p, close) => <>
          <Reveal p={p} from={0.5} to={0.85} className="grow-cards-pay"><Amount value={24} run={open[2]} /><span>To Alex (nb)</span></Reveal>
          <dl className="grow-cards-rows">
            {[['From', 'Checking ··1204'], ['Status', 'Ready to send'], ['Fee', '$0.00']].map(([a, b]) => (
              <Reveal key={a} p={p} from={0.6} to={0.98}><dt>{a}</dt><dd>{b}</dd></Reveal>
            ))}
          </dl>
          <Reveal p={p} from={0.86} to={1} className="grow-cards-actions">
            <button type="button" onClick={close}>Cancel</button><button type="button" data-kind="dark" onClick={close}>Confirm</button>
          </Reveal>
        </>}
      </Grow>
    </div>
  )
}
