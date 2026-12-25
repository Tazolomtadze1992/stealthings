import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './fold-balance.css'

/**
 * FOLD TO HIDE THE BALANCE
 * The account sheet is a piece of paper. Drag its top left corner down and the paper folds over the balance.
 * Past a certain depth the fold snaps to a resting pose and every amount in the list turns into three stars.
 *
 * HOW IT WORKS
 * 1. One point drives everything: where the paper's corner is now. The fold line (crease) is the line exactly half
 *    way between the corner's home and that point, at a right angle to the pull. That is how real paper folds.
 * 2. The sheet is cut along the crease (clip-path). The flap is a second white shape, mirrored over the crease, so
 *    its round corner is the sheet's own corner seen from behind.
 * 3. The corner may only go where the crease still starts on the left edge and ends on the top edge. That keeps
 *    the fold a clean triangle at any angle.
 * 4. The corner is moved by a spring. While you hold it the spring is stiff, so it sticks to the finger. Once the
 *    fold is deeper than THRESH it lets go of the finger and settles in the resting pose; the amounts swap then.
 *
 * Timings read from the original: the snap to rest takes about 0.1s with a small settle after it, the amounts fade
 * to stars in about 0.1s at the same moment, and unfolding follows the finger and closes in about 0.2s.
 * Keyboard: the corner is a button, Enter or Space folds and unfolds. Reduced motion: the fold jumps, amounts fade.
 * Differs from the original: my card art, shop names and icons. The original seems to keep one crease angle and
 * only change the depth; here the crease follows the finger at any angle. Sizes are read off video frames.
 */

const W = 360                      // sheet width
const REST = { x: 25, y: 117 }     // where the corner rests when folded (crease from 61px down the left edge to 289px along the top)
const THRESH = 72                  // corner further than this from home: hidden
const MAX_X = 300, MAX_Y = 110     // furthest the crease may reach along the top edge and down the left edge
const HOLD = { k: 900, c: 54 }, FREE = { k: 330, c: 24 }  // spring stiffness and friction: held, released

type P = { x: number; y: number }
/** Keep the corner where the crease still runs from the left edge to the top edge. */
const limit = (p: P): P => {
  let { x, y } = p
  for (let i = 0; i < 4; i++) {
    x = Math.max(0, x); y = Math.max(0, y)
    for (const [cx, cy, r] of [[MAX_X, 0, MAX_X], [0, MAX_Y, MAX_Y]]) {
      const d = Math.hypot(x - cx, y - cy)
      if (d > r) { x = cx + ((x - cx) * r) / d; y = cy + ((y - cy) * r) / d }
    }
  }
  return { x, y }
}

const ROWS = [
  { name: 'Coffee District', kind: 'Coffee & Restaurants', sum: '$24.33', time: '4:20 PM', tone: 'a' },
  { name: 'Fuel Stop', kind: 'Transport', sum: '$89.12', time: '1:45 PM', tone: 'b' },
  { name: 'Corner Market', kind: 'Groceries', sum: '$41.80', time: '11:05 AM', tone: 'c' },
]

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [hidden, setHidden] = useState(false)
  const paper = useRef<HTMLDivElement>(null), flap = useRef<HTMLDivElement>(null), grip = useRef<HTMLButtonElement>(null)
  // Everything that moves lives here, outside React, so a drag never re-renders the list.
  const s = useRef({ pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, goal: { x: 0, y: 0 }, held: false, hidden: false, raf: 0, last: 0, on: active })
  const moved = useRef(false)
  const drag = useRef<{ from: P; at: P; startedHidden: boolean; moved: boolean } | null>(null)

  const draw = useCallback(() => {
    const { x, y } = s.current.pos, d2 = x * x + y * y
    const p = paper.current, f = flap.current, g = grip.current
    if (!p || !f || !g) return
    g.style.transform = `translate(${x}px, ${y}px)`
    if (d2 < 1) { p.style.clipPath = 'none'; f.style.display = 'none'; return }
    const tx = d2 / (2 * Math.max(x, 0.01)), ly = d2 / (2 * Math.max(y, 0.01))   // crease ends: on the top edge, on the left edge
    p.style.clipPath = `polygon(${tx}px 0, 100% 0, 100% 100%, 0 100%, 0 ${ly}px)`
    const len = Math.hypot(tx, ly), dx = -tx / len, dy = ly / len                // direction of the crease
    const a = 2 * dx * dx - 1, b = 2 * dx * dy, d = 2 * dy * dy - 1              // mirror over that line
    f.style.display = 'block'
    f.style.width = `${Math.min(tx, W)}px`; f.style.height = `${ly}px`
    f.style.transform = `matrix(${a}, ${b}, ${b}, ${d}, ${tx - a * tx}, ${-b * tx})`
    f.style.setProperty('--fold-balance-angle', `${(Math.atan2(-x, y) * 180) / Math.PI}deg`)
  }, [])

  const run = useCallback(() => {
    const st = s.current
    if (st.raf) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still || !st.on) { st.pos = { ...st.goal }; st.vel = { x: 0, y: 0 }; draw(); return }
    st.last = performance.now()
    const step = (now: number) => {
      let left = Math.min(0.05, (now - st.last) / 1000); st.last = now
      const { k, c } = st.held ? HOLD : FREE
      while (left > 0) {                       // small fixed steps keep the stiff spring stable
        const dt = Math.min(left, 0.004); left -= dt
        for (const ax of ['x', 'y'] as const) {
          st.vel[ax] += (k * (st.goal[ax] - st.pos[ax]) - c * st.vel[ax]) * dt
          st.pos[ax] += st.vel[ax] * dt
        }
      }
      st.pos = limit(st.pos)
      const rest = Math.hypot(st.goal.x - st.pos.x, st.goal.y - st.pos.y) < 0.1 && Math.hypot(st.vel.x, st.vel.y) < 2
      if (rest) { st.pos = { ...st.goal }; st.vel = { x: 0, y: 0 } }
      draw()
      st.raf = rest ? 0 : requestAnimationFrame(step)
    }
    st.raf = requestAnimationFrame(step)
  }, [draw])

  const setHide = (h: boolean) => { if (s.current.hidden !== h) { s.current.hidden = h; setHidden(h) } }
  const settle = useCallback((h: boolean) => { const st = s.current; setHide(h); st.held = false; st.goal = h ? { ...REST } : { x: 0, y: 0 }; run() }, [run])

  /** The finger wants the corner at `want`. Decides whether the fold follows it or snaps to its resting pose. */
  const pull = useCallback((want: P, startedHidden: boolean) => {
    const st = s.current, p = limit(want), deep = Math.hypot(p.x, p.y) > THRESH
    setHide(deep)
    st.held = !(deep && !startedHidden)
    st.goal = st.held ? p : { ...REST }
    run()
  }, [run])

  useEffect(() => {
    const st = s.current
    st.on = active
    if (active) { draw(); run() }
    return () => { cancelAnimationFrame(st.raf); st.raf = 0 }
  }, [active, draw, run])

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { from: { x: e.clientX, y: e.clientY }, at: { ...s.current.pos }, startedHidden: s.current.hidden, moved: false }
  }
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d) return
    const scale = e.currentTarget.offsetWidth / e.currentTarget.getBoundingClientRect().width || 1   // the gallery tile is zoomed
    const dx = (e.clientX - d.from.x) * scale, dy = (e.clientY - d.from.y) * scale
    if (!d.moved && Math.hypot(dx, dy) < 4) return
    d.moved = true
    pull({ x: d.at.x + dx, y: d.at.y + dy }, d.startedHidden)
  }
  const up = () => { const d = drag.current; drag.current = null; if (d?.moved) { settle(s.current.hidden); moved.current = true } }
  const click = () => { if (moved.current) { moved.current = false; return } settle(!s.current.hidden) }

  useAutoplay(autoplay, async ({ wait }) => {
    const path = async (from: P, to: P, ms: number, startedHidden: boolean) => {
      for (let t = 0; t <= 1; t += 16 / ms) { const e = 1 - (1 - t) ** 2; pull({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }, startedHidden); await wait(16) }
    }
    await wait(700)
    await path({ x: 0, y: 0 }, { x: 40, y: 90 }, 420, false); await wait(250); settle(true)
    await wait(1600)
    await path(REST, { x: 4, y: 12 }, 420, true); settle(false)
    await wait(900)
  })

  return (
    <div className="fold-balance">
      <div className="fold-balance-status" aria-hidden="true">
        <span>13:12</span>
        <svg width="56" height="12" viewBox="0 0 56 12" fill="currentColor">
          <rect x="0" y="8" width="2.6" height="4" rx="0.8" /><rect x="4.2" y="5.6" width="2.6" height="6.4" rx="0.8" /><rect x="8.4" y="3" width="2.6" height="9" rx="0.8" /><rect x="12.6" y="0.5" width="2.6" height="11.5" rx="0.8" />
          <path d="M27 3.2a8.2 8.2 0 0 1 5.8 2.3l-1.2 1.3a6.5 6.5 0 0 0-9.2 0l-1.2-1.3A8.2 8.2 0 0 1 27 3.2Zm0 3.3c1.3 0 2.5.5 3.5 1.4l-1.3 1.4a3.2 3.2 0 0 0-4.4 0l-1.3-1.4a5 5 0 0 1 3.5-1.4Zm0 3.2c.5 0 1 .2 1.4.6L27 11.8l-1.4-1.5c.4-.4.9-.6 1.4-.6Z" />
          <rect x="37" y="1" width="18" height="10.5" rx="3.4" />
        </svg>
      </div>
      <div className="fold-balance-head">
        <span className="fold-balance-chip" aria-hidden="true"><i /><i /></span>
        <span className="fold-balance-acct">Premium <em>· 9541</em></span>
        <svg className="fold-balance-gear" aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.2"><circle cx="7" cy="7" r="2" /><path d="M7 1.2l1.2 1.5 1.9-.4.5 1.9 1.8.8-.8 1.8.8 1.8-1.8.8-.5 1.9-1.9-.4L7 12.8l-1.2-1.5-1.9.4-.5-1.9-1.8-.8.8-1.8-.8-1.8 1.8-.8.5-1.9 1.9.4Z" /></svg>
      </div>
      <div className="fold-balance-card">
        <svg aria-hidden="true" width="46" height="46" viewBox="0 0 46 46" fill="currentColor"><path d="M23 3l16 5v13c0 10-6.500 17.500-16 22C13.500 38.500 7 31 7 21V8Zm0 8l-9 14h5.500v9h7v-9H32Z" fillRule="evenodd" /></svg>
        <span>Show details</span>
      </div>

      <div className="fold-balance-sheet">
        <div ref={paper} className="fold-balance-paper">
          <p className="fold-balance-label">Balance</p>
          <p className="fold-balance-total">{hidden ? <span className="fold-balance-sr">Balance hidden</span> : null}<span aria-hidden={hidden}>$5,432<em>.00</em></span></p>
          <p className="fold-balance-label fold-balance-day">Today</p>
          <ul>
            {ROWS.map((r) => (
              <li key={r.name}>
                <span className={`fold-balance-icon fold-balance-icon-${r.tone}`} aria-hidden="true" />
                <span className="fold-balance-name">{r.name}<small>{r.kind}</small></span>
                <span className="fold-balance-sum" data-hidden={hidden}>
                  <b aria-hidden={hidden}>{r.sum}</b><i aria-hidden={!hidden}><span className="fold-balance-sr">hidden</span><span aria-hidden="true">＊＊＊</span></i>
                  <small>{r.time}</small>
                </span>
              </li>
            ))}
          </ul>
          <div className="fold-balance-shade"><div ref={flap} className="fold-balance-flap" /></div>
        </div>
        <button ref={grip} type="button" className="fold-balance-grip" aria-pressed={hidden} aria-label="Hide balance"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={click} />
      </div>
    </div>
  )
}
