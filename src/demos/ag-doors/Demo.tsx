import type { DemoProps } from '../../shell/registry'
import Feature from './Feature'
import Scene from './Scene'

/**
 * ONE CARD, MANY DOORS
 * A key card stands next to the list of doors it opens. The list steps up one door at a time, and the small dot beside it
 * swings out, comes back and knocks the new door, which jumps a little.
 *
 * HOW IT WORKS
 * 1. The doors are a ring. The list slides up by one row (32px), and in the same frame the first door moves to the end
 *    and the list goes back to zero. You cannot see the swap, so the list never runs out.
 * 2. The slide is slow to leave, quick through the middle and long to settle: 0.45s, every 1.7s.
 * 3. The knock is timing only. The dot goes 4px left, swings 1.2px past its place, and 40ms after that the door is at its
 *    furthest, 3px right. The two never touch. The short gap is what makes you see a hit.
 * 4. The tap icon on the card answers the same step: its three arcs dim together in 90ms, then light from the inside out,
 *    90ms apart, with a soft white glow.
 * 5. The list is seen through a window that fades to nothing at both ends, so nobody sees a door appear or leave.
 *
 * Timings are the ones the live page uses. The scene plays only while it is open and stops where it is when it closes.
 * Reduced motion: the card and the list, still.
 * Differs from the original: our own names, address and mark, and Inter in place of their typeface.
 */
const items = [{
  title: 'One credential.', text: 'Give a single credential for the unit door, the gym, the parking gate, and the package room.',
  icon: <><rect x="2.5" y="4.5" width="19" height="15" rx="3" /><path d="M14.5 8.2v2.6M17.5 7.5v4" /></>,
}]

export default function Demo({ active = true }: DemoProps) {
  return <Feature active={active} Scene={Scene} items={items} hold={6000} />
}
