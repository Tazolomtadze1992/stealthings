import { useLayoutEffect, useRef, useState } from 'react'
import { useMotionValueEvent, type MotionValue } from 'motion/react'
import { away, dateLabel, daysFor, line, price } from './data'

const TOP = 18, BOTTOM = 152, END = 0.775 // the line runs from the left edge to here
const hide = (gap: number) => String(Math.min(1, Math.max(0, (Math.abs(gap) - 13) / 6)))

/**
 * One number, the setting, decides everything here: how many days you see, the top and bottom of the scale and where
 * the red line is. While you drag it passes through every value in between, so the chart zooms instead of swapping.
 */
export function LimitChart({ pos, now }: { pos: MotionValue<number>; now: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(360)
  const draw = () => {
    const el = box.current
    if (!el) return
    const $ = (n: string) => el.querySelector<HTMLElement>(`[data-p="${n}"]`)!
    const lev = pos.get(), days = daysFor(lev), pts = line(days), limit = now * (1 - away(lev))
    const hi = Math.max(...pts.map((p) => p[1])), lo = limit - Math.min(0.19, 0.1 + (10 - lev) * 0.03) * (hi - limit)
    const y = (p: number) => TOP + ((hi - p) / (hi - lo)) * (BOTTOM - TOP)
    const x = (d: number) => (1 - d / days) * END * width
    const put = (n: string, at: number, text?: string) => { const e = $(n); e.style.transform = `translateY(${at.toFixed(2)}px)`; if (text) e.querySelector('[data-t]')!.textContent = text }
    $('line').setAttribute('d', `M${pts.map(([d, p], i) => `${x(d).toFixed(1)} ${y(i === pts.length - 1 ? now : p).toFixed(1)}`).join('L')}`)
    const red = Math.max(y(limit), y(now) + 14) // so the two labels never touch
    put('now', y(now), price(now)); put('limit', red, price(limit))
    put('hi', TOP, price(hi)); put('mid', (TOP + BOTTOM) / 2, price((hi + lo) / 2)); put('lo', BOTTOM, price(lo))
    $('mid').style.opacity = hide((TOP + BOTTOM) / 2 - y(now))
    $('lo').style.opacity = hide(BOTTOM - red)
    $('hatch').style.transform = `translateY(${red.toFixed(2)}px) scaleY(${((BOTTOM + 4 - red) / 32).toFixed(3)})`
    const ticks = daysFor(Math.round(lev))
    ;[100, 168, 236].forEach((at, i) => { $(`d${i}`).textContent = dateLabel(ticks * (1 - at / (END * 360)), lev < 2.5) })
  }
  useMotionValueEvent(pos, 'change', draw)
  useLayoutEffect(draw) // after every render: the price ticks, or the box changes width
  useLayoutEffect(() => {
    const w = new ResizeObserver(() => box.current && setWidth(box.current.clientWidth))
    w.observe(box.current!)
    return () => w.disconnect()
  }, [])
  const tag = (n: string) => <span data-p={n} className="limit-sheet-scale"><b data-t /></span>
  return (
    <div ref={box} className="limit-sheet-chart" aria-hidden="true">
      <div data-p="hatch" className="limit-sheet-hatch" />
      <svg width={width} height="172"><path data-p="line" /></svg>
      {tag('hi')}{tag('mid')}{tag('lo')}
      <div data-p="now" className="limit-sheet-level" data-kind="now"><em>Current Price</em><u /><s /><b data-t /><u /></div>
      <div data-p="limit" className="limit-sheet-level" data-kind="limit"><em>Liquidation Price</em><u /><b data-t /><u /></div>
      <div className="limit-sheet-dates">{[0, 1, 2].map((i) => <span key={i} data-p={`d${i}`} />)}</div>
    </div>
  )
}
