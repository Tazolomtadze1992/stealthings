import { memo, useEffect, useRef } from 'react'
import { ToolCard, type CardProps } from './ToolCard'
import './card-matcher.css'

/**
 * A wall of ones and zeros under a search field. While it plays, 2% of the wall changes every 90ms, and on a loop:
 * the field springs open, 34 digits light up across the wall in reading order (22ms apart, never under the field),
 * then the same digits type themselves into the field (38ms apart) and each light goes out as its digit is typed.
 * It holds for 1.2s, clears, and starts again 3s later. Leaving clears it at once. Reduced motion: nothing moves.
 */
const FLICKER = 90, CHANGE = 0.02, SPRINKLE = 0.08, GLYPHS = ':-=+*#%@░▒▓'
const STREAM = '1011001110001011010010110011100101'
const ROW = 20, LIGHT = 22, BEFORE = 200, KEY = 38, HOLD = 1200, GAP = 3000
const BITS = Array.from('1101110010110001111111111101110110010100111110111111111111011011000110'.repeat(16))
const pick = (from: string) => from[Math.floor(Math.random() * from.length)]

const Wall = memo(function Wall() {
  return <span className="ag-tools-wall"><span>{BITS.map((b, i) => <i key={i}>{b}</i>)}</span></span>
})

function Art({ on }: { on: boolean }) {
  const root = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const wall = root.current!.querySelector('.ag-tools-wall')!, cells = [...wall.querySelectorAll('i')]
    const field = root.current!.querySelector<HTMLElement>('.ag-tools-search')!, typed = field.querySelector('b')!
    let held = new Set<Element>()
    const timers = new Set<number>()
    const later = (what: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); what() }, ms); timers.add(t) }

    const flicker = setInterval(() => {
      for (let n = Math.ceil(cells.length * CHANGE); n--;) {
        const cell = cells[Math.floor(Math.random() * cells.length)]
        if (!held.has(cell)) cell.textContent = Math.random() < SPRINKLE ? pick(GLYPHS) : pick('01')
      }
    }, FLICKER)

    /** 34 cells well inside the fade of the wall and clear of the open field, in reading order. */
    const choose = () => {
      const w = wall.getBoundingClientRect(), f = field.getBoundingClientRect(), zoom = w.width / (wall as HTMLElement).offsetWidth || 1
      const half = (Math.min(420, root.current!.offsetWidth - 48) / 2 + 12) * zoom, middle = w.left + w.width / 2
      const columns = cells.findIndex((c) => c.offsetTop !== cells[0].offsetTop), rows = Math.floor((wall as HTMLElement).offsetHeight / ROW)
      return cells.slice(0, rows * columns).map((cell, i) => ({ cell, i })).filter(({ cell, i }) => {
        const x = (((i % columns) + 0.5) / columns) * 2 - 1, y = ((Math.floor(i / columns) + 0.5) / rows) * 2 - 1
        if ((x / 0.72) ** 2 + (y / 0.8) ** 2 >= 1) return false
        const c = cell.getBoundingClientRect()
        return c.bottom < f.top - 8 * zoom || c.top > f.bottom + 8 * zoom || c.right < middle - half || c.left > middle + half
      }).sort(() => Math.random() - 0.5).slice(0, STREAM.length).sort((a, b) => a.i - b.i).map(({ cell }) => cell)
    }
    const clear = () => {
      held.forEach((c) => c.removeAttribute('data-lit'))
      held = new Set()
      typed.textContent = ''
      delete field.dataset.open
      delete field.dataset.typing
    }
    const loop = () => {
      const lit = choose(), start = STREAM.length * LIGHT + BEFORE
      field.dataset.open = ''
      held = new Set(lit)
      lit.forEach((cell, i) => {
        later(() => { cell.textContent = STREAM[i]; cell.dataset.lit = '' }, i * LIGHT)
      })
      for (let i = 0; i < STREAM.length; i++) later(() => {
        field.dataset.typing = ''
        typed.textContent = STREAM.slice(0, i + 1)
        if (lit[i]) { delete lit[i].dataset.lit; held.delete(lit[i]) }
      }, start + i * KEY)
      const end = start + STREAM.length * KEY + HOLD
      later(clear, end)
      later(loop, end + GAP)
    }
    later(loop, 0)
    return () => { clearInterval(flicker); timers.forEach((t) => clearTimeout(t)); clear() }
  }, [on])

  return (
    <span ref={root} className="ag-tools-matcher">
      <Wall />
      <span className="ag-tools-search">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="8.72" cy="8.72" r="6.72" /><path d="M13.5 13.5L18 18" /></svg>
        <span><b /><i /></span>
      </span>
    </span>
  )
}

export function CardMatcher(props: CardProps) {
  return (
    <ToolCard {...props} wide title="Card format matching tool." text="Paste a row of bits or a hex value to see which card formats it fits, split into branch code and card number.">
      {(on) => <Art on={on} />}
    </ToolCard>
  )
}
