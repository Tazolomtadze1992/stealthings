import type { DemoProps } from '../../shell/registry'
import { Stage } from '../ck-bento/Shell'
import Card from './Card'

/**
 * PHONE GETS A CODE
 * Only the top of a phone, fading into the card. Point at it: it slides up a little, the lock and the badge light up
 * and a message with the code drops in from above the screen.
 *
 * HOW IT WORKS (ck-code.css, two states and transitions)
 * 1. The phone moves up 32px and grows from 98% to 100% in 0.5s. The dark fade over it moves down by the same 32px, so
 *    more of the phone shows while the fade itself seems to stay where it was.
 * 2. The message waits above the screen, at 90% size, half see-through, blurred by 2px. It starts 0.2s late and lands with
 *    a soft spring in 0.6s, going about 1.5% too far. It leaves faster than it came: 0.3s, no spring.
 * 3. The lock turns light blue in 0.3s, its drawing gets dark in 0.4s with a thin light line under it, like a pressed sign.
 *
 * On a touch screen it plays while the card is in view. Reduced motion: the states swap at once.
 * Needs from ../ck-bento: Shell.tsx and shell.css.
 * Differs from the original: my own app signs, words and code, Inter instead of their font.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <Stage><Card active={active} play={autoplay} /></Stage>
}
