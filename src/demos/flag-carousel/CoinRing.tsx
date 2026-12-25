import { useEffect, useRef } from 'react'
import { RING, type Coin } from './art'

/**
 * The ring of coins. It is mounted once and stays while the sheet around it changes.
 *
 * Nothing here is real 3D. For every coin the code works out where it stands on a circle seen slightly from above,
 * then sets four plain things: place, size, how narrow the coin looks, and who is in front. A second, darker disc
 * a little wider than the face is the edge of the coin.
 */
export type Show = 'all' | 'flag' | 'coin'
const R = 101, EYE = 490, LIFT = 0.115 // radius, distance of the eye, how far we look down on the ring
const SIZE = 84, THICK = 6
const IDLE = 20, PUSH = 640 // degrees per second: slow turn, and the push when the sheet changes
const rad = Math.PI / 180
const half = (a: number) => ((((a + 90) % 180) + 180) % 180) - 90 // same coin, seen from its other side
const turn = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180

/** Where on the ring each coin wants to stand. Whoever is shown shares the circle evenly. */
const places = (show: Show) => {
  const here = RING.filter((c) => show === 'all' || c.kind === show)
  return RING.map((c: Coin, i) => (here.includes(c) ? (here.indexOf(c) * 360) / here.length : (i * 360) / RING.length))
}

export const Face = ({ coin }: { coin: Coin }) => <svg viewBox="0 0 100 100" aria-hidden="true">{coin.art}</svg>

export function CoinRing({ show, active, still }: { show: Show; active: boolean; still: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const sim = useRef<{ turn: number; speed: number; push: number; open: number; time: number; show: Show; wait: number; coins: { at: number; yaw: number; on: number }[] } | null>(null)

  useEffect(() => {
    const want = places(show)
    sim.current ??= { turn: -66, speed: IDLE, push: 0, open: show === 'all' ? 0 : 1, time: 0, show, wait: 0, coins: RING.map((c, i) => ({ at: want[i], yaw: half(want[i] + 24), on: show === 'all' || c.kind === show ? 1 : 0 })) }
    const s = sim.current
    const doms = Array.from(root.current!.children) as HTMLElement[]
    if (s.show !== show) { s.show = show; s.push = PUSH; s.wait = 0 }

    const step = (dt: number) => {
      const jump = dt === Infinity, ease = (tau: number) => (jump ? 1 : 1 - Math.exp(-dt / tau))
      const t = jump ? 0 : dt
      s.time += t; s.wait += jump ? 9 : t
      s.push *= jump ? 0 : Math.exp(-t / 0.42)
      s.speed += (IDLE + s.push - s.speed) * ease(0.07)
      s.turn += s.speed * t
      s.open += ((show === 'all' ? 0 : 1) - s.open) * ease(0.16)
      RING.forEach((c, i) => {
        const k = s.coins[i], el = doms[i], [edge, face, haze] = el.children as unknown as HTMLElement[]
        k.at += turn(want[i] - k.at) * ease(0.22)
        const a = (k.at + s.turn) * rad, sin = Math.sin(a), cos = Math.cos(a)
        // Coins come and go at the back of the ring, where the others cover them. After 0.6 seconds, anywhere.
        const on = show === 'all' || c.kind === show ? 1 : 0
        if (cos < 0.1 || s.wait > 0.6) k.on += (on - k.on) * ease(0.07)
        // All coins together: they stand like the blades of a wheel, so the ones in the middle are seen edge-on.
        // Only a few: they turn their faces to you. Both ways they catch up with a small delay.
        k.yaw += half((show === 'all' ? a / rad + 90 : 35 * sin) - k.yaw) * ease(show === 'all' ? 0.06 : 0.12)
        const yaw = half(k.yaw) * rad, wide = Math.max(0.02, Math.cos(yaw)), out = Math.sin(yaw)
        const r = R + 8 * s.open, size = EYE / (EYE - r * cos)
        const x = sin * r * size
        const y = cos * r * LIFT * size * 1.05 + s.open * (x * 0.05 + Math.sin(s.time * 1.2 + i * 2.1) * 3)
        el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${(-out * 5).toFixed(2)}deg) scale(${(size * (1 - 0.12 * s.open) * (0.5 + 0.5 * k.on)).toFixed(4)})`
        el.style.opacity = k.on.toFixed(3)
        el.style.zIndex = String(Math.round(cos * 100) + 100)
        edge.style.transform = `scaleX(${(wide + (THICK * Math.abs(out)) / SIZE).toFixed(4)})`
        face.style.transform = `translateX(${((out * THICK) / 2).toFixed(2)}px) scaleX(${wide.toFixed(4)})`
        haze.style.transform = face.style.transform
        haze.style.opacity = (0.16 * (1 - cos) + 0.1 * Math.abs(out)).toFixed(3)
      })
    }
    if (still) { step(Infinity); return }
    step(0)
    if (!active) return
    let raf = 0, last = performance.now()
    const frame = (now: number) => { step(Math.min(0.04, Math.max(0, (now - last) / 1000))); last = now; raf = requestAnimationFrame(frame) }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [show, active, still])

  return (
    <div ref={root} className="flag-carousel-ring" aria-hidden="true">
      {RING.map((c) => (
        <div key={c.id} className="flag-carousel-coin"><i style={{ background: c.edge }} /><span><Face coin={c} /></span><i className="is-haze" /></div>
      ))}
    </div>
  )
}
