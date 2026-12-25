import type { DemoProps } from '../../shell/registry'
import Feature from './Feature'
import Scene from './Scene'

/**
 * PHONE DIES, WATCH TAKES OVER
 * A phone with an empty battery stands alone. Its red bar flickers twice, the phone drifts away, the watch comes up in its
 * place and the key card rises onto the watch. The promise "it still works" is shown, not written.
 *
 * HOW IT WORKS
 * 1. Two flickers of 0.62s each, down to 12%. Long enough to read "empty" before anything moves.
 * 2. The phone goes up 28px while it fades for 0.64s. The watch starts 0.26s later, when the phone is half gone, from 44px
 *    below and 90% of its size. Both travel upwards, so it reads as one swap and not as two separate moves.
 * 3. The watch goes a touch past full size and settles. The phone has no such bounce: the tired one leaves quietly.
 * 4. The card waits 0.36s more, so the watch is there first and then gets the card: 20px up, out of a light blur.
 * 5. Last, the tap icon sends out one soft copy of itself that grows to 1.7 times and fades. That means: ready to use.
 * All done in about 3.7s, then it holds.
 *
 * Sizes and timings are the ones the live page uses. The site shows the same picture under "flats" and "hotels", so the two
 * lines here differ only in words.
 * Reduced motion: phone and watch side by side, still.
 * Differs from the original: our own name and address, and Inter in place of their typeface on the card.
 */
const icon = <><rect x="2.5" y="6.5" width="17.5" height="11" rx="3" /><path d="M22 10.5v3M6 10v4" /></>
const items = [
  { title: 'Out of juice.', text: 'No problem — Passes sync to your watch, work when the phone is locked, or needs a charge.', icon },
]

export default function Demo({ active = true }: DemoProps) {
  return <Feature active={active} Scene={Scene} items={items} hold={6000} />
}
