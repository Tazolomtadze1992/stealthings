/**
 * Money burst — one amount in a sentence lifts out of the line, slams back, and banknotes burst from behind it,
 * hang in the air in slow motion and fade. Swipe the mouse through them and they get knocked away.
 * Rebuilt from Lorenzo Dossi and Tom Parkes' shipped code (elevenlabs.io/creative/thesearch, "MoneyStamp").
 *
 * HOW IT WORKS
 * 1. The stamp is plain CSS on the word itself, so the text stays real text (money-burst.css): out in 0.24s, then
 *    it reappears 2.6x large, blurred, rotated -8deg above the line and falls back with an accelerating curve
 *    (.5,0,.9,.5), landing at 0.88s. No bounce: the hit is sold by what happens around it.
 * 2. At 0.88s the whole sentence shakes (0.45s, five ever smaller offsets) and the notes start. That shared
 *    moment is the trick: three cheap things on one frame read as one heavy thing.
 * 3. The notes are not simulated live. Before anything moves, each flight is computed with falling-paper
 *    physics and 27 of them are AIMED: launches are tried until the note ends in a hand-placed cloud around the
 *    word (flight.ts). So it is chaotic on the way and composed at the end.
 * 4. Slow motion: after 0.25s time eases down to 32% speed. The burst is violent, the hang is calm.
 * 5. Each note is a bent sheet in WebGL (paper.ts): arc + S-curve + fluttering ends, lit from the top left,
 *    with motion blur and soft shadows on the notes behind. For 0.18s notes are hidden where they overlap the
 *    word, so they seem to come from behind it.
 * 6. A mouse moving faster than 60px/s knocks notes out of their flight: they take 80% of its speed, spin, bend
 *    where they were hit, fall and fade within a second.
 *
 * REDUCED MOTION: nothing plays; it is just a sentence.
 *
 * DIFFERS FROM HIS: the note is a generic one drawn on a canvas (his is a scanned bill); my sentence; his plays
 * once when scrolled into view, here the amount is also a button that replays it (click, Enter, Space); no
 * still-image fallback when WebGL2 is missing (then only the stamp plays).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { startPaper } from './paper'
import './money-burst.css'

const IMPACT_MS = 880 // the shake's delay: the moment the word lands

export default function MoneyBurst({ active = true, autoplay }: DemoProps) {
  const root = useRef<HTMLSpanElement>(null)
  const word = useRef<HTMLSpanElement>(null)
  const [run, setRun] = useState(0) // each run mounts a fresh canvas
  const [live, setLive] = useState(false) // is a run's canvas mounted
  const [stamp, setStamp] = useState<'wait' | 'play'>('wait')
  const reduced = useReducedMotionQuery()
  const played = useRef(false)

  const play = useCallback(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setStamp('wait'); setLive(true); setRun((n) => n + 1)
  }, [])
  // Like his: the first time it is a quarter on screen (and active), it plays by itself.
  useEffect(() => {
    if (!active || autoplay || played.current || !root.current) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !played.current) { played.current = true; play() } }, { threshold: 0.25 })
    io.observe(root.current)
    return () => io.disconnect()
  }, [active, autoplay, play])
  useAutoplay(autoplay && active, async ({ wait }) => { played.current = true; play(); await wait(4800) })

  return (
    <p className="money-burst">
      <span ref={root} data-stamp={stamp === 'play' && !reduced ? 'play' : 'wait'}>
        <span className="money-burst-shake">
          This spring we&rsquo;re giving away{' '}
          <span className="relative inline-block max-w-full indent-0">
            <span
              ref={word}
              role="button"
              tabIndex={0}
              aria-label="$250K. Replay the effect."
              className="money-burst-word"
              onClick={() => { if (!getSelection()?.toString()) play() }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play() } }}
            >
              $250K
            </span>
            {live && !reduced && (
              <span inert className="absolute top-1/2 left-1/2" style={{ height: '6.9375rem', width: '11.6875rem', transform: 'translate(calc(-50% - 0.625rem), calc(-50% + 0.3rem))' }}>
                <Notes key={run} active={active} root={root} word={word} onReady={() => setStamp('play')} onDone={() => setLive(false)} />
              </span>
            )}
          </span>{' '}
          to the teams behind the boldest short films of the year.
        </span>
      </span>
    </p>
  )
}

/** The canvas for one run. It is 12rem larger than his layout box on every side, which is as far as notes fly. */
function Notes({ active, root, word, onReady, onDone }: { active: boolean; root: React.RefObject<HTMLSpanElement | null>; word: React.RefObject<HTMLSpanElement | null>; onReady: () => void; onDone: () => void }) {
  const box = useRef<HTMLSpanElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const paper = useRef<ReturnType<typeof startPaper> | null>(null)
  const impact = useRef(Infinity)
  const cb = useRef({ onReady, onDone })
  useEffect(() => { cb.current = { onReady, onDone } })
  useEffect(() => {
    if (!canvas.current || !box.current || !word.current) return
    const p = startPaper({
      canvas: canvas.current, box: box.current, word: word.current,
      impactAt: () => impact.current,
      onReady: () => {
        cb.current.onReady() // flips data-stamp to "play": the CSS animations start on the next frame
        requestAnimationFrame(() => {
          // Read the real start of the shake from the browser, so notes and shake share a frame.
          const shake = root.current?.getAnimations({ subtree: true }).find((a) => a instanceof CSSAnimation && a.animationName.includes('shake'))
          const delay = Number(shake?.effect?.getTiming().delay ?? IMPACT_MS), at = Number(shake?.currentTime ?? 0)
          impact.current = performance.now() + Math.max(0, delay - at)
          p.wake()
        })
      },
      onDone: () => cb.current.onDone(),
    })
    paper.current = p
    return () => { p.dispose(); paper.current = null }
  }, [root, word])
  useEffect(() => { paper.current?.setActive(active) }, [active])
  return (
    <>
      <span ref={box} className="absolute inset-0 opacity-0" />
      <canvas ref={canvas} className="absolute -top-48 -left-48" style={{ height: 'calc(100% + 24rem)', width: 'calc(100% + 24rem)' }} />
    </>
  )
}

function useReducedMotionQuery() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync(); mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return reduced
}
