import type { DemoProps } from '../../shell/registry'
import Card from './Card'

/**
 * HUB WITH SATELLITES
 * One hub in the middle, a panel on the left, small tools on a circle at the right. Two signals come in, one goes out, the circle turns.
 *
 * HOW IT WORKS
 * 1. The mark is pressed into the plate and lights up in 0.2s, while a stripe of light crosses the plate in 0.5s.
 * 2. Two comets start at the panel after 0.5s and arrive together. The answer leaves on the other side at 1.35s. Every 1.5s again.
 * 3. After 1.9s, then every 1.35s, all six tools move one seat on. They go in a straight line from seat to seat (1s, slow at both
 *    ends). The way is short, so it still looks like turning.
 * 4. Leave and the tools stay where they are. Next time they go on from there.
 *
 * On touch screens, where there is no pointer, the card plays by itself while it is in view, as on the site.
 * Reduced motion: hub and tools light up, nothing travels.
 * Differs from the original: my own mark (Tessera) and six made-up tool signs instead of real brands, my words, Inter instead of their
 * font. Sizes, places, paths and timings are the site's own.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <div className="ck-cli-page"><Card active={active} play={autoplay} /></div>
}
