import { useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { AgentPill } from './AgentPill'
import { Circuit } from './Circuit'
import { Glow, Mark } from './Mark'
import './ck-start.css'

/**
 * CARD WITH A BIG LOGO
 * The last card on a page: a few words on the left, a logo too big for its card on the right, and two beams of light across it all.
 *
 * HOW IT WORKS
 * 1. The logo is white on a white card. You only see it because of its shadow and the colour of the light.
 * 2. The light is one picture with a cyan and a violet beam. It lies on top of everything as an "overlay": that way of mixing leaves
 *    white alone and colours only greys. So the light shows up exactly where a shadow is: around the logo, under the card, on the page.
 *    Nothing glows by itself. Take the shadows away and the light is gone too.
 * 3. The logo starts 44px above the card and is faded out towards the bottom (an oval mask), so it never needs an edge below.
 * 4. The circuit lines fade out in a circle from the top right corner. They fill the space the logo leaves open.
 * 5. On a phone the logo moves to the middle, behind the words. The light also colours the grey text there, as on the site.
 *
 * Still by design: on the site nothing here follows the pointer or the scroll. Only the small button reacts: it darkens under the
 * pointer, and after a press it says "Prompt copied" for 2s. All sizes, colours and the light are measured on the site.
 *
 * Differs from the original: our own mark, words and circuit drawing. The shadow of the logo is made with CSS shadows, theirs is a picture.
 */
export default function Demo({ autoplay }: DemoProps) {
  const [pressed, setPressed] = useState(false)
  useAutoplay(autoplay, async ({ wait }) => { setPressed(false); await wait(1200); setPressed(true); await wait(2000); setPressed(false); await wait(800) })
  return (
    <section className="ck-start">
      <div className="ck-start-card">
        <div className="ck-start-lines"><Circuit /></div>
        <div className="ck-start-logo">
          <div className="ck-start-shade"><Mark shade /></div>
          <div className="ck-start-white"><Mark /></div>
          <Glow />
        </div>
        <div className="ck-start-words">
          <h2>Start now, no&nbsp;strings attached</h2>
          <p>Add complete account management in minutes. <strong>Free</strong> for your first 40,000 monthly returning users and 100 monthly returning teams. No payment card required.</p>
          <AgentPill pressed={!!autoplay && pressed} />
        </div>
      </div>
    </section>
  )
}
