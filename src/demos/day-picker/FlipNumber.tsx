import { useEffect, useRef, type ReactNode } from 'react'

/**
 * A pile of calendar pages on one hinge. `page` is the page to show, from 0.
 *
 * Between two neighbouring pages there is one flap: its front is the top half of the first page, its back is the
 * bottom half of the next one. Every flap has an angle, 0 is up and 180 is down, and it always falls towards where
 * it belongs. So several can be in the air at once, and a change of direction just turns them around.
 */
const STIFF = 300, DAMP = 30 // the spring of one flap: about 300ms from up to down

export function FlipNumber({ pages, page, active, still }: { pages: ReactNode[]; page: number; active: boolean; still: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const sim = useRef<{ flaps: { a: number; v: number }[]; led: number } | null>(null)

  useEffect(() => {
    const el = root.current!, N = pages.length - 1
    sim.current ??= { flaps: Array.from({ length: N }, (_, i) => ({ a: i < page ? 180 : 0, v: 0 })), led: page }
    const s = sim.current, flaps = s.flaps
    const [topBase, lowBase, ...doms] = Array.from(el.children) as HTMLElement[]

    const draw = () => {
      const up = flaps.findIndex((f) => f.a === 0) // the highest page still lying on top
      let down = N - 1 // the last page that fell
      while (down >= 0 && flaps[down].a !== 180) down--
      topBase.style.visibility = up < 0 ? 'visible' : 'hidden'
      lowBase.style.visibility = down < 0 ? 'visible' : 'hidden'
      doms.forEach((d, i) => {
        const { a } = flaps[i], flying = a > 0 && a < 180
        d.style.visibility = flying || i === up || i === down ? 'visible' : 'hidden'
        d.style.transform = `rotateX(${-a}deg)`
        d.style.zIndex = String(a < 90 ? N - i : i + 1) // upper half: the first page is nearest. Lower half: the newest one
        d.style.setProperty('--air', flying ? Math.sin((a * Math.PI) / 180).toFixed(3) : '0')
      })
    }
    const settle = () => { flaps.forEach((f, i) => { f.a = i < page ? 180 : 0; f.v = 0 }); s.led = page; draw() }
    if (still || !active) { settle(); return }

    let raf = 0, last = performance.now(), owed = 1000
    const frame = (t: number) => {
      const dt = Math.min(32, Math.max(0, t - last)); last = t; owed += dt
      // Let the flaps go one after another. The further the jump, the quicker they follow each other.
      const gap = Math.min(45, 420 / Math.max(1, Math.abs(page - s.led)))
      while (s.led !== page && owed >= gap) { s.led += Math.sign(page - s.led); owed = Math.min(owed - gap, gap * 2) }
      let busy = s.led !== page
      for (let k = 0; k < 4; k++) flaps.forEach((f, i) => {
        const to = i < s.led ? 180 : 0, h = dt / 4000
        if (f.a === to) return
        f.v += ((to - f.a) * STIFF - f.v * DAMP) * h
        f.a += f.v * h
        if (Math.abs(to - f.a) < 0.6 || (to ? f.a > 180 : f.a < 0)) { f.a = to; f.v = 0 } else { f.a = Math.min(179.9, Math.max(0.1, f.a)); busy = true }
      })
      draw()
      if (busy) raf = requestAnimationFrame(frame)
    }
    draw()
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [page, pages, active, still])

  return (
    <div ref={root} className="day-picker-pages" aria-hidden="true">
      <div className="day-picker-half is-top"><div>{pages[pages.length - 1]}</div></div>
      <div className="day-picker-half is-low"><div>{pages[0]}</div></div>
      {pages.slice(1).map((next, i) => (
        <div key={i} className="day-picker-flap">
          <div className="day-picker-half is-top"><div>{pages[i]}</div></div>
          <div className="day-picker-half is-low is-back"><div>{next}</div></div>
        </div>
      ))}
    </div>
  )
}
