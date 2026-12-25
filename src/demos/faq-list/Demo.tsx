import { useId, useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './faq-list.css'

/**
 * FAQ LIST
 * Heading on the left, questions on the right, a dotted line between them. Copied from the questions block on
 * elevenlabs.io/enterprise.
 *
 * MEASURED
 * 1. A click starts three clocks that end at different times: the space opens for 800ms, the answer arrives in 500ms
 *    and the arrow turns in 500ms. All use cubic-bezier(.16, 1, .3, 1): very fast first, then a long soft landing.
 *    After 120ms the space is already 63% open.
 * 2. The answer comes down 8px while it fades in, so it looks like it was behind the line.
 * 3. Closing is not the same thing backwards. The words go in 200ms, the empty space takes the full 800ms. You never
 *    see a sentence being squeezed.
 * 4. The bottom 12px of the space is faded, so the moving edge never cuts through a line of text.
 * 5. The arrow is not rotated. Its point travels from bottom to top (6.25 units of 24) while the two arms fold through
 *    flat, so for a moment it is almost a straight line.
 * 6. Opening one does not close another.
 * 7. The dots are a 6px wide tile with a 1px dot, at 15% black. Rows are 54.5px apart, 2px of it is the dots.
 *
 * HOW IT WORKS
 * All motion is CSS. React only remembers which rows are open. The height is a grid row that goes from 0fr to 1fr,
 * "from nothing to as tall as the text", so nothing is measured in code. A second click halfway turns everything
 * around from where it is. Sizes follow the width of the section, not the window, so it can sit in any column.
 *
 * Differs from the original: my questions, Inter Tight for the heading, and the browser's "find on page" does not open
 * closed answers (theirs does). Reduced motion: rows open and close at once.
 */
const ITEMS = [
  { q: 'Which payment methods and currencies can our whole team use?', a: 'You can pay by card, bank transfer or invoice. Every plan is billed in the currency you choose when you sign up, and you can switch it once a year. Teams with several offices can keep a separate payment method for each one.' },
  { q: 'Can the editor work with our existing files and folders?', a: 'Yes. Connect a shared drive, drop in a folder or paste a link. Files stay where they are, and changes are saved back to the same place. You can also bring a project in as a copy if you want to try something first.' },
  { q: 'Do you offer hands-on support for teams that are getting started?', a: 'Yes. Someone from our team joins your first sessions, helps you move older projects over and stays until everyone has published something. After that you can book time whenever you need it. Recorded lessons and written guides are there for people who join later or prefer to learn alone.' },
  { q: 'Can you support large-scale publishing with several running projects? What happens on busy days?', a: 'Yes. Projects are kept apart, so one busy team does not slow down another. When many people publish at the same moment the work is placed in a queue, and each person can see where they are in it.' },
  { q: 'Can we place the finished pages on our own site?', a: 'Yes. Copy one line of code into any page, or download the files and host them yourself. Both ways keep your fonts, colours and links, and you can update a page later without touching the code again.' },
  { q: 'Where is our work stored, and who is able to open and change it?', a: 'You choose the region when you create a workspace. Only people you invite can open it, and you decide who can read, comment or edit. You can see every change and take back access at any moment.' },
  { q: 'How long does it take to get started?', a: 'Most small teams start on the same day. Larger teams usually begin with one project, see how it goes and then bring in the rest step by step. We help you plan the order, so nobody has to stop their current work, and you can keep both the old and the new version open while you move.' },
]

export default function Demo({ autoplay }: DemoProps) {
  const id = useId()
  const [open, setOpen] = useState<number[]>([])
  const toggle = (i: number) => setOpen((now) => (now.includes(i) ? now.filter((o) => o !== i) : [...now, i]))
  useAutoplay(autoplay, async ({ wait }) => {
    for (const rows of [[0], [0, 1], [1], []]) { await wait(1100); setOpen(rows) }
  })

  return (
    <section className="faq-list">
      <div className="faq-list-frame">
        <h2>Frequently asked questions</h2>
        <div>
          {ITEMS.map(({ q, a }, i) => {
            const isOpen = open.includes(i)
            return (
              <div key={q} className="faq-list-row" data-open={isOpen}>
                <h3>
                  <button type="button" id={`${id}q${i}`} aria-expanded={isOpen} aria-controls={`${id}a${i}`} onClick={() => toggle(i)}>
                    <span>{q}</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><g><path d="M0 0H-8.84" /><path d="M0 0H8.84" /></g></svg>
                  </button>
                </h3>
                <div className="faq-list-space" id={`${id}a${i}`} role="group" aria-labelledby={`${id}q${i}`} inert={!isOpen}>
                  <div><p>{a}</p></div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
