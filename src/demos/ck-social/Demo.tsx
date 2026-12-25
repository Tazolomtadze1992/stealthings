import type { DemoProps } from '../../shell/registry'
import { Stage } from '../ck-bento/Shell'
import Card from './Card'

/**
 * LOGOS AROUND THE DOOR
 * One tile in the middle, a row of logos on each side. Point at the card: the tile lights up, a small light comes up from
 * below into it and leaves by one of two wires, and each time it does, the logos on that side move up one place.
 *
 * HOW IT WORKS (Card.tsx)
 * 1. One clock runs everything. Every 1.4s a light enters the tile from below. 0.7s after that one leaves, by turns to the
 *    left and to the right, and the side it leaves to takes its step on that same frame.
 * 2. Six logos stand on six places of a track that goes along and then down. A step takes 1.2s, slow at both ends. The
 *    logo that arrives at the end jumps back to the start with no movement, both places are outside the visible part.
 * 3. The right side is the left one mirrored and run backwards, only the logos are turned round again so they read right.
 * 4. When you leave, the light finishes its round first. A step that has begun also ends properly.
 *
 * On a touch screen it plays while the card is in view. Reduced motion: only the light in the tile, the logos stay.
 * Needs from ../ck-bento: Shell.tsx, shell.css, Panel.tsx, Trail.tsx. The logos are in marks.ts.
 * Differs from the original: twelve made-up logos and my own sentence, Inter instead of their font.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  return <Stage><Card active={active} play={autoplay} /></Stage>
}
