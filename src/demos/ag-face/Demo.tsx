import type { DemoProps } from '../../shell/registry'
import Solo from '../ag-cards/Solo'
import { Face } from '../ag-dark/icons'
import Scene from './Scene'

/**
 * FACE MADE OF DOTS
 * A head of about three thousand grey dots sweeps in from the top, gets scanned by a band of white, is ticked off and sweeps
 * out again.
 *
 * HOW IT WORKS
 * 1. The head is maths (head.ts): egg-shaped slices from the crown to the neck with bumps and dents for the brow, eyes, nose,
 *    cheeks, lips, chin and ears. The light comes from the right, so big bright dots sit on that edge and the rest is almost
 *    nothing. Your eye fills in the face.
 * 2. Every dot has its own turn in the sweep: 80% its height, 20% luck. That bit of luck makes the edge ragged and alive.
 *    The whole sweep takes 1.65s, one dot only 130ms. It lands with a flash and a pop a little past its size.
 * 3. The scan is not a line drawn on top. Dots near the front turn white and swell, so the light has the shape of the face. It
 *    goes down at the speed the face came in, and on the way out the same white rides on the leaving dots.
 * 4. The corners close in from 8px further out as the scan starts. The tick draws when the scan is half way down (500ms) and
 *    rests for 1.1s.
 * 5. Dots of the same strength are filled together in 32 groups, which keeps the laptop cool. One round is about 6.3s.
 *
 * Reduced motion: the finished face, still.
 * Differs from the original: the head is my own, from maths, so its features are simpler than their scanned one, and it has
 * about 3,400 dots, theirs 2,366. In the original the head does not turn either. Places, colours and timings are the site's own.
 */
export default function Demo({ active = true }: DemoProps) {
  return (
    <Solo active={active} icon={<Face />} title="Biometrics on device." text="Your face unlocks the key on your own phone, so there is no face database to own, defend or manage.">
      {(on) => <Scene active={on} rest="end" />}
    </Solo>
  )
}
