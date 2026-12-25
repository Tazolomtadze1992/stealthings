import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { colour, people } from '../../shared/photos'
import './ck-quotes.css'

/**
 * QUOTE CAROUSEL
 * One quote in the middle, its neighbours half faded at the sides, and a small bar below with two arrows and a line per quote.
 *
 * HOW IT WORKS
 * 1. The three quotes stand in the row three times. You always look at the middle set. Before a step would leave it, the row jumps by
 *    exactly one set, which nobody can see, and then moves on. So it never ends and never runs back.
 * 2. The row follows a spring (stiffness 300, damping 30). A new press only changes where it is heading, the speed stays.
 * 3. The line of the current quote grows to five times the others' share, with a bouncier spring (180, 18). It shows where you are, it
 *    is not a clock: on the site the carousel never moves by itself.
 * 4. The middle card has a shadow that fades in and out in 0.7s. That is its only change.
 * 5. Ways to move it: the arrows, a line (goes the shorter way round), a press on a neighbour, a swipe of more than 50px, and the arrow
 *    keys. As on the site the card does not follow the finger, the step happens when you let go.
 *
 * Measured on the live site: sizes, springs, the swipe distance and the fade at the sides.
 * Differs from the original: companies, logos, people and words are made up. The arrow keys are ours. Only in the
 * gallery, while the tile is pointed at, the quotes change by themselves.
 */
const QUOTES: { text: string; name: string; role: string; face: string; logo: string; mark: ReactNode }[] = [
  { text: 'We shipped two-step sign-in, single sign-on and teams to our customers in a fraction of the time. Now we pass every security check that big clients send us.', name: 'Nina Harlow', role: 'CTO, Fernbox', face: people[0].thumb, logo: 'Fernbox', mark: <path d="M3 21V11a8 8 0 0 1 8-8h10v4a8 8 0 0 1-8 8H9v6Z" /> },
  { text: 'Adding passkeys, SAML and phone numbers with Tessera was super easy. I had a working version on the same day, and my editor wrote half of it from the docs.', name: 'Theo Marsh', role: 'CTO, Halden', face: people[3].thumb, logo: 'halden', mark: <path d="M3 3h5v7h8V3h5v18h-5v-7H8v7H3Z" /> },
  { text: 'Tessera took the pain out of accounts for us. Setting up many teams with their own sign-in was surprisingly simple, changing the look was quick, and bringing people on board just worked. It is the kind of thing that we would otherwise have had to build ourselves.', name: 'Ola Brandt', role: 'Co-Founder & CTO, Northlane', face: colour[5].thumb, logo: 'northlane', mark: <path d="M12 2a10 10 0 1 0 10 10h-5a5 5 0 1 1-5-5ZM15 2v7h7a7 7 0 0 0-7-7Z" /> },
]
const N = QUOTES.length
const ROW = [...QUOTES, ...QUOTES, ...QUOTES]

export default function Demo({ autoplay = false }: DemoProps) {
  const [at, setAt] = useState(0), still = !!useReducedMotion()
  const view = useRef<HTMLDivElement>(null), place = useRef(N), down = useRef<{ x: number; y: number } | null>(null), swiped = useRef(false), x = useMotionValue(0)
  // How far apart two cards are, and where the row must be to have card `i` in the middle.
  const measure = useCallback(() => {
    const [a, b] = view.current!.querySelectorAll<HTMLElement>('.ck-quotes-card'), step = b.offsetLeft - a.offsetLeft
    return { step, to: (i: number) => view.current!.clientWidth / 2 - a.offsetWidth / 2 - i * step }
  }, [])
  useEffect(() => {
    const watch = new ResizeObserver(() => { x.stop(); x.jump(measure().to(place.current)) })
    watch.observe(view.current!)
    return () => watch.disconnect()
  }, [measure, x])

  const go = useCallback((by: number) => {
    const { step, to } = measure(), set = place.current < N ? 1 : place.current >= 2 * N ? -1 : 0, speed = x.getVelocity()
    if (set) { place.current += set * N; x.jump(x.get() - set * N * step) }
    place.current += by; setAt(((place.current % N) + N) % N)
    if (still) x.jump(to(place.current))
    else animate(x, to(place.current), { type: 'spring', stiffness: 300, damping: 30, velocity: speed })
  }, [measure, still, x])
  const goTo = (i: number) => { let by = i - at; if (by > N / 2) by -= N; if (by < -N / 2) by += N; if (by) go(by) }
  useAutoplay(autoplay, async ({ wait }) => { await wait(1100); go(1); await wait(1100) })

  const press = (i: number) => { if (swiped.current) return; const by = i - place.current; if (Math.abs(by) === 1) go(by) }
  return (
    <section className="ck-quotes" aria-roledescription="carousel" aria-label="What customers say" onKeyDown={(e) => { const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (by) { e.preventDefault(); go(by) } }}>
      <div className="ck-quotes-frame">
        <i className="ck-quotes-node" /><i className="ck-quotes-node" />
        <h2>Trusted by startups and the world&rsquo;s largest companies</h2>
        <div ref={view} className="ck-quotes-view"
          onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY }; swiped.current = false }} onPointerCancel={() => { down.current = null }}
          onPointerUp={(e) => { const d = down.current; down.current = null; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - d.y)) { swiped.current = true; go(dx < 0 ? 1 : -1) } }}>
          <motion.div className="ck-quotes-row" style={{ x }} aria-hidden="true">
            {ROW.map((q, i) => (
              <figure key={i} className="ck-quotes-card" data-on={i % N === at} onClick={() => press(i)}>
                <span className="ck-quotes-logo"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">{q.mark}</svg>{q.logo}</span>
                <blockquote>{q.text}</blockquote>
                <figcaption><img src={q.face} alt="" draggable={false} /><b>{q.name}</b><small>{q.role}</small></figcaption>
              </figure>
            ))}
          </motion.div>
        </div>
        <div className="ck-quotes-bar">
          <button type="button" aria-label="Previous quote" onClick={() => go(-1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7 4 3 8l4 4" /></svg></button>
          <div className="ck-quotes-lines">
            {QUOTES.map((q, i) => <motion.button key={q.name} type="button" aria-label={`Quote ${i + 1} of ${N}: ${q.logo}`} aria-current={at === i} onClick={() => goTo(i)} initial={false} animate={{ flexGrow: at === i ? 5 : 1 }} transition={still ? { duration: 0 } : { type: 'spring', stiffness: 180, damping: 18, mass: 1 }}><i /></motion.button>)}
          </div>
          <button type="button" aria-label="Next quote" onClick={() => go(1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg></button>
        </div>
        {/* Every card is there three times, so a screen reader gets the current quote from here instead. */}
        <span className="ck-quotes-say" aria-live={autoplay ? 'off' : 'polite'}>{`${QUOTES[at].name}, ${QUOTES[at].role}: ${QUOTES[at].text}`}</span>
      </div>
    </section>
  )
}
