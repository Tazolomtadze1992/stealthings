import type { DemoProps } from '../../shell/registry'
import Card from './Card'

/**
 * METAL SEAL
 * A seal with a fingerprint holds two plates together. Come near: the print lights up, then the plates slide apart.
 *
 * HOW IT WORKS
 * 1. The print is pressed in: dark lines with a faint light copy 1px lower. The blue lines are drawn over them in 0.75s, very fast at
 *    first. A stripe of light crosses the metal in 0.5s.
 * 2. The ring around the seal glows and breathes between 60 and 100%, once in 2s. The glow is six shadows, each twice as wide.
 * 3. After 0.8s the plates move 83px to each side in 0.8s. First the check, then the door.
 * 4. Behind them fine dust: dots of 1px, 3px apart, lighting up from the middle outwards. Later each dot changes its strength once in
 *    five seconds. Only dots that change are painted.
 * 5. Leaving: plates shut in 0.6s, everything else fades.
 *
 * On touch screens, where there is no pointer, the card plays by itself while it is in view, as on the site.
 * Reduced motion: lit print and open plates at once, no dust, no breathing.
 * Differs from the original: I drew the print and the plates myself, the dust is a small canvas and not a shader (a program on the
 * graphics chip), my words, Inter instead of their font. Sizes, colours and timings are the site's own.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <div className="ck-seal-page"><Card active={active} play={autoplay} /></div>
}
