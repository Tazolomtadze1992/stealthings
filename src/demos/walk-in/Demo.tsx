import { useEffect, useRef } from 'react'
import type { DemoProps } from '../../shell/registry'
import { room } from '../../shared/photos'
import { useAutoplay } from '../../shell/useAutoplay'
import { House } from './House'
import { BOARD, DOOR, clampedCurve, ease, makeCamera, type Shape } from './camera'
import './walk-in.css'

/**
 * WALK IN
 * You scroll past a short text, a photo of a house stops in the middle, grows to the full window, and you go in
 * through its door.
 *
 * HOW IT WORKS
 * 1. Scroll is the clock. Nothing plays by itself: every size, blur and position is worked out from how far you have
 *    scrolled, so scrolling back walks you out again. The value follows the scroll with a tiny delay (about 0.1s),
 *    which hides the steps of a mouse wheel.
 * 2. Four parts, measured on the live page (window 1280 x 800, distances in scrolled pixels):
 *    0 to 535: the photo rides up with the page, the text stays, fades to 20% and blurs to 8px.
 *    535 to 1200: the photo is held in the middle and grows from 65% of the width to the full window. Slow at both
 *    ends. Corners go from 4px to 0, text and menu fade out with it.
 *    700 to 1650: the camera walks to the door. It starts before the photo has finished growing, so the two movements
 *    read as one. 1650 to 2100: through the door and into the room, slowing down.
 * 3. They use a film and show the frame that fits the scroll. Here it is built from flat layers at different
 *    distances: the house front with a real hole for the door, the door frame, the door itself, two lamps and a photo
 *    of a room far behind. A layer that is twice as close looks twice as big. That one rule makes the walk.
 * 4. The house front is gone once the hole is bigger than the window. Nobody sees it leave.
 *
 * Keyboard: the box can be focused and scrolled with the arrow keys, Space and Page Down.
 * Reduced motion: nothing moves or grows. Text, house and room fade over each other as you scroll.
 * Differs from the original: theirs is a whole page with a filmed walk, this is a scroll box as tall as the window, with
 * a drawn house and a still photo as the room. So the room does not turn as you enter. Their page then fades to white
 * for the next section; this one ends in the room. Own words, name and stamps, Georgia instead of their serif.
 */

// All numbers below are scrolled pixels in a window 800 high. They are scaled to the real height.
const REST = 535, GROWN = 1205, END = 2100, HOLD = 90
const walk = clampedCurve([[690, 0], [800, 0.05], [900, 0.12], [1000, 0.23], [1100, 0.39], [1200, 0.515], [1300, 0.625], [1500, 0.82], [1700, 1.06], [1900, 1.33], [2100, 1.5]])
/** 1: the camera looks at the middle of the photo. 0: straight at the door. */
const aim = clampedCurve([[690, 1], [900, 0.78], [1000, 0.55], [1100, 0.31], [1200, 0.18], [1300, 0.12], [1480, 0.11], [1680, 0]])
const swing = clampedCurve([[930, 0], [1000, 0.35], [1100, 1.03], [1200, 1.28], [1300, 1.43], [1500, 1.85]]) // how far the door is open, in radians
const FAR = 3 // distance from the door to the room photo. 1 is the distance from the street to the door.
const THICK = 0.04 // the wall
const DX = DOOR.x + DOOR.w / 2, DY = DOOR.y + DOOR.h / 2

const NAV = ['Home', 'About us', 'Projects', 'Book a call']
const SHAPES: { id: Shape; fill: string }[] = [
  { id: 'leaf', fill: '#1d2629' }, { id: 'glass', fill: 'url(#walk-in-leafglass)' }, { id: 'panel', fill: '#141b1e' }, { id: 'edge', fill: '#3d4a4b' },
  { id: 'floor', fill: '#5a3018' }, { id: 'top', fill: '#0d1214' }, { id: 'left', fill: '#2a3538' }, { id: 'right', fill: '#121a1d' }, { id: 'lit', fill: '#e9c79c' },
]

export default function Demo({ active = true, autoplay }: DemoProps) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = box.current
    if (!el || !active) return
    const $ = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(`.walk-in-${s}`)!
    const stage = $('stage'), track = $('track'), card = $('card'), text = $('text'), nav = $('nav'), front = $('front'), back = $('room'), shade = $('shade')
    const shapes = new Map(SHAPES.map(({ id }) => [id, $<SVGPathElement>(`s-${id}`)]))
    const knob = $<SVGElement>('knob'), lamps = [...el.querySelectorAll<SVGElement>('.walk-in-lamp')]
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    let W = 0, H = 0, w0 = 0, h0 = 0, rise = 0, hang = 50, now = el.scrollTop, last = 0, raf = 0

    const measure = () => {
      W = stage.clientWidth; H = el.clientHeight
      w0 = Math.min(W * (W < 760 ? 0.9 : 0.65), H * 1.04); h0 = w0 * (465 / 831)
      // Which part of the room is straight ahead: the middle, or on a tall window the table on the right.
      hang = W < H ? 84 : 50; back.style.transformOrigin = `${hang}% 67%`
      rise = H * 0.8775 - (H - h0) / 2 // how far the photo rides up before it is held
      track.style.height = `${Math.round(rise + ((END - REST + HOLD) / 800) * H + H)}px`
    }

    const draw = (y: number) => {
      // `s` is the scroll position in the numbers listed above, whatever the window's size.
      const s = y < rise ? (y / rise) * REST : REST + ((y - rise) / H) * 800
      const up = Math.min(1, y / rise), calm = still.matches
      const g = calm ? 0 : ease((s - REST) / (GROWN - REST))
      const w = w0 + (W - w0) * g, h = h0 + (H - h0) * g
      const top = calm ? (H - h) / 2 : H * 0.8775 + ((H - h0) / 2 - H * 0.8775) * up + ((h0 - h) / 2)
      const fade = calm ? Math.max(0, (s - 900) / 700) : 0

      text.style.opacity = `${calm ? 1 - up : (1 - 0.8 * up) * (1 - g)}`
      text.style.filter = calm || !up ? 'none' : `blur(${(8 * up).toFixed(2)}px)`
      text.style.visibility = g === 1 || (calm && up === 1) ? 'hidden' : 'visible'
      nav.style.opacity = `${1 - g}`; nav.style.visibility = g === 1 ? 'hidden' : 'visible'
      card.style.width = `${w}px`; card.style.height = `${h}px`
      card.style.transform = `translate(${(W - w) / 2}px, ${top}px)`
      card.style.borderRadius = `${4 * (1 - g)}px`
      card.style.opacity = calm ? `${up}` : '1'

      const cam = makeCamera({ w, h, unit: Math.max(w / BOARD.w, h / BOARD.h), d: 1 - (calm ? 0 : walk(s)), x: DX + (BOARD.w / 2 - DX) * (calm ? 1 : aim(s)), y: DY + (BOARD.h / 2 - DY) * (calm ? 1 : aim(s)) })
      // The front is hidden once the doorway is wider than the window.
      const a = cam.point(DOOR.x, DOOR.y, 0), b = cam.point(DOOR.x + DOOR.w, DOOR.y + DOOR.h, 0)
      const passed = cam.d < 0.02 || (a.x < 0 && a.y < 0 && b.x > w && b.y > h)
      front.style.visibility = passed ? 'hidden' : 'visible'
      if (!passed) front.style.transform = cam.board()
      front.style.opacity = `${1 - Math.min(1, fade)}`

      const size = BOARD.w * (1 - walk(END) + FAR) * (W < H ? 0.92 : 1.08) // just enough to fill the window at the end
      back.style.transform = calm ? `translate(${w / 2}px, ${h / 2}px) translate(-${hang}%, -67%) scale(${Math.max((w * 1.02) / 1600, h / 1280)})` : cam.plane(DX, DY, FAR, size / 1600, hang)
      shade.style.opacity = `${calm ? 0 : 0.5 * (1 - ease((s - 1150) / 500))}`

      const open = calm ? 0 : swing(s)
      for (const [id, d] of cam.doorway(DOOR, THICK, open)) shapes.get(id)!.setAttribute('d', calm && fade > 0 ? '' : d)
      const k = cam.point(DOOR.x + Math.cos(open) * DOOR.w * 0.91, DOOR.y + DOOR.h * 0.54, THICK + (Math.sin(open) * DOOR.w * 0.91) / BOARD.w)
      knob.setAttribute('transform', `translate(${k.x} ${k.y}) scale(${k.s})`); knob.style.display = k.s > 0 && !(calm && fade > 0) ? '' : 'none'
      ;([[-350, -190, 1.35], [W < H ? -20 : 250, -330, 1.95]] as [number, number, number][]).forEach(([dx, dy, z], i) => {
        const p = cam.point(DX + dx, DY + dy, z)
        lamps[i].setAttribute('transform', `translate(${p.x} ${p.y}) scale(${p.s})`); lamps[i].style.display = calm ? 'none' : ''
      })
    }

    const tick = (t: number) => {
      const goal = Math.max(0, el.scrollTop), dt = Math.min(50, t - last || 16)
      last = t
      now = still.matches || Math.abs(goal - now) < 0.3 ? goal : now + (goal - now) * (1 - Math.exp(-dt / 95))
      draw(now)
      raf = now === goal ? 0 : requestAnimationFrame(tick) // sleeps as soon as it has caught up
    }
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } }
    const resize = new ResizeObserver(() => { if (!el.clientHeight) return; const part = now / Math.max(1, track.offsetHeight - H); measure(); now = part * (track.offsetHeight - H); el.scrollTop = now; draw(now); wake() })

    if (el.clientHeight) { measure(); draw(now) }
    resize.observe(el)
    el.addEventListener('scroll', wake, { passive: true }); still.addEventListener('change', wake)
    return () => { cancelAnimationFrame(raf); resize.disconnect(); el.removeEventListener('scroll', wake); still.removeEventListener('change', wake) }
  }, [active])

  useAutoplay(autoplay, async ({ wait }) => {
    const el = box.current!
    const go = async (to: number, ms: number) => {
      const from = el.scrollTop, t0 = performance.now()
      for (let p = 0; p < 1;) { p = Math.min(1, (performance.now() - t0) / ms); el.scrollTop = from + (to - from) * (0.5 - Math.cos(Math.PI * p) / 2); await wait(16) }
    }
    await go(el.scrollHeight, 6500); await wait(1300); await go(0, 2200); await wait(500)
  })

  return (
    <div ref={box} className="walk-in" tabIndex={0} role="region" aria-label="Scroll to walk into the house">
      <div className="walk-in-track">
        <div className="walk-in-stage">
          <div className="walk-in-nav">
            <svg viewBox="0 0 28 19" aria-hidden="true"><path d="M5 18V10a9 9 0 0 1 18 0v8M1 18h26M14 6v12" /></svg>
            <ul>{NAV.map((t, i) => <li key={t} data-on={i === 1}>{t}</li>)}</ul>
            <p>Outside it is now<b>18°</b></p>
          </div>
          <div className="walk-in-text">
            <h2><span>Where the old harbour</span><br />meets the new town</h2>
            <svg className="walk-in-stamps" viewBox="0 0 100 106" aria-hidden="true">
              <g transform="rotate(9 66 32)"><rect x="42" y="4" width="48" height="58" /><path d="M48 46h36M52 46V24M80 46V24M48 34q4-2 4-10 14 18 28 0 0 8 4 10" /></g>
              <g transform="rotate(-5 34 70)"><rect x="8" y="44" width="46" height="54" /><path d="M31 56v30q0 4 4 4M17 72a14 14 0 0 1 28 0q-3.5-3-7 0-3.5-3-7 0-3.5-3-7 0-3.5-3-7 0z" /></g>
            </svg>
            <p>From the first sketch to the day the doors open, we work with people who are building something of their own.</p>
            <p>We believe good work deserves a good room, because in a street where anyone can open a door, people remember the ones they wanted to walk through.</p>
          </div>
          <div className="walk-in-card">
            <div className="walk-in-inside">
              {/* Two mirrored copies continue the room sideways, for the moment you are still in the doorway */}
              <div className="walk-in-room">{['left', '', 'right'].map((side) => <img key={side} data-side={side} src={room.src} alt={side ? '' : room.alt} draggable={false} />)}</div>
              <div className="walk-in-shade" />
            </div>
            <svg className="walk-in-depth" aria-hidden="true">
              <defs>
                <radialGradient id="walk-in-globe" cx="0.45" cy="0.4"><stop stopColor="#ffe0a3" /><stop offset="0.6" stopColor="#f7a23f" /><stop offset="1" stopColor="#b85f18" /></radialGradient>
                <radialGradient id="walk-in-halo"><stop stopColor="#ffb04d" stopOpacity="0.42" /><stop offset="1" stopColor="#ffb04d" stopOpacity="0" /></radialGradient>
                <linearGradient id="walk-in-leafglass" x2="0.3" y2="1"><stop stopColor="#46505a" stopOpacity="0.92" /><stop offset="0.5" stopColor="#2a2522" stopOpacity="0.95" /><stop offset="1" stopColor="#5b3a22" stopOpacity="0.9" /></linearGradient>
              </defs>
              <g className="walk-in-lamp"><path d="M0-700V-36" stroke="#16110d" strokeWidth="2" /><circle r="100" fill="url(#walk-in-halo)" /><circle r="38" fill="url(#walk-in-globe)" /></g>
              <g className="walk-in-lamp"><path d="M0-700V-18" stroke="#16110d" strokeWidth="2.5" /><ellipse rx="150" ry="90" fill="url(#walk-in-halo)" /><ellipse rx="52" ry="20" fill="url(#walk-in-globe)" /></g>
              {SHAPES.map(({ id, fill }) => <path key={id} className={`walk-in-s-${id}`} fill={fill} />)}
              <g className="walk-in-knob"><circle r="3.4" fill="#d8b179" /><circle cy="11" r="2.2" fill="#b98d55" /></g>
            </svg>
            <div className="walk-in-front"><House /></div>
          </div>
        </div>
      </div>
    </div>
  )
}
