import { useId, useRef, useState, type ReactNode } from 'react'
import { useInView } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './line-figures.css'

/**
 * LINE FIGURES
 * Seven thin line drawings that stand where a photo would be: geometry instead of illustration.
 * Originals: "Safety, built in" on elevenlabs.io, the startup block on elevenlabs.io/pricing, and the three cells under
 * the heading on elevenlabs.io/agents.
 *
 * MEASURED at 1280 wide
 * Cards: 367 x 417, 12px apart, corners 16. The drawing is 196 square, 60% of the inner width. Title 17/25, text 15/22.
 * Boxes: drawing 543 x 453 beside a column of 479. Heading 32/36, facts 17/25 and 15/22, 80px between the parts.
 * Cells: three of 383 with half see-through lines between. Drawing 383 x 227, text 48px in, 15/22 and 14/21.
 * Every line is .75px. Dotted lines are round dots 4px apart. Nothing is filled except the faint floor of the boxes.
 * On a phone: the cards become a row you swipe, 285 wide and 8px apart. The boxes go under the text. Cells stack.
 *
 * HOW IT WORKS
 * 1. The cards and cells do not move at all, also not on hover. They are still pictures.
 * 2. Only the stacked boxes arrive: they fade in and shrink from 1.025 to 1 in 700ms, cubic-bezier(.31, .325, 0, .92),
 *    once, when you reach them.
 * 3. The boxes look see-through because each one is painted from the floor up: floor, back edges, then a half see-through
 *    lid over them. So the same gray line is lighter under the lid.
 *
 * Differs from the original: redrawn by me as SVG, my own words and font. The three groups come from three pages.
 */

const Dots = ({ d }: { d: string }) => <path className="line-figures-dots" d={d} />

const CARDS: { title: string; text: string; art: ReactNode }[] = [
  { title: 'Screening', text: 'Every upload is checked by software and then by people.', art: <>
    <Dots d="M88.3 148V16M.5 148H196M88.3 148 45.8 191" />
    <ellipse cx="45.9" cy="114.8" rx="14.4" ry="55.2" /><ellipse cx="157" cy="94.4" rx="23.5" ry="90" />
    <path d="M54.8 70.5 88.3 148 48.8 169M143 23 88.3 148l65 34.4" />
  </> },
  { title: 'Responsibility', text: 'An account that breaks the rules is closed, and stays closed.', art: <>
    <path d="M6 42.2h139.7V182H6ZM75.2 42.2V182M6 112.2h139.7M50 14.5h139.7v139.7H50ZM119.2 14.5v139.7M50 84.3h139.7" />
    <path d="m6 42.2 44-27.7M75.2 42.2l44-27.7M145.7 42.2l44-27.7M6 112.2l44-27.9M145.7 112.2l44-27.9M6 182l44-27.8M75.2 182l44-27.8M145.7 182l44-27.8" />
    <Dots d="M50 14.5 145.7 182M189.7 14.5 6 182M6 42.2l183.7 112" />
  </> },
  { title: 'Origin', text: 'Each file carries a quiet mark that tells where it was made.', art: <>
    {[108.2, 122.7, 138, 152.7, 167, 181].map((right) => <circle key={right} cx={(right + 1.2) / 2} cy="98.2" r={(right - 1.2) / 2} />)}
    <circle className="line-figures-dots" cx="98.2" cy="98.2" r="97" />
  </> },
]

/** One see-through box. x: half of its width, top: its back corner, h: its height. All three stand on one middle line. */
const Box = ({ x, top, h }: { x: number; top: number; h: number }) => {
  const c = 271, y = x * 0.5775 // the slope of an isometric edge
  const lid = `M${c} ${top} ${c - x} ${top + y} ${c} ${top + 2 * y} ${c + x} ${top + y}Z`
  return <>
    <path className="line-figures-page" d={`M${c} ${top} ${c - x} ${top + y}v${h}L${c} ${top + 2 * y + h} ${c + x} ${top + y + h}v${-h}Z`} />
    <path className="line-figures-floor" d={lid} transform={`translate(0 ${h})`} />
    <path strokeWidth=".75" d={`M${c - x} ${top + y + h} ${c} ${top + h}l${x} ${y}M${c} ${top + h}v${-h}`} />
    <path className="line-figures-lid" d={lid} />
    <path strokeWidth=".5" d={`M${c - x} ${top + y} ${c} ${top + 2 * y}l${x} ${-y}M${c} ${top + 2 * y}v${h}`} />
    <path d={`M${c} ${top} ${c - x} ${top + y}v${h}L${c} ${top + 2 * y + h} ${c + x} ${top + y + h}v${-h}Z`} />
  </>
}

const CELLS: { title: string; text: string; art: ReactNode }[] = [
  { title: 'Answer people sooner', text: 'Most questions are the same ten questions. Let the assistant take those, day and night, and leave the hard ones to your team.', art: <>
    <path d="M102 180C135 178 160 140 183.5 116.5S240 61 278 60.7" stroke="url(#line-figures-fade)" strokeWidth="1.1" />
    <Dots d="M108 180c42 1 67-22 87-35s50-32 88-32" />
    <circle className="line-figures-gap" cx="183.5" cy="116.5" r="7" /><circle className="line-figures-hole" cx="183.5" cy="116.5" r="3" strokeWidth="1.25" />
    <circle className="line-figures-gap" cx="235.8" cy="72.2" r="7" /><circle className="line-figures-dot" cx="235.8" cy="72.2" r="3.4" />
    <text x="172.5" y="100.5" data-soft>Good</text><text x="225" y="55">Great</text>
  </> },
  { title: 'Bring more people in', text: 'Call back everyone who asked for it and remind those who left half way. The talk stays just as friendly and patient the hundredth time.', art: <>
    {[197, 221.2, 245.5].map((right) => <circle key={right} data-soft cx={(right + 112) / 2} cy="112.5" r={(right - 112) / 2} />)}
    <Dots d="M101.5 112.5h183" />
    {[197, 221.2, 245.5].map((right) => <circle key={right} className="line-figures-dot" data-soft cx={right} cy="112.5" r="1.3" />)}
    <circle cx="190.5" cy="112.5" r="78.5" strokeWidth="1.1" />
    <circle className="line-figures-dot" cx="112" cy="112.5" r="2.4" /><circle className="line-figures-dot" cx="269" cy="112.5" r="2.4" />
  </> },
  { title: 'Save hours of work', text: 'Bookings, reminders and simple requests run by themselves. Many calls can happen side by side, in the time that a single one used to take.', art: <>
    <path d="M117 112.8h62.5M191 112.8h75" strokeWidth="1.1" />
    <Dots d="m118 45.5 63 63M118 181l63-63" />
    <circle className="line-figures-dot" cx="185.2" cy="112.8" r="2.4" />
    {[[113.7, 112.8], [269.2, 112.8], [113, 40.5], [113, 186]].map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r="3.2" />)}
  </> },
]

export default function Demo({ autoplay }: DemoProps) {
  const boxes = useRef<SVGSVGElement>(null)
  const seen = useInView(boxes, { once: true, amount: 0.2 })
  const [again, replay] = useState(0)
  const id = useId()
  useAutoplay(autoplay, async ({ wait }) => { replay((n) => n + 1); await wait(2200) })

  return (
    <div className="line-figures">
      <section className="line-figures-inner" aria-labelledby={`${id}a`}>
        <header><h2 id={`${id}a`}>Careful by design</h2><button type="button">Learn more</button></header>
        <div className="line-figures-cards" tabIndex={0} role="group" aria-labelledby={`${id}a`}>
          {CARDS.map((c) => <article key={c.title}><svg viewBox="0 0 196.4 196.4" aria-hidden>{c.art}</svg><h3>{c.title}</h3><p>{c.text}</p></article>)}
        </div>
      </section>

      <section className="line-figures-inner line-figures-grant" aria-labelledby={`${id}b`}>
        <div>
          <h2 id={`${id}b`}>A year for young teams</h2>
          <p>Build your first voice product without counting every minute you use. Send us a short note about your team and what you are making.</p>
          <dl><div><dt>12 months free</dt><dd>To build, test and open</dd></div><div><dt>30M characters</dt><dd>To use within a year</dd></div></dl>
          <button type="button">Learn more</button>
        </div>
        <svg ref={boxes} key={again} viewBox="0 0 543 452.7" data-seen={seen} aria-hidden>
          <path className="line-figures-ground" d="m0 370.2 65-37.5M271 213.3 541.5 57.8M476.5 332.7l65 37.5" />
          <Box x={205.8} top={123.6} h={89.7} /><Box x={160.4} top={53.6} h={70} /><Box x={120} top={1.3} h={52.2} />
        </svg>
      </section>

      <section className="line-figures-inner" aria-labelledby={`${id}c`}>
        <h2 id={`${id}c`}>Assistants that talk and write, made to improve support, sales and daily work</h2>
        <div className="line-figures-cells">
          <svg width="0" height="0" aria-hidden><linearGradient id="line-figures-fade" gradientUnits="userSpaceOnUse" x1="102" y1="0" x2="278" y2="0"><stop stopColor="var(--ink)" stopOpacity="0" /><stop offset=".13" stopColor="var(--ink)" /><stop offset=".8" stopColor="var(--ink)" /><stop offset="1" stopColor="var(--ink)" stopOpacity="0" /></linearGradient></svg>
          {CELLS.map((c) => <article key={c.title}><svg viewBox="0 0 382.7 226.8" aria-hidden>{c.art}</svg><h3>{c.title}</h3><p>{c.text}</p></article>)}
        </div>
      </section>
    </div>
  )
}
