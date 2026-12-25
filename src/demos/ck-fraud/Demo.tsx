import type { DemoProps } from '../../shell/registry'
import { Stage } from '../ck-bento/Shell'
import Card from './Card'

/**
 * CAUGHT ON THE WAY
 * One line of status text with a path leading down from it and four quiet stops. Point at the card: a red light runs down
 * the path and at every stop somebody gets caught: a red cross, the address, then the time.
 *
 * HOW IT WORKS (Card.tsx, ck-fraud.css)
 * 1. The light and the stops do not know each other. The light runs at 300px a second, the stops start 0.2s after one
 *    another (first one at 0.25s). That is close enough to read as "the light sets them off".
 * 2. Every stop has three small steps: the cross pops from 80% in 0.2s, the address comes out of an 8px blur in 0.5s, and
 *    0.2s later the time slides up 8px. Leaving plays the same steps back in the same order.
 * 3. The light is twenty dots, dark red at the tail, orange at the head, and starts again every 3s.
 * 4. The little wheel turns once in 2s and rolls back to its start in 0.5s when you leave.
 *
 * On a touch screen it plays while the card is in view. Reduced motion: the states swap at once, no running light.
 * Needs from ../ck-bento: Shell.tsx, shell.css, Trail.tsx.
 * Differs from the original: my own words and addresses, Inter and Geist Mono instead of their fonts.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <Stage tall><Card active={active} play={autoplay} /></Stage>
}
