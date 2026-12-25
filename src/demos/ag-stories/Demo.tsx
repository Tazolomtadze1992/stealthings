import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { Photo, Plates, Rings } from './covers'
import './ag-stories.css'

/**
 * A ROW YOU CAN THROW
 * Customer stories in a row that scrolls sideways when they do not all fit. Fingers and trackpads scroll it the normal
 * way, with a mouse you can grab it and throw it. Wherever it goes, it stops with a card exactly on the text edge.
 *
 * HOW IT WORKS
 * 1. It is a real scrolling row with the browser's own snapping. Only the mouse drag is added, so touch, trackpad and
 *    keyboard feel exactly like the rest of the page.
 * 2. While you drag, snapping is off and the row follows the pointer one to one. A press on a row that is still gliding
 *    catches it where it is.
 * 3. Let go while moving and it goes on for the last speed times 180ms, 400px at most, and then snapping takes over.
 *    Hold still for 80ms first and it only snaps. The speed is mostly the last move, with a little of the ones before,
 *    so one shaky move doesn't decide the throw.
 * 4. Room is added after the last card, so the last one can reach the text edge too. Without it the row would end early.
 * 5. Less than 4px is a click. After a real drag the click is swallowed, so a link never opens by accident.
 * 6. The links: the little chevron moves 1.5px and grows a stem, in 0.18s, and becomes an arrow.
 *
 * Reduced motion: no throw, it snaps at once.
 * Differs from the original: own covers, names and words, Inter Tight instead of ABC Diatype. The covers are still
 * pictures there too, only the links move. From 1440px wide the three cards fit, so nothing scrolls, the same as live.
 * Arrow keys go card by card.
 */
type Story = { name: string; kind: string; words: string; cover: ReactNode }
const STORIES: Story[] = [
  { name: 'Bramwell', kind: 'Corporate', words: 'deployed Tessera to modernize physical access across its global office footprint.', cover: <Plates /> },
  { name: 'Varnapass', kind: 'Corporate', words: 'needed a modernized issuing backend that could send keys to every wallet at scale.', cover: <Rings /> },
  { name: 'LUMO Highlands', kind: 'Multifamily', words: 'replaced its frustrating Bluetooth credentials with Tessera’s simpler mobile wallet access.', cover: <Photo /> },
]
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const Arrow = () => <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><g><path d="M8 8.5H2.5" pathLength="1" /><path d="m6.5 11.5 3-3-3-3" /></g></svg>

export default function Demo({ autoplay = false }: DemoProps) {
  const track = useRef<HTMLDivElement>(null)
  /** Where the row has to stand for card i to be on the text edge. */
  const stop = (i: number) => (track.current!.children[i] as HTMLElement).offsetLeft - (track.current!.children[0] as HTMLElement).offsetLeft
  const goTo = (i: number) => track.current!.scrollTo({ left: stop(i), behavior: calm() ? 'instant' : 'smooth' })
  useAutoplay(autoplay, async ({ wait }) => { for (const i of [1, 2, 0]) { await wait(1300); goTo(i) } })

  useEffect(() => {
    const el = track.current!
    // Room after the last card, only when the row overflows.
    const fit = () => {
      el.style.paddingRight = ''
      const edge = parseFloat(getComputedStyle(el).paddingLeft), last = el.lastElementChild as HTMLElement
      if (el.scrollWidth > el.clientWidth + 1) el.style.paddingRight = `${Math.max(edge, el.clientWidth - edge - last.offsetWidth)}px`
    }
    const watch = new ResizeObserver(fit)
    watch.observe(el)

    let down = false, dragged = false, startX = 0, startAt = 0, lastX = 0, lastT = 0, speed = 0
    const press = (e: PointerEvent) => {
      dragged = false
      if (e.pointerType !== 'mouse' || e.button || el.scrollWidth <= el.clientWidth + 1) return
      down = true
      el.classList.add('is-held')
      el.scrollTo({ left: el.scrollLeft, behavior: 'instant' }) // catches a row that is still gliding
      startX = lastX = e.clientX; startAt = el.scrollLeft; lastT = performance.now(); speed = 0
    }
    const move = (e: PointerEvent) => {
      if (!down) return
      const dx = e.clientX - startX, now = performance.now()
      if (!dragged && Math.abs(dx) < 4) return
      if (!dragged) { dragged = true; startAt = el.scrollLeft + dx }
      el.scrollLeft = startAt - dx
      speed = speed * 0.3 + ((e.clientX - lastX) / Math.max(1, now - lastT)) * 0.7
      lastX = e.clientX; lastT = now
    }
    const release = () => {
      if (!down) return
      down = false
      el.classList.remove('is-held')
      if (!dragged) return
      const carry = performance.now() - lastT > 80 || calm() ? 0 : Math.max(-400, Math.min(400, -speed * 180))
      el.scrollBy({ left: carry, behavior: calm() ? 'instant' : 'smooth' })
    }
    const click = (e: MouseEvent) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false } }
    el.addEventListener('pointerdown', press)
    el.addEventListener('click', click, true)
    addEventListener('pointermove', move)
    addEventListener('pointerup', release)
    addEventListener('pointercancel', release)
    return () => {
      watch.disconnect()
      el.removeEventListener('pointerdown', press); el.removeEventListener('click', click, true)
      removeEventListener('pointermove', move); removeEventListener('pointerup', release); removeEventListener('pointercancel', release)
    }
  }, [])

  const target = useRef(0)
  const onKeyDown = (e: KeyboardEvent) => {
    const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!dir) return
    e.preventDefault()
    const at = track.current!.scrollLeft, near = STORIES.reduce((best, _, i) => (Math.abs(stop(i) - at) < Math.abs(stop(best) - at) ? i : best), 0)
    if (!e.repeat) target.current = near
    target.current = Math.max(0, Math.min(STORIES.length - 1, target.current + dir))
    goTo(target.current)
  }
  const stay = (e: React.MouseEvent) => e.preventDefault()

  return (
    <div className="ag-stories">
      <section className="ag-stories-section" aria-labelledby="ag-stories-title">
        <header>
          <h2 id="ag-stories-title">Partnering with you to <br /><span>deliver outcomes that matter</span></h2>
          <a className="ag-stories-all" href="#stories" onClick={stay}>Read customer stories <Arrow /></a>
        </header>
        <div ref={track} className="ag-stories-track" tabIndex={0} role="group" aria-label="Customer stories" onKeyDown={onKeyDown}>
          {STORIES.map((s) => (
            <article key={s.name}>
              <div className="ag-stories-cover">{s.cover}</div>
              <p className="is-kind">{s.kind}</p>
              <p><strong>{s.name}</strong> {s.words}</p>
              <a href="#stories" aria-label={`Read case study: ${s.name}`} draggable={false} onClick={stay}>Read case study <Arrow /></a>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
