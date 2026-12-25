import { useEffect, useRef } from 'react'
import type { DemoProps } from '../../shell/registry'
import { createPens, square, type Cell } from '../ag-hero/pens'
import './ag-changelog.css'

/**
 * NEWS ON A LINE
 * The latest four updates hang on one thin line in the middle of the page. Only the newest has a blue dot, and it beats.
 * Under the heading two pens keep drawing on a grid of dashed squares.
 *
 * HOW IT WORKS
 * 1. The line is one line from top to bottom. Each dot has a white ring of 8px around it that covers the line, so the
 *    line seems to stop before every dot and go on after it.
 * 2. The beat is one circle behind the dot that grows from 0.3 to 1.8 of its size while it fades. It is fast at first and
 *    slow at the end, so it looks like a drop in water.
 * 3. The whole update is the link, not only its title: the link has an invisible sheet over the block. When you point
 *    at it, a small arrow fades in after the title and slides the last 4px.
 * 4. The drawing is the same as in the hero (ag-hero/pens.ts): a pen picks three free squares that make an L, draws
 *    three circles and the bridges in one go, waits, wipes it from the start and picks another place.
 *
 * TIMINGS (from the site's own scripts and styles): beat 2s. Arrow 0.16s to fade, 0.22s to slide. Pens 290px a second
 * with soft ends, the shape stays 0.8s, is wiped at the same speed, 0.4s rest. The second pen starts half a turn later.
 * Below 1024px there is one column and no drawing. Reduced motion: no beat, still squares.
 * Differs from the original: own words, Inter Tight instead of ABC Diatype.
 */

const SQUARES: Cell[] = [[0, 0], [1, 0], [3, 0], [4, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [3, 2], [4, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3]]
const NEWS = [
  { title: 'Yearly report on school doors', text: 'We looked at 5,000 schools around the country: the system behind the doors, the readers on the wall, the cards that staff carry, and who looks after them.', date: 'Dec 1, 2026', iso: '2026-12-01' },
  { title: 'All of next year is free for everyone', text: 'Our pricing page now shows no monthly fee per pass for every pass that a Tessera customer sends during next year.', date: 'Nov 19, 2026', iso: '2026-11-19' },
  { title: 'A new about page', text: 'We have a new design for our about page, and it now includes what others wrote about our work!', date: 'Nov 16, 2026', iso: '2026-11-16' },
  { title: 'Passes can now show balances', text: 'Staff passes can now hold balances. You can put up to 8 of them on one pass, such as lunch money or print pages.', date: 'Nov 12, 2026', iso: '2026-11-12' },
]
const Arrow = ({ className }: { className: string }) => (
  <svg className={className} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><g><path pathLength="1" d="M8 8.5H2.5" /><path d="m6.5 11.5 3-3-3-3" /></g></svg>
)

export default function Demo({ active = true }: DemoProps) {
  const pens = useRef<SVGGElement>(null)
  useEffect(() => {
    if (!active || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const p = createPens(pens.current!, SQUARES)
    p.play()
    return p.destroy
  }, [active])

  return (
    <section className="ag-changelog" data-active={active || undefined} aria-labelledby="ag-changelog-title">
      <div className="ag-changelog-in">
        <div className="ag-changelog-head">
          <h2 id="ag-changelog-title">Changelog</h2>
          <p>The latest features, updates, improvements and bigger rebuilds from the Tessera team.</p>
          <a className="ag-changelog-all" href="#all" onClick={(e) => e.preventDefault()}>See all<Arrow className="ag-changelog-arrow" /></a>
          <svg className="ag-changelog-art" width="401" height="321" viewBox="0 0 401 321" aria-hidden="true"><path d={SQUARES.map(square).join('')} /><g ref={pens} /></svg>
        </div>
        <ol>
          {NEWS.map((n, i) => (
            <li key={n.iso} data-new={i === 0 || undefined}>
              <span aria-hidden="true" />
              <h3><a href={`#${n.iso}`} onClick={(e) => e.preventDefault()}>{n.title}<Arrow className="ag-changelog-chev" /></a></h3>
              <p>{n.text}</p>
              <time dateTime={n.iso}>{n.date}</time>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
