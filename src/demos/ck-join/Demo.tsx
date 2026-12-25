import type { DemoProps } from '../../shell/registry'
import Card from './Card'

/**
 * EVERYONE FROM ONE PLACE
 * Three faces, three lines and one button. Dots run down a line into the button, and the next face lights up.
 *
 * HOW IT WORKS
 * 1. It only plays while the mouse is on the card. On a touch screen it plays by itself.
 * 2. Every 3s three rows of dots leave, 1s apart: left, right, middle. A row is 20 square dots of 1.25px, 2.5px apart,
 *    and moves 0.3px per millisecond, so a line takes about 0.55s (Meteor.tsx draws it on a canvas).
 * 3. When the last dot is in, two things start on that same frame: the glow under the button goes from 25% to 60% and
 *    back in 0.5s, and the next face fades up while the old one fades to 25%, both in 1s.
 * 4. Four rings breathe behind it: 10% bigger and back in 3s, each 0.2s after the one inside it.
 * 5. Leave the card and it goes back to the first face. The rings settle in 1.5s.
 *
 * Reduced motion: the faces take turns with a short fade, nothing travels.
 * Differs from the original: own photos and words, Inter instead of Suisse. The glow around the dots is a thicker, faint
 * copy of the dot, on the site it is a tiny picture.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <div className="ck-join"><Card active={active && (autoplay || matchMedia('(hover: none)').matches)} /></div>
}
