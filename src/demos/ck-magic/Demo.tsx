import type { DemoProps } from '../../shell/registry'
import Card from './Card'

/**
 * LINK IN THE NOISE
 * A field of random signs with one link in it. A line of light reads the link, and the same light draws a face. A tick, next person.
 *
 * HOW IT WORKS
 * 1. The signs change five times a second. The words on the page are swapped directly, React does not redraw anything for it.
 * 2. Three things share one clock of 3s and an even speed: the blue link is uncovered from the left, the line of light stands on its
 *    edge, and the face draws itself. That is why they feel like one act.
 * 3. A lighter band runs over the signs behind it, half a second later.
 * 4. The name moves 9px to the left to make room, the tick pops in at 3.1s and is drawn at 3.4s.
 * 5. The next person comes on a wheel: old and new tile turn 45 degrees round a point far below the card (1s, after 0.5s).
 *    The next reading starts 1.6s after the tick, just when the wheel stands still.
 *
 * On touch screens, where there is no pointer, the card plays by itself while it is in view, as on the site.
 * Reduced motion: link, face and tick appear at once, one person stays.
 * Differs from the original: I drew the face, all names are made up, my words, Inter and Geist Mono instead of their fonts. Sizes,
 * colours and timings are the site's own.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <div className="ck-magic-page"><Card active={active} play={autoplay} /></div>
}
