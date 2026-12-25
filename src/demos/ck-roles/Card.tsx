import { useCallback, useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, type AnimationPlaybackControls } from 'motion/react'
import { Portrait } from './portraits'
import './ck-roles.css'

const ROLES = ['Product Member', 'Administrator', 'Editor', 'QA Tester', 'Owner', 'Engineer', 'Marketing', 'Human Resources']
/** Which role each of the four faces has, in the order they come up. */
const TURNS = [1, 5, 0, 6]
/** The board, row by row: a number is a face, a word is an empty tile. */
const BOARD = ['plain', 0, 'dark', 1, 'soft', 2, 'plain', 3, 'plain'] as const

/** `active` plays it without a pointer. A mouse over the card always plays it. */
export default function Card({ active }: { active: boolean }) {
  const still = !!useReducedMotion()
  const [over, setOver] = useState(false)
  const on = active || over
  const [turn, setTurn] = useState(0)
  const row = useRef<HTMLDivElement>(null)
  const latest = useRef(0)
  const running = useRef<AnimationPlaybackControls[]>([])
  const x = useMotionValue(0), pillX = useMotionValue(0), pillW = useMotionValue(0)

  // The first step comes at once, then one every 2s. It stops where it is when the mouse leaves.
  useEffect(() => {
    if (!on) return
    const next = () => setTurn((t) => (t + 1) % TURNS.length)
    const first = setTimeout(next), id = setInterval(next, 2000)
    return () => { clearTimeout(first); clearInterval(id) }
  }, [on])

  const place = useCallback((move: boolean) => {
    const el = row.current
    if (!el) return
    const label = el.children[TURNS[latest.current]] as HTMLElement
    const to = el.offsetWidth / 2 - label.offsetLeft - label.offsetWidth / 2
    running.current.forEach((r) => r.stop())
    running.current = []
    if (!move) { x.set(to); pillX.set(label.offsetLeft); pillW.set(label.offsetWidth); return }
    const pill = { ease: 'anticipate', duration: 0.65, delay: 0.135 } as const
    running.current = [animate(x, to, { ease: 'anticipate', duration: 0.75 }), animate(pillX, label.offsetLeft, pill), animate(pillW, label.offsetWidth, pill)]
  }, [x, pillX, pillW])

  // Measure again when the card or a word changes size (a font that comes in late). That is not a move, so it jumps.
  useEffect(() => {
    const words = [...row.current!.querySelectorAll<HTMLElement>('span')], boxes = [row.current!, ...words]
    let sizes = ''
    const watch = new ResizeObserver(() => {
      const now = boxes.map((e) => e.offsetWidth).join()
      if (now !== sizes) { sizes = now; place(false) }
    })
    boxes.forEach((e) => watch.observe(e))
    return () => watch.disconnect()
  }, [place])

  useEffect(() => {
    if (latest.current === turn) return
    latest.current = turn
    place(!still)
  }, [turn, still, place])
  useEffect(() => () => running.current.forEach((r) => r.stop()), [])

  return (
    <article className="ck-roles-card" onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(true)} onPointerLeave={() => setOver(false)}>
      <div className="ck-roles-text">
        <h3>Custom roles and permissions</h3>
        <p>Simple building blocks to decide exactly who can see and change what.</p>
      </div>
      <div className="ck-roles-art" aria-hidden="true">
        <div className="ck-roles-board">
          {BOARD.map((tile, i) => typeof tile === 'string'
            ? <i key={i} className={`is-${tile}`} />
            : <div key={i} className={`ck-roles-face ${tile === turn ? 'is-on' : ''}`}><div><Portrait who={tile} /></div></div>)}
        </div>
        <motion.div ref={row} className="ck-roles-row" style={{ x }}>
          {ROLES.map((r) => <span key={r}>{r}</span>)}
          <motion.i style={{ x: pillX, width: pillW }} />
        </motion.div>
      </div>
    </article>
  )
}
