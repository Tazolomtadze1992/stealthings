import { useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import type { DrawingProps } from './Board'
import { Globe } from './drawings/Globe'
import { Growth } from './drawings/Growth'
import { Lines } from './drawings/Lines'
import { Circles } from './drawings/Circles'
import { Search } from './drawings/Search'
import { Keypad } from './drawings/Keypad'
import { Chat } from './drawings/Chat'
import { Momentum } from './drawings/Momentum'
import './ag-principles.css'

/**
 * EIGHT DRAWINGS ON BLUE
 * Eight principles on one blue panel. Each has a small drawing in thin white lines that acts the sentence out.
 *
 * HOW IT WORKS
 * 1. One set of rules makes eight different drawings a family: the same 320 x 240 board, white lines exactly 1px wide,
 *    the same fine dots (1.71 on, 2.57 off), almost no fill. Dotted means "possible" or "before", solid means "it happened".
 * 2. Each drawing waits at its first frame until 60% of it is on screen, then plays. Once it is fully off screen it goes
 *    back to the start, so you always see the beginning.
 * 3. One curve does most of the work: gentle start, quick middle, soft end. Only small things pop in (buttons, points),
 *    and those take 0.2 to 0.35s.
 * 4. Loops are long, 4 to 28 seconds, with real rests in them. Eight things can live on one page without shouting.
 * 5. A dotted line cannot be "drawn" with the usual dash trick, because its dashes are already in use. So a thick solid
 *    line is drawn in a mask (a stencil) on top, and uncovers the dots as it goes.
 * 6. The globe is a canvas and can be turned by hand with a mouse.
 *
 * Each drawing is its own file in `drawings/`, and needs only `Board.tsx` next to it. All timings are in seconds, read
 * from the original's own code.
 * Reduced motion: every drawing stands still at the moment it is complete.
 * Differs from the original: my words, Inter Tight instead of their font, the land on the globe is drawn by hand, the
 * globe is a canvas instead of an SVG path. With a mouse away from the gallery tile the drawings show whole and still.
 */
const PRINCIPLES: [string, string, (p: DrawingProps) => React.ReactNode][] = [
  ['Residents first', 'Our job is simple: make coming home feel easy. Unreasonable care is the way we like to work.', Globe],
  ['Steady progress matters more than a head start', 'Nobody is good at all of it, but anyone can get better at it. A little more every single day.', Growth],
  ['Leave the old way behind', 'The way it was always done is not ours to keep. We set our own bar, and then raise it every year.', Lines],
  ['Looks are only half the beauty', 'A product that works is not enough, it should be a joy to use.', Circles],
  ['Write it all down, always', 'We keep every decision where the whole company can find it, and publish it whenever that helps a customer.', Search],
  ['Keep on learning', 'Learning is not a side project, it’s the job itself. Comfort is not the goal. Our team is always trying out new corners of the trade. No closed doors.', Keypad],
  ['Honest words keep us going', 'When people stop telling us, we stop improving. We want it early, often, and kind. That goes for customers and team mates alike.', Chat],
  ['Ride the momentum', 'Move with the pace, focus and energy of a team on a roll. Zero patience for good enough. For us, speed is care. We want it done today, 10 out of 10.', Momentum],
]

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  // A new "take" starts every drawing again from its first frame.
  const [take, setTake] = useState(0)
  const [was, setWas] = useState(autoplay)
  if (was !== autoplay) { setWas(autoplay); if (autoplay) setTake(take + 1) }

  return (
    <div className="ag-principles">
      <section className="ag-principles__panel" aria-labelledby="ag-principles-title">
        <div className="ag-principles__inner">
          <h2 id="ag-principles-title">Working principles <span>we come back to every week</span></h2>
          <ol>
            {PRINCIPLES.map(([title, text, Drawing]) => (
              <li key={title}>
                <div className="ag-principles__art"><Drawing active={active} take={take} /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  )
}
