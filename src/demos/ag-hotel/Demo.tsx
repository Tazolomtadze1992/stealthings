import type { DemoProps } from '../../shell/registry'
import Feature from './Feature'
import Scene from './Scene'

/**
 * HOTEL KEY IN THE PHONE
 * The phone is already there, empty. Its screen fills from top to bottom, then one small thing happens on its own: the
 * button is pressed and the guest is checked in.
 *
 * HOW IT WORKS
 * 1. Every piece does the same small move: it starts 5px above its place, blurred by 10px and invisible, and comes into
 *    focus in 0.7s. The next one starts 80ms later. Because they overlap so much, it reads as one wave, not as a list.
 * 2. The pieces come down into place, not up. With a blur that big you feel them more than you see them move.
 * 3. When the last one is in, a thin light (10% white) runs over the card once. It says "this one is real" and is gone.
 * 4. 0.4s later the white button dips to 96% and turns into a grey "Checked in". It is pinned on the right, so it grows
 *    to the left to fit the longer words. The old words are gone in 0.16s, the new ones arrive 80ms after that starts.
 * The second line shows the same phone for a member, with a drawn card instead of a photo and no button.
 *
 * Sizes and timings are the ones the live page uses. Reduced motion: the full screen, still.
 * Differs from the original: photo (MJ Pro by ciguleva), drawings, hotel and guest names are ours.
 */
const items = [
  {
    title: 'Self check-in.', text: 'Keys arrive before check-in, update automatically, and expire at checkout.',
    icon: <><rect x="7" y="9" width="10" height="13" rx="2.5" /><path d="M10.5 12.5h3M9.5 5.8a4 4 0 0 1 5 0M7.5 3.2a7.3 7.3 0 0 1 9 0" /></>,
  },
  {
    title: 'Elevated experience.', text: 'Tie room charges and folio balances to the same credential so the phone works at the spa, the pool bar, and the elevator.',
    icon: <><rect x="2.5" y="4.5" width="19" height="15" rx="3" /><path d="M17.3 10.3c-.8-1-2.8-.8-2.8.5 0 1.4 2.9.8 2.9 2.3 0 1.3-2.2 1.5-3 .4M16 8.8v1M16 13.9v1" /></>,
  },
]

export default function Demo({ active = true }: DemoProps) {
  return <Feature active={active} Scene={Scene} items={items} hold={6000} />
}
