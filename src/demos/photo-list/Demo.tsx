import { useRef, useState, type KeyboardEvent } from 'react'
import { figures, landscapes, people, room } from '../../shared/photos'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './photo-list.css'

/**
 * PHOTO LIST
 * A list of names beside one photo. The picked name is black and opens its text and button, the others are pale words.
 * Copy of "Built for the requirements of your industry" on elevenlabs.io/enterprise. Measured at 1280 and 375 wide.
 *
 * WHAT IT DOES
 * 1. Moves on click, no timer. Photo 557 x 557, corner 16. Names 24px, 49px from one to the next. The list stays
 *    centred beside the photo.
 * 2. The opening row grows from 0 to its full height while the old one shrinks, both 800ms, cubic-bezier(.16, 1, .3, 1):
 *    almost there after 250ms, then a long soft landing. Rows between the two slide as one block.
 * 3. The words are quicker than the space. Old text: gone in 200ms. New text: waits 100ms, then fades in and drops 7px
 *    into place in 350ms. The lower 12px of a row is a soft fade, so text is never cut by a hard edge.
 * 4. The name changes colour in 150ms. Colour is the only mark of the picked row.
 * 5. The new photo fades in over 300ms. The old one is gone on the first frame, so the pale ground shows for a moment.
 * 6. Below 1024px it is a swipe row of cards: photo, name, text, button. A card is 97% wide, so the next one peeks in.
 *
 * HOW IT WORKS
 * Plain CSS on one data attribute. The height runs on `grid-template-rows: 0fr` to `1fr`, which needs no measuring. Each
 * photo belongs to its row: beside the list it is placed over the right half, in the swipe row it simply stands on top.
 * CSS heads for the new state from wherever it is, so fast clicks always end right.
 *
 * Differs from the original: own photos and words, Inter Tight instead of their font. Arrow keys also work.
 */

const ITEMS = [
  { name: 'Financial services', photo: figures[11], text: 'Made for careful work, with clear rules for every step and a record of who changed what.' },
  { name: 'Healthcare', photo: people[3], text: 'Keeps private things private, and fits the systems your reception already uses every day.' },
  { name: 'Technology', photo: room, text: 'Quick to start and simple to connect, with clean building blocks for your own product team.' },
  { name: 'Telecommunications', photo: landscapes[1], text: 'Answers many calls at the same moment, and passes the hard ones to the right person.' },
  { name: 'Retail & e-commerce', photo: people[1], text: 'Helps people find, compare and return things in any season, at any hour of the day.' },
  { name: 'Government', photo: landscapes[6], text: 'Plain answers for everyone, in many languages, with hosting in the region you choose.' },
]
const N = ITEMS.length

export default function Demo({ autoplay }: DemoProps) {
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(0)
  useAutoplay(autoplay, async ({ wait }) => { for (const i of [2, 4, 3, 0]) { await wait(1500); setOpen(i) } })

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const to = { ArrowDown: (i + 1) % N, ArrowUp: (i + N - 1) % N, Home: 0, End: N - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    setOpen(to)
    list.current!.querySelectorAll<HTMLElement>('h3 button')[to].focus()
  }

  return (
    <section className="photo-list" aria-labelledby="photo-list-title">
      <div className="photo-list-frame">
        <h2 id="photo-list-title">Ready for the daily work of your industry</h2>
        <div ref={list} className="photo-list-rows">
          {ITEMS.map((item, i) => (
            <div key={item.name} className="photo-list-item" data-open={i === open || undefined}>
              <div className="photo-list-photo"><img src={item.photo.src} alt={item.photo.alt} draggable={false} /></div>
              <h3><button type="button" aria-expanded={i === open} aria-controls={`photo-list-${i}`} onClick={() => setOpen(i)} onKeyDown={(e) => onKeyDown(e, i)}>{item.name}</button></h3>
              <div id={`photo-list-${i}`} className="photo-list-fold">
                <div>
                  <div className="photo-list-text">
                    <p>{item.text}</p>
                    {/* Put your own address here and remove onClick. */}
                    <a href="#" aria-label={`Learn more: ${item.name}`} onClick={(e) => e.preventDefault()}>Learn more</a>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
