import { useCallback, useEffect, useId, useRef, type CSSProperties } from 'react'
import { useReducedMotion } from 'motion/react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { LEFT, middleMark, PICTURES, RIGHT, type Mark } from './shapes'
import './logo-mask.css'

/**
 * LOGO THAT OPENS INTO A PICTURE
 * A row of black marks on an orange to white wall. Scroll, and pictures appear inside them. The middle one grows until
 * you are inside its picture, shrinks back, and does it again with the next picture. At the end the row is black again.
 *
 * HOW IT WORKS
 * 1. Scroll is the only clock. The box holds a long empty page, and the scene sticks to the top of it. The place on that
 *    page gives one number, the size of the middle mark, and everything else is worked out from that size.
 * 2. The size is multiplied, not added: every bit of scroll makes it the same percentage bigger. That is why it feels
 *    like an even zoom and not like something that gets slower.
 * 3. The mark is a window, cut out of the picture with a path that is drawn again for every size. It is never stretched,
 *    so the edges stay sharp. While it grows, first the gaps and the hole close, then the steps fill up, then the
 *    corners become square. By the time it touches the edges it is a plain window.
 * 4. The picture grows with the mark until it is as high as the scene. From then on it stays put and only the window opens.
 * 5. The other marks keep their size. They are pushed out, always with the same gap to the growing one.
 * 6. The white at the bottom of the wall climbs to the middle as the mark grows, so the wall gets lighter with it.
 *
 * Read off the frames: a mark is 14% of the width, gaps 3%. The gaps close between about 2.3 and 3.5 times the size, the
 * steps between 3.5 and 5. Between two pictures the mark rests at 1.5 times. One trip in and out took about 2.5s.
 * Keyboard: focus the scene and use the arrows, Page Down, Space, Home and End. Reduced motion: the marks stand still
 * and the full picture fades in and out.
 * Differs from the original: my own marks instead of the company's, still pictures instead of films, and it scrolls in
 * its own box. How much scroll one trip takes is a guess.
 */

const MARK = 0.14, GAP = 0.03, REST = 1.5 // parts of the width, and the size between two pictures
const TRIPS = PICTURES.length
const ease = (t: number) => t * t * (3 - 2 * t)
/** Goes from 1 to 0 while `v` goes from `a` to `b`. */
const closing = (v: number, a: number, b: number) => 1 - ease(Math.min(1, Math.max(0, (v - a) / (b - a))))

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const still = !!useReducedMotion()
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const shown = useRef({ at: 0, frame: 0, last: 0 })

  const paint = useCallback((p: number) => {
    const el = stage.current
    if (!el?.offsetWidth) return // being taken off the page
    const W = el.offsetWidth, H = el.offsetHeight
    const mark = Math.max(60, W * MARK), gap = mark * (GAP / MARK), full = (Math.max(W, H) * 1.01) / mark
    const trip = Math.min(TRIPS - 1, Math.floor(p * TRIPS)), u = p * TRIPS - trip
    const inn = u < 0.5, e = ease(Math.min(1, (inn ? u : 1 - u) / 0.42)) // the last bit in the middle holds the full picture
    const low = (trip === 0 && inn) || (trip === TRIPS - 1 && !inn) ? 1 : REST
    const z = still ? 1 : low * (full / low) ** e, size = mark * z
    const fill = Math.min(1, Math.min(p, 1 - p) * TRIPS * 10) // black only at the very start and the very end

    root.current!.style.setProperty('--white', String(1 - 0.58 * ((z - 1) / (full - 1)) ** 0.6))
    const middle = el.querySelector<HTMLElement>('.logo-mask-window')!
    middle.style.clipPath = `path("${middleMark(W / 2, H / 2, size, closing(z, 2.3, 3.5), closing(z, 3.5, 5), closing(z, 5, full * 0.96))}")`
    middle.querySelectorAll('img').forEach((img, i) => {
      const on = i === trip ? 1 : i === trip - 1 ? Math.max(0, 1 - u * 14) : 0 // the next picture comes in under the old one
      img.style.opacity = String(on * fill)
      img.style.zIndex = String(TRIPS - i)
      img.style.transform = `scale(${Math.min(1, size / Math.min(W, H))})`
    })
    el.querySelectorAll<SVGElement>('.logo-mask-mark').forEach((svg) => {
      const n = Number(svg.dataset.n), away = size / 2 + gap + (Math.abs(n) - 1) * (mark + gap)
      svg.style.transform = `translateX(${W / 2 + (n < 0 ? -away - mark : away)}px)`
      svg.querySelector('image')!.style.opacity = String(fill)
    })
    el.querySelectorAll<HTMLElement>('.logo-mask-plain').forEach((img, i) => img.toggleAttribute('data-on', still && i === trip && e > 0.75))
  }, [still])

  // Wheels move in jumps, so the scene follows the scroll place with a short delay and then stops.
  const follow = useCallback((jump = false) => {
    const me = shown.current, box = root.current
    if (!box) return
    const goal = () => Math.min(1, Math.max(0, box.scrollTop / Math.max(1, box.scrollHeight - box.clientHeight)))
    if (jump || still) { cancelAnimationFrame(me.frame); me.frame = 0; me.at = goal(); paint(me.at); return }
    if (me.frame) return
    me.last = performance.now()
    const step = (now: number) => {
      const to = goal(), left = to - me.at
      me.at = Math.abs(left) < 0.0002 ? to : me.at + left * (1 - Math.exp(-Math.min(50, Math.max(0, now - me.last)) / 90))
      me.last = now
      paint(me.at)
      me.frame = me.at === to ? 0 : requestAnimationFrame(step)
    }
    me.frame = requestAnimationFrame(step)
  }, [paint, still])

  useEffect(() => {
    const me = shown.current, box = root.current!, on = () => follow(!active)
    follow(true)
    box.addEventListener('scroll', on, { passive: true })
    const watch = new ResizeObserver(() => follow(true))
    watch.observe(box)
    return () => { box.removeEventListener('scroll', on); watch.disconnect(); cancelAnimationFrame(me.frame); me.frame = 0 }
  }, [active, follow])

  useAutoplay(autoplay, async ({ wait }) => {
    const box = root.current!, room = box.scrollHeight - box.clientHeight
    const glide = async (to: number, ms: number) => {
      const from = box.scrollTop, t0 = performance.now()
      for (let t = 0; t < 1;) { await wait(16); t = Math.min(1, (performance.now() - t0) / ms); box.scrollTop = from + (to * room - from) * ease(t) }
    }
    await wait(300)
    for (let i = 1; i <= TRIPS; i++) { await glide((i - 0.5) / TRIPS, 1300); await wait(500); await glide(i / TRIPS, 1200); await wait(150) }
    await wait(700)
    box.scrollTop = 0
    follow(true)
  })

  const mark = (m: Mark, n: number) => (
    <svg key={n} data-n={n} className="logo-mask-mark" viewBox="0 0 100 100">
      <clipPath id={`${id}${n}`}><path d={m.d} clipRule="evenodd" /></clipPath>
      <g clipPath={`url(#${id}${n})`}>
        <rect className="logo-mask-ink" width="100" height="100" />
        <image href={m.photo.thumb} width="100" height="100" preserveAspectRatio="xMidYMid slice" />
      </g>
    </svg>
  )

  return (
    <div ref={root} className="logo-mask" tabIndex={0} role="region" aria-label="Scroll to open the pictures">
      <div className="logo-mask-room">
        <div ref={stage} className="logo-mask-stage" style={{ '--lm-size': `max(60px, ${MARK * 100}%)` } as CSSProperties}>
          {LEFT.map((m, i) => mark(m, -1 - i))}
          {RIGHT.map((m, i) => mark(m, i + 1))}
          <div className="logo-mask-window">{PICTURES.map((p) => <img key={p.src} src={p.src} alt={p.alt} draggable={false} />)}</div>
          {still && PICTURES.map((p) => <img key={p.src} className="logo-mask-plain" src={p.src} alt="" />)}
        </div>
      </div>
    </div>
  )
}
