/**
 * Toaster, after Lorenzo Dossi (designengineer.lorenzodossi.com/toaster). Rebuilt from his shipped code.
 *
 * A pile of toasts. At rest you see three, each one further back. Hover and the pile opens into a list.
 * A / R (or the two buttons) add and remove. Drag a toast sideways or up/down to throw it away.
 *
 * HOW IT WORKS
 * 1. Every toast sits in the same 340 x 84 box and only its transform differs. The newest is index 0.
 *    Pile:  y = -(20i - 3i²)  → 0, -17, -28   and  z = -100i. Each toast has its own `perspective: 1000px`,
 *           so z -100 simply reads as "9% smaller". Index 3 and up fade out.
 *    List:  y = -94i (84 tall + 10 gap), z = 0.
 *    One transition does everything: 1s, expo-out. Because it is that front-loaded, half the travel is done
 *    in about 100ms and the remaining 900ms is the settle.
 * 2. Entrances and exits depend on the mode. In the pile a toast tips in from below, tilted back 80° and
 *    200px towards you, and leaves the same way. In the list it rises from below tilted 50° forward and
 *    leaves by sinking away from you (z -200) while fading.
 * 3. Dragging is deliberately stiff: the toast moves only 20% of the pointer distance (dragElastic 0.2 against
 *    zero-size constraints). The decision uses the pointer, not the toast: 100px sideways or 25px vertically
 *    dismisses it at once, mid-drag. A sideways throw also shrinks it to nothing 300px to the left.
 * 4. While dragged sideways the toast stretches: scaleX maps x -100 → 0.85, 0 → 1, 100 → 1.1.
 * 5. Hover has to survive the gaps: each toast carries two invisible pseudo-elements, one covering the 10px
 *    gap above it and one a full row below it.
 * 6. Leaving toasts drop behind the others (z-index -1) when the list is open, so they never cover a neighbour.
 *
 * Reduced motion: toasts fade in and out in place (0.2s), and the pile/list change is a 0.2s move.
 *
 * Differs from his: no sound; my copy; the A/R triggers are two plain buttons here instead of his gallery
 * bar, and his theme switch is moved into the demo; how many list rows are visible depends on this stage's
 * height instead of the window's; the list is capped at 8 toasts (his grows forever, the extra ones are
 * invisible). In his build a toast thrown sideways turns back to the centre while it fades (its exit is
 * re-evaluated once the drag offset springs below 10px); here it keeps going left.
 */
import { AnimatePresence, motion, useDragControls, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { ThemeSwitch, type Theme } from '../elastic-slider/ThemeSwitch'
import './toaster.css'

const HEIGHT = 84
const GAP = 10
const ROW = HEIGHT + GAP
const BELOW = HEIGHT + 33 // where toasts come from and go to: one height plus his stage padding
const MAX_TOASTS = 8
const expoOut = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))

type Tone = 'red' | 'yellow' | 'green'
type Toast = { id: number; theme: Tone; title: string; lines: [string, string]; icon: ReactNode }

const round = { strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const KINDS: Omit<Toast, 'id'>[] = [
  {
    theme: 'red', title: 'Upload failed', lines: ['The connection dropped halfway,', 'nothing was changed on our side.'],
    icon: <svg viewBox="0 0 16 16"><path d="M9.32667 6.67328L9.88667 6.11328" {...round} /><path d="M6.11333 9.88668L7.94667 8.05334" {...round} /><path d="M9.88667 9.88661L6.11333 6.11328" {...round} /></svg>,
  },
  {
    theme: 'yellow', title: 'Draft updated', lines: ['Your last edits are in the draft,', 'publish whenever you are ready.'],
    icon: <svg viewBox="0 0 16 16"><path d="M10.3402 7.82658L10.7735 7.39325C10.8002 7.36658 10.8269 7.33991 10.8535 7.30658C11.3935 6.73325 11.6069 6.05991 10.7735 5.22658C9.89352 4.34658 9.20019 4.63325 8.60685 5.22658L5.14685 8.68658C5.01352 8.81991 4.88686 9.07991 4.86019 9.26658L4.67353 10.5866C4.60686 11.0666 4.94019 11.3999 5.42019 11.3332L6.74018 11.1466C6.92684 11.1199 7.18686 10.9932 7.32019 10.8599L8.61353 9.56658" {...round} /><path d="M8.11328 5.71997C8.40661 6.76664 9.22661 7.5933 10.2799 7.88664" {...round} /></svg>,
  },
  {
    theme: 'green', title: 'Changes saved', lines: ['Everything is stored and synced,', 'you can close this tab now.'],
    icon: <svg viewBox="0 0 16 16"><path d="M10 6.92008L10.7467 6.16675" {...round} /><path d="M5.25293 8L7.0796 9.83333L8.7796 8.14" {...round} /></svg>,
  },
]

export default function ToasterDemo({ active = true, autoplay }: DemoProps) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [hovered, setHovered] = useState(false)
  const [pointerDown, setPointerDown] = useState(false)
  const [scripted, setScripted] = useState<{ open: boolean; key?: 'a' | 'r' } | null>(null)
  const [theme, setTheme] = useState<Theme>('light')
  const [rows, setRows] = useState(4) // how many list rows fit above the toaster
  const nextId = useRef(0)
  const stage = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)

  const add = useCallback(() => {
    const kind = KINDS[Math.floor(Math.random() * KINDS.length)]
    setToasts((list) => [{ ...kind, id: nextId.current++ }, ...list].slice(0, MAX_TOASTS))
  }, [])
  const remove = useCallback((id?: number) => {
    setToasts((list) => (id === undefined ? list.slice(1) : list.filter((t) => t.id !== id)))
  }, [])

  // Three toasts arrive one after another on load.
  useEffect(() => {
    const timers = [70, 150, 240].map((ms) => window.setTimeout(add, ms))
    return () => timers.forEach(clearTimeout)
  }, [add])

  // His rule is "half the window height"; here it is the room above the toaster inside this stage.
  useEffect(() => {
    const measure = () => {
      if (!stage.current || !box.current) return
      const above = box.current.offsetTop - box.current.parentElement!.offsetTop + HEIGHT / 2 // top of the sheet to the pile's centre
      setRows(Math.max(1, Math.floor(above / ROW - 1)) + 1)
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (stage.current) ro.observe(stage.current)
    return () => ro.disconnect()
  }, [])

  // A and R, like his gallery. Only on the demo page, never while a grid tile plays by itself.
  useEffect(() => {
    if (!active || autoplay) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      const key = e.key.toLowerCase()
      if (key === 'a') add()
      if (key === 'r') remove()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, autoplay, add, remove])

  useAutoplay(autoplay, async ({ wait }) => {
    try {
      setScripted({ open: true })
      await wait(1100)
      setScripted({ open: true, key: 'a' }); add()
      await wait(180); setScripted({ open: true })
      await wait(1200)
      setScripted({ open: false })
      await wait(1100)
      setScripted({ open: false, key: 'r' }); remove()
      await wait(180); setScripted({ open: false })
      await wait(900)
    } finally {
      setScripted(null)
    }
  })

  const open = hovered || pointerDown || !!scripted?.open

  return (
    <div className="toaster-stage" ref={stage} data-theme={theme}>
      <div className="toaster-stage-switch"><ThemeSwitch onTheme={setTheme} /></div>
      <div className="toaster-sheet">
        <div
          className="toaster"
          ref={box}
          style={{ pointerEvents: toasts.length ? 'auto' : 'none' }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onPointerDown={() => setPointerDown(true)}
          onPointerUp={() => setPointerDown(false)}
          onPointerLeave={() => setPointerDown(false)}
        >
          <AnimatePresence>
            {toasts.map((toast, index) => (
              <ToastItem key={toast.id} toast={toast} index={index} open={open} rows={rows} pointerDown={pointerDown} remove={remove} />
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div className="toaster-triggers">
        <button type="button" className="toaster-trigger" data-pressed={scripted?.key === 'a'} onClick={() => add()}><span>A</span><span>Add Toast</span></button>
        <button type="button" className="toaster-trigger" data-pressed={scripted?.key === 'r'} onClick={() => remove()}><span>R</span><span>Remove</span></button>
      </div>
    </div>
  )
}

function ToastItem({ toast, index, open, rows, pointerDown, remove }: { toast: Toast; index: number; open: boolean; rows: number; pointerDown: boolean; remove: (id?: number) => void }) {
  const controls = useDragControls()
  const reduced = useReducedMotion()
  const [pressed, setPressed] = useState(false)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const stretch = useTransform(x, [-100, 0, 100], [0.85, 1, 1.1])

  // A press that ends anywhere (pointer left the toaster, pointer up) ends the drag.
  useEffect(() => { if (!pointerDown) controls.stop() }, [pointerDown, controls])

  const pile = (i: number) => ({ y: -(20 * i - 3 * i * i), z: -100 * i, opacity: i > 2 ? 0 : 1 })
  const list = (i: number) => ({ y: -i * ROW, z: 0, opacity: i >= rows ? 0 : 1 })
  const place = (i: number) => ({ rotateX: 0, ...(open ? list(i) : pile(i)) })

  const variants = {
    initial: (i: number) => {
      if (reduced) return { ...place(i), opacity: 0 }
      return open ? { y: BELOW, rotateX: 50, z: 100 } : { y: BELOW - 20, rotateX: -80, z: 200 }
    },
    animate: place,
    exit: (i: number) => {
      if (reduced) return { opacity: 0, pointerEvents: 'none' as const }
      // thrown sideways out of the open list: shrink away to the left
      if (open && Math.abs(x.get()) > 10) return { z: -200, opacity: 0, x: -300, scale: 0, pointerEvents: 'none' as const }
      // open list, or thrown up/down: sink back
      if (open || Math.abs(y.get()) > 3) return { z: -200, opacity: 0, pointerEvents: 'none' as const }
      // closed pile: tip forward and drop out the way it came in
      return { y: -i * ROW + BELOW, z: 200, rotateX: -80, opacity: 0, pointerEvents: 'none' as const }
    },
  }

  return (
    <motion.div
      className="toaster-item"
      data-theme={toast.theme}
      data-pressed={pressed}
      drag
      dragListener={false}
      dragControls={controls}
      dragElastic={0.2}
      dragConstraints={{ top: 0, bottom: 0, left: 0, right: 0 }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('.toaster-close')) return
        setPressed(true)
        controls.start(e, { distanceThreshold: 0 })
      }}
      onPointerUp={() => setPressed(false)}
      onDragEnd={() => setPressed(false)}
      onDrag={(_, info) => {
        if (Math.abs(info.offset.x) > 100 || Math.abs(info.offset.y) > 25) {
          remove(toast.id)
          controls.stop()
        }
      }}
      style={{ zIndex: toast.id, x, y }}
      exit={{ zIndex: open ? -1 : toast.id }}
    >
      <motion.div
        className="toaster-fly"
        variants={variants}
        custom={index}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={reduced ? { duration: 0.2 } : { duration: 1, ease: expoOut }}
        style={{ scaleX: stretch }}
      >
        <div className="toaster-card">
          <div className="toaster-icon">{toast.icon}</div>
          <div className="toaster-text">
            <div className="toaster-title">{toast.title}</div>
            <div className="toaster-description">{toast.lines[0]}<br />{toast.lines[1]}</div>
          </div>
          <button type="button" className="toaster-close" aria-label={`Dismiss: ${toast.title}`} onClick={() => remove(toast.id)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5.8584 5.8584L10.1416 10.1416" strokeLinecap="round" />
              <path d="M5.8584 10.1416L10.1416 5.8584" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}
