import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { dropNeck, roundRect, sideNeck, Spring } from './liquid'
import { Icon, pages, parentOf } from './pages'
import './crumb-menu.css'

/**
 * CRUMB MENU
 * The path to the page you are on, as one small bar. Point at it and it splits into beads, and the bead under your
 * pointer drops a menu with everything inside that page.
 *
 * HOW IT WORKS
 * 1. The bar was never one piece. It is a row of beads with no gap between them. Pointing only opens the gaps.
 * 2. Between two beads sits a neck that is drawn as a curve. Its thickness depends on the gap and on nothing else: as high
 *    as the bead when they touch, 3px when they are 16px apart. That alone reads as liquid, no blur is used.
 * 3. Position, width and height of every bead and of the menu are springs. A new goal never restarts anything, the
 *    spring keeps its speed and bends towards the new place.
 * 4. There is one menu. Going to another bead sends the same box to a new place and size, and the neck leans after it.
 *    Only the words are new: they fade in row by row, 45ms apart, once the box is nearly there.
 * 5. Beads left of the open one never change width, so the open one stays under your pointer. If it would slip
 *    away, the whole row shifts by just the missing pixels.
 * 6. A new page is squeezed out of the last bead as a drop and grows. A page you leave shrinks back into it.
 *
 * Read from the video: bar to beads in about 250ms, the menu right behind it in about 300ms, closing about the same.
 * Mouse: point to open, click a bead to go there. Touch: first tap opens, second tap goes there.
 * Keyboard: left and right walk along the beads and show their menus, down goes into the menu, Enter picks, Escape closes.
 * Reduced motion: beads and menu are at their places at once, the words fade.
 * Differs from the original: in the video the row does not keep one clear anchor, so rule 5 is my reading of it. The
 * icons are my own. On a phone the beads are narrower and only one shows its full name.
 */

const BAR = 36, ROUND = 12, TOP = 44, MENU_W = 216, DROP = 10
type Bead = { x: Spring; w: Spring; h: Spring }
type Box = { x: Spring; y: Spring; w: Spring; h: Spring }

export default function Demo({ active = true, autoplay }: DemoProps) {
  const still = !!useReducedMotion()
  const stage = useRef<HTMLElement>(null)
  const beadPath = useRef<SVGPathElement>(null), litPath = useRef<SVGPathElement>(null), menuPath = useRef<SVGPathElement>(null)
  const menuEl = useRef<HTMLDivElement>(null)
  const [path, setPath] = useState(['home', 'studio', 'clients', 'northwind', 'autumn', 'cover'])
  const [open, setOpen] = useState(-1)
  const [size, setSize] = useState({ w: 760, fonts: 0 })

  // Live shapes. `gone` are pages that left the path and are still shrinking into the last bead.
  const live = useRef({ beads: new Map<string, Bead>(), gone: [] as string[], menu: null as Box | null, born: 0, left: 0, spread: false, wasOpen: -1, frame: 0, time: 0 })
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const timer = useRef(0), quiet = useRef(false)

  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setSize((s) => ({ ...s, w: e.contentRect.width || 760 })))
    watch.observe(stage.current!)
    document.fonts?.ready.then(() => setSize((s) => ({ ...s, fonts: 1 })))
    const all = live.current
    return () => { watch.disconnect(); clearTimeout(timer.current); cancelAnimationFrame(all.frame); all.frame = 0 }
  }, [])

  const small = size.w < 520
  const stub = small ? 38 : 52, gapOpen = small ? 8 : 16
  const button = (id: string) => stage.current!.querySelector<HTMLElement>(`[data-bead="${id}"]`)

  /** Where everything belongs, for a path and an open bead. */
  const plan = () => {
    const spread = open >= 0, last = path.length - 1
    const widths = path.map((id, i) => (i === open || (i === last && !(small && spread)) ? 48 + button(id)!.querySelector<HTMLElement>('b')!.offsetWidth : stub))
    const gap = spread ? gapOpen : 0
    const at = (i: number) => widths.slice(0, i).reduce((sum, w) => sum + w + gap, 0)
    const total = at(widths.length) - gap
    return { widths, at, total, spread }
  }

  const paint = () => {
    const { beads, gone, menu } = live.current, mid = TOP + BAR / 2
    const row = [...path, ...gone].map((id) => ({ id, b: beads.get(id)! })).filter((r) => r.b)
    let d = ''
    row.forEach(({ id, b }, i) => {
      const [x, w, h] = [b.x.v, Math.max(0, b.w.v), Math.max(0, b.h.v)], prev = row[i - 1]?.b
      if (w > 1) d += roundRect(x, mid - h / 2, w, h, ROUND)
      if (prev && (w > 1 || prev.w.v > 1)) d += sideNeck(prev.x.v + Math.max(0, prev.w.v), prev.h.v, x, h, mid, Math.min(ROUND, w / 2))
      const el = i < path.length ? button(id) : null
      if (el) { el.style.transform = `translate(${x}px, ${TOP}px)`; el.style.width = `${w}px`; el.style.opacity = String(Math.min(1, Math.max(0, (h - 27) / 8))) }
    })
    beadPath.current!.setAttribute('d', d)
    const lit = beads.get(path[live.current.wasOpen])
    if (lit) litPath.current!.setAttribute('d', roundRect(lit.x.v, TOP, lit.w.v, BAR, ROUND))
    if (menu && lit) {
      const [x, y, w, h] = [menu.x.v, menu.y.v, Math.max(8, menu.w.v), Math.max(4, menu.h.v)], c = lit.x.v + lit.w.v / 2
      menuPath.current!.setAttribute('d', roundRect(x, y, w, h, ROUND) + dropNeck(c, TOP + BAR, Math.max(x + 9, Math.min(x + w - 9, c)), y, w - 20))
      if (menuEl.current) { menuEl.current.style.transform = `translate(${x}px, ${y}px)`; menuEl.current.style.width = `${w}px`; menuEl.current.style.height = `${h}px` }
    } else menuPath.current!.setAttribute('d', '')
  }

  const run = () => {
    const all = live.current
    if (all.frame) return
    all.time = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - all.time) / 1000); all.time = now
      let moving = false
      all.beads.forEach((b) => [b.x, b.w, b.h].forEach((s) => { moving = s.step(dt, 320, 28) || moving }))
      if (all.menu) {
        // The menu waits until the beads have begun to part, then it drops.
        if (now - all.born > 90) Object.values(all.menu).forEach((s: Spring) => { moving = s.step(dt, 340, 29) || moving })
        else moving = true
        if (open_.current < 0 && all.menu.h.v < 8) { all.menu = null }
      }
      all.gone = all.gone.filter((id) => { const stay = all.beads.get(id)!.w.v > 1.5; if (!stay) all.beads.delete(id); return stay })
      paint_.current()
      all.frame = moving ? requestAnimationFrame(tick) : 0
    }
    all.frame = requestAnimationFrame(tick)
  }
  // The loop outlives a render, so it reads the newest values from here.
  const paint_ = useRef(paint), open_ = useRef(open)

  useLayoutEffect(() => {
    paint_.current = paint; open_.current = open
    const all = live.current, { widths, at, total, spread } = plan()
    const first = all.beads.size === 0, edge = 8, W = size.w
    // Pages that left the path start shrinking, pages that came are born at the edge of the bead before them.
    for (const id of all.beads.keys()) if (!path.includes(id) && !all.gone.includes(id)) all.gone.push(id)
    all.gone = all.gone.filter((id) => !path.includes(id))
    path.forEach((id, i) => {
      if (all.beads.has(id)) return
      const before = all.beads.get(path[i - 1])
      all.beads.set(id, first || !before ? { x: new Spring(0), w: new Spring(stub), h: new Spring(BAR) } : { x: new Spring(before.x.v + before.w.v + 2), w: new Spring(10), h: new Spring(8) })
    })

    if (!spread) all.left = (W - total) / 2
    else {
      const i = open
      if (!all.spread) all.left = all.beads.get(path[i])!.x.v - at(i)
      const p = pointer.current?.x
      if (p !== undefined) { const x = all.left + at(i); all.left += Math.min(0, p - 8 - x) + Math.max(0, p + 8 - (x + widths[i])) }
      all.left = Math.max(edge, Math.min(W - edge - total, all.left))
    }
    all.spread = spread
    path.forEach((id, i) => { const b = all.beads.get(id)!; b.x.goal = all.left + at(i); b.w.goal = widths[i]; b.h.goal = BAR })
    const end = all.left + total
    all.gone.forEach((id) => { const b = all.beads.get(id)!; b.x.goal = end - 2; b.w.goal = 0; b.h.goal = 6 })

    if (spread) {
      const x = all.left + at(open), page = pages[path[open]], h = (page.inside ?? page.info!).length * 32 + 16
      if (!all.menu) { all.born = performance.now(); const b = all.beads.get(path[open])!, c = b.x.v + b.w.v / 2; all.menu = { x: new Spring(c - 22), y: new Spring(TOP + BAR - 16), w: new Spring(44), h: new Spring(14) } }
      const m = all.menu, w = Math.min(MENU_W, W - 2 * edge)
      m.x.goal = Math.max(edge, Math.min(W - edge - w, x)); m.y.goal = TOP + BAR + DROP; m.w.goal = w; m.h.goal = h
      all.wasOpen = open
    } else if (all.menu) {
      const b = all.beads.get(path[Math.min(Math.max(0, all.wasOpen), path.length - 1)])!, m = all.menu, c = b.x.goal + b.w.goal / 2
      all.wasOpen = Math.min(Math.max(0, all.wasOpen), path.length - 1)
      m.x.goal = c - 16; m.w.goal = 32; m.y.goal = TOP + BAR - 12; m.h.goal = 4
    }

    if (first || still || !active) {
      all.beads.forEach((b) => [b.x, b.w, b.h].forEach((s) => s.jump()))
      all.gone.forEach((id) => all.beads.delete(id)); all.gone = []
      if (all.menu) { Object.values(all.menu).forEach((s: Spring) => s.jump()); if (!spread) all.menu = null }
      paint()
    } else { paint(); run() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, open, size, still, active, small])

  const show = (i: number) => { clearTimeout(timer.current); setOpen(i) }
  const close = (wait = 0) => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(-1), wait) }
  const go = (id: string) => {
    const way = [id]
    for (let up = parentOf(id); up; up = parentOf(up)) way.unshift(up)
    clearTimeout(timer.current); setPath(way); setOpen(-1)
  }

  // Which bead is under the pointer is worked out from where the beads belong, so a bead in motion cannot grab it.
  const follow = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const r = stage.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, was = pointer.current
    if (was && was.x === x && was.y === y) return // only the beads moved, not the hand
    pointer.current = { x, y }
    const all = live.current, goals = path.map((id) => { const b = all.beads.get(id)!; return [b.x.goal, b.x.goal + b.w.goal] })
    if (y >= TOP - 6 && y < TOP + BAR + (open < 0 ? 4 : 0) && x > goals[0][0] - 8 && x < goals[path.length - 1][1] + 8) {
      const half = open < 0 ? 0 : gapOpen / 2
      const i = goals.findIndex(([a, b]) => x >= a - half && x < b + half)
      show(i < 0 ? (x < goals[0][0] ? 0 : path.length - 1) : i)
    } else {
      const m = all.menu
      if (open >= 0 && m && x > m.x.goal - 12 && x < m.x.goal + m.w.goal + 12 && y > TOP && y < m.y.goal + m.h.goal + 12) clearTimeout(timer.current)
      else if (open >= 0) close(140)
    }
  }
  const leave = (e: PointerEvent) => { if (e.pointerType === 'mouse') { pointer.current = null; close(140) } }

  const rows = () => [...(menuEl.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])]
  const onBeadKey = (e: KeyboardEvent, i: number) => {
    const to = { ArrowRight: Math.min(path.length - 1, i + 1), ArrowLeft: Math.max(0, i - 1), Home: 0, End: path.length - 1 }[e.key]
    if (to !== undefined) { e.preventDefault(); pointer.current = null; show(to); button(path[to])!.focus() }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pointer.current = null; show(i); requestAnimationFrame(() => (e.key === 'ArrowDown' ? rows()[0] : rows().slice(-1)[0])?.focus()) }
    else if (e.key === 'Escape') close()
  }
  const onMenuKey = (e: KeyboardEvent) => {
    const all = rows(), i = all.indexOf(document.activeElement as HTMLElement), n = all.length
    const to = { ArrowDown: (i + 1) % n, ArrowUp: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key]
    if (to !== undefined) { e.preventDefault(); all[to]?.focus() }
    else if (e.key === 'Escape') { e.preventDefault(); quiet.current = true; button(path[open])?.focus(); quiet.current = false; close() }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') onBeadKey(e, open)
  }
  const choose = (id: string, byKey: boolean) => {
    go(id)
    if (byKey) requestAnimationFrame(() => { quiet.current = true; button(id)?.focus(); quiet.current = false })
  }

  useAutoplay(autoplay, async ({ wait }) => {
    pointer.current = null
    go('cover'); await wait(700)
    for (const i of [1, 0, 2, 4]) { show(i); await wait(1000) }
    show(1); await wait(700); go('brand'); await wait(900); show(2); await wait(1100); show(1); await wait(900); go('cover'); await wait(700)
  })

  const page = open >= 0 ? pages[path[open]] : undefined
  return (
    <nav ref={stage} className="crumb-menu" aria-label="Path" onPointerMove={follow} onPointerLeave={leave}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(120) }}>
      <svg className="crumb-menu-shape" width="100%" height="100%" aria-hidden>
        <path ref={menuPath} key={page?.id ?? 'none'} className="crumb-menu-drop" />
        <path ref={beadPath} className="crumb-menu-beads" />
        <path ref={litPath} className="crumb-menu-lit" data-on={open >= 0} />
      </svg>
      <ol>
        {path.map((id, i) => (
          <li key={id}>
            <button type="button" data-bead={id} data-full={i === open || (i === path.length - 1 && !(small && open >= 0))} className="crumb-menu-bead"
              aria-current={i === path.length - 1 ? 'page' : undefined} aria-haspopup={pages[id].inside ? 'menu' : undefined} aria-expanded={pages[id].inside ? i === open : undefined} aria-label={pages[id].name} aria-description={pages[id].info?.join('. ')}
              onFocus={(e) => { if (!quiet.current && e.currentTarget.matches(':focus-visible')) show(i) }} onKeyDown={(e) => onBeadKey(e, i)}
              onClick={(e) => { const mouse = (e.nativeEvent as globalThis.PointerEvent).pointerType !== 'touch'; if (i === path.length - 1 || (!mouse && i !== open)) show(i); else go(id) }}>
              <Icon page={pages[id]} /><span><b>{pages[id].name}</b></span>
            </button>
          </li>
        ))}
      </ol>
      {page && (
        <div ref={menuEl} className="crumb-menu-menu" role={page.inside ? 'menu' : undefined} aria-label={page.name} onKeyDown={onMenuKey}>
          {page.inside?.map((id, i) => (
            <button key={id} type="button" role="menuitem" tabIndex={-1} data-here={path.includes(id)} style={{ '--i': i } as CSSProperties} onClick={(e) => choose(id, e.detail === 0)}>
              <Icon page={pages[id]} />{pages[id].name}
              {pages[id].inside && <svg className="crumb-menu-more" width="6" height="10" viewBox="0 0 6 10" aria-hidden><path d="m1 1 4 4-4 4" /></svg>}
            </button>
          ))}
          {page.info?.map((line, i) => <p key={line} style={{ '--i': i } as CSSProperties}>{line}</p>)}
        </div>
      )}
    </nav>
  )
}
