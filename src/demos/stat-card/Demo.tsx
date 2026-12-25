import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion, type Variants } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import streaks from './streaks.webp'
import './stat-card.css'

/**
 * STAT CARD
 * A hero with a small pile of white cards in its corner, one big number on each. Two arrows, or four seconds, bring the
 * next one. Copy of the hero of elevenlabs.io/enterprise. Measured at 1280 and 375 wide, and from its shipped code.
 *
 * WHAT IT DOES
 * 1. The number does not count or roll. The whole card changes, so number and sentence are never mixed up.
 * 2. Cards are 380 x 200, corner 16, padding 24. Every card behind is 6% smaller and 26px lower, and that step shrinks
 *    by 12% each time, so the edges peek out by 9, 14 and 17px.
 * 3. Next: the front card lifts towards you. It rises 39px and grows 9% (850ms, cubic-bezier(.3, .9, .2, 1)) but is
 *    invisible after 280ms. The pile steps forward and the same card comes back at the very end of it.
 *    Previous is the reverse: the last card arrives from above, 9% too big, and settles on top.
 * 4. The pile does not run on a fixed curve. On every frame it covers the same share of the distance left. Two thirds
 *    are done in 140ms, nearly all in 600ms.
 * 5. It turns by itself every 4 seconds, but not while you point at it, focus it, have it off screen, or on a phone.
 * 6. On a phone (below 640px) the arrows go and the cards are a swipe row, each 20px narrower than the screen's column.
 *
 * HOW IT WORKS
 * Every card has a depth, 0 is in front. One press changes all depths at once. A card that passes the front or the back
 * gets a new key: the old copy finishes leaving while a new one takes its place. So any number of presses ends right.
 *
 * Differs from the original: own picture, words and numbers (all made up, replace them), Inter Tight instead of their
 * font. The site's menu that lies on top of the picture is left out, its room is kept. Arrow keys also work.
 */

const FACTS = [
  { number: '12M', text: 'calls answered last year across support, sales and daily operations' },
  { number: '48', text: 'teams in 48 cities use the product to talk with their customers in 30 languages' },
  { number: '71%', text: 'of people get their answer in the first call they make' },
  { number: '26', text: 'minutes a day, that is how much time each person on the team gets back' },
  { number: '15', text: 'years of conversation are handled by the team every week' },
]
const N = FACTS.length
const HEIGHT = 200, STEP = 26, SHRINK = 0.06

/** Where a card of this depth sits. Whole steps get 12% smaller each time; a depth below 0 is above the pile. */
function pose(depth: number) {
  let drop = Math.min(depth, 0) * STEP
  for (let i = 0; i < depth; i++) drop += STEP * 0.88 ** i
  // The 290 is their standard card height: shorter cards are pulled up, so the same edge peeks out.
  return { y: drop - (290 - HEIGHT) * depth * SHRINK, scale: 1 - depth * SHRINK }
}

/** Covers the same share of what is left on every frame. `pull`: seconds until two thirds are done. */
const chase = (pull: number) => ({ duration: 0.9, ease: (t: number) => 1 - Math.exp((-t * 0.9) / pull) })
const LIFT = { duration: 0.85, ease: [0.3, 0.9, 0.2, 1] } as const

type How = { dir: number; still: boolean; turn: number }
const cardVariants = (depth: number): Variants => ({
  enter: ({ dir }: How) => ({ ...pose(dir > 0 ? N : -1.5), opacity: 0, zIndex: 10 - depth }),
  rest: ({ still }: How) => ({ ...pose(depth), opacity: 1, zIndex: 10 - depth, transition: still ? { duration: 0 } : { ...chase(0.14), opacity: chase(0.11), zIndex: { duration: 0 } } }),
  exit: ({ dir, still, turn }: How) => ({
    ...(dir > 0 ? { y: -39, scale: 1.09, zIndex: 20 + turn } : { zIndex: 0 }), opacity: 0,
    transition: still ? { duration: 0 } : { ...LIFT, opacity: { ...LIFT, duration: 0.28 }, zIndex: { duration: 0 } },
  }),
})

const phoneQuery = '(max-width: 639px)'
const usePhone = () => useSyncExternalStore((tell) => {
  const query = matchMedia(phoneQuery)
  query.addEventListener('change', tell)
  return () => query.removeEventListener('change', tell)
}, () => matchMedia(phoneQuery).matches)

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const still = !!useReducedMotion(), phone = usePhone()
  const root = useRef<HTMLDivElement>(null)
  const inView = useInView(root)
  const [busy, setBusy] = useState(false) // pointed at or focused
  const [{ front, dir, turn, copy }, set] = useState({ front: 0, dir: 1, turn: 0, copy: FACTS.map(() => 0) })

  const go = (dir: number) => set((now) => {
    const front = (now.front + dir + N) % N, passing = dir > 0 ? now.front : front
    return { front, dir, turn: now.turn + 1, copy: now.copy.map((c, i) => (i === passing ? c + 1 : c)) }
  })
  useAutoplay(autoplay, async ({ wait }) => { for (const d of [1, 1, 1, -1]) { await wait(1200); go(d) } })

  const running = active && inView && !autoplay && !still && !busy && !phone
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => { if (!document.hidden) go(1) }, 4000)
    return () => clearInterval(timer)
  }, [running])

  const onKeyDown = (e: KeyboardEvent) => {
    const dir = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]
    if (!dir || phone) return
    e.preventDefault()
    go(dir)
  }

  const how: How = { dir, still, turn }
  return (
    <section className="stat-card" style={{ backgroundImage: `url(${streaks})` }} aria-labelledby="stat-card-title">
      <div className="stat-card-inner">
        <h2 id="stat-card-title">Your product for business</h2>
        <div className="stat-card-row">
          <div className="stat-card-lead">
            <p>From the first small test to the tools your whole team opens every morning, we set up the product together, with our people next to yours.</p>
            {/* Put your own address here and remove onClick. */}
            <a href="#" onClick={(e) => e.preventDefault()}>Contact sales</a>
          </div>
          <div ref={root} className="stat-card-side" onKeyDown={onKeyDown}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setBusy(true)} onPointerLeave={() => setBusy(false)}
            onFocus={() => setBusy(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setBusy(false) }}>
            <div className="stat-card-arrows">
              <button type="button" aria-label="Previous card" onClick={() => go(-1)}><Chevron d="m5 7.2 4 4 4-4" /></button>
              <button type="button" aria-label="Next card" onClick={() => go(1)}><Chevron d="m5 10.8 4-4 4 4" /></button>
            </div>
            <div className="stat-card-pile" role="group" aria-label="Facts" tabIndex={0} aria-live={running || phone ? 'off' : 'polite'}>
              {phone ? FACTS.map((fact) => <div key={fact.number} className="stat-card-card"><strong>{fact.number}</strong><p>{fact.text}</p></div>) : (
                <AnimatePresence initial={false} custom={how}>
                  {FACTS.map((fact, i) => {
                    const depth = (i - front + N) % N
                    return (
                      <motion.div key={`${i}-${copy[i]}`} className="stat-card-card" aria-hidden={depth !== 0} custom={how} variants={cardVariants(depth)} initial="enter" animate="rest" exit="exit">
                        <strong>{fact.number}</strong>
                        <p>{fact.text}</p>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const Chevron = ({ d }: { d: string }) => (
  <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)
