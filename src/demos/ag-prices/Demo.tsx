import { useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { Calculator } from './Calculator'
import { Estimate } from './Estimate'
import { Panels } from './Panels'
import { Questions } from './Questions'
import './ag-prices.css'

/**
 * PRICES THAT ADD UP
 * Four parts of one pricing page, each in its own file: two price panels, a table that does the sums, a calculator and
 * the questions. The parts do not need each other. To take one, copy its .tsx and .css together with ag-prices.css
 * (the table also needs Roll).
 *
 * HOW IT WORKS
 * 1. One question, every answer. You set the number of cards once, and all plans show what that costs at the same time.
 * 2. The prices roll instead of jumping, so you see which ones changed and whether they went up or down. A roll takes
 *    0.9s: a fast start and a long soft end. The number you set yourself rolls in half that, it has to answer first.
 * 3. Fast clicks never queue. Each click only moves the goal and every digit carries on from where it is.
 * 4. The plus goes to the next round hundred, not just 100 further: 1,050 becomes 1,100.
 *
 * Sizes, colours and timings are the ones the site uses. In the gallery tile only the table shows and plays.
 * Reduced motion: numbers swap at once, no circles.
 * Differs from the original: every price is made up (the site shows $0 this year), the first cards are not free here so
 * that the totals always move. The circles on the two panels are written in the site's code but not on the page today,
 * so where the squares lie is my guess. The tabs of the calculator are separate pages there. Numbers for the other
 * three tabs are mine. Inter Tight instead of their own heading font.
 */
export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [count, setCount] = useState(1000)
  useAutoplay(autoplay, async ({ wait }) => {
    try {
      for (const n of [1100, 1200, 1300, 2500, 12000, 900, 1000]) { await wait(n > 1200 || n < 1100 ? 1500 : 450); setCount(n) }
      await wait(900)
    } finally { setCount(1000) }
  })
  return (
    <div className="ag-prices" data-tile={autoplay || undefined}>
      <Panels active={active && !autoplay} />
      <Estimate count={count} onCount={setCount} />
      <Calculator />
      <Questions />
    </div>
  )
}
