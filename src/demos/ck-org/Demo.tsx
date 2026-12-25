import type { DemoProps } from '../../shell/registry'
import Card from './Card'

/**
 * SWITCHER THAT UNFOLDS
 * A tiny button with a dashed frame below it. Come to the card and the whole panel appears inside that frame.
 *
 * HOW IT WORKS
 * 1. It opens while the mouse is on the card and closes when you leave. On a touch screen it opens by itself.
 * 2. The panel comes from 95% of its size, blurred by 8px and clear. All three go together: 1s in, 0.5s out. The curve
 *    is very steep at the start, so after 0.35s you can read everything and the rest is a long, soft landing.
 * 3. The dashed frame is always there and has exactly the size of the open panel. So nothing jumps, and the empty
 *    frame already says that something belongs here.
 * 4. Under the panel lies a blurred violet to blue spot. The foot of the panel is a little see-through, so the colour
 *    shines through there and nowhere else.
 *
 * Interruptible: leave halfway and it turns around from where it is.
 * Reduced motion: a short fade.
 * Differs from the original: own company names, marks and photo, Inter instead of Suisse.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <div className="ck-org"><Card active={active && (autoplay || matchMedia('(hover: none)').matches)} /></div>
}
