import { useCallback, useEffect, useRef, useState } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import './top-up.css'

/**
 * TOP UP
 * An account panel with a credit balance. Pressing "Top-up credits" sends a glowing wave from the bottom of the
 * panel to the top, and the number rolls up like a mechanical counter, in the panel and in the pill above it.
 *
 * HOW IT WORKS
 * 1. Every digit is a column with the strip 0 to 9 inside. A digit is shown by sliding its strip. Each column gets
 *    its own distance to travel (the last digit turns 1,275 times, the first one once), and all use the same
 *    slowing-down curve, so they land together. A column that moves fast is blurred by its speed.
 * 2. The panel and the pill read the same positions, so both counters are always in step.
 * 3. The wave is drawn on a canvas that is blended with "screen": it can only make things brighter. That is why the
 *    button seems to flash when the wave passes over it, with no extra code.
 * 4. New presses start from wherever the digits are and add another wave. Nothing waits for the last one to finish.
 *
 * Timings read from the original: panel opens in about 0.18s from the top right, digits roll in blurred for about
 * 0.45s; the wave climbs the panel in about 0.9s, the count takes about 1.4s, the "+1,275" tag stays about 1.6s,
 * the panel swells by about 1%.
 * Reduced motion: no wave and no rolling, the number changes at once.
 * Differs from the original: my own name and icons. The panel starts open here. In the original you see one
 * top-up; here every press adds 1,275 again. The exact wave shape and the dot patterns are approximated.
 */

const START = 90, ADD = 1275, PLACES = 5, CLIMB = 900, COUNT = 1400
const PANEL_W = 296, PANEL_H = 424
const ease = (t: number) => 1 - (1 - t) ** 3
const ends = (v: number) => Array.from({ length: PLACES }, (_, k) => Math.floor(v / 10 ** k))
const fmt = (v: number) => v.toLocaleString('en-US')

/** One counter. The digits are moved from outside, by the loop in Demo. */
function Counter({ value, small }: { value: number; small?: boolean }) {
  const len = String(value).length
  return (
    <span className={`top-up-count${small ? ' top-up-count-sm' : ''}`} data-count="" aria-hidden="true">
      {Array.from({ length: PLACES }, (_, i) => PLACES - 1 - i).map((k) => (
        <span key={k} style={{ display: 'contents' }}>
          <span className="top-up-col" data-place={k} data-on={k < len}><span>{'01234567890'.split('').map((d, i) => <i key={i}>{d}</i>)}</span></span>
          {k === 3 && <span className="top-up-comma" data-on={len > 3}>,</span>}
        </span>
      ))}
    </span>
  )
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [open, setOpen] = useState(true)
  const [value, setValue] = useState(START)
  const [press, setPress] = useState(0)
  const root = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null)
  const s = useRef({ pos: ends(START).map(Number), from: ends(START), to: ends(START), t0: 0, dur: 1, waves: [] as { t0: number; seed: number }[], raf: 0, last: 0, on: active })

  const paint = useCallback((speed: number[]) => {
    root.current?.querySelectorAll<HTMLElement>('[data-count]').forEach((c) => c.querySelectorAll<HTMLElement>('[data-place]').forEach((col) => {
      const k = +col.dataset.place!, m = ((s.current.pos[k] % 10) + 10) % 10, strip = col.firstElementChild as HTMLElement
      strip.style.transform = `translateY(${(-m / 11) * 100}%)`
      strip.style.setProperty('--top-up-blur', String(Math.min(1.6, Math.abs(speed[k]) / 28)))
    }))
  }, [])

  const wave = useCallback((now: number) => {
    const cv = canvas.current, st = s.current
    if (!cv) return
    const ctx = cv.getContext('2d')!, k = cv.width / PANEL_W, W = PANEL_W, H = PANEL_H
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, W, H)
    st.waves = st.waves.filter((w) => now - w.t0 < CLIMB * 1.6)
    for (const w of st.waves) {
      const q = (now - w.t0) / CLIMB, y0 = H + 30 - (H + 110) * q, fade = Math.min(1, Math.max(0, (1.6 - q) / 0.6))
      const front = (x: number) => y0 + 10 * Math.sin(x / 38 + q * 5 + w.seed) + 6 * Math.sin(x / 17 - q * 9 + 1)
      const g = ctx.createLinearGradient(0, y0 - 18, 0, y0 + 230)
      g.addColorStop(0, 'rgba(255,190,150,0)'); g.addColorStop(0.07, `rgba(255,205,170,${0.9 * fade})`); g.addColorStop(0.16, `rgba(236,96,48,${0.62 * fade})`)
      g.addColorStop(0.5, `rgba(190,66,32,${0.3 * fade})`); g.addColorStop(1, `rgba(150,50,25,${0.17 * fade})`)
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H)
      for (let x = 0; x <= W; x += 8) ctx.lineTo(x, front(x) - 2)
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill()
      for (let i = 0; i < 46; i++) {                       // sparks: small dots that ride behind the front and flicker
        const r = (n: number) => { const v = Math.sin((i + 1) * n + w.seed * 7) * 43758.5; return v - Math.floor(v) }
        const x = r(12.9) * W, d = -30 + r(78.2) * 230, a = (0.5 + 0.5 * Math.sin(q * 20 + r(3.1) * 6)) * (1 - Math.max(0, d) / 230) * fade
        ctx.fillStyle = `rgba(255,214,185,${a})`; ctx.beginPath(); ctx.arc(x, front(x) + d, 0.7 + r(5.7) * 0.8, 0, 6.3); ctx.fill()
      }
    }
  }, [])

  const run = useCallback(() => {
    const st = s.current
    if (st.raf) return
    if (!st.on || matchMedia('(prefers-reduced-motion: reduce)').matches) { st.pos = st.to.map(Number); st.waves = []; paint([0, 0, 0, 0, 0]); wave(0); return }
    st.last = performance.now()
    const step = (now: number) => {
      const dt = Math.max(0.001, (now - st.last) / 1000); st.last = now
      const t = Math.min(1, (now - st.t0) / st.dur), e = ease(t), before = st.pos
      st.pos = st.to.map((to, k) => (t >= 1 ? to : st.from[k] + (to - st.from[k]) * e))
      paint(st.pos.map((p, k) => (p - before[k]) / dt)); wave(now)
      st.raf = t < 1 || st.waves.length ? requestAnimationFrame(step) : 0
    }
    st.raf = requestAnimationFrame(step)
  }, [paint, wave])

  /** Roll every column from where it is now to `v`. */
  const roll = useCallback((v: number, dur: number, lead?: number[]) => {
    const st = s.current
    st.to = ends(v); st.from = lead ? st.to.map((to, k) => to - lead[k]) : [...st.pos]; if (lead) st.pos = [...st.from]
    st.t0 = performance.now(); st.dur = dur; run()
  }, [run])

  useEffect(() => {
    const st = s.current, cv = canvas.current!, k = Math.min(2, devicePixelRatio || 1)
    st.on = active; cv.width = PANEL_W * k; cv.height = PANEL_H * k
    paint([0, 0, 0, 0, 0]); run()
    return () => { cancelAnimationFrame(st.raf); st.raf = 0 }
  }, [active, paint, run])

  const valueNow = useRef(START)
  const show = useCallback((on: boolean) => {
    setOpen((was) => { if (on && !was) setTimeout(() => roll(valueNow.current, 450, [13, 4, 2, 1, 1]), 200); return on })
  }, [roll])
  const topUp = useCallback(() => {
    const v = valueNow.current + ADD > 99999 ? START : valueNow.current + ADD
    valueNow.current = v; setValue(v); setPress((p) => p + 1)
    const st = s.current
    if (st.on && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      st.waves = [...st.waves.slice(-2), { t0: performance.now(), seed: Math.random() * 6 }]
      panel.current?.animate([{ scale: 1 }, { scale: 1.012, offset: 0.45 }, { scale: 1 }], { duration: 1000, easing: 'ease-in-out' })
    }
    roll(v, COUNT)
  }, [roll])
  const reset = useCallback(() => { valueNow.current = START; setValue(START); setPress(0); const st = s.current; st.to = ends(START); st.pos = st.to.map(Number); st.t0 = 0; paint([0, 0, 0, 0, 0]) }, [paint])

  useAutoplay(autoplay, async ({ wait }) => {
    show(false); await wait(450); reset(); await wait(250)
    show(true); await wait(1500); topUp(); await wait(3200)
  })

  const lit = value > START
  return (
    <div ref={root} className="top-up" data-open={open}>
      <div className="top-up-bar">
        <button type="button" className="top-up-pill" aria-expanded={open} aria-controls="top-up-panel" onClick={() => show(!open)}>
          {press > 0 && <span key={press} className="top-up-glow" aria-hidden="true" />}
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 13 13"><circle cx="6.500" cy="6.500" r="6" fill="#8d8d8d" /><circle cx="6.500" cy="6.500" r="2.300" fill="none" stroke="#161616" strokeWidth="1.300" /></svg>
          <span className="top-up-sr">{fmt(value)} credits</span>
          <Counter value={value} small /><span className="top-up-word" aria-hidden="true">Credits</span>
        </button>
        <span className="top-up-face" aria-hidden="true">N</span>
      </div>

      <div ref={panel} id="top-up-panel" className="top-up-panel" inert={!open}>
        <button type="button" className="top-up-who">
          <span className="top-up-face" aria-hidden="true">N</span>
          <span className="top-up-name">Noa Sandell<small>Plus pack</small></span>
          <svg aria-hidden="true" width="6" height="10" viewBox="0 0 6 10" fill="none" stroke="currentColor" strokeWidth="1.300" strokeLinecap="round"><path d="M1 1l4 4-4 4" /></svg>
        </button>
        <div className="top-up-box">
          <p className="top-up-labels"><span>Credits left</span><span>Plus pack</span></p>
          <div className="top-up-number" data-lit={lit}>
            <span className="top-up-dots" aria-hidden="true" /><span className="top-up-dots top-up-dots-r" aria-hidden="true" />
            <span className="top-up-sr" aria-live="polite">{fmt(value)} credits left</span>
            <Counter value={value} />
            {press > 0 && <span key={press} className="top-up-tag" aria-hidden="true">+{fmt(ADD)}</span>}
          </div>
          <button type="button" className="top-up-go" onClick={topUp}>Top-up credits</button>
        </div>
        <ul className="top-up-menu">
          <li><button type="button"><svg aria-hidden="true" viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.500" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="2.400 1.900" /><circle cx="7" cy="7" r="3.600" fill="none" stroke="currentColor" strokeWidth="1.600" /></svg>Manage account</button></li>
          <li><button type="button"><svg aria-hidden="true" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6.300" fill="currentColor" /><path d="M5.300 5.600a1.800 1.800 0 1 1 2.500 1.600c-.500.300-.800.600-.800 1.200M7 10.300v.100" fill="none" stroke="#141414" strokeWidth="1.300" strokeLinecap="round" /></svg>Help Center</button></li>
          <li><button type="button"><svg aria-hidden="true" viewBox="0 0 14 14"><path d="M2.500 3h9A1.500 1.500 0 0 1 13 4.500v4A1.500 1.500 0 0 1 11.500 10H8l-3 2.500V10H2.500A1.500 1.500 0 0 1 1 8.500v-4A1.500 1.500 0 0 1 2.500 3Z" fill="currentColor" /></svg>Join Community</button></li>
          <li className="top-up-out"><button type="button"><svg aria-hidden="true" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round"><path d="M5.500 2H2.500v10h3M6 7h6.500M10 4.500L12.500 7 10 9.500" /></svg>Sign out</button></li>
        </ul>
        <canvas ref={canvas} className="top-up-wave" aria-hidden="true" />
      </div>
    </div>
  )
}
