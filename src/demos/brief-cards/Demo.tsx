import { useEffect, useImperativeHandle, useRef, useState, type PointerEvent, type Ref } from 'react'
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, type AnimationPlaybackControls } from 'motion/react'
import { colour, flowers, landscapes, type Photo } from '../../shared/photos'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'

/**
 * THROWN CARDS
 * A small pile. Click or flick the top card and it flies out, turns over and slides in at the bottom.
 *
 * HOW IT WORKS
 * 1. A card can't just slide from the top of a pile to the bottom: at some point it has to pass through
 *    the others. The trick is to turn it edge-on first. While it is a thin line nobody can see its depth
 *    change, so that is the frame where its z-index drops.
 * 2. Going out takes 140ms: it travels until its edge clears the pile and tips to 90 degrees.
 *    At 90 the angle jumps to -90 (both are invisible lines), then opens back to 0 on the way in, 340ms.
 *    The card looks like it made a full flip, but you only ever see its front.
 * 3. It tips around the axis across its path, so thrown right it turns like a door, thrown down it turns
 *    like a page, and diagonals just work (rotate3d with the axis at a right angle to the throw).
 * 4. The tilt belongs to the place in the pile, not to the card: 2.8, -2.6 and -6.4 degrees.
 * 5. Spam safe. The order changes the moment you let go, so the next card is live straight away while the
 *    last one is still in the air. Every card only ever heads for "my current place", so any number can
 *    fly at once. You can also catch one mid-air.
 *
 * Keyboard: Enter or Space sends the top card away. Reduced motion: cards change order without flying.
 * Measured frame by frame from his video: 268 x 168 cards, the timings, the edge-on swap.
 */

const CARDS: { title: string; text: string; photo: Photo }[] = [
  { title: 'Side one', text: 'Four songs recorded in one night, with the window open.', photo: colour[0] },
  { title: 'Field trip', text: 'Two days of wind and grass. Bring warm socks and film.', photo: landscapes[2] },
  { title: 'Night shift', text: 'One flower, one lamp. Print it bigger than feels right.', photo: flowers[0] },
]
const PLACES = [
  { x: 0, y: 0, r: 2.8 },
  { x: -3, y: 5, r: -2.6 },
  { x: 0, y: 9, r: -6.4 },
]
const W = 268, H = 168
type Handle = { send: (dx: number, dy: number) => void }

export default function Demo({ autoplay }: DemoProps) {
  const [order, setOrder] = useState([0, 1, 2]) // card ids, top first
  const cards = useRef<(Handle | null)[]>([])
  const orderRef = useRef(order)
  const turn = useRef(0)

  const toBack = (id: number) => {
    orderRef.current = [...orderRef.current.filter((c) => c !== id), id]
    setOrder(orderRef.current)
  }
  const sendTop = () => {
    const [dx, dy] = [[1, -0.15], [0.1, 1], [-1, -0.2], [0.35, -1]][turn.current++ % 4]
    cards.current[orderRef.current[0]]?.send(dx, dy)
  }
  useAutoplay(autoplay, async ({ wait }) => {
    sendTop(); await wait(900)
    sendTop(); await wait(900)
    for (let i = 0; i < 4; i++) { sendTop(); await wait(150) }
    await wait(1100)
  })

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${CARDS[order[0]].title}. Next card`}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sendTop() } }}
      className="relative grid size-[min(373px,calc(100vw-2rem))] place-items-center overflow-hidden rounded-2xl bg-[#6b625c] outline-none [perspective:760px] focus-visible:ring-3 focus-visible:ring-black/40 focus-visible:ring-offset-2"
    >
      {CARDS.map((c, id) => (
        <Card key={c.title} ref={(h) => { cards.current[id] = h }} card={c} place={order.indexOf(id)} onSend={() => toBack(id)} />
      ))}
    </div>
  )
}

function Card({ card, place, onSend, ref }: { card: (typeof CARDS)[number]; place: number; onSend: () => void; ref: Ref<Handle> }) {
  const home = PLACES[place]
  const x = useMotionValue(home.x), y = useMotionValue(home.y), r = useMotionValue(home.r)
  const turn = useMotionValue(0), ax = useMotionValue(0), ay = useMotionValue(1) // edge-on angle and its axis
  const lift = useMotionValue(0)
  const z = useMotionValue(10 - place)
  const reduced = useReducedMotion()
  const at = useRef(place) // always the latest place, even inside a running throw
  const busy = useRef<'no' | 'out' | 'held'>('no')
  const running = useRef<AnimationPlaybackControls[]>([])
  const drag = useRef<{ id: number; sx: number; sy: number; ox: number; oy: number; lx: number; ly: number; t: number; vx: number; vy: number } | null>(null)

  const run = (...a: AnimationPlaybackControls[]) => { running.current = a }
  const stop = () => { running.current.forEach((a) => a.stop()); running.current = [] }

  const goHome = (snap = false) => {
    const h = PLACES[at.current]
    z.set(10 - at.current)
    const t = snap ? { type: 'spring' as const, stiffness: 420, damping: 32 } : { duration: 0.34, ease: [0.45, 0.05, 0.2, 1] as const }
    run(
      animate(x, h.x, t), animate(y, h.y, t), animate(r, h.r, t),
      animate(turn, 0, { duration: 0.3, ease: [0.25, 0.6, 0.35, 1] }), animate(lift, 0, { duration: 0.25 }),
    )
  }

  const send = (dx: number, dy: number) => {
    const n = Math.hypot(dx, dy) || 1
    dx /= n; dy /= n
    stop()
    onSend()
    if (reduced) { busy.current = 'no'; return }
    busy.current = 'out'
    z.set(30)
    ax.set(-dy); ay.set(dx)
    turn.set(0)
    // Far enough that the thin, edge-on card sits just outside the pile.
    const reach = Math.max(Math.abs(dx) * (W / 2) + Math.abs(dy) * (H / 2) + 26, x.get() * dx + y.get() * dy + 24)
    const out = { duration: 0.14, ease: [0.2, 0.7, 0.35, 1] as const }
    run(
      animate(x, dx * reach, out), animate(y, dy * reach, out),
      animate(turn, 90, {
        duration: 0.14, ease: [0.45, 0, 0.7, 1],
        onComplete: () => {
          busy.current = 'no'
          turn.set(-90) // same thin line, seen from the other side
          goHome()
        },
      }),
    )
  }
  useImperativeHandle(ref, () => ({ send }))

  useEffect(() => {
    at.current = place
    if (busy.current === 'no') goHome(Math.abs(turn.get()) < 1)
    // goHome only reads refs and motion values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place])
  useEffect(() => stop, [])

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    stop()
    busy.current = 'held'
    z.set(40)
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: x.get(), oy: y.get(), lx: e.clientX, ly: e.clientY, t: e.timeStamp, vx: 0, vy: 0 }
    run(animate(turn, 0, { duration: 0.12 }), animate(lift, 1, { duration: 0.18 }))
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dt = Math.max(e.timeStamp - d.t, 1)
    d.vx = d.vx * 0.6 + ((e.clientX - d.lx) / dt) * 0.4
    d.vy = d.vy * 0.6 + ((e.clientY - d.ly) / dt) * 0.4
    d.lx = e.clientX; d.ly = e.clientY; d.t = e.timeStamp
    x.set(d.ox + e.clientX - d.sx); y.set(d.oy + e.clientY - d.sy)
  }
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    const mx = e.clientX - d.sx, my = e.clientY - d.sy
    const idle = e.timeStamp - d.t > 80
    if (Math.hypot(mx, my) < 5) {
      // A click: it leaves towards the side you clicked.
      const b = e.currentTarget.getBoundingClientRect()
      send((e.clientX - b.left - b.width / 2) / b.width || 0.01, (e.clientY - b.top - b.height / 2) / b.height)
    } else if (!idle && Math.hypot(d.vx, d.vy) > 0.25) send(d.vx, d.vy)
    else if (Math.hypot(mx, my) > 70) send(mx, my)
    else { busy.current = 'no'; goHome(true) }
  }

  const transform = useMotionTemplate`translate(${x}px, ${y}px) rotate3d(${ax}, ${ay}, 0, ${turn}deg) rotate(${r}deg)`
  const boxShadow = useMotionTemplate`0 1px 2px rgb(0 0 0 / 0.1), 0 calc(4px + ${lift} * 14px) calc(12px + ${lift} * 22px) rgb(0 0 0 / calc(0.1 + ${lift} * 0.12))`

  return (
    <motion.div
      onPointerDown={down} onPointerMove={move} onPointerUp={up}
      onPointerCancel={() => { drag.current = null; busy.current = 'no'; goHome(true) }}
      style={{ transform, boxShadow, zIndex: z, width: W, height: H }}
      className="absolute flex cursor-grab touch-none gap-3.5 rounded-lg bg-white p-1.5 select-none will-change-transform active:cursor-grabbing"
    >
      <img src={card.photo.thumb} alt="" draggable={false} className="h-full w-[92px] shrink-0 rounded object-cover" />
      <div className="pt-6 pr-2">
        <p className="text-[15px] leading-5 font-medium">{card.title}</p>
        <p className="mt-2 text-sm leading-[19px] text-black/70">{card.text}</p>
      </div>
    </motion.div>
  )
}
