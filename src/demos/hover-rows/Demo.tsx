import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { flowers, landscapes } from '../../shared/photos'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'

/**
 * HOVER ROWS
 * A list where one picture follows you and changes with the row you are on.
 *
 * HOW IT WORKS
 * 1. The swaps have no transition at all. Highlight, text colour and picture change in the same frame.
 *    His words: "transition: none is the best type of transition sometimes". Fading here would put every
 *    quick pass through five half-faded pictures.
 * 2. What moves smoothly is the frame. It drifts after the pointer but only travels 15% as far, so it
 *    feels attached to you without ever leaving the middle of the list.
 * 3. Then three quiet layers, "from 98 to 99":
 *      parallax  the photo is zoomed to 1.14 inside the frame and slides against the frame's movement
 *      scale     the frame grows to 1.025 while you are on the list; the photo is scaled by 1/1.025,
 *                so the window opens but the picture stays put
 *      tilt      the frame tips on its X axis with the pointer's vertical speed, up to 14 degrees, and
 *                settles flat when you stop
 * 4. Phones have no hover, so there is none: the row level with your scroll position is the active one,
 *    and the picture sits beside it.
 *
 * Reduced motion: the picture stays centred and only swaps.
 * Differs from his: my photos and words, and the amounts in 2 and 3 are read off video frames.
 */

const ROWS = ([
  ['Still hours', 'The valley before anyone else is awake', landscapes[0]],
  ['Night garden', 'One flower and a single lamp', flowers[4]],
  ['Weather', 'Clouds arriving over the dark ridge', landscapes[1]],
  ['Paper petals', 'Folded, lit from the side, printed large', flowers[2]],
  ['Long grass', 'Wind from the west, all afternoon', landscapes[2]],
  ['Magnolia', 'Two branches on black velvet', flowers[1]],
  ['The oak', 'Same tree, photographed for a year', landscapes[4]],
  ['Low light', 'The last ten minutes of the day', flowers[3]],
  ['Two peaks', 'Walked from the road, about an hour', landscapes[5]],
] as const).map(([name, note, photo]) => ({ name, note, photo }))

const FOLLOW = 0.15
const GROW = 1.025
const ZOOM = 1.14
const soft = { stiffness: 260, damping: 30, mass: 0.8 }
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v))

export default function Demo({ autoplay }: DemoProps) {
  const [row, setRow] = useState(0)
  const [over, setOver] = useState(false)
  const reduced = useReducedMotion()
  const list = useRef<HTMLUListElement>(null)
  const last = useRef({ y: 0, t: 0 })

  const target = useMotionValue(0) // where the frame wants to be, px from the list's middle
  const y = useSpring(target, soft)
  const speed = useMotionValue(0)
  const rotateX = useSpring(speed, { stiffness: 220, damping: 22 })
  const scale = useSpring(1, { stiffness: 300, damping: 28 })
  const photoScale = useTransform(scale, (s) => ZOOM / s)
  const photoY = useTransform(y, (v) => v * -0.5)
  const settle = useRef(0)

  const moveTo = (clientY: number, t: number) => {
    const r = list.current!.getBoundingClientRect()
    if (reduced) return
    target.set((clientY - (r.top + r.height / 2)) * FOLLOW)
    const dt = t - last.current.t
    if (dt > 0 && dt < 100) speed.set(clamp(((clientY - last.current.y) / dt) * -9, 14)) // px per ms → degrees
    last.current = { y: clientY, t }
    clearTimeout(settle.current)
    settle.current = window.setTimeout(() => speed.set(0), 60)
  }
  useEffect(() => { scale.set(over && !reduced ? GROW : 1) }, [over, reduced, scale])
  useEffect(() => () => clearTimeout(settle.current), [])

  // Narrow screens: the scroll position picks the row.
  useEffect(() => {
    const mq = matchMedia('(max-width: 767px)')
    const pick = () => {
      const el = list.current
      if (!mq.matches || !el || el.closest('[inert]')) return
      const max = document.documentElement.scrollHeight - innerHeight
      const line = (max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0.5) * innerHeight
      const items = [...el.children] as HTMLElement[]
      const d = items.map((c) => { const r = c.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - line) })
      const i = d.indexOf(Math.min(...d))
      setRow(i)
      const r = el.getBoundingClientRect(), c = items[i].getBoundingClientRect()
      target.set(clamp(c.top + c.height / 2 - (r.top + r.height / 2), r.height / 2 - 61))
    }
    pick()
    addEventListener('scroll', pick, { passive: true })
    mq.addEventListener('change', pick)
    return () => { removeEventListener('scroll', pick); mq.removeEventListener('change', pick) }
  }, [target])

  useAutoplay(autoplay, async ({ wait }) => {
    setOver(true)
    for (const i of [1, 2, 3, 5, 7, 8, 8, 6, 4, 2, 0]) {
      setRow(i)
      const r = list.current?.children[i]?.getBoundingClientRect()
      if (r) moveTo(r.top + r.height / 2, performance.now())
      await wait(i === 8 ? 500 : 110)
    }
    await wait(900)
  })

  return (
    <div className="w-full max-w-[1140px] px-3 md:px-6">
      <div className="relative" onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(true)} onPointerLeave={() => setOver(false)}
        onPointerMove={(e) => e.pointerType === 'mouse' && innerWidth >= 768 && moveTo(e.clientY, e.timeStamp)}>
        <ul ref={list}>
          {ROWS.map((r, i) => (
            <li key={r.name}>
              <button
                type="button"
                aria-pressed={i === row}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setRow(i)}
                onFocus={(e) => e.currentTarget.matches(':focus-visible') && setRow(i)}
                onClick={() => setRow(i)}
                className="group flex w-full cursor-pointer flex-col items-start rounded-xl px-4 py-3 text-left text-[15px] leading-[19px] outline-none aria-pressed:bg-[#f4efed] focus-visible:ring-2 focus-visible:ring-black/30 md:flex-row md:rounded-full md:px-6"
              >
                <span className="font-medium md:w-[580px] md:max-w-[51%] md:shrink-0">{r.name}</span>
                <span className="max-w-[55%] text-black/50 group-aria-pressed:text-black md:max-w-none">{r.note}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="pointer-events-none absolute inset-y-0 right-2 grid items-center [perspective:700px] md:right-auto md:left-[21%]">
          <motion.div className="size-[122px] overflow-hidden rounded-xl bg-neutral-300 will-change-transform md:size-[clamp(180px,22vw,248px)]" style={{ y, rotateX, scale }}>
            <motion.div className="size-full" style={{ scale: photoScale, y: photoY }}>
              {/* All photos stay mounted, so a swap is only a visibility flip and never a load. */}
              {ROWS.map((r, i) => (
                <img key={r.name} src={r.photo.thumb} alt={i === row ? r.photo.alt : ''} draggable={false} className="absolute inset-0 size-full object-cover" style={{ visibility: i === row ? 'visible' : 'hidden' }} />
              ))}
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
