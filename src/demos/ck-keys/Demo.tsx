import type { DemoProps } from '../../shell/registry'
import Card from './Card'

/**
 * KEY INTO THE RACK
 * A laptop opens, a request runs along the line, a small box checks it, and the servers answer with their lights.
 *
 * HOW IT WORKS
 * 1. The laptop lid is one flat box turned on its bottom edge, from -75 to 20 degrees in 1s, while the laptop sinks 20px in 0.4s.
 *    Shut, it lets some light out. Open, a loading line grows for 2.2s.
 * 2. The request is a comet: 20 dots of 1.25px, violet at the tail and light blue at the head, 300px a second.
 * 3. It leaves after 0.2s. Three answers leave the box at 0.75, 0.8 and 0.85s, so they read as one thing that splits. Every 2s again.
 * 4. Each lamp in the rack has its own random loop. The short lines stay lit for about a second, the small dots only flash.
 *    Dark lamps and lit lamps are two layers. Only the see-through value of the lit layer changes.
 * 5. The drawing is 808px wide and hangs from the middle, so on a phone you see the box and what is near it.
 *
 * On touch screens, where there is no pointer, the card plays by itself while it is in view, as on the site.
 * Reduced motion: laptop open, words lit, no comets and no blinking.
 * Differs from the original: their rack is one long exported drawing, mine is made with loops and has simpler shading. My words, Inter
 * and Geist Mono instead of their fonts. Sizes, paths and timings are the site's own.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <div className="ck-keys-page"><Card active={active} play={autoplay} /></div>
}
