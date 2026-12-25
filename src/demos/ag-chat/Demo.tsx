import type { DemoProps } from '../../shell/registry'
import Feature from './Feature'
import Scene from './Scene'

/**
 * KEY SENT IN A CHAT
 * A friend asks for a key in a message and gets one. Nobody has to explain the feature, because everyone has sent a photo
 * in a chat before.
 *
 * HOW IT WORKS
 * 1. The finished conversation is the layout. Every bubble is moved DOWN from its final place to where it sat at that
 *    moment, so each new arrival pushes the rest up by its own height and nothing has to be measured on the way.
 * 2. The bubbles pop from the corner they were sent from, go a touch too far and come back (0.46s).
 * 3. Three dots for 0.8s, then the answer lands in their place, a little taller, and nudges the question once more.
 * 4. Plus is pressed. The message field is pinned by its foot and grows up from 40 to 234px in 0.62s, the key coming up
 *    inside it. The conversation moves with the same time and the same curve, so the field seems to push it.
 * 5. Send is pressed. The key in the field vanishes and a second one appears exactly on top of it, in the same frame. That
 *    one steps 8px right and 1px up into its place while its corners go from 8 to 16px and the field folds back to one line.
 * The whole talk takes about 4.4s. Both chats use one timetable, only the words and widths change.
 *
 * Sizes and timings are the ones the live page uses. Reduced motion: the finished conversation, still.
 * Differs from the original: drawn faces and our own names and places.
 */
const icon = <><circle cx="12" cy="12" r="9.5" /><path d="M12 16.5v-9M8.5 11 12 7.5 15.5 11" /></>
const items = [
  { title: 'Sharing made easy.', text: 'Residents can share time-limited access from their phone — no keys, handoffs, or lockboxes.', icon },
  { title: 'Sharing made easy, hotels.', text: 'Share a key with everyone on the reservation without a second trip to the desk.', icon },
]

export default function Demo({ active = true }: DemoProps) {
  return <Feature active={active} Scene={Scene} items={items} hold={6000} />
}
