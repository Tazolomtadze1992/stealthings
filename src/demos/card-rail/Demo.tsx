import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { Devices, Prompt, Shelf, Sound, Voices, type Player } from './cards'
import './card-rail.css'

/**
 * CARD RAIL
 * A row of tall cards you drag, or move with two arrows. Every card is a small scene of its own. Copied from "Designed
 * for how you listen" on elevenreader.io. The insides of the cards are in cards.tsx.
 *
 * MEASURED
 * 1. Two kinds of movement. An arrow throws the row: it goes 1.4% too far (5px of 389px) at about 300ms and comes back,
 *    settled by 600ms. Letting go after a drag has no throw: the row only slows down, covering half of what is left
 *    every 83ms. You pushed it already, so it does not push again.
 * 2. Small drags do not count. Under a quarter of a card it returns, over a quarter it goes to the next card in the
 *    direction you pulled. Speed is ignored: a quick 60px flick comes back too.
 * 3. Past the last card the row follows with a tenth of your movement: pull 300px and it gives 29px.
 * 4. The last stop is the end of the row, not the last card, so there is never an empty place on the right. At an end
 *    the arrow fades to 40% in 300ms.
 * 5. Cards are 3:4 with 32px corners, 16px apart, three in view. The row starts on the text column and runs to both
 *    edges of the window.
 * 6. Voice card: the list moves against the mouse, up to 18.3% of the card's width, and has half of the way left every
 *    66ms. Rows away from the middle are 80, 60 and 40% strong, all are 100% while the mouse is on the card.
 * 7. Prompt card: the colour changes in 800ms. Old words go within 250ms, new ones start 18ms apart and come up 10px
 *    out of a 2px blur for a full second.
 *
 * HOW IT WORKS
 * `at` is the number of the first card. Arrows, keys, drag and trackpad only pick `at`, and the row always heads for
 * the place of that number, so fast clicks can not break it. Only one thing plays at a time (`playing`).
 *
 * Differs from the original: my books, voices, covers and gradients, Inter Tight for display text, and nothing makes a
 * sound: voices stop after 6 seconds, the page after 33. Reduced motion: the row jumps to its place.
 */
const CARDS: { caption: string; inside: (p: Player) => ReactNode }[] = [
  { caption: 'Includes a whole library of books to start with', inside: () => <Shelf /> },
  { caption: 'Read aloud anything you upload in many natural voices', inside: (p) => <Voices {...p} /> },
  { caption: 'Describe the narrator you want in one simple sentence', inside: (p) => <Prompt {...p} /> },
  { caption: 'Set the scene with sounds in the background', inside: (p) => <Sound {...p} /> },
  { caption: 'Listen offline and on every device you own', inside: () => <Devices /> },
]

export default function Demo({ active = true, autoplay }: DemoProps) {
  const still = useReducedMotion()
  const view = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const dragged = useRef(false)
  const x = useMotionValue(0)
  const [at, setAt] = useState(0)
  const [size, setSize] = useState({ step: 1, max: 0, seen: 1 }) // a card with its gap, how far the row can go, cards in view
  const [playing, setPlaying] = useState('')
  const last = Math.ceil(size.max / size.step - 0.05)
  const place = (i: number) => -Math.min(i * size.step, size.max)
  const live = useRef({ at, last, place, settle: (moved: number): void => void moved })

  const go = (to: number, slow = false) => {
    const next = Math.min(last, Math.max(0, to))
    setAt(next)
    if (still) x.set(place(next))
    // Slowing down: half of the distance that is left, every 83ms, ten times.
    else if (slow) animate(x, place(next), { duration: 0.83, ease: (t) => 1 - 2 ** (-10 * t) })
    else animate(x, place(next), { type: 'spring', visualDuration: 0.3, bounce: 0.2 })
  }
  /** After a drag or a trackpad swipe: `moved` is how far the row is from where card `at` belongs. */
  const settle = (moved: number) => go(at - Math.sign(moved) * (Math.abs(moved) < size.step / 4 ? 0 : Math.max(1, Math.round(Math.abs(moved) / size.step))), true)
  useEffect(() => { live.current = { at, last, place, settle } })
  useAutoplay(autoplay, async ({ wait }) => { for (let i = 1; i <= live.current.last; i++) { await wait(1100); go(i) } await wait(1400); go(0); await wait(600) })

  // Sizes change with the window. Keep the same card first, without moving.
  useEffect(() => {
    const el = track.current!
    const watch = new ResizeObserver(() => {
      const [a, b] = el.children as unknown as HTMLElement[]
      const step = b.offsetLeft - a.offsetLeft
      setSize({ step, max: Math.max(0, el.scrollWidth - el.clientWidth), seen: Math.max(1, Math.round(el.clientWidth / step)) })
    })
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  useEffect(() => {
    const { at, last, place } = live.current
    x.jump(place(Math.min(at, last)))
    setAt(Math.min(at, last))
  }, [size, x])

  // Trackpad: follow the fingers sideways, settle 250ms after they stop.
  useEffect(() => {
    const el = view.current!
    let timer = 0
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      const { last, place } = live.current
      x.set(Math.min(0, Math.max(place(last), x.get() - e.deltaX)))
      clearTimeout(timer)
      timer = window.setTimeout(() => live.current.settle(x.get() - live.current.place(live.current.at)), 250)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => { clearTimeout(timer); el.removeEventListener('wheel', onWheel) }
  }, [x])

  // A voice has no real sound here, so it ends by itself.
  useEffect(() => {
    if (!playing || !active || playing === 'sound') return
    const t = setTimeout(() => setPlaying(''), 6000)
    return () => clearTimeout(t)
  }, [playing, active])
  const player = { playing, toggle: (id: string) => setPlaying((now) => (now === id ? '' : id)) }

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: last }[e.key]
    if (to === undefined) return
    e.preventDefault()
    go(to)
  }
  // Tab into a card that is out of view: bring it in.
  const onFocus = (i: number, e: FocusEvent) => {
    if (!e.target.matches(':focus-visible')) return
    if (i < at) go(i)
    else if (i >= at + size.seen) go(i - size.seen + 1)
  }
  const arrow = (by: number, label: string, d: string) => (
    <button type="button" aria-label={label} aria-disabled={by < 0 ? at === 0 : at === last} onClick={() => go(at + by)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
    </button>
  )

  return (
    <section className="card-rail" data-active={active}>
      <header>
        <span><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 12.5V9a6 6 0 0 1 12 0v3.5M3 11h1.5c.6 0 1 .4 1 1v2c0 .6-.4 1-1 1H4a1 1 0 0 1-1-1zm12 0h-1.5c-.6 0-1 .4-1 1v2c0 .6.4 1 1 1h.5a1 1 0 0 0 1-1z" /></svg></span>
        <p>Immersive listening</p>
        <h2>Shaped for how you listen</h2>
      </header>
      <div ref={view} className="card-rail-view" role="region" aria-roledescription="carousel" aria-label="Ways to listen" tabIndex={0} onKeyDown={onKeyDown}>
        <motion.div ref={track} className="card-rail-track" style={{ x }} drag="x" dragConstraints={{ left: -size.max, right: 0 }} dragElastic={0.1} dragMomentum={false}
          onPointerDownCapture={() => { dragged.current = false }} onDragStart={() => { dragged.current = true }} onDragEnd={() => settle(x.get() - place(at))}
          onClickCapture={(e) => { if (dragged.current) { e.preventDefault(); e.stopPropagation() } }}>
          {CARDS.map((c, i) => (
            <article key={c.caption} onFocus={(e) => onFocus(i, e)}>
              {c.inside(player)}
              <p>{c.caption}</p>
            </article>
          ))}
        </motion.div>
      </div>
      <footer>
        <a href="#" onClick={(e) => e.preventDefault()}>Try it free</a>
        {arrow(-1, 'Previous slide', 'M14.5 18.25 8.25 12l6.25-6.25')}
        {arrow(1, 'Next slide', 'm9.5 18.25 6.25-6.25-6.25-6.25')}
      </footer>
    </section>
  )
}
