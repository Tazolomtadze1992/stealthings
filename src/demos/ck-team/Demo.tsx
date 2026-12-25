import { useEffect, useRef, useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import Invite from '../ck-invite/Card'
import Join from '../ck-join/Card'
import Org from '../ck-org/Card'
import Roles from '../ck-roles/Card'
import './ck-team.css'

/**
 * LIGHT BENTO
 * A heading and four white cards on grey: two tall ones outside, two short ones between them.
 *
 * HOW IT WORKS
 * 1. The cards are quiet. Only the one under the mouse plays, so there is never more than one thing moving. Each card
 *    lives in its own folder (ck-roles, ck-join, ck-invite, ck-org) and does this by itself.
 * 2. On a touch screen there is no mouse, so the cards take turns: only cards that are fully on screen, one at a time,
 *    each until it has shown its whole idea once (4s, 2.4s, 5s and 3s).
 * 3. Three columns on a big screen, two on a tablet, one on a phone. The rows are equally high everywhere: a tall
 *    card is two rows and the gap between them. Below the big size "Auto-join" goes first.
 * 4. The arrow of the link runs out to the right and a second one comes in from the left (0.3s).
 *
 * Reduced motion: see the cards. The arrow stays.
 * Differs from the original: own words, faces and marks, Inter Tight and Inter instead of Suisse. The slanted edge to the
 * dark section above belongs to that section and is left out.
 */
const CARDS = [{ name: 'roles', Card: Roles, time: 4000 }, { name: 'join', Card: Join, time: 2430 }, { name: 'invite', Card: Invite, time: 5000 }, { name: 'org', Card: Org, time: 3000 }]
const Arrow = () => <svg viewBox="0 0 10 10" aria-hidden="true"><path d="m7.25 5-3.5-2.25v4.5L7.25 5Z" /></svg>

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const grid = useRef<HTMLDivElement>(null)
  const [touch] = useState(() => matchMedia('(hover: none)').matches)
  const [seen, setSeen] = useState<number[]>([])
  const [turn, setTurn] = useState(0)

  useEffect(() => {
    if (!touch) return
    const cells = [...grid.current!.children]
    const io = new IntersectionObserver((es) => setSeen((now) => es.reduce((list, e) => {
      const i = cells.indexOf(e.target), rest = list.filter((n) => n !== i)
      return e.isIntersecting ? [...rest, i] : rest
    }, now)), { threshold: 0.99 })
    cells.forEach((c) => io.observe(c))
    return () => io.disconnect()
  }, [touch])

  // Whose turn it is. In a gallery tile all four count as seen.
  const queue = autoplay ? [0, 1, 2, 3] : seen
  const now = active && (autoplay || touch) && queue.length ? (queue.includes(turn) ? turn : queue[0]) : -1
  const next = queue[(queue.indexOf(now) + 1) % queue.length]
  useEffect(() => {
    if (now < 0 || next === now) return
    const id = setTimeout(() => setTurn(next), CARDS[now].time)
    return () => clearTimeout(id)
  }, [now, next])

  return (
    <div className="ck-team">
      <section>
        <h2>Multi-tenancy</h2>
        <p className="ck-team-title">Everything your B2B app needs</p>
        <p className="ck-team-lead">Tessera has all the parts you need to welcome and manage the people and teams of your multi-tenant application.</p>
        <a href="#teams" onClick={(e) => e.preventDefault()}>Explore Multi-tenancy<Arrow /><Arrow /></a>
        <div ref={grid} className="ck-team-grid">
          {CARDS.map(({ name, Card }, i) => <div key={name} className={`is-${name}`}><Card active={i === now} /></div>)}
        </div>
      </section>
    </div>
  )
}
