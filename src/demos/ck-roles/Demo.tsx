import type { DemoProps } from '../../shell/registry'
import Card from './Card'

/**
 * FACES ON A BOARD
 * Nine tiles, four of them with a face. One face is bright and its role sits in the middle of the row below.
 *
 * HOW IT WORKS
 * 1. It only plays while the mouse is on the card: the first step at once, then one every 2s. When you leave it stays
 *    where it is. On a touch screen it plays by itself.
 * 2. The board stands still. The bright face just changes: opacity from 70% to 100% and a deeper shadow, both in 1s.
 * 3. The row of roles slides so that the right word is in the middle (0.75s). The pill has its own trip to that word
 *    (0.65s, starts 0.125s later). Both first pull back a little and then shoot off, so for a moment the pill lags
 *    behind and hangs over the wrong word.
 * 4. The pill lies on top of the words, not under them, and turns colours around ("exclusion"). So a grey word turns dark
 *    exactly where the pill covers it, letter by letter, and nobody has to animate text colours.
 * 5. The faces are cut out and multiplied onto one background that goes from violet over yellow to blue, with thin white
 *    waves on top. That makes four very different pictures one set.
 *
 * Reduced motion: the row jumps, the faces change with a short fade.
 * Differs from the original: drawn faces instead of photos, own words, Inter instead of Suisse.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <div className="ck-roles"><Card active={active && (autoplay || matchMedia('(hover: none)').matches)} /></div>
}
