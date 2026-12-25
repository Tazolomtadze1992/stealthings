import type { DemoProps } from '../../shell/registry'
import { Stage } from '../ck-bento/Shell'
import Card from './Card'

/**
 * SIX CODE BOXES
 * Six dark keys. Point at the card and a lit frame drops onto the first one, walks to the last and leaves a digit in
 * each. Then all six frames burst outward and fade, and it starts again with new digits.
 *
 * HOW IT WORKS (Card.tsx)
 * 1. There is one frame, one fill and one caret, and they move. The fill and the caret are cut to the shape of the six
 *    keys, so in the gaps they are gone: it looks like light under the keys. The frame passes above them.
 * 2. Landing: the frame shrinks from 1.5 to 0.9 and back to 1 in 0.3s. Every next key takes 0.4s: 0.15s to slide, 0.1s
 *    pause, then the digit pops up in 0.1s while the frame gives from 0.9 to 1.
 * 3. The end is a trick: five more frames lie waiting on the other keys and appear only for the 0.3s burst to 1.5.
 * 4. A repeat waits 0.7s. Leaving fades everything out in 0.3s, coming back starts from the first key.
 *
 * On a touch screen it plays while the card is in view. Reduced motion: the digits simply appear.
 * The card itself (colours, words, when it plays) is ../ck-bento/Shell.tsx and shell.css, take those along.
 * Differs from the original: my own sentence, Inter and Geist Mono instead of their fonts.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <Stage><Card active={active} play={autoplay} /></Stage>
}
