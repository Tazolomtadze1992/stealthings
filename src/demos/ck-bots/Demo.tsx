import type { DemoProps } from '../../shell/registry'
import Card from './Card'

/**
 * LIGHT ON THE CROWD
 * A lamp shines down on a few grey dots. Come near and the crowd changes, the beam turns to one of the dots and the aim closes on it.
 *
 * HOW IT WORKS
 * 1. The light is four flat discs, each a little darker. Two blurred wedges in the card colour cut them into a beam, and a blurred
 *    white shape is blended over it. Only that white shape turns. It hangs from a point 65px above the card, so it swings like a lamp.
 * 2. One round: everything dims for 1s. The new crowd fades in, the outer dots a little later (up to 0.3s), so it reads as depth.
 *    At the same time beam and aim glide to one random dot in 0.8s.
 * 3. The small dot in the aim does not travel. It goes out at 0.2s and comes on again at 0.9s in the new place: "found".
 * 4. The aim is one circle drawn as four dashes. The gaps close and it grows from 7 to 10.5px (0.3s), stays for 0.4s, opens again.
 * 5. Leave in the middle of a round and it finishes first, then the blue goes back to grey. Nothing is cut off.
 *
 * On touch screens, where there is no pointer, the card plays by itself while it is in view, as on the site.
 * Reduced motion: the aim only turns blue.
 * Differs from the original: my words, Inter instead of their font. Sizes, places, colours and timings are the site's own.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <div className="ck-bots-page"><Card active={active} play={autoplay} /></div>
}
