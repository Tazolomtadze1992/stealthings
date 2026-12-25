import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { CELL, COINS, GRID, along } from './shapes'
import './qr-particles.css'

/**
 * QR CODE MADE OF DOTS
 * The code on a "receive" screen is drawn as loose dots. Copy the address and the dots fly together into a slowly
 * turning wire shape of the coin, a light runs round the frame and a message drops in. Then they fly back.
 *
 * HOW IT WORKS
 * 1. Every dot has two homes: its square in the code and a point on the wire shape. One number (0 = code,
 *    1 = shape) mixes the two. Each dot starts a little later than the last, so they leave as a swarm.
 * 2. The shape is real 3D: points on the edges are turned round the upright axis every frame and flattened.
 * 3. Changing the coin shrinks the dots to nothing, swaps the code, and grows the new one with random delays.
 *    The three corner squares stay, so the eye has something to hold on to.
 * 4. Pressing the code starts a ring that spreads from the finger. Dots inside the ring take the coin's colour
 *    and dip in size as the front passes.
 * 5. All of this is a few numbers that head for where they belong now. Any press at any time is safe.
 *
 * Timings read from the original: dots reach the shape in about 0.4s, the message drops in about 0.3s, the dots
 * return after about 1.7s and take about 0.45s; a coin change is about 0.15s out and 0.35s in; the ring crosses
 * the code in about 0.5s.
 * The canvas only draws while something moves. Reduced motion: no flying, the states swap at once.
 * Differs from the original: three invented coins with my own marks and shapes. The dots are random, so the
 * code cannot be scanned. Only the top part of the screen is shown. Colours and sizes are read off video frames.
 */

const SIZE = 258, CODE = GRID * CELL, OFF = (SIZE - CODE) / 2, TOP = 20, HEIGHT = 244
const FLY = 0.45, OUT = 0.15, IN = 0.38, STAY = 1900, RING = 420       // seconds, seconds, seconds, ms, px per second
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const FINDERS = [[0, 0], [GRID - 7, 0], [0, GRID - 7]]
const jit = (i: number, n: number) => { const s = Math.sin(i * n) * 43758.5; return s - Math.floor(s) }

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [coin, setCoin] = useState(0)
  const [copied, setCopied] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null), tabs = useRef<HTMLDivElement>(null), timer = useRef(0)
  const s = useRef({ m: 0, goal: 0, shown: 0, want: 0, grow: 1, turn: 0, rings: [] as { x: number; y: number; t: number }[], raf: 0, last: 0, on: active,
    pts: COINS.map((c) => along(c.edges, c.dots.length)) })

  const draw = useCallback(() => {
    const cv = canvas.current, st = s.current
    if (!cv) return
    const ctx = cv.getContext('2d')!, k = cv.width / SIZE, c = COINS[st.shown], [cr, cg, cb] = c.rgb
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, SIZE, HEIGHT)
    /** How much of the coin's colour, and how small, a point is because of the rings passing through it. */
    const ringAt = (x: number, y: number) => {
      let tint = 0, size = 1
      for (const r of st.rings) { const u = (r.t * RING - Math.hypot(x - r.x, y - r.y)) / 90; if (u > 0 && u < 1) { tint = Math.max(tint, Math.sin(Math.PI * u) ** 0.6); size = Math.min(size, 0.5 + 0.5 * clamp(u * 3)) } }
      return [tint, size]
    }
    const ink = (t: number, a = 1) => `rgba(${255 + (cr - 255) * t | 0},${255 + (cg - 255) * t | 0},${255 + (cb - 255) * t | 0},${a})`
    const cosT = Math.cos(st.turn), sinT = Math.sin(st.turn), n = c.dots.length
    for (let i = 0; i < n; i++) {
      const [qx, qy] = c.dots[i], [px, py, pz] = st.pts[st.shown][i]
      const mi = inOut(clamp((st.m - jit(i, 12.9) * 0.28) / 0.72)), gi = clamp(st.grow * 1.6 - jit(i, 78.2) * 0.6)
      const x3 = px * cosT + pz * sinT, zt = pz * cosT - px * sinT, y3 = py * 0.94 - zt * 0.34, z3 = py * 0.34 + zt * 0.94, deep = 1 + z3 * 0.22   // turn, then lean towards the viewer
      const sx = CODE / 2 + x3 * 72 * deep, sy = CODE / 2 - 6 - y3 * 72 * deep
      const x = OFF + qx + (sx - qx) * mi, y = TOP + qy + (sy - qy) * mi - Math.sin(mi * Math.PI) * 10
      const [tint, dip] = mi < 1 ? ringAt(x, y) : [0, 1]
      const d = (CELL * 0.8 + (1.5 * deep - CELL * 0.8) * mi) * gi * dip
      if (d < 0.3) continue
      ctx.fillStyle = ink(tint * (1 - mi), 1 - 0.25 * mi)
      if (d > 3) { ctx.beginPath(); ctx.roundRect(x - d / 2, y - d / 2, d, d, d * 0.28); ctx.fill() } else ctx.fillRect(x - d / 2, y - d / 2, d, d)
    }
    const f = 1 - inOut(clamp(st.m * 1.6))                       // the corner squares go first when the dots leave
    if (f > 0.01) for (const [fx, fy] of FINDERS) {
      const x = OFF + (fx + 3.5) * CELL, y = TOP + (fy + 3.5) * CELL, [tint] = ringAt(x, y), r = 3.5 * CELL * (0.6 + 0.4 * f) - 4
      ctx.strokeStyle = ink(tint, f); ctx.fillStyle = ink(tint, f); ctx.lineWidth = 7
      ctx.beginPath(); ctx.roundRect(x - r, y - r, r * 2, r * 2, 11); ctx.stroke()
      ctx.beginPath(); ctx.roundRect(x - 8 * f, y - 8 * f, 16 * f, 16 * f, 5); ctx.fill()
    }
  }, [])

  const run = useCallback(() => {
    const st = s.current
    if (st.raf) return
    if (!st.on || matchMedia('(prefers-reduced-motion: reduce)').matches) { st.m = st.goal; st.shown = st.want; st.grow = 1; st.rings = []; draw(); return }
    st.last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - st.last) / 1000); st.last = now
      st.m = st.goal > st.m ? Math.min(st.goal, st.m + dt / FLY) : Math.max(st.goal, st.m - dt / FLY)
      if (st.shown !== st.want) { st.grow = Math.max(0, st.grow - dt / OUT); if (st.grow === 0) st.shown = st.want } else st.grow = Math.min(1, st.grow + dt / IN)
      if (st.m > 0) st.turn += dt * 0.9
      st.rings = st.rings.filter((r) => (r.t += dt) * RING < 460)
      draw()
      const busy = st.m > 0 || st.shown !== st.want || st.grow < 1 || st.rings.length > 0
      st.raf = busy ? requestAnimationFrame(step) : 0
    }
    st.raf = requestAnimationFrame(step)
  }, [draw])

  useEffect(() => {
    const st = s.current, cv = canvas.current!, k = Math.min(2, devicePixelRatio || 1)
    st.on = active; cv.width = SIZE * k; cv.height = HEIGHT * k
    draw(); run()
    return () => { cancelAnimationFrame(st.raf); st.raf = 0 }
  }, [active, draw, run])
  useEffect(() => () => clearTimeout(timer.current), [])

  const gather = useCallback((on: boolean) => { clearTimeout(timer.current); s.current.goal = on ? 1 : 0; setCopied(on); if (on) timer.current = window.setTimeout(() => gather(false), STAY); run() }, [run])
  const pick = useCallback((i: number) => { if (s.current.goal) gather(false); s.current.want = i; setCoin(i); run() }, [gather, run])
  const ring = useCallback((x: number, y: number) => { const st = s.current; if (st.goal) return; st.rings = [...st.rings.slice(-3), { x, y, t: 0 }]; run() }, [run])

  const copy = () => { navigator.clipboard?.writeText(COINS[coin].address).catch(() => {}); gather(true) }
  const press = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), k = SIZE / r.width
    if (e.detail === 0) ring(SIZE / 2, TOP + CODE / 2); else ring((e.clientX - r.left) * k, (e.clientY - r.top) * k)
  }
  const keys = (e: KeyboardEvent) => {
    const to = { ArrowRight: (coin + 1) % 3, ArrowLeft: (coin + 2) % 3, Home: 0, End: 2 }[e.key]
    if (to === undefined) return
    e.preventDefault(); pick(to); (tabs.current!.children[to] as HTMLElement).focus()
  }

  useAutoplay(autoplay, async ({ wait }) => {
    await wait(700); gather(true); await wait(2700)
    ring(200, 190); await wait(1000)
    pick((s.current.want + 1) % 3); await wait(1300)
  })

  const c = COINS[coin]
  return (
    <div className="qr-particles" data-copied={copied} style={{ '--qr-particles-coin': `rgb(${c.rgb.join(' ')})` } as React.CSSProperties}>
      <div className="qr-particles-status" aria-hidden="true">
        <span>09:41</span>
        <svg width="56" height="12" viewBox="0 0 56 12" fill="currentColor"><rect x="0" y="8" width="2.600" height="4" rx="0.800" /><rect x="4.200" y="5.600" width="2.600" height="6.400" rx="0.800" /><rect x="8.400" y="3" width="2.600" height="9" rx="0.800" /><rect x="12.600" y="0.500" width="2.600" height="11.500" rx="0.800" /><path d="M27 3.200a8.200 8.200 0 0 1 5.800 2.300l-1.200 1.300a6.500 6.500 0 0 0-9.200 0l-1.200-1.300A8.200 8.200 0 0 1 27 3.200Zm0 3.300c1.300 0 2.500.500 3.500 1.400l-1.300 1.400a3.200 3.200 0 0 0-4.400 0l-1.300-1.400a5 5 0 0 1 3.500-1.400Zm0 3.200c.500 0 1 .200 1.400.600L27 11.800l-1.400-1.500c.400-.400.900-.600 1.400-.600Z" /><rect x="37" y="1" width="18" height="10.500" rx="3.400" /></svg>
      </div>
      <div className="qr-particles-head">
        <span className="qr-particles-round" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round"><path d="M7 9V1.500M4 4l3-2.800L10 4M2 8.500v3.500h10V8.500" /></svg></span>
        <span className="qr-particles-title" aria-hidden={copied}>@handle</span>
        <span className="qr-particles-toast" role="status">
          {copied && <span className="qr-particles-sr">Address copied</span>}
          <span aria-hidden="true"><svg width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="9" fill="#22dcd2" /><path d="M5.300 9.300l2.500 2.400 4.900-5.200" fill="none" stroke="#06131a" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" /></svg>Address copied</span>
        </span>
        <span className="qr-particles-round" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinecap="round"><path d="M2 2l8 8M10 2l-8 8" /></svg></span>
      </div>
      <div className="qr-particles-seg" aria-hidden="true"><span data-on="true">Receive</span><span>Scan</span></div>

      <div ref={tabs} className="qr-particles-tabs" role="tablist" aria-label="Coin" onKeyDown={keys}>
        {COINS.map((x, i) => <button key={x.name} type="button" role="tab" aria-selected={i === coin} tabIndex={i === coin ? 0 : -1} onClick={() => pick(i)}>{x.name}</button>)}
      </div>
      <button type="button" className="qr-particles-card" onClick={press} aria-label={`Code for your ${c.name} address`}>
        <canvas ref={canvas} aria-hidden="true" />
        <span key={coin} className={`qr-particles-badge qr-particles-badge-${coin}`} aria-hidden="true"><i /></span>
        <span key={c.address} className="qr-particles-address">{c.address}</span>
      </button>
      <button type="button" className="qr-particles-copy" onClick={copy}>
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.500" strokeLinejoin="round"><rect x="5" y="5" width="8.500" height="8.500" rx="2.200" /><path d="M10 2.800A1.800 1.800 0 0 0 8.200 1.500H3.700A2.200 2.200 0 0 0 1.500 3.700v4.500A1.800 1.800 0 0 0 2.800 10" /></svg>
        Copy {c.name} Address
      </button>
    </div>
  )
}
