import { useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { CardArt } from './CardArt'
import { CardBits } from './CardBits'
import { CardKeys } from './CardKeys'
import { CardMatcher } from './CardMatcher'
import { Squares } from './Squares'
import './ag-tools.css'

/**
 * CARDS THAT WAKE UP
 * A heading with dashed squares round it, and four quiet grey cards. Point at one and its drawing does its job.
 *
 * HOW IT WORKS
 * 1. Nothing in the grid moves until you ask for it, so four lively drawings can share a screen. ToolCard.tsx decides
 *    when a card plays (pointer or keyboard focus, or being on screen on a phone) and hands its drawing one word: on.
 * 2. Each drawing starts at once when you arrive and then repeats: the pass changes phones every 4s, the next part of
 *    the bits lights every 1.2s, the search runs again 3s after it cleared, the key changes every 2.5s.
 * 3. Leaving puts things back the short way: the ring of keys runs its own clock backwards, the search just clears.
 * 4. The squares come in one after another from the middle out, 90ms apart. Then, at random, a dashed circle draws
 *    itself in one of them, turns for a few seconds and draws itself out again. Never more than three at once.
 *
 * All sizes, colours and timings are the ones the site uses. In the gallery tile the four cards take turns.
 * Reduced motion: the drawings stand still, only the ring of keys shows its finished loop when you point at it.
 * Differs from the original: Inter Tight instead of their own heading font, the system's monospaced font in the wall
 * of bits, my own phones, card patterns and words, and the cards lead nowhere.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [turn, setTurn] = useState(-1)
  useAutoplay(autoplay, async ({ wait }) => {
    try { for (const [card, ms] of [[0, 2600], [1, 3900], [2, 4600], [3, 4600]]) { setTurn(card); await wait(ms) } } finally { setTurn(-1) }
  })
  const props = (i: number) => ({ active, turn: turn === i })
  return (
    <section className="ag-tools" data-tile={autoplay || undefined}>
      <div className="ag-tools-page">
        <header className="ag-tools-head">
          <Squares active={active} />
          <h2>Tools to get you up and going</h2>
          <p>Our resources include the card format comparison and door reader guides</p>
        </header>
        <div className="ag-tools-grid">
          <CardArt {...props(0)} />
          <CardMatcher {...props(1)} />
          <CardKeys {...props(2)} />
          <CardBits {...props(3)} />
        </div>
      </div>
    </section>
  )
}
