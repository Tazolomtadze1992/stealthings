import { useEffect, useRef, useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import Bots from '../ck-bots/Card'
import Cli from '../ck-cli/Card'
import Code from '../ck-code/Card'
import Fraud from '../ck-fraud/Card'
import Keys from '../ck-keys/Card'
import Magic from '../ck-magic/Card'
import Otp from '../ck-otp/Card'
import Password from '../ck-password/Card'
import Seal from '../ck-seal/Card'
import Session from '../ck-session/Card'
import Social from '../ck-social/Card'
import { Board } from './Board'
import './ck-bento.css'

/** In reading order, column by column. `ms` is how long a card plays when the cards take turns, 2 means two rows high. */
const CARDS = [
  { id: 'otp', Card: Otp, ms: 2750 }, { id: 'fraud', Card: Fraud, ms: 2000, rows: 2 }, { id: 'seal', Card: Seal, ms: 2000 },
  { id: 'session', Card: Session, ms: 2000, rows: 2 }, { id: 'social', Card: Social, ms: 3000 }, { id: 'bots', Card: Bots, ms: 4000 },
  { id: 'code', Card: Code, ms: 2000 }, { id: 'magic', Card: Magic, ms: 5200, rows: 2 }, { id: 'password', Card: Password, ms: 3800 },
  { id: 'keys', Card: Keys, ms: 2000 }, { id: 'cli', Card: Cli, ms: 2000 },
]
/** The cards you can see in the gallery tile, in the order they take turns there. */
const TILE_ORDER = ['otp', 'session', 'code', 'magic', 'fraud']

/** Without a pointer the cards take turns: only those that are fully on screen, one at a time, in reading order. */
function useTurns(on: boolean, tile: boolean) {
  const grid = useRef<HTMLDivElement>(null), [turn, setTurn] = useState<string | null>(null)
  useEffect(() => {
    if (!on) return
    const inView = new Set<string>(tile ? TILE_ORDER : [])
    let now: string | null = null, timer = 0
    const next = () => {
      clearTimeout(timer)
      const order = tile ? TILE_ORDER : CARDS.map((c) => c.id), from = now ? order.indexOf(now) : -1
      now = [...order.slice(from + 1), ...order.slice(0, from + 1)].find((id) => inView.has(id)) ?? null
      setTurn(now)
      if (now) timer = window.setTimeout(next, CARDS.find((c) => c.id === now)!.ms)
    }
    const eye = new IntersectionObserver((list) => {
      for (const { target, intersectionRatio } of list) { const id = (target as HTMLElement).dataset.id!; if (intersectionRatio > 0.98) inView.add(id); else inView.delete(id) }
      if (!now || !inView.has(now)) next()
    }, { threshold: [0, 0.98, 1] })
    if (tile) next()
    else grid.current?.querySelectorAll('[data-id]').forEach((el) => eye.observe(el))
    return () => { clearTimeout(timer); eye.disconnect(); setTurn(null) }
  }, [on, tile])
  return { grid, turn }
}

const Arrow = () => <svg viewBox="0 0 10 10" aria-hidden="true"><path d="m7.25 5-3.5-2.25v4.5Z" /></svg>

/**
 * DARK BENTO
 * A light page folds into a dark one along a cut edge, and there a wall of eleven dark cards explains one product. Every
 * card has one quiet grey drawing that lights up and does its thing only while you point at it.
 *
 * HOW IT WORKS
 * 1. Only the card under the pointer moves, so eleven drawings share one screen without shouting. Each card is a folder of
 *    its own (ck-otp, ck-session, ck-code, ck-fraud, ck-social, ck-magic, ck-seal, ck-bots, ck-password, ck-keys, ck-cli).
 * 2. The light: one big diagonal beam lies over everything in "overlay" mode, which makes light things lighter and leaves
 *    black black. It crosses heading, cards and board alike, so they seem to be in one room. It is two CSS gradients.
 * 3. The board behind the heading (Board.tsx) is masked to an oval and only shows clearly where the beam crosses it.
 * 4. The cut edge is two 64px corner pieces in the colour of the page above, laid over the top of the dark part.
 * 5. Three columns are filled downward from 1280px, two columns from 768px, one below. All rows are equally high, tall
 *    cards take two. On touch screens the cards fully in view play one after another, 2 to 5 seconds each.
 *
 * Reduced motion: every card swaps its states without the ride.
 * Differs from the original: my own circuit board, mark, logos and sentences, Inter and Inter Tight for their font, and
 * the link leads nowhere.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [touch] = useState(() => matchMedia('(hover: none)').matches), turns = autoplay || touch
  const { grid, turn } = useTurns(active && turns, autoplay)
  const cell = ({ id, Card, rows }: (typeof CARDS)[number]) => (
    <div key={id} data-id={id} className="ck-bento-cell" data-rows={rows}><Card active={active && (!turns || turn === id)} play={turns && turn === id} /></div>
  )
  return (
    <section className="ck-bento">
      <div className="ck-bento-above" />
      <div className="ck-bento-dark">
        <div className="ck-bento-edge" aria-hidden="true"><div><span>
          <svg viewBox="0 0 64 44"><path d="M0 0h57.3a8 8 0 0 0-5.6 2.3L12.3 41.7A8 8 0 0 1 6.7 44H0Z" /></svg>
          <svg viewBox="0 0 64 44"><path d="M64 0H6.7a8 8 0 0 1 5.6 2.3l39.4 39.4a8 8 0 0 0 5.6 2.3H64Z" /></svg>
        </span></div></div>
        <div className="ck-bento-back"><Board /></div>
        <div className="ck-bento-page">
          <header>
            <p className="ck-bento-over">User authentication</p>
            <h2>Sign-in that keeps moving</h2>
            <p className="ck-bento-lead">Ever feel like the rules for signing in change with the season? Tessera keeps up with the latest trends and good security practices.</p>
            <a href="#more" onClick={(e) => e.preventDefault()}>Explore user authentication<Arrow /><Arrow /></a>
          </header>
          <div className="ck-bento-grid" ref={grid}>
            <div className="ck-bento-main">{CARDS.slice(0, 9).map(cell)}</div>
            <div className="ck-bento-last">{CARDS.slice(9).map(cell)}</div>
          </div>
        </div>
        <div className="ck-bento-beam" aria-hidden="true"><i /></div>
      </div>
    </section>
  )
}
