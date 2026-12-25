import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { READERS, ReaderArt, nameOf } from './readers'
import './swipe-gallery.css'

/**
 * The phone version of the list: rows you can read but not tap make no sense there, so you swipe one reader at a time.
 * The picture follows the finger at 60% of its movement. Past 40px, or after a quick flick, it moves on: the old one
 * leaves 56px to one side in 0.32s, the new one comes 56px from the other in 0.42s. It never moves by itself.
 */
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const N = READERS.length, INVIEW = 6, PITCH = 48 // six thumbnails, 40px each with 8px between
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function SwipeGallery() {
  const stage = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(14)
  const drag = useRef<{ x: number; y: number; t: number; dx: number; on: boolean } | null>(null)
  const shot = (i: number) => stage.current!.querySelector<HTMLElement>(`[data-i="${i}"]`)

  const show = (to: number, dir = to > at ? 1 : -1, from = 0) => {
    const next = (to + N) % N
    if (next === at) return
    const old = shot(at)
    setAt(next)
    if (calm()) return
    // The old picture leaves as a copy, so a fast next swipe can't disturb it.
    if (old) {
      const ghost = old.cloneNode(true) as HTMLElement
      ghost.style.transform = ''
      stage.current!.append(ghost)
      ghost.animate([{ transform: `translateX(${from}px)`, opacity: 1 }, { transform: `translateX(${-dir * 56}px)`, opacity: 0 }], { duration: 320, easing: EASE }).finished.finally(() => ghost.remove())
    }
    head.current!.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' })
    stage.current!.style.setProperty('--from', `${dir * 56}px`)
  }
  const down = (e: PointerEvent) => { if (!e.button && !(e.target as Element).closest('button')) drag.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, on: false } }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    d.dx = e.clientX - d.x
    const dy = Math.abs(e.clientY - d.y)
    if (!d.on) {
      if (dy > 8 && dy > Math.abs(d.dx)) { drag.current = null; return } // they are scrolling the page
      if (Math.abs(d.dx) < 8) return
      d.on = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    const el = shot(at)
    if (el) el.style.transform = `translateX(${d.dx * 0.6}px)`
  }
  const up = (e: PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d?.on) return
    const flick = Math.abs(d.dx) > 20 && e.timeStamp - d.t < 250, x = d.dx * 0.6, el = shot(at)
    if (e.type === 'pointerup' && (Math.abs(d.dx) >= 40 || flick)) return show(at - Math.sign(d.dx), -Math.sign(d.dx), x)
    if (!el) return
    el.style.transform = ''
    if (!calm()) el.animate([{ transform: `translateX(${x}px)` }, { transform: 'none' }], { duration: 260, easing: EASE })
  }
  const key = (e: KeyboardEvent) => {
    const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!dir) return
    e.preventDefault()
    show(at + dir, dir)
  }
  const now = READERS[at], first = Math.max(0, Math.min(N - INVIEW, at - 1))

  return (
    <div className="ag-proof-gal" role="group" aria-roledescription="carousel" aria-label="Supported readers" tabIndex={0} onKeyDown={key}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div ref={head} className="ag-proof-gal-head" aria-live="polite"><p>{now.maker}<b>{now.model}</b></p><span>{now.tag}</span></div>
      <div ref={stage} className="ag-proof-gal-stage"><div key={at} data-i={at}><ReaderArt n={now.art} /></div></div>
      <div className="ag-proof-gal-thumbs">
        <div style={{ '--x': `${-first * PITCH}px` } as CSSProperties}>
          {READERS.map((r, i) => <button key={nameOf(r)} type="button" tabIndex={-1} aria-label={nameOf(r)} aria-current={i === at} onClick={() => show(i)}>{Math.abs(i - first - 3) < 12 && <ReaderArt n={r.art} />}</button>)}
        </div>
      </div>
    </div>
  )
}
