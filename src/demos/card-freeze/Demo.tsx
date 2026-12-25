import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { CARD_H, CARD_W, CELL, COLS, PAD, ROWS, crack, inside, makeIce, type Shard } from './ice'
import './card-freeze.css'

/**
 * FREEZE THE CARD
 * Freezing a bank card shows as real ice. It grows in from the edges, and while the card is frozen you can tap the
 * ice to pieces. Three quick taps break it and the card is unfrozen.
 *
 * HOW IT WORKS
 * 1. The ice is one small picture on a grid of 2px cells, made once from noise (see ice.ts). Each cell also knows
 *    "how far must the freeze be before I show". Cells at the edge have a low number, the middle a high one, with
 *    some randomness, so the front is speckled and not a clean line.
 * 2. Freezing and melting move one number between 0 and 1 and redraw the cells. Because it is one number, pressing
 *    the button in the middle of a freeze just turns it around from where it is.
 * 3. A tap cuts a star of cracks around the finger. The cells inside become a hole, and the pieces (shards) are drawn
 *    as flat cut-outs of the same ice that tilt, spin and fall with gravity.
 * 4. Holes close again if you stop tapping for 2.5s, which is why the hint says "tap fast".
 * 5. The words under the card swap through a short blur. The button keeps one width, so nothing moves.
 *
 * Timings read from the original: text swap about 0.25s, ice covers the card in about 1.3s with icicles growing in
 * the last third, melting takes about 2.2s, shards fall for about 0.9s.
 * Canvas only draws while something changes. Reduced motion: ice appears and goes at once, no flying pieces.
 * Differs from the original: my own card art, names and mark. The ice pattern is made from noise, the original
 * looks like a shader with veins that keep forming after the freeze. That holes close again is my guess.
 */

const FREEZE = 1.3, MELT = 2.2, HITS = 3, HEAL_AFTER = 2500, HEAL = 0.8, GRAVITY = 1100, LIFE = 1.1
const TOP = 28, LEFT = 20                      // where the card sits inside the block
const HINT = ['Ready to use', 'Frozen. Payments are declined', 'Tap fast to break the ice']

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const [frozen, setFrozen] = useState(false)
  const [hits, setHits] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const s = useRef({ f: 0, frozen: false, hits: 0, heal: 0, healing: false, lastHit: 0, shards: [] as Shard[], raf: 0, last: 0, on: active,
    ice: null as null | { th: Float32Array; hole: Float32Array; img: ImageData; low: HTMLCanvasElement; full: HTMLCanvasElement } })

  const draw = useCallback(() => {
    const st = s.current, cv = canvas.current, ice = st.ice
    if (!cv || !ice) return
    const ctx = cv.getContext('2d')!, k = cv.width / cv.clientWidth || 1
    const d = ice.img.data, base = ice.full.getContext('2d')!.getImageData(0, 0, COLS, ROWS).data
    for (let c = 0; c < COLS * ROWS; c++) d[c * 4 + 3] = st.f > ice.th[c] && ice.hole[c] <= st.heal ? base[c * 4 + 3] : 0
    ice.low.getContext('2d')!.putImageData(ice.img, 0, 0)
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, cv.clientWidth, cv.clientHeight); ctx.imageSmoothingEnabled = false
    ctx.drawImage(ice.low, LEFT - PAD, TOP - PAD, COLS * CELL, ROWS * CELL)
    for (const p of st.shards) {
      ctx.save()
      ctx.globalAlpha = Math.min(1, (LIFE - p.age) * 4)
      ctx.translate(LEFT + p.cx, TOP + p.cy); ctx.rotate(p.rot); ctx.scale(Math.cos(p.tilt), 1)
      ctx.beginPath(); p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip()
      ctx.fillStyle = '#c9dcff'; ctx.fill()
      ctx.drawImage(ice.full, -p.cx - PAD, -p.cy - PAD, COLS * CELL, ROWS * CELL)
      ctx.restore()
    }
  }, [])

  const run = useCallback(() => {
    const st = s.current
    if (st.raf || !st.ice) return
    if (!st.on || matchMedia('(prefers-reduced-motion: reduce)').matches) { st.f = st.frozen ? 1 : 0; st.shards = []; if (st.healing) { st.heal = 1; st.healing = false } draw(); return }
    st.last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - st.last) / 1000); st.last = now
      st.f = st.frozen ? Math.min(1, st.f + dt / FREEZE) : Math.max(0, st.f - dt / MELT)
      if (st.healing) { st.heal += dt / HEAL; if (st.heal >= 1) { st.heal = 0; st.healing = false; st.ice!.hole.fill(0) } }
      for (const p of st.shards) { p.age += dt; p.vy += GRAVITY * dt; p.cx += p.vx * dt; p.cy += p.vy * dt; p.rot += p.spin * dt; p.tilt += p.flip * dt }
      st.shards = st.shards.filter((p) => p.age < LIFE)
      draw()
      const busy = st.f !== (st.frozen ? 1 : 0) || st.healing || st.shards.length > 0
      st.raf = busy ? requestAnimationFrame(step) : 0
    }
    st.raf = requestAnimationFrame(step)
  }, [draw])

  // Build the ice once and size the canvas for the screen.
  useEffect(() => {
    const cv = canvas.current!, k = Math.min(2, devicePixelRatio || 1)
    cv.width = cv.clientWidth * k; cv.height = cv.clientHeight * k
    if (s.current.ice) { draw(); return }
    const { tex, th } = makeIce(), make = () => Object.assign(document.createElement('canvas'), { width: COLS, height: ROWS })
    const full = make(), low = make(), img = new ImageData(new Uint8ClampedArray(tex), COLS, ROWS)
    full.getContext('2d', { willReadFrequently: true })!.putImageData(img, 0, 0)
    s.current.ice = { th, hole: new Float32Array(COLS * ROWS), img, low, full }
    draw()
  }, [draw])

  useEffect(() => {
    const st = s.current
    st.on = active
    run()
    return () => { cancelAnimationFrame(st.raf); st.raf = 0 }
  }, [active, run])

  const setIce = useCallback((on: boolean) => {
    const st = s.current
    if (st.frozen === on) return
    st.frozen = on; st.hits = 0; setFrozen(on); setHits(0)
    if (on && st.f === 0) { st.ice?.hole.fill(0); st.heal = 0; st.healing = false }
    run()
  }, [run])

  /** Break the ice around a point on the card (in card pixels). */
  const hit = useCallback((x: number, y: number) => {
    const st = s.current, ice = st.ice
    if (!st.frozen || !ice) return
    if (st.healing) { for (let c = 0; c < ice.hole.length; c++) if (ice.hole[c] <= st.heal) ice.hole[c] = 0; st.heal = 0; st.healing = false }
    st.hits += 1; st.lastHit = performance.now(); setHits(st.hits)
    const { shards, hole } = crack(x, y, 34 + st.hits * 14)
    for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) if (inside(hole, cx * CELL - PAD + 1, cy * CELL - PAD + 1)) ice.hole[cy * COLS + cx] = 0.05 + Math.random() * 0.95
    st.shards.push(...shards)
    if (st.hits >= HITS) setIce(false)
    run()
  }, [run, setIce])

  // Stop tapping and the holes freeze over again.
  useEffect(() => {
    if (!frozen || hits === 0) return
    const t = setTimeout(() => { const st = s.current; st.hits = 0; setHits(0); st.heal = 0; st.healing = true; run() }, HEAL_AFTER)
    return () => clearTimeout(t)
  }, [frozen, hits, run])

  const tap = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), k = CARD_W / r.width
    if (e.detail === 0) hit(CARD_W * (0.3 + Math.random() * 0.4), CARD_H * (0.3 + Math.random() * 0.4))   // keyboard: somewhere in the middle
    else hit((e.clientX - r.left) * k, (e.clientY - r.top) * k)
  }

  useAutoplay(autoplay, async ({ wait }) => {
    await wait(600); setIce(true); await wait(2300)
    for (const [x, y] of [[230, 120], [110, 60], [170, 130]]) { hit(x, y); await wait(520) }
    await wait(2600)
  })

  const hint = !frozen ? 0 : hits > 0 ? 2 : 1
  return (
    <div className="card-freeze">
      <button type="button" className="card-freeze-card" onClick={tap} aria-disabled={!frozen} aria-label={frozen ? 'Everyday card, frozen. Press to break the ice' : 'Everyday card'}>
        <span className="card-freeze-art" aria-hidden="true" />
        <span className="card-freeze-bank">Halden</span>
        <span className="card-freeze-chip" aria-hidden="true"><i /></span>
        <svg className="card-freeze-wave" aria-hidden="true" width="12" height="14" viewBox="0 0 12 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M2 4.500a4 4 0 0 1 0 5M5.200 2.500a7 7 0 0 1 0 9M8.400 0.800a10 10 0 0 1 0 12.400" /></svg>
        <span className="card-freeze-num">•••• 4821 <small>09/29</small></span>
        <span className="card-freeze-holder">Card holder</span>
        <span className="card-freeze-mark" aria-hidden="true">NOVA</span>
      </button>
      <canvas ref={canvas} className="card-freeze-ice" aria-hidden="true" />
      <p className="card-freeze-title">Everyday card</p>
      <p className="card-freeze-hint" aria-live="polite">
        {HINT.map((t, i) => <span key={t} data-on={i === hint} aria-hidden={i !== hint}>{t}</span>)}
      </p>
      <button type="button" className="card-freeze-btn" aria-pressed={frozen} onClick={() => setIce(!s.current.frozen)}>
        <span data-on={!frozen} aria-hidden={frozen}>
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M7 1v12M1.800 4l10.400 6M12.200 4L1.800 10M5.300 1.800L7 3.300l1.700-1.500M5.300 12.200L7 10.700l1.700 1.500" /></svg>Freeze
        </span>
        <span data-on={frozen} aria-hidden={!frozen}>
          <svg width="13" height="13" viewBox="0 0 14 14" fill="currentColor"><path d="M7 1.200c2.200 2.700 4 4.900 4 7.300a4 4 0 0 1-8 0c0-2.400 1.800-4.600 4-7.300Z" /></svg>Unfreeze
        </span>
      </button>
    </div>
  )
}
