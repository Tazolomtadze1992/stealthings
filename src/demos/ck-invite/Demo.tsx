import type { DemoProps } from '../../shell/registry'
import Card from './Card'

/**
 * INVITE THAT TRAVELS
 * A dark button sits in the middle of a line. Dots come in from above, pass under it and leave at the bottom.
 *
 * HOW IT WORKS
 * 1. It only plays while the mouse is on the card. On a touch screen it plays by itself.
 * 2. Every 3s a row of 20 small dots runs the whole line at 0.3px per millisecond, about 1.9s from end to end. The button
 *    lies on top, so the dots go in on one side and come out on the other (Meteor.tsx in ck-join draws them).
 * 3. Three faint copies of the button spread behind it, twice as wide and 2.5 times as high, while they fade to nothing.
 *    One takes 5s and the next starts a third later, so there is always one on its way.
 * 4. The lower third of the picture fades out, so the line just goes on somewhere below.
 *
 * Reduced motion: a still picture.
 * Differs from the original: own words, Inter instead of Suisse.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <div className="ck-invite"><Card active={active && (autoplay || matchMedia('(hover: none)').matches)} /></div>
}
