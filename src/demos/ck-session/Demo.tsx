import type { DemoProps } from '../../shell/registry'
import { Stage } from '../ck-bento/Shell'
import Card from './Card'

/**
 * DEVICE SLIP
 * A nearly closed laptop with three words under it. Point at the card: the lid opens, the mark lights up on the screen,
 * the words slide aside and what they stand for comes out of a blur. A light runs along the wire behind it.
 *
 * HOW IT WORKS (ck-session.css, it is all two states and transitions, so it can turn back at any moment)
 * 1. The lid is one flat box that turns on its lower edge, from -75 to 20 degrees in 1s, with a curve that is slow, then
 *    very fast, then slow. Seen from the front that is enough to read as a laptop.
 * 2. A thin blurred strip stands on the screen at 90 degrees. Closed, you only see its light fall to the sides.
 * 3. The three words are centred by a fixed push (87, 84 and 82px) and lose it on hover, 50ms after one another. So the
 *    row never changes size. The answers unblur from 8px over 0.6s, starting at 0.2s.
 * 4. Every 2s twenty dots run along the wire at 300px a second, purple at the tail, light blue at the head.
 *
 * On a touch screen it plays while the card is in view. Reduced motion: the states swap at once, no running light.
 * Needs from ../ck-bento: Shell.tsx, shell.css, Panel.tsx, Trail.tsx.
 * Differs from the original: my own mark, words and device names, Inter instead of their font.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <Stage tall><Card active={active} play={autoplay} /></Stage>
}
