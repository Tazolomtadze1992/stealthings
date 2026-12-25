import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { people } from '../../shared/photos'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './slice-hero.css'

/**
 * SLICE HERO
 * One wide photo beside narrow slices of the next ones. Click a slice and it opens, the others make room.
 * Copy of the hero of elevenlabs.io/agents. Numbers are read from the live page at 1280 and 375 wide.
 *
 * WHAT IT DOES
 * 1. Moves on click only, no timer. All edges travel together: 420ms, cubic-bezier(.22, 1, .36, 1).
 * 2. Slices are 220, 96 and 64px wide, the far ones narrowest. Open in the middle: 142 on both sides, then 96. The open
 *    one takes the rest (736px). Gap 12, height 600, corner 16.
 * 3. The photo never changes size. It stays centred behind its window, so opening only pulls the curtains apart.
 * 4. Pointing at a slice makes it 8px wider, the others give those 8px away.
 * 5. Caption: the old one fades out at once (300ms), the new one waits 450ms for its photo and then fades in (300ms).
 * 6. Chat: bubbles start 2.1 seconds after opening. Each grows from its own bottom corner, from 30% size and 1 degree
 *    tilt (700ms, cubic-bezier(.19, 1, .22, 1)), while the older ones are pushed up (420ms). Four fit, two on a phone.
 * 7. Below 1024px it is a swipe row: photos 90% wide, square on a phone.
 *
 * HOW IT WORKS
 * Every photo is a full-size layer, moved with `translate` and cut with `clip-path`. Both come from the same two numbers
 * (left edge and width), so the gaps stay 12px on every frame and no layout is recalculated. The click areas are
 * separate, invisible buttons that jump to the new place at once, so fast clicks hit what you are about to see.
 *
 * Differs from the original: still photos instead of films, so no sound button, and the chat runs on its own clock.
 * Own photos, words and icons, Inter Tight instead of their font. Arrow keys also work.
 */

type Line = { me?: boolean; text: string; wait: number } // wait: seconds after the line before it
const line = (wait: number, text: string, me?: boolean): Line => ({ wait, text, me })
const SLIDES: { title: string; icon: ReactNode; photo: string; focus: string; talk: Line[] }[] = [
  { title: 'Appointment Booking', icon: <path d="M3.5 4.5h13v12h-13zM3.5 8h13M7 11h.01M10 11h.01M13 11h.01M7 13.7h.01M10 13.7h.01" />, photo: people[1].src, focus: '8%', talk: [
    line(2.1, 'Hi, this is the front desk. How can I help you today?'),
    line(2.9, 'Hi, I need to move my visit to next week, any morning would be fine.', true),
    line(4.5, 'Tuesday at 9:30 is free. Shall I move it there?'), line(3, 'Yes, please.', true)] },
  { title: 'Invoice Tracking', icon: <path d="M4.5 3.5h11v13l-2.2-1.5-2.2 1.5-2.2-1.5-2.2 1.5-2.2-1.5zM7.5 7.5h5M7.5 10.5h5" />, photo: people[2].src, focus: '30%', talk: [
    line(2.1, 'Good evening. Which invoice are you asking about?'),
    line(2.9, 'The one from March. I think I paid it twice.', true),
    line(4.5, 'You did. The second payment goes back to you this week.'), line(3, 'Great, thank you.', true)] },
  { title: 'Purchase Advice', icon: <path d="M4 6.5h12l-1 10H5zM7.3 8.5V6a2.7 2.7 0 0 1 5.4 0v2.5" />, photo: people[0].src, focus: '30%', talk: [
    line(2.1, 'Hi! Are you looking for something for yourself or a gift?'),
    line(2.9, 'A gift for a friend who likes to walk in the rain.', true),
    line(4.5, 'Then a light coat that folds into its own pocket.'), line(3, 'Show me the green one.', true)] },
  { title: 'Account Support', icon: <path d="M10 10a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 10 10zM3.8 16.5c.6-2.6 3-4 6.2-4s5.6 1.4 6.2 4" />, photo: people[3].src, focus: '38%', talk: [
    line(2.1, 'Hello, I can see you are locked out. Shall we fix it?'),
    line(2.9, 'Yes, I have a new phone and the old code does not work.', true),
    line(4.5, 'No problem. I have sent a new one to your email.'), line(3, 'Got it, I am in.', true)] },
]
const N = SLIDES.length

// Each line of the table: when that photo is open, how wide is every slice? BIG is the row minus 3 gaps and 380px.
const BIG = 'var(--row) - 416px', L = '220px', M = '142px', S = '96px', XS = '64px'
const WIDTHS = [[BIG, L, S, XS], [M, BIG, M, S], [S, M, BIG, M], [XS, S, L, BIG]]

/** Left edge (--x) and width (--w) of every slice. The pointed one takes 8px, split between its two sides. */
function layout(open: number, hover: number | null) {
  const widths = WIDTHS[open].map((w, i) => {
    if (hover === null || hover === open) return w
    if (i === hover) return `${w} + 8px`
    const before = hover, after = N - 1 - hover
    return `${w} - ${(before && after ? 4 : 8) / (i < hover ? before : after)}px`
  })
  return widths.map((w, i) => ({ '--w': `calc(${w})`, '--x': `calc(${[...widths.slice(0, i), `${i * 12}px`].join(' + ')})` }) as CSSProperties)
}

const SOFT = [0.22, 1, 0.36, 1] as const

/** The conversation of the open photo. It starts again after the last line, like the looping film in the original. */
function Chat({ talk, running }: { talk: Line[]; running: boolean }) {
  const still = !!useReducedMotion()
  const [count, setCount] = useState(running ? 0 : 2)
  const [round, setRound] = useState(0)
  useEffect(() => {
    if (!running) return
    const done = count === talk.length
    const timer = setTimeout(() => { setCount(done ? 0 : count + 1); if (done) setRound(round + 1) }, done ? 6000 : talk[count].wait * 1000)
    return () => clearTimeout(timer)
  }, [running, count, round, talk])

  return (
    <motion.div className="slice-hero-chat" exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.3 }}>
      <AnimatePresence initial={false}>
        {talk.slice(0, count).map((l, i) => (
          // The wrapper opens its height from the bottom, which is what pushes the older bubbles up.
          <motion.div key={`${round}-${i}`} className="slice-hero-line" data-me={l.me} initial={{ height: 0, y: 6 }} animate={{ height: 'auto', y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={still ? { duration: 0 } : { duration: 0.28, ease: SOFT, height: { duration: 0.42, ease: SOFT } }}>
            <motion.p initial={{ opacity: 0, scale: 0.3, rotate: l.me ? -1 : 1 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={still ? { duration: 0 } : { duration: 0.7, ease: [0.19, 1, 0.22, 1] }}>{l.text}</motion.p>
          </motion.div>
        ))}
      </AnimatePresence>
    </motion.div>
  )
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const row = useRef<HTMLDivElement>(null)
  const inView = useInView(row)
  const [open, setOpen] = useState(0)
  const [hover, setHover] = useState<number | null>(null)
  useAutoplay(autoplay, async ({ wait }) => { for (const i of [1, 2, 3, 0]) { await wait(2700); setOpen(i) } })

  // Swipe row: the open photo is the one you have swiped to.
  const onScroll = () => {
    const el = row.current!, room = el.scrollWidth - el.clientWidth
    if (room > 1) setOpen(Math.round((el.scrollLeft / room) * (N - 1)))
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = { ArrowRight: (open + 1) % N, ArrowLeft: (open + N - 1) % N, Home: 0, End: N - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    setOpen(to)
    ;(e.currentTarget.children[to] as HTMLElement).focus({ preventScroll: true })
  }

  const places = layout(open, hover)
  return (
    <section className="slice-hero" aria-labelledby="slice-hero-title">
      <div className="slice-hero-head">
        <h2 id="slice-hero-title">Support that feels human</h2>
        <p>Set up, publish and improve friendly, natural assistants in many languages, with quick and careful answers on the phone, in chat and by email.</p>
        {/* Put your own addresses here and remove onClick. */}
        <div className="slice-hero-buttons">
          <a href="#" onClick={(e) => e.preventDefault()}>Talk to sales</a>
          <a href="#" data-second onClick={(e) => e.preventDefault()}>Create an assistant</a>
        </div>
      </div>

      <div className="slice-hero-stage">
        <div ref={row} className="slice-hero-row" onScroll={onScroll}>
          {SLIDES.map((s, i) => (
            <div key={s.title} className="slice-hero-slide" data-open={i === open || undefined} style={places[i]}>
              <img src={s.photo} alt="" draggable={false} style={{ objectPosition: `50% ${s.focus}` }} />
              <div className="slice-hero-left">
                <a className="slice-hero-caption" href="#" tabIndex={i === open ? 0 : -1} onClick={(e) => e.preventDefault()}>
                  <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">{s.icon}</svg>
                  <span>{s.title}<small>Make your own <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 9l6-6M4.2 3H9v4.8" /></svg></small></span>
                </a>
              </div>
              <div className="slice-hero-right">
                <AnimatePresence>{i === open && <Chat key={i} talk={s.talk} running={active && inView} />}</AnimatePresence>
              </div>
            </div>
          ))}
        </div>
        <div className="slice-hero-hits" role="group" aria-label="Choose a photo" onKeyDown={onKeyDown}>
          {SLIDES.map((s, i) => (
            <button key={s.title} type="button" aria-label={`Slide ${i + 1} of ${N}`} aria-expanded={i === open} style={places[i]}
              onClick={() => { setOpen(i); setHover(null) }} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i)} onPointerLeave={() => setHover(null)} />
          ))}
        </div>
      </div>
    </section>
  )
}
