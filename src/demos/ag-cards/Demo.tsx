import type { DemoProps } from '../../shell/registry'
import Scene from './Scene'
import Solo from './Solo'
import { Expand } from '../ag-dark/icons'

/**
 * WALL OF CARDS
 * A wall of grey key cards that fades out towards the edges. Every few seconds the middle column drops by one card, and the
 * card that lands in the middle is the only one with light, a house and a name.
 *
 * HOW IT WORKS
 * 1. The names are hidden in plain sight. Every quiet card shows grey blocks with the length of a name, and a third of them
 *    change every 70ms. You understand "many people" without reading anybody.
 * 2. One thing moves at a time. The wall comes in from the middle outwards (450ms each, 55ms later per card of distance), then
 *    the middle column steps down: 480ms, slow to leave, quick through, long to settle. Next step 2.9s later.
 * 3. The landing starts everything at once: a white line runs once round the card (550ms), the house draws itself from the
 *    ground up (each line 380ms, the roof starts 420ms after the ground), the light fades in (400ms).
 * 4. 120ms later a strip of signs crosses the name in 760ms. Ahead of it are blocks, behind it real letters that glow for a
 *    moment. Only then the name turns white and the department rises from under it.
 * 5. The real letter always keeps its place and the block only covers it, so the line never changes its width.
 * 6. The column is a list. When the slide is over, the list moves on by one and the slide is taken back in the same frame, so
 *    it can run for ever with five cards.
 *
 * Scene.tsx is the moving picture, card.tsx and art.ts are the drawings (the squares and keys pieces use them too),
 * Solo.tsx is the dark panel with the feature under it.
 * Reduced motion: the finished picture, still.
 * Differs from the original: my mark, house, names and words, and Inter instead of ABC Diatype. Sizes, colours and timings are
 * the site's own.
 */
export default function Demo({ active = true }: DemoProps) {
  return (
    <Solo active={active} icon={<Expand />} title="Expand at your pace." text="Start with one team or one floor and grow. Every card moved to a phone is one less to print or replace.">
      {(on) => <Scene active={on} rest="end" />}
    </Solo>
  )
}
