import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './ruler-timeline.css'

/**
 * RULER TIMELINE
 * A ruler where some marks are events. The picked mark grows tall, its name stands above and its words below.
 * Original: elevenlabs.io, the gray panel under "Research that redefines human technology interaction".
 *
 * MEASURED at 1280 wide
 * Panel 1126 x 496, corners 16, padding 96 and 64, a half pixel line inside. Heading 32/36, text beside it 15/22.
 * Ruler 760 x 142 with a faint mark every 9px, round arrows of 40px on both sides, 28px away.
 * An event is a black mark of 1 x 9px. The picked one stretches in place to 1.5 x 124px and gets a ring of 19 x 142px.
 * Name 16/24, words 14/21 in a 256px column, 16px away from the ring. The date is gray, 16px lower.
 * On a phone: panel 317 x 416, corners 12, ruler 248, words centred on the panel, arrows side by side under them.
 *
 * HOW IT WORKS
 * 1. Nothing travels. The old mark shrinks while the new one grows, both 300ms, cubic-bezier(.4, 0, .2, 1). It reads as
 *    one thing that moved.
 * 2. Pointing is enough, no click. Each event listens in a zone of 19px, the size of the ring. Between events nothing
 *    happens, and there is no dragging.
 * 3. The new words wait for the mark: 100, 150 and 200ms from top to bottom, each sliding 4px out of the ruler.
 *    The old words start to leave at once. Sweep across ten events and only the last one gets to speak.
 * 4. Every event is pulled to the nearest faint mark by CSS round(), so it always sits on the ruler, at any width.
 * 5. Arrows and arrow keys go round: after the last event comes the first. It starts at the last one.
 *
 * Differs from the original: my own events and font. Home and End keys are added.
 */

/** `at` is the place on the ruler: 45 is the left end, -45 the right end. */
const EVENTS = [
  { at: 45, name: 'First model', date: 'Jan 2023', text: 'One voice, one language and a lot of patience.' },
  { at: 38.089, name: 'Voice library', date: 'Apr 2023', text: 'A place to browse, save and share voices.' },
  { at: 5.96859, name: 'Long form', date: 'Aug 2024', text: 'Whole chapters in a single pass, with the same tone from start to end.' },
  { at: 0.471204, name: 'Low latency', date: 'Oct 2024', text: 'The first sound arrives before you notice the wait.' },
  { at: -7.30366, name: 'Transcripts', date: 'Feb 2025', text: 'Speech goes in, clean text with speaker names comes out.' },
  { at: -12.0942, name: 'Second model', date: 'Apr 2025', text: 'Richer delivery, more languages and better control over pauses, pace and the way a sentence ends.' },
  { at: -19.7906, name: 'Music', date: 'Aug 2025', text: 'Full songs from one short description.' },
  { at: -24.4241, name: 'Live captions', date: 'Oct 2025', text: 'Words on screen while the sentence is still being spoken.' },
  { at: -27.2513, name: 'Sound effects', date: 'Dec 2025', text: 'Footsteps, rain and doors, made to order.' },
  { at: -35.1832, name: 'Dubbing', date: 'Apr 2026', text: 'The same speaker, now in another language.' },
  { at: -35.3403, name: 'Voice design', date: 'Apr 2026', text: 'Describe a voice and hear it a moment later.' },
  { at: -45, name: 'Third model', date: 'Sep 2026', text: 'Our quickest and most expressive voices so far.' },
]
const N = EVENTS.length

const Arrow = ({ back }: { back?: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={back ? 'm12 4.75-5.25 5.25 5.25 5.25' : 'm8 4.75 5.25 5.25-5.25 5.25'} /></svg>
)

export default function Demo({ autoplay }: DemoProps) {
  const [at, pick] = useState(N - 1)
  const ruler = useRef<HTMLDivElement>(null)
  const id = useId()

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: (at + 1) % N, ArrowLeft: (at + N - 1) % N, Home: 0, End: N - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    pick(to)
    ;(ruler.current!.children[to] as HTMLElement).focus({ preventScroll: true })
  }
  useAutoplay(autoplay, async ({ wait }) => {
    for (const i of [8, 6, 5, 3, 2, 1, 0, 2, 4, 7, 9, 11]) { pick(i); await wait(900) }
  })

  return (
    <section className="ruler-timeline" aria-labelledby={`${id}h`}>
      <div className="ruler-timeline-inner">
        <header>
          <h2 id={`${id}h`}>Every release that changed how our product sounds</h2>
          <p>We publish in small steps and learn something from each one. This is the short history of the work so far, from the very first model to the one that people use every day for books, films and phone calls.</p>
        </header>
        <div className="ruler-timeline-panel">
          <button type="button" className="ruler-timeline-arrow" data-back aria-label="Previous" onClick={() => pick((i) => (i + N - 1) % N)}><Arrow back /></button>
          <div className="ruler-timeline-stage">
            <div ref={ruler} className="ruler-timeline-ruler" role="tablist" aria-labelledby={`${id}h`} onKeyDown={onKeyDown}>
              {EVENTS.map((e, i) => (
                <button key={e.name} id={`${id}t${i}`} type="button" role="tab" aria-label={`${e.name}, ${e.date}`} aria-selected={i === at} aria-controls={`${id}p${i}`} tabIndex={i === at ? 0 : -1}
                  onPointerEnter={() => pick(i)} onClick={() => pick(i)} style={{ '--at': `${e.at}%` } as CSSProperties}><i /></button>
              ))}
            </div>
            {EVENTS.map((e, i) => (
              <div key={e.name} id={`${id}p${i}`} className="ruler-timeline-event" role="tabpanel" aria-labelledby={`${id}t${i}`} aria-hidden={i !== at} data-on={i === at} style={{ '--at': `${e.at}%` } as CSSProperties}>
                <h3>{e.name}</h3>
                <div><p>{e.text}</p><p>{e.date}</p></div>
              </div>
            ))}
          </div>
          <button type="button" className="ruler-timeline-arrow" aria-label="Next" onClick={() => pick((i) => (i + 1) % N)}><Arrow /></button>
        </div>
      </div>
    </section>
  )
}
