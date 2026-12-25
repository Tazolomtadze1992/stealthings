import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { animate, motionValue, useAnimationFrame, type AnimationPlaybackControls, type MotionValue } from 'motion/react'
import {
  EASE_IN_HARD,
  EASE_IN_OUT,
  EASE_INTRO,
  EASE_OUT,
  FRICTION,
  STOP,
  VELOCITY_SMOOTHING,
  anchor,
  clamp,
  decay,
  directionOf,
  durationFor,
  evenly,
  layout,
  lerp,
  mod,
  nearestToAnchor,
  opposite,
  resolve,
  sideOfSign,
  travelFor,
  velocityFor,
  wrap01,
  type Direction,
  type Side,
  type Target,
} from './math'

/**
 * The orbit engine.
 *
 * Each card's progress = its BASE + a shared OFFSET.
 *
 *   base[i]  per-card motion values. Animated with tweens whenever the
 *            *arrangement* changes (gaps open/close, active card moves).
 *   offset   one shared value. Moved by dragging and by momentum — i.e. the
 *            *spin*. Folded back into the bases ("committed") whenever an
 *            interaction ends, so it stays small.
 *
 * Separating the two is what lets a throw spin the whole ring with physics
 * while the gaps rearrange with an easing curve, at the same time.
 *
 * Modes:
 *   intro    → page-load choreography (spread, spin up, coast to a stop)
 *   idle     → at rest, or tweening to a layout
 *   pointer  → finger/mouse down and dragging
 *   inertia  → released; offset coasting under friction to a precise stop
 */

type Mode = 'intro' | 'idle' | 'pointer' | 'inertia'

type Drag = {
  pointerId: number
  lastX: number
  lastTs: number
  distance: number
  preTravel: number // travel before the 2px threshold — decides intent
  started: boolean
  intent: Side | null // which way the user is dragging
  velocity: number // smoothed, progress units / s
  wasIntroLocked: boolean
}

const now = (e?: { timeStamp: number }) => e?.timeStamp || performance.now()

export type OrbitOptions = {
  count: number
  radiusX: number
  steps?: number
  activeGapRatio?: number
  stackToGap?: number // 0–100: how much the gaps are allowed to open
  introVelocity?: number
  introTwist?: number
  introSide?: Side
  reduceMotion?: boolean
  onDragMove?: (x: number, y: number) => void
  onDragEnd?: () => void
}

export function useOrbit({
  count: n,
  radiusX,
  steps = 2,
  activeGapRatio = 1,
  stackToGap = 100,
  introVelocity = -5.8,
  introTwist = -0.63,
  introSide = 'right',
  reduceMotion = false,
  onDragMove,
  onDragEnd,
}: OrbitOptions) {
  // --- intro target: where a throw of `introVelocity` from a twisted start
  // would land. Computed once.
  const [introTarget] = useState<Target | null>(() => {
    if (n <= 0) return null
    const twisted = evenly(n).map((e) => e + introTwist)
    const travel = travelFor(introVelocity)
    const sign = Math.sign(travel || introVelocity)
    const shifted = sign === 0 ? twisted : twisted.map((e) => e + sign * Math.max(Math.abs(travel), 0.25 / n))
    const t = nearestToAnchor(shifted, n, 'right', steps)
    return t && { cardIndex: t.cardIndex, side: t.side }
  })

  // --- motion values (created once; count is fixed for the hook's life)
  const [mv] = useState(() => {
    // Start pose: the deck collapsed into a tight stack (stackRatio 0.01)
    // around where the intro will spread it out from.
    const start = introTarget
      ? layout({ current: evenly(n), target: introTarget, direction: 'nearest', gapRatio: 0.1, stackRatio: 0.01, steps })
      : evenly(n)
    return {
      bases: start.map((v) => motionValue(v)),
      progresses: start.map((v) => motionValue(v)),
      offset: motionValue(0),
      speed: motionValue(0), // |velocity|, drives the perspective warp
      introOffsetX: motionValue(-120),
    }
  })

  const [mode, setModeState] = useState<Mode>('intro')
  const [active, setActiveState] = useState<Target | null>(introTarget)
  const [introReady, setIntroReady] = useState(false)
  const [centerLocked, setCenterLocked] = useState(false)

  const modeRef = useRef<Mode>('intro')
  const activeRef = useRef<Target | null>(introTarget)
  const dragRef = useRef<Drag | null>(null)
  const velocityRef = useRef(0)
  const showSpeedRef = useRef(false)
  const preferredSideRef = useRef<Side | null>(null)
  const skipRelayoutRef = useRef(false)
  const suppressClickRef = useRef(false)
  const baseAnims = useRef<AnimationPlaybackControls[]>([])
  const spinAnim = useRef<AnimationPlaybackControls | null>(null)
  const introAnim = useRef<AnimationPlaybackControls | null>(null)
  const timer = useRef<number | null>(null)
  const runToken = useRef(0)

  const setMode = (m: Mode) => {
    modeRef.current = m
    setModeState(m)
  }
  const setActive = (t: Target | null) => {
    activeRef.current = t
    setActiveState(t)
  }

  // progress[i] = base[i] + offset, kept in sync on every change.
  useLayoutEffect(() => {
    const sync = () => {
      const o = mv.offset.get()
      mv.progresses.forEach((p, i) => p.set(mv.bases[i].get() + o))
    }
    sync()
    const unsubs = [mv.offset.on('change', sync), ...mv.bases.map((b) => b.on('change', sync))]
    return () => unsubs.forEach((u) => u())
  }, [mv])

  // ---------------------------------------------------------------- helpers
  const current = () => {
    const o = mv.offset.get()
    return mv.bases.map((b) => b.get() + o)
  }

  const stopBaseAnims = () => {
    baseAnims.current.forEach((a) => a.stop())
    baseAnims.current = []
  }

  const animateBases = (targets: number[], duration: number, ease: [number, number, number, number]) => {
    stopBaseAnims()
    const d = reduceMotion ? 0 : duration
    baseAnims.current = mv.bases.map((b, i) => animate(b, targets[i] ?? b.get(), { duration: d, ease }))
  }

  /** Fold the shared offset into the bases so offset returns to 0. */
  const commitOffset = () => {
    const o = mv.offset.get()
    if (Math.abs(o) <= 1e-4) return
    mv.bases.forEach((b) => b.set(b.get() + o))
    mv.offset.set(0)
  }

  /** Stop every running motion and flatten state. */
  const stopAll = () => {
    stopBaseAnims()
    spinAnim.current?.stop()
    spinAnim.current = null
    commitOffset()
    velocityRef.current = 0
    showSpeedRef.current = false
    mv.speed.set(0)
  }

  /** Abort the intro choreography (timers + its own tweens). */
  const cancelIntro = () => {
    runToken.current += 1
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
    spinAnim.current?.stop()
    spinAnim.current = null
    introAnim.current?.stop()
    introAnim.current = null
    mv.introOffsetX.set(0)
  }

  const after = (token: number, seconds: number, fn: () => void) => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      timer.current = null
      if (runToken.current === token) fn()
    }, seconds * 1000)
  }

  const layoutFor = (values: number[], target: Target, direction: Direction, gap = activeGapRatio, stack = stackToGap, avoidSeam = false) =>
    layout({
      current: values,
      target,
      direction,
      gapRatio: gap,
      stackRatio: Number.isFinite(stack) ? clamp(stack / 100) : 1,
      avoidSeam,
      steps,
    })

  const nearestToPoint = (values: number[], point: number) => {
    let best = 0
    let bestD = Infinity
    values.forEach((v, i) => {
      const d = Math.abs(wrap01(v) - point)
      if (d < bestD) {
        bestD = d
        best = i
      }
    })
    return values.length ? best : null
  }

  // ---------------------------------------------------------------- actions

  /** Make `cardIndex` the active card on `side`. */
  const select = (cardIndex: number, side: Side, direction: Direction, duration = 0.6, ease = EASE_IN_OUT) => {
    if (n <= 0) return
    cancelIntro()
    stopAll()
    preferredSideRef.current = null
    setIntroReady(true)
    setMode('idle')
    const target = { cardIndex, side }
    setActive(target)
    animateBases(layoutFor(current(), target, direction), duration, ease)
  }

  /** Snap whichever card is nearest an anchor (optionally one side's). */
  const snapNearest = (side: Side | null = preferredSideRef.current) => {
    stopAll()
    setIntroReady(true)
    setMode('idle')
    const values = current()
    const r = nearestToAnchor(values, n, side, steps)
    preferredSideRef.current = null
    if (!r) return setActive(null)
    const target = { cardIndex: r.cardIndex, side: r.side }
    setActive(target)
    animateBases(layoutFor(values, target, 'nearest'), 0.6, EASE_IN_OUT)
  }

  /** Inertia finished: the bases already tweened to the final layout. */
  const settle = () => {
    const a = activeRef.current
    if (!a) return snapNearest()
    stopAll()
    preferredSideRef.current = null
    skipRelayoutRef.current = true // already in place; don't re-tween
    setIntroReady(true)
    setMode('idle')
  }

  /**
   * Release with velocity `v`. The key move: instead of letting friction
   * stop wherever and then snapping, we
   *   1. project where v would land,
   *   2. pick the card nearest an anchor at that point,
   *   3. compute the EXACT distance h to put it on the anchor,
   *   4. solve for the velocity that travels exactly h under friction.
   * The coast then ends precisely on target — no correction snap.
   */
  const throwWith = (v: number, side: Side | null, showSpeed = false) => {
    preferredSideRef.current = side
    if (reduceMotion || Math.abs(v) <= STOP) return snapNearest(side)
    stopAll()
    showSpeedRef.current = showSpeed
    if (n <= 0) {
      velocityRef.current = v
      setMode('inertia')
      return
    }
    const values = current()
    const projected = travelFor(v)
    const sign = Math.sign(projected || v)
    if (sign === 0) return snapNearest(side)

    const minTravel = 0.25 / n // always move at least a quarter step…
    const minAdjust = 0.08 / n // …and never a uselessly tiny correction
    const landing = sign * Math.max(Math.abs(projected), minTravel)
    const f = nearestToAnchor(values.map((e) => e + landing), n, side, steps)
    if (!f) return snapNearest(side)

    const home = anchor(f.side, n, steps)
    const from = values[f.cardIndex] ?? home
    const h = sign * Math.max(Math.abs(resolve(home, from, directionOf(v)) - from), minAdjust)
    const exactVelocity = velocityFor(h)

    const target = { cardIndex: f.cardIndex, side: f.side }
    setActive(target)
    // The offset will travel +h via physics; tween the bases to (layout − h)
    // over the same duration so the two sum to the final layout.
    const bases = layoutFor(values.map((e) => e + h), target, 'nearest').map((e) => e - h)
    velocityRef.current = exactVelocity
    mv.speed.set(showSpeed ? Math.abs(exactVelocity) : 0)
    animateBases(bases, Math.max(durationFor(exactVelocity), 0.01), EASE_OUT)
    setMode('inertia')
  }

  // ------------------------------------------------------------ frame loop
  useAnimationFrame((_, delta) => {
    const dt = delta / 1000
    const drag = dragRef.current
    if (drag?.started) {
      // Holding still mid-drag should bleed velocity off, so a pause-then-
      // release doesn't fling.
      drag.velocity = decay(drag.velocity, dt)
      mv.speed.set(Math.abs(drag.velocity))
      return
    }
    if (drag || modeRef.current !== 'inertia') return

    const v = velocityRef.current
    const a = Math.abs(v)
    if (a <= STOP) {
      mv.speed.set(0)
      return settle()
    }
    const k = Math.exp(-FRICTION * dt)
    if (a * k <= STOP) {
      // Last frame: travel exactly what's left of the analytic total.
      mv.offset.set(mv.offset.get() + (v * (1 - STOP / a)) / FRICTION)
      velocityRef.current = 0
      mv.speed.set(0)
      return settle()
    }
    mv.offset.set(mv.offset.get() + (v * (1 - k)) / FRICTION) // ∫ v·e^(−Ft) dt
    velocityRef.current = v * k
    if (showSpeedRef.current) mv.speed.set(Math.abs(v * k))
  })

  // ------------------------------------------------------------------ intro
  useEffect(() => {
    if (modeRef.current !== 'intro') return
    const raf = requestAnimationFrame(() => {
      if (n <= 0 || !introTarget) {
        mv.introOffsetX.set(0)
        setIntroReady(true)
        return setMode('idle')
      }
      if (reduceMotion) {
        mv.introOffsetX.set(0)
        setActive(introTarget)
        animateBases(layoutFor(current(), introTarget, 'nearest'), 0, EASE_IN_OUT)
        return setMode('idle')
      }
      const token = ++runToken.current
      setIntroReady(false)
      // 1. Spread the collapsed stack into a (narrow-gap) fan over 1.5s,
      //    while the whole thing slides in from 120px to the left.
      animateBases(layoutFor(current(), introTarget, 'nearest', 0.1, 100, true), 1.5, EASE_INTRO)
      introAnim.current?.stop()
      mv.introOffsetX.set(-120)
      introAnim.current = animate(mv.introOffsetX, 0, { duration: 1.5, ease: EASE_INTRO })
      // 2. After 0.3s, spin up hard (ease-in) for 1.3s…
      after(token, 0.3, () => {
        const sign = Math.sign(introVelocity)
        if (sign === 0) return throwWith(introVelocity, introSide)
        spinAnim.current?.stop()
        const spin = Math.max(0.9 - 3 / n, 0)
        const handoff = (spin / 1.3) * sign * 4 // ~end velocity of the ease-in
        mv.speed.set(spin / 1.3)
        spinAnim.current = animate(mv.offset, mv.offset.get() + sign * spin, { duration: 1.3, ease: EASE_IN_HARD })
        // 3. …then hand that velocity to the physics, which coasts and lands
        //    exactly on a card. No visible seam between the two.
        after(token, 1.3, () => {
          spinAnim.current?.stop()
          spinAnim.current = null
          throwWith(handoff, introSide, true)
        })
      })
    })
    return () => cancelAnimationFrame(raf)
    // Runs once on mount; everything it touches is stable for the hook's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Unmount: stop everything.
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
      introAnim.current?.stop()
      spinAnim.current?.stop()
      baseAnims.current.forEach((a) => a.stop())
    },
    [],
  )

  // When at rest and the active card changes, (re)tween to its layout.
  // NB: mirrors the original exactly — this also fires right after a click's
  // select(), replacing its 0.6s ease-in-out with a 0.35s ease-out from
  // wherever the cards are. That's what the live site does.
  useEffect(() => {
    if (mode !== 'idle' || !active) return
    if (skipRelayoutRef.current) {
      skipRelayoutRef.current = false
      return
    }
    animateBases(layoutFor(current(), active, 'nearest'), 0.35, EASE_OUT)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, active, activeGapRatio, steps, stackToGap])

  // While dragging, the whole page shows a grabbing cursor.
  useEffect(() => {
    if (mode !== 'pointer') return
    const prev = document.body.style.cursor
    document.body.style.cursor = 'grabbing'
    return () => {
      document.body.style.cursor = prev
    }
  }, [mode])

  // ---------------------------------------------------------- pointer input

  /** On drag start: relax the gaps to even spacing, anchored on the card the
   * user is effectively grabbing. */
  const relaxed = (values: number[], intent: Side | null) => {
    const a = activeRef.current
    let l = a?.cardIndex ?? nearestToPoint(values, 0.5) ?? 0
    if (a && intent) {
      if (a.side === 'left' && intent === 'right') l = mod(a.cardIndex + 1, n)
      else if (a.side === 'right' && intent === 'left') l = mod(a.cardIndex - 1, n)
    }
    const base = values[l] - l / n
    return values.map((v, i) => resolve(base + i / n, v, 'nearest'))
  }

  const endDrag = (e: ReactPointerEvent<HTMLElement>, release: boolean) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    if (release && e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    dragRef.current = null
    setCenterLocked(false)
    if (!drag.started) {
      if (drag.wasIntroLocked) setIntroReady(true)
      return
    }
    onDragEnd?.()
    suppressClickRef.current = drag.distance > 6
    // Bleed off velocity for however long the pointer sat still before
    // release, then throw. Cards settle on the side OPPOSITE the throw.
    const v = decay(drag.velocity, Math.max((now(e) - drag.lastTs) / 1000, 0))
    throwWith(v, opposite(sideOfSign(v)) ?? opposite(drag.intent), true)
  }

  const handlers = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (dragRef.current) return
      if (e.pointerType === 'mouse' && e.button !== 0) return
      cancelIntro()
      stopAll()
      suppressClickRef.current = false
      setMode('idle')
      dragRef.current = {
        pointerId: e.pointerId,
        lastX: e.clientX,
        lastTs: now(e),
        distance: 0,
        preTravel: 0,
        started: false,
        intent: null,
        velocity: 0,
        wasIntroLocked: !introReady,
      }
      setCenterLocked(false)
      preferredSideRef.current = null
      e.currentTarget.setPointerCapture(e.pointerId)
    },

    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const drag = dragRef.current
      if (!drag || drag.pointerId !== e.pointerId) return
      const activeSide = activeRef.current?.side ?? null
      const ts = now(e)
      const dx = e.clientX - drag.lastX
      drag.distance += Math.abs(dx)
      if (!drag.started) drag.preTravel += dx

      if (!drag.started && drag.distance > 2) {
        drag.started = true
        drag.intent = sideOfSign(drag.preTravel)
        // Dragging toward the active card's side: ease the orbit's tilt back
        // to neutral (slowly) instead of fighting the user's direction.
        setCenterLocked(activeSide !== null && drag.intent === activeSide)
        setIntroReady(true)
        showSpeedRef.current = true
        setMode('pointer')
        stopBaseAnims()
        commitOffset()
        animateBases(relaxed(current(), drag.intent), 0.35, EASE_OUT)
      }

      if (drag.started) {
        const dir = sideOfSign(dx)
        if (dir && dir !== drag.intent) {
          drag.intent = dir
          if (activeSide && dir === activeSide) setCenterLocked(true)
        }
        // 6·radiusX px of drag = one full loop of progress.
        const delta = dx / Math.max(6 * radiusX, 1)
        mv.offset.set(mv.offset.get() + delta)
        const dt = (ts - drag.lastTs) / 1000
        if (dt > 0.001) {
          drag.velocity = lerp(drag.velocity, delta / dt, VELOCITY_SMOOTHING)
          mv.speed.set(Math.abs(drag.velocity))
        }
        onDragMove?.(e.clientX, e.clientY)
      }
      drag.lastX = e.clientX
      drag.lastTs = ts
    },

    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => endDrag(e, true),
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => endDrag(e, true),
    onLostPointerCapture: (e: ReactPointerEvent<HTMLElement>) => endDrag(e, false),

    onClick: (e: React.MouseEvent<HTMLElement>) => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false
        return
      }
      const i = Number(e.currentTarget.dataset.cardIndex)
      const a = activeRef.current
      if (!Number.isFinite(i) || i < 0 || i >= n || a?.cardIndex === i) return
      const p = wrap01(mv.progresses[i].get())
      // Clicked a card on the left half → it becomes the left-side active
      // card, and vice versa. Keep spinning the same way if switching sides.
      if (p < 0.499) select(i, 'left', a?.side === 'right' ? 'negative' : 'nearest')
      else if (p > 0.501) select(i, 'right', a?.side === 'left' ? 'positive' : 'nearest')
    },
  }

  /** Arrow buttons / keys: move the active card by one. */
  const stepBy = (dir: 1 | -1) => {
    if (n <= 0) return
    const a = activeRef.current
    if (a) return select(mod(a.cardIndex + dir, n), a.side, dir < 0 ? 'negative' : 'positive')
    const side: Side = dir < 0 ? 'left' : 'right'
    const s = nearestToPoint(current(), anchor(side, n, steps)) ?? 0
    select(side === 'right' ? mod(s + 1, n) : mod(s - 1, n), side, 'nearest')
  }

  return {
    progresses: mv.progresses as MotionValue<number>[],
    speed: mv.speed,
    introOffsetX: mv.introOffsetX,
    active,
    isDragging: mode === 'pointer',
    isCenterLocked: mode === 'pointer' && centerLocked,
    introReady,
    cursor: mode === 'pointer' ? 'grabbing' : 'grab',
    handlers,
    stepBy,
  }
}
