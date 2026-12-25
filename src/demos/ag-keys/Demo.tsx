import type { DemoProps } from '../../shell/registry'
import Solo from '../ag-cards/Solo'
import { Key } from '../ag-dark/icons'
import Scene from './Scene'

/**
 * KEYS BECOME THE PHONE
 * A fob and a key hang on one ring. They swing a little, the fob sends out a ring of light, they drift away, and the phone with
 * the same key on it takes their place.
 *
 * HOW IT WORKS
 * 1. Both keys turn round the same point, where they hang on the ring. The fob goes 4 degrees one way, the key 2 degrees the
 *    other. Then 40% back the other way, then 12%, then still. All of it takes one second, so it reads as weight.
 * 2. The ring itself never moves. It passes over the fob on the left and through its slot, and its shadow swings with the fob.
 *    That order of layers is what makes them look hung, not stacked.
 * 3. The ring of light starts behind the fob at the size of its face and grows 2.6 times while its edge gets softer (1.4s).
 * 4. Leaving is quiet: 600ms, 16px up, a little blur. The phone starts 300ms into that, so there is never an empty panel.
 * 5. On the phone the frame comes first, then the card, then the words 80ms later. Each one settles down from 5px above.
 *
 * The whole sequence is CSS delays, listed at the top of ag-keys.css. No script runs. After 6 seconds it plays again.
 * Reduced motion: the finished phone, still.
 * Differs from the original: I drew the fob, key, ring and phone myself in SVG, so the metal and the edges are simpler than
 * theirs. My mark, house and name. Sizes, places and timings are the site's own.
 */
export default function Demo({ active = true }: DemoProps) {
  return (
    <Solo active={active} hold={6000} icon={<Key />} title="Mobile is additive." text="It doesn't have to be all or nothing. Keep the access system you have and move the keys to the phone.">
      {(on) => <Scene active={on} rest="end" />}
    </Solo>
  )
}
