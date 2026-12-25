import type { DemoProps } from '../../shell/registry'
import Feature from './Feature'
import Scene from './Scene'

/**
 * WINDOWS LIGHT UP
 * A building at night next to the list of people in it. Every four seconds the next one gets a key: their label turns
 * blue, a light runs through their name, the window that belongs to them comes on, and the label says "Key issued".
 *
 * HOW IT WORKS
 * 1. One row and one window share a flat number (4B). That is the whole idea: a line in a list has a place in the world.
 * 2. One turn, in milliseconds: 0 the label turns blue, 200 the light sets off, 500 the window starts to warm up, 1100 the
 *    words change. The light travels at one speed (0.35px a millisecond) and its start is worked out backwards, so it is
 *    in the middle of the label exactly when the words change. It looks as if the light did it.
 * 3. The window does not fade in evenly. It gets to 60%, dips to 45%, then goes to full in 1.1s. That dip is the lamp.
 * 4. The bright letters are a second copy of the name seen through a soft moving gap. The gap moves right, the copy inside
 *    moves left by as much, so the letters stay still and only the brightness travels.
 * 5. The label stretches to its new words in 0.3s instead of jumping.
 * After the third key all lights go out and it begins again.
 *
 * It opens with the building, then its windows, then the people, 70ms apart, each coming into focus from 5px above.
 * Reduced motion: the first key issued and its window lit, still.
 * Differs from the original: our own names, and Inter in place of their typeface.
 */
const items = [{
  title: 'Seamless integration.', text: 'Integrates with your property management or access control system so leases and credentials stay in sync.',
  icon: <><circle cx="7.5" cy="7.5" r="3.5" /><circle cx="16.5" cy="7.5" r="3.5" /><circle cx="7.5" cy="16.5" r="3.5" /><circle cx="16.5" cy="16.5" r="3.5" /></>,
}]

export default function Demo({ active = true }: DemoProps) {
  return <Feature active={active} Scene={Scene} items={items} hold={8500} />
}
