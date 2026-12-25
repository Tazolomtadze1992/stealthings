import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { useInView, useReducedMotion } from 'motion/react'
import { colour, figures, flowers, landscapes, people, room } from '../../shared/photos'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './category-scatter.css'

/**
 * CATEGORY SCATTER
 * Words in the middle of a dark block, four pictures around them. Picking a word changes all four. Copied from the
 * voices block on elevenlabs.io/v4.
 *
 * MEASURED
 * 1. No picture leaves. The new one is wiped over the old one, inside the same frame, from the bottom left corner to
 *    the top right. The edge of the wipe is a soft diagonal band (47.5 degrees), not a line. It takes 1200ms on
 *    cubic-bezier(.16, 1, .3, 1), so most of it is over in 300ms and the last corner melts in slowly.
 * 2. The four do not start together. Bottom left goes first, then top left, bottom right, top right, 45ms apart.
 * 3. The frames move too. Every word has its own small push (up to 27px sideways, 51px down) and all four frames take
 *    it with the curve and delay of their wipe. Small pictures make about 75% of the move, so flat pictures look as
 *    if they hang at different depths. On a phone the pushes are smaller (16px at most).
 * 4. The words stay still, only their colour changes (200ms). The old text below is gone at once, the new one fades in
 *    for a full second.
 * 5. Play button: on hover the white disc shrinks to 93% and a ring grows out from behind it (80% to 93%, 500ms). While
 *    it plays the ring fills up like a clock. Picking another word stops it.
 * 6. Sizes: frames 255, 210, 255 and 188 wide, always 3:4, corners 2% of the height. Words 24/32, one every 37px.
 *
 * HOW IT WORKS
 * `past` is a short pile of picks. Every frame draws that pile, newest on top with the wipe, and when the wipe is over
 * everything below it is thrown away. Click fast and the wipes run over each other, the last pick ends on top.
 * Narrow: the words become a strip you swipe, the one that stops in the middle is picked, and three pictures stay.
 *
 * Differs from the original: my photos and texts, Inter Tight for the words, and play has no sound: the ring runs for 8
 * seconds and stops. Theirs is as tall as the window minus 128px, this one is 772px (--tall). Reduced motion: pictures
 * and text swap at once and the frames do not move.
 */
const WORDS = [
  { word: 'Narration', text: 'For stories that need time. Calm and even, the same from the first page to the last.', push: [0, 0], narrow: [0, 0], photos: [flowers[0], landscapes[6], people[0], people[3]] },
  { word: 'Conversational', text: 'For the way people speak across a table. Short pauses, small laughs and a natural pace that changes with the answer. Good for helpers, guides and long calls.', push: [14, 46], narrow: [10, 16], photos: [colour[8], flowers[4], people[1], colour[0]] },
  { word: 'Social media', text: 'Made for clips that have three seconds to begin. Quick, bright and clear on a small phone speaker in a noisy room.', push: [-27, 21], narrow: [-2, -10], photos: [colour[1], people[3], colour[9], flowers[3]] },
  { word: 'Character', text: 'A cast for worlds that do not exist yet. Pick a hero, a villain or the old neighbour who knows too much about them.', push: [20, 12], narrow: [12, 15], photos: [people[2], colour[3], figures[7], landscapes[3]] },
  { word: 'Educational', text: 'Patient voices that explain one thing at a time. They leave room to think, repeat the hard part and never sound bored. Good for lessons, courses and museum guides.', push: [-9, 51], narrow: [5, 16], photos: [landscapes[1], flowers[1], colour[2], people[0]] },
  { word: 'Advertisement', text: 'Sure of themselves, but never loud. For a line that has to be heard once and remembered on the way home from work.', push: [-14, 3], narrow: [12, -1], photos: [colour[10], figures[6], flowers[5], people[1]] },
  { word: 'Entertainment', text: 'From deep trailer voices to the friend who cannot finish a joke. Big, playful and a little too much, which is the point. Good for games, shows and parties.', push: [23, 35], narrow: [-5, 16], photos: [room, colour[5], people[0], landscapes[5]] },
  { word: 'Multilingual', text: 'One voice that feels at home in many languages. Natural rhythm, correct stress and the same person in every one of them.', push: [-26, 36], narrow: [8, -8], photos: [landscapes[2], colour[4], people[3], flowers[2]] },
]
const N = WORDS.length

export default function Demo({ active = true, autoplay }: DemoProps) {
  const still = useReducedMotion()
  const root = useRef<HTMLElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const near = useInView(root, { once: true, margin: '200px' })
  const [past, setPast] = useState([{ key: 0, at: 0 }])
  const [playing, setPlaying] = useState(-1)
  const at = past[past.length - 1].at

  const pick = (to: number) => {
    if (to !== at) setPlaying(-1)
    setPast((p) => { const top = p[p.length - 1]; return top.at === to ? p : [...p.slice(-4), { key: top.key + 1, at: to }] })
  }
  const tidy = (key: number) => setPast((p) => p.slice(Math.max(0, p.findIndex((x) => x.key === key))))
  useAutoplay(autoplay, async ({ wait }) => { for (let i = 1; i <= N; i++) { await wait(1300); pick(i % N) } })

  // Load every picture once the block is close, so a wipe never uncovers an empty frame.
  useEffect(() => { if (near) WORDS.forEach((w) => w.photos.forEach((p) => { new Image().src = p.src })) }, [near])

  // Narrow: keep the picked word in the middle of the strip.
  useEffect(() => {
    const el = list.current!, tab = el.children[at] as HTMLElement
    if (el.scrollWidth > el.clientWidth + 1) el.scrollTo({ left: tab.offsetLeft + tab.offsetWidth / 2 - el.clientWidth / 2, behavior: still ? 'auto' : 'smooth' })
  }, [at, still])
  // Narrow: after a swipe stops, the word nearest the middle is the picked one.
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const onScroll = () => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const el = list.current
      if (!el || el.scrollWidth <= el.clientWidth + 1) return
      const middle = el.scrollLeft + el.clientWidth / 2
      const off = ([...el.children] as HTMLElement[]).map((t) => Math.abs(t.offsetLeft + t.offsetWidth / 2 - middle))
      pick(off.indexOf(Math.min(...off)))
    }, 120)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const next = (at + 1) % N, back = (at + N - 1) % N
    const to = { ArrowDown: next, ArrowRight: next, ArrowUp: back, ArrowLeft: back, Home: 0, End: N - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    pick(to)
    ;(list.current!.children[to] as HTMLElement).focus({ preventScroll: true })
  }

  const { push, narrow } = WORDS[at]
  return (
    <section ref={root} className="category-scatter" data-active={active}>
      <div className="category-scatter-stage" style={{ '--wide-x': `${push[0]}px`, '--wide-y': `${push[1]}px`, '--narrow-x': `${narrow[0]}px`, '--narrow-y': `${narrow[1]}px` } as CSSProperties}>
        {[0, 1, 2, 3].map((slot) => (
          <div key={slot} className="category-scatter-frame" data-playing={playing === slot}>
            {past.map(({ key, at }) => (
              <img key={key} src={WORDS[at].photos[slot].src} alt="" decoding="sync" draggable={false} data-new={key > 0} onAnimationEnd={slot === 2 ? () => tidy(key) : undefined} />
            ))}
            <button type="button" aria-label={`${playing === slot ? 'Pause' : 'Play'} ${WORDS[at].word.toLowerCase()} sample ${slot + 1}`} onClick={() => setPlaying(playing === slot ? -1 : slot)}>
              <span />
              <svg viewBox="0 0 56 56" className="category-scatter-ring" aria-hidden="true"><circle cx="28" cy="28" r="26" pathLength="1" onAnimationEnd={() => setPlaying(-1)} /></svg>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {playing === slot ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" strokeWidth="1.5" /> : <path d="M7.3 4.7v14.6L18.7 12z" strokeWidth="3" />}
              </svg>
            </button>
          </div>
        ))}

        <p className="category-scatter-label">Choose from many voices</p>
        <div ref={list} className="category-scatter-list" role="tablist" aria-label="Voice categories" onKeyDown={onKeyDown} onScroll={onScroll}>
          {WORDS.map(({ word }, i) => (
            <button key={word} type="button" role="tab" id={`category-scatter-tab-${i}`} aria-selected={i === at} aria-controls={`category-scatter-text-${i}`} tabIndex={i === at ? 0 : -1} onClick={() => pick(i)}>{word}</button>
          ))}
        </div>
        <div className="category-scatter-texts">
          {WORDS.map(({ word, text }, i) => (
            <div key={word} role="tabpanel" id={`category-scatter-text-${i}`} aria-labelledby={`category-scatter-tab-${i}`} data-on={i === at} inert={i !== at}>
              <p><b>{word} voices</b> {text}</p>
              <a href="#" onClick={(e) => e.preventDefault()}>Use voices</a>
              <a href="#" onClick={(e) => e.preventDefault()}>View more</a>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
