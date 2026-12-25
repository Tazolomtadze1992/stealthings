import type { DemoProps } from '../../shell/registry'
import Card from './Card'

/**
 * DIAL LOCK
 * A round lock on a plate, a password field under it. Come near: the field lights up, ten dots are typed, the lock turns.
 *
 * HOW IT WORKS
 * 1. Lock, plate and field rise 32px together in 1s. The field also moves 16px down, so a gap opens between the two.
 * 2. The dots come out of a blur one after the other, 0.1s apart, the first after 0.75s.
 * 3. The lock waits until the last dot is there (2s) and turns a quarter in 1s. It holds, whips through the middle and settles.
 * 4. What makes it metal: fine rings every 4px, a thin light edge that turns along, and a soft stripe of light at 10% that slides
 *    over the face during the same second.
 * 5. Leaving is quicker: the lock is back in half a second.
 *
 * On touch screens, where there is no pointer, the card plays by itself while it is in view, as on the site.
 * Reduced motion: the finished picture swaps in at once.
 * Differs from the original: I drew the keyhole and the plate myself, my words, Inter instead of their font. Sizes, colours and
 * timings are the site's own.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <div className="ck-password-page"><Card active={active} play={autoplay} /></div>
}
