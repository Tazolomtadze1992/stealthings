import type { DemoProps } from '../../shell/registry'
import Solo from '../ag-cards/Solo'
import { Person } from '../ag-dark/icons'
import { END } from './draw'
import Scene from './Scene'

/**
 * A CARD BUILT FROM SQUARES
 * Twelve dashed cubes tumble in from outside, fold flat into squares, and each square turns into its piece of the key card.
 *
 * HOW IT WORKS
 * 1. The finished card is painted once on a hidden canvas. The squares are only windows onto that picture, so nothing can be
 *    out of place at the end.
 * 2. Every square goes through the same four steps: appear (300ms), fly in (1.1s), a white line runs once round it (640ms),
 *    then it fills (360ms). The next one starts 300ms later, so about five are always at different steps.
 * 3. The cube is real: eight corners turned in space, seen with a bit of perspective. Only lines on sides that look at you are
 *    drawn. It loses its depth in the last two thirds of the flight, so it lands as a flat square.
 * 4. The turns are random on every run. The places and the order are not, so the picture always builds well.
 * 5. The grid is 12px wider than the card on each side. The dashed squares land around the card, never on top of its edge.
 * 6. When the last square fills, a ring of faint 80px squares runs out from behind the card, one square every 120ms.
 * 7. The logos are there before all of this: first you see what it works with, then what comes out.
 *
 * It plays once, rests for 1.2s and starts again. Nothing is drawn while it rests.
 * Reduced motion: the finished card, still.
 * Differs from the original: my mark, house, name and four made-up logos. The squares are cut in another order. Sizes, colours
 * and timings are the site's own.
 */
export default function Demo({ active = true }: DemoProps) {
  return (
    <Solo active={active} hold={END + 1200} icon={<Person />} title="Identity integrated." text="Set up from your staff list; access follows the record, so it is there before day one and gone the moment somebody leaves.">
      {(on) => <Scene active={on} rest="end" />}
    </Solo>
  )
}
