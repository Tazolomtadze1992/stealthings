/**
 * Jelly control, after Lorenzo Dossi (ElevenLabs v4 hero).
 * A play button that flies down the page and becomes a segmented control, bending like jelly on the way.
 *
 * HOW IT WORKS
 * 1. It is one SVG path, not a div. A straight line with a thick round stroke already looks like a pill
 *    (64px stroke = 64px tall pill), and unlike a div a path can bend. The grey bar, the white button and
 *    the white tab highlight are all this same path: grey at 10% black, white on top of it.
 * 2. Invisible lines in the HTML set the size. The real (transparent) buttons are laid out by the browser;
 *    inside each sits an empty element inset by 32px on both sides. We measure it and the path goes there.
 *    Change a label and it re-measures itself.
 * 3. The path runs through seven points. Each point has its own progress between the two layouts, and the
 *    middle ones are ahead of the ends (by up to 0.032 x 0.78 of the trip), so the line bends.
 * 4. The faster it moves the more it bends: the flight's speed x 0.012 (capped at 0.024) is fed through a
 *    loose spring (stiffness 260, damping 24, mass 0.42) and added to that lead.
 * 5. The flight itself is one hand-rolled spring (0.72s, bounce 0.24) whose pull is eased in over the first
 *    320ms. Position, width and stroke thickness all ride it. Labels fade in the first and last 10% only.
 * 6. The white highlight is a dash on the same path. Its leading edge runs on a fast spring (760) and the
 *    trailing edge on a slower one (430, 25ms late), so the tab stretches when it moves.
 * The black dot is a second, zero-length path with a round stroke (36px to 48px). Its play icon fades to a cross.
 *
 * REDUCED MOTION: nothing flies or bends; every state change is instant.
 *
 * DIFFERS FROM HIS: neutral labels, no audio (each sample "plays" for 5s, then the next one starts),
 * his 3D background, headline and "Try it" link are left out, and the two layouts sit above each other on a
 * plain stage like in his walkthrough video. Focus moves into the bar on open and back on close.
 */
import { animate, cancelFrame, frame, motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'motion/react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { DemoProps } from '../../shell/registry'
import { useAutoplay } from '../../shell/useAutoplay'
import { FLIGHT, clamp, crossStroke, curveThrough, flightSpring, lerp, playPauseHalf, playTriangle, rangeUnder, routePoints, safeRange, smoothstep, travelProgress, type Line, type Point, type Range } from './jelly'
import './jelly-control.css'

const LABEL = 'Play samples'
const TABS = ['Ambient', 'Piano', 'Strings', 'Tape']
const SAMPLE_MS = 5000

type Side = 'top' | 'bottom'
type Box = { left: number; top: number; right: number; width: number; height: number }

/** Highlight edges. Whichever edge is in front gets LEADING, the other TRAILING; EDGE_FOLLOW smooths both. */
const LEADING = { type: 'spring', stiffness: 760, damping: 31, mass: 0.3 } as const
const TRAILING = { type: 'spring', stiffness: 430, damping: 30, mass: 0.5, delay: 0.025 } as const
const EDGE_FOLLOW = { stiffness: 340, damping: 32, mass: 0.45 }
/** Speed to bend. */
const DEFORM = { stiffness: 260, damping: 24, mass: 0.42 }
const WHOLE: Range = { start: 0, end: 1 }
const FADE = 0.1
const mid = (r: Range) => (r.start + r.end) / 2
const px = (v: number) => Math.round(v * 100) / 100

export default function JellyControl({ active = true, autoplay }: DemoProps) {
  const [side, setSide] = useState<Side>('top')
  const [activeTab, setActiveTab] = useState(0)
  const [playing, setPlaying] = useState<number | null>(null)
  const [hovered, setHovered] = useState<number | null>(null)
  const shadowId = `jelly-shadow-${useId().replace(/:/g, '')}`

  // Things we measure
  const stage = useRef<HTMLDivElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const topLine = useRef<HTMLElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const bottomLine = useRef<HTMLElement>(null)
  const innerLine = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  // Things we draw
  const layer = useRef<HTMLDivElement>(null)
  const greyPath = useRef<SVGPathElement>(null)
  const whitePath = useRef<SVGPathElement>(null)
  const dotPath = useRef<SVGPathElement>(null)
  const playIcon = useRef<SVGPathElement>(null)
  const cross = useRef<SVGGElement>(null)
  const topLabel = useRef<HTMLDivElement>(null)
  const clip = useRef<HTMLDivElement>(null)
  const unclip = useRef<HTMLDivElement>(null)
  const bottomLabel = useRef<HTMLDivElement>(null)
  const labelTrack = useRef<HTMLDivElement>(null)
  const labelTabs = useRef<(HTMLSpanElement | null)[]>([])

  // What moves
  const progress = useMotionValue(1) // 0 = where the flight started, 1 = arrived
  const width = useMotionValue(0)
  const greyStroke = useMotionValue(64)
  const whiteStroke = useMotionValue(64)
  const startGoal = useMotionValue(0)
  const endGoal = useMotionValue(1)
  const start = useSpring(startGoal, EDGE_FOLLOW)
  const end = useSpring(endGoal, EDGE_FOLLOW)
  const deformGoal = useMotionValue(0)
  const deform = useSpring(deformGoal, DEFORM)
  const dotPress = useMotionValue(1)
  const press = useMotionValue(1)

  const s = useRef({
    at: 'top' as Side,
    going: { from: 'bottom' as Side, to: 'top' as Side },
    travel: null as { from: Point; to: Point } | null,
    lines: null as { top: Line; bottom: Line; whiteStroke: Record<Side, number> } | null,
    bar: null as Box | null,
    tab: 0,
    pressedTab: null as number | null,
    /** How far the row of tabs is slid left (only when the bar is wider than the screen). */
    scroll: 0,
    scrollGoal: 0,
    scrollLink: null as { fromCenter: number; toCenter: number; fromScroll: number } | null,
    stopFlight: () => {},
    stopEdges: () => {},
  })

  /** Put everything on screen for the current values. Runs at most once per frame, and only while something moves. */
  const draw = useCallback(() => {
    const m = s.current
    if (!m.travel || !m.bar || !greyPath.current) return
    const p = progress.get()
    const points = routePoints(m.travel.from, m.travel.to, p, deform.get(), width.get())
    const d = curveThrough(points)
    const left = points[0], center = points[3]
    const arrived = clamp(p, 0, 1)
    const bottomness = m.going.to === 'bottom' ? arrived : m.going.from === 'bottom' ? 1 - arrived : 0

    // The pill: one path, drawn twice.
    greyPath.current!.setAttribute('d', d)
    greyPath.current!.style.strokeWidth = `${greyStroke.get()}`
    // The white part is a dash on it, somewhere between "everything" (button) and "under the active tab" (bar).
    const under = { start: start.get(), end: end.get() }
    const a = m.going.from === 'top' ? WHOLE : under, b = m.going.to === 'top' ? WHOLE : under
    const t = travelProgress(p)
    let white = safeRange(lerp(a.start, b.start, t), lerp(a.end, b.end, t))
    const squeeze = m.at === 'bottom' && m.pressedTab === m.tab ? press.get() : 1
    if (squeeze < 0.999) {
      const half = ((white.end - white.start) * clamp(squeeze, 0.9, 1)) / 2
      white = safeRange(mid(white) - half, mid(white) + half)
    }
    whitePath.current!.setAttribute('d', d)
    whitePath.current!.style.strokeWidth = `${whiteStroke.get() * squeeze}`
    whitePath.current!.style.strokeDasharray = `${Math.max(white.end - white.start, 0.001).toFixed(4)} 1`
    whitePath.current!.style.strokeDashoffset = `${(-white.start).toFixed(4)}`

    // The black dot rides the left end of the line and grows from 36 to 48. Play fades out, the cross fades in.
    const icon = 24 * dotPress.get()
    dotPath.current!.setAttribute('d', `M ${px(left.x)} ${px(left.y)} L ${px(left.x + 0.01)} ${px(left.y)}`)
    dotPath.current!.style.strokeWidth = `${(36 + 12 * bottomness) * dotPress.get()}`
    playIcon.current!.setAttribute('d', playTriangle(left, icon))
    playIcon.current!.style.opacity = `${1 - clamp(1.35 * bottomness, 0, 1)}`
    cross.current!.style.opacity = `${clamp((bottomness - 0.18) / 0.72, 0, 1)}`
    cross.current!.style.strokeWidth = `${(2.35 * icon) / 24}`
    cross.current!.children[0].setAttribute('d', crossStroke('left', left, icon))
    cross.current!.children[1].setAttribute('d', crossStroke('right', left, icon))

    // The labels ride the middle point. The one we leave fades out in the first 10%, the other fades in in the last 10%.
    const fade = (key: Side) => (m.going.from === key ? 1 - smoothstep(0, FADE, arrived) : m.going.to === key ? smoothstep(1 - FADE, 1, arrived) : 0)
    topLabel.current!.style.opacity = `${fade('top')}`
    topLabel.current!.style.transform = `translate3d(${px(center.x)}px, ${px(center.y)}px, 0) translate(-50%, -50%)`
    bottomLabel.current!.style.opacity = `${fade('bottom')}`
    bottomLabel.current!.style.transform = `translate3d(${px(center.x - m.bar.width / 2)}px, ${px(center.y - m.bar.height / 2)}px, 0)`

    // On a narrow screen the row of tabs slides so the active one is in view. It is tied to the highlight, not to time.
    const link = m.scrollLink
    const run = link ? link.toCenter - link.fromCenter : 0
    m.scroll = link && Math.abs(run) >= 1e-4 ? lerp(link.fromScroll, m.scrollGoal, (mid(under) - link.fromCenter) / run) : m.scrollGoal
    track.current!.style.transform = labelTrack.current!.style.transform = `translate3d(${px(m.scroll)}px, 0, 0)`

    // Pressing: the button shrinks as a whole, a tab shrinks its own label (and its highlight, if it has it).
    const whole = m.at === 'bottom' ? 1 : press.get()
    layer.current!.style.transform = `translate3d(${px(center.x)}px, ${px(center.y)}px, 0) scale(${whole}) translate3d(${-px(center.x)}px, ${-px(center.y)}px, 0)`
    labelTabs.current.forEach((el, i) => { if (el) el.style.transform = i === m.pressedTab ? `scale(${px(press.get())})` : '' })
  }, [progress, width, greyStroke, whiteStroke, start, end, deform, dotPress, press])

  useEffect(() => {
    const values = [progress, width, greyStroke, whiteStroke, start, end, deform, dotPress, press]
    const stop = values.map((v) => v.on('change', () => frame.render(draw)))
    return () => { stop.forEach((off) => off()); cancelFrame(draw) }
  }, [draw, progress, width, greyStroke, whiteStroke, start, end, deform, dotPress, press])

  /** Position of an element inside the stage, in the stage's own pixels (a zoomed grid tile scales getBoundingClientRect). */
  const boxOf = useCallback((el: Element): Box => {
    const frameBox = stage.current!.getBoundingClientRect()
    const zoom = frameBox.width / stage.current!.offsetWidth || 1
    const r = el.getBoundingClientRect()
    return { left: (r.left - frameBox.left) / zoom, top: (r.top - frameBox.top) / zoom, right: (r.right - frameBox.left) / zoom, width: r.width / zoom, height: r.height / zoom }
  }, [])

  /** Move the highlight under a tab (and slide the row if the bar does not fit). */
  const highlight = useCallback((index: number, instant = false) => {
    const m = s.current
    const tab = tabs.current[index]
    if (!tab || !stage.current) return
    const item = boxOf(tab), line = boxOf(bottomLine.current!), barBox = boxOf(bar.current!), row = boxOf(track.current!)
    const rowLeft = row.left - m.scroll
    const viewLeft = rowLeft + 8, viewRight = barBox.right - 8, view = viewRight - viewLeft
    const scroll = row.width <= view + 0.5 ? 0 : px(clamp(m.scroll + viewLeft + view / 2 - (item.left + item.width / 2), Math.min(0, viewRight - rowLeft - row.width), 0))
    const shift = scroll - m.scroll
    const range = rangeUnder(line, { left: item.left + shift, right: item.right + shift, height: item.height })
    if (!range) return
    m.stopEdges()
    if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      m.scrollLink = null
      m.scrollGoal = scroll
      for (const v of [startGoal, start]) v.jump(range.start)
      for (const v of [endGoal, end]) v.jump(range.end)
      frame.render(draw)
      return
    }
    m.scrollLink = { fromCenter: mid({ start: start.get(), end: end.get() }), toCenter: mid(range), fromScroll: m.scroll }
    m.scrollGoal = scroll
    const movingRight = mid(range) >= mid({ start: startGoal.get(), end: endGoal.get() })
    const edges = [animate(startGoal, range.start, movingRight ? TRAILING : LEADING), animate(endGoal, range.end, movingRight ? LEADING : TRAILING)]
    m.stopEdges = () => edges.forEach((e) => e.stop())
  }, [boxOf, draw, start, end, startGoal, endGoal])

  /** Read the invisible lines. Runs on mount and whenever any measured element changes size. */
  const measure = useCallback(() => {
    const m = s.current
    if (!stage.current) return
    const lineOf = (el: Element): Line => { const b = boxOf(el); return { x: b.left + b.width / 2, y: b.top + b.height / 2, width: b.width, stroke: b.height } }
    const top = lineOf(topLine.current!), bottom = lineOf(bottomLine.current!)
    m.lines = { top, bottom, whiteStroke: { top: top.stroke, bottom: boxOf(innerLine.current!).height } }
    m.bar = boxOf(bar.current!)
    // The tab labels are only visible inside the bar, right of the dot, with soft edges.
    const clipLeft = m.bar.left + 56
    Object.assign(clip.current!.style, { left: `${clipLeft}px`, top: `${m.bar.top}px`, width: `${Math.max(0, m.bar.width - 64)}px`, height: `${m.bar.height}px` })
    unclip.current!.style.transform = `translate3d(${-clipLeft}px, ${-m.bar.top}px, 0)`
    highlight(m.tab, true)
    m.travel = { from: m.lines[m.going.from], to: m.lines[m.going.to] }
    width.set(m.lines[m.going.to].width)
    greyStroke.set(m.lines[m.going.to].stroke)
    whiteStroke.set(m.lines.whiteStroke[m.going.to])
    frame.render(draw)
  }, [boxOf, draw, highlight, width, greyStroke, whiteStroke])

  useLayoutEffect(() => {
    let queued = 0
    const later = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(measure) }
    const watcher = new ResizeObserver(later)
    for (const el of [stage.current, launcher.current, topLine.current, bar.current, bottomLine.current, innerLine.current, track.current, ...tabs.current]) if (el) watcher.observe(el)
    measure()
    draw()
    const m = s.current
    return () => { watcher.disconnect(); cancelAnimationFrame(queued); m.stopFlight(); m.stopEdges() }
  }, [measure, draw])

  /** Fly to the other layout. Starts from wherever the pill is right now, so it can be interrupted at any point. */
  const fly = useCallback((to: Side) => {
    const m = s.current
    setSide(to)
    if (m.at === to || !m.lines || !m.travel) return
    const goal = m.lines[to]
    const here = routePoints(m.travel.from, m.travel.to, progress.get(), deform.get(), 0)[3]
    m.going = { from: m.at, to }
    m.travel = { from: here, to: goal }
    m.at = to
    m.stopFlight()
    const values: [MotionValue<number>, number][] = [[progress, 1], [width, goal.width], [greyStroke, goal.stroke], [whiteStroke, m.lines.whiteStroke[to]]]
    progress.jump(0)
    deformGoal.jump(0)
    deform.jump(0)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const [value, target] of values) value.jump(target)
      frame.render(draw)
      return
    }
    // His spring, stepped by hand once per frame. `pull` is the soft start.
    const { stiffness, damping } = flightSpring()
    const speed = values.map(() => 0), done = values.map(() => false)
    let began: number | null = null, last: number | null = null
    const step = ({ timestamp }: { timestamp: number }) => {
      began ??= timestamp
      const dt = Math.min((timestamp - (last ?? timestamp)) / 1000, 0.05)
      last = timestamp
      const pull = smoothstep(0, 1, Math.min((timestamp - began) / FLIGHT.softStart, 1))
      values.forEach(([value, target], i) => {
        if (done[i]) return
        const now = value.get(), gap = target - now
        if (Math.abs(gap) < 0.001 && Math.abs(speed[i]) < 0.01) { value.set(target); speed[i] = 0; done[i] = true; return }
        speed[i] += (gap * stiffness * pull - speed[i] * damping) * dt
        value.set(now + speed[i] * dt)
      })
      // The faster it flies, the more it bends.
      deformGoal.set(clamp(0.012 * speed[0], -0.024, 0.024))
      if (done.every(Boolean)) cancelFrame(step)
    }
    frame.update(step, true)
    m.stopFlight = () => cancelFrame(step)
    frame.render(draw)
  }, [draw, progress, width, greyStroke, whiteStroke, deform, deformGoal])

  const play = useCallback((index: number) => {
    s.current.tab = index
    highlight(index)
    setActiveTab(index)
    setPlaying(index)
    fly('bottom')
  }, [highlight, fly])

  const close = useCallback(() => {
    setHovered(null)
    setPlaying(null)
    fly('top')
  }, [fly])

  // No audio here: a sample "plays" for a few seconds, then the next one starts. After the last one it stops.
  useEffect(() => {
    if (playing === null || !active) return
    const id = setTimeout(() => (playing + 1 < TABS.length ? play(playing + 1) : setPlaying(null)), SAMPLE_MS)
    return () => clearTimeout(id)
  }, [playing, active, play])

  // While open: Escape or a press anywhere outside closes it.
  useEffect(() => {
    if (side !== 'bottom') return
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (!launcher.current?.contains(target) && !bar.current?.contains(target)) close()
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      e.preventDefault()
      if (bar.current?.contains(document.activeElement)) launcher.current?.focus()
      close()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown, true) // capture: before the gallery's own Escape
    return () => { window.removeEventListener('pointerdown', onPointerDown); window.removeEventListener('keydown', onKeyDown, true) }
  }, [side, close])

  useAutoplay(autoplay, async ({ wait }) => {
    play(0)
    await wait(1500)
    play(1)
    await wait(900)
    play(2)
    await wait(1000)
    close()
    await wait(1300)
  })
  useEffect(() => {
    if (autoplay) return close
  }, [autoplay, close])

  /** Press feedback is instant (no spring): a value drops on pointer down and is back to 1 on release. */
  const pressable = (onDown: () => void, hover?: number) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => { e.currentTarget.setPointerCapture(e.pointerId); onDown() },
    onPointerUp: () => { dotPress.set(1); press.set(1) },
    onPointerCancel: () => { dotPress.set(1); press.set(1) },
    onPointerLeave: () => { if (hover !== undefined) setHovered(null); dotPress.set(1); press.set(1) },
    onPointerEnter: (e: ReactPointerEvent<HTMLElement>) => { if (hover !== undefined && e.pointerType === 'mouse') setHovered(hover) },
  })
  const pressDown = (tab: number | null, dotScale: number, scale: number) => () => { s.current.pressedTab = tab; dotPress.set(dotScale); press.set(scale) }

  const open = side === 'bottom'
  return (
    <div ref={stage} className="jelly-control relative h-[440px] w-full select-none overflow-hidden font-sans text-black">
      <div className="sr-only" aria-live="polite">{playing !== null ? `Now playing: ${TABS[playing]}` : ''}</div>

      {/* What you see. None of it is interactive. */}
      <div ref={layer} aria-hidden="true" className="pointer-events-none absolute inset-0 origin-top-left">
        <svg className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <filter id={shadowId} colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse" x="-10%" y="-20%" width="120%" height="140%">
              <feGaussianBlur in="SourceAlpha" stdDeviation={0.2855} result="edge-blur" />
              <feColorMatrix in="edge-blur" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.4 0" result="edge" />
              <feOffset in="SourceAlpha" dy={2} result="shade-offset" />
              <feGaussianBlur in="shade-offset" stdDeviation={1} result="shade-blur" />
              <feColorMatrix in="shade-blur" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.04 0" result="shade" />
              <feMerge><feMergeNode in="edge" /><feMergeNode in="shade" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          <path ref={greyPath} fill="none" stroke="black" strokeOpacity={0.1} strokeLinecap="round" />
          <path ref={whitePath} fill="none" stroke="white" strokeLinecap="round" pathLength={1} filter={`url(#${shadowId})`} />
          <path ref={dotPath} fill="none" stroke="black" strokeLinecap="round" />
          <path ref={playIcon} fill="white" />
          <g ref={cross} fill="none" stroke="white" strokeLinecap="round" strokeLinejoin="round"><path /><path /></g>
        </svg>

        <div ref={topLabel} className="absolute left-0 top-0 flex h-16 items-center justify-center gap-[22px] whitespace-nowrap pl-3.5 pr-[39px] text-[22px] leading-none">
          <span className="block size-9 shrink-0" />
          {LABEL}
        </div>

        <div ref={clip} className="jelly-control-clip absolute overflow-hidden rounded-full md:overflow-visible">
          <div ref={unclip} className="absolute left-0 top-0">
            <div ref={bottomLabel} className="absolute left-0 top-0 flex h-16 w-fit items-center gap-2 whitespace-nowrap rounded-full p-2 text-base leading-none">
              <span className="block size-12 shrink-0" />
              <div ref={labelTrack} className="flex shrink-0 items-center gap-2">
                {TABS.map((label, i) => (
                  <span key={label} ref={(el) => { labelTabs.current[i] = el }} className={`flex h-12 items-center gap-[7px] pl-4 pr-6 transition-opacity duration-200 ease-out ${i === activeTab || i === hovered ? 'opacity-100' : 'opacity-[0.38]'}`}>
                    <PlayPauseIcon playing={playing === i} />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* What you click. Real buttons, fully transparent, laid out by the browser. The lines inside them are what we measure. */}
      <div className="absolute left-1/2 top-[104px] h-16 w-fit -translate-x-1/2 -translate-y-1/2">
        <button ref={launcher} type="button" aria-label={LABEL} tabIndex={open ? -1 : 0} onClick={() => { const viaKeyboard = launcher.current?.matches(':focus-visible'); play(0); if (viaKeyboard) tabs.current[0]?.focus() }} {...pressable(pressDown(null, 1, 0.985))} className={`jelly-control-hit relative flex h-16 cursor-pointer items-center gap-[22px] whitespace-nowrap rounded-full pl-3.5 pr-[39px] text-[22px] leading-none ${open ? 'pointer-events-none' : ''}`}>
          <i ref={topLine} className="pointer-events-none absolute inset-y-0 left-8 w-[calc(100%-4rem)]" />
          <span className="block size-9 shrink-0" />
          <span className="opacity-0">{LABEL}</span>
        </button>
      </div>

      <div ref={bar} aria-hidden={!open} className={`absolute inset-x-0 bottom-12 mx-auto h-16 w-fit max-w-[calc(100%-2rem)] overflow-hidden rounded-full md:max-w-none md:overflow-visible ${open ? '' : 'pointer-events-none'}`}>
        <i ref={bottomLine} className="pointer-events-none absolute inset-y-0 left-8 w-[calc(100%-4rem)]" />
        <div className="relative flex h-16 w-fit items-center gap-2 rounded-full p-2">
          <i ref={innerLine} className="pointer-events-none absolute inset-y-2 left-8 w-[calc(100%-4rem)]" />
          <button type="button" aria-label="Close" tabIndex={open ? 0 : -1} onClick={(e) => { if (e.currentTarget.matches(':focus-visible')) launcher.current?.focus(); close() }} {...pressable(pressDown(null, 0.97, 1))} className="jelly-control-hit relative z-10 size-12 shrink-0 cursor-pointer rounded-full" />
          <div ref={track} className="relative flex shrink-0 items-center gap-2" onKeyDown={(e) => {
            const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
            const i = tabs.current.indexOf(document.activeElement as HTMLButtonElement)
            if (!step || i < 0) return
            e.preventDefault()
            tabs.current[(i + step + TABS.length) % TABS.length]?.focus()
          }}>
            {TABS.map((label, i) => (
              <button key={label} ref={(el) => { tabs.current[i] = el }} type="button" aria-pressed={i === activeTab} tabIndex={open ? 0 : -1} onClick={() => (playing === i ? setPlaying(null) : play(i))} {...pressable(pressDown(i, 1, 0.98), i)} className="jelly-control-hit relative flex h-12 shrink-0 cursor-pointer items-center gap-[7px] whitespace-nowrap rounded-full pl-4 pr-6 text-base leading-none text-transparent">
                <span className="block size-6 shrink-0" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Play and pause are each two four-cornered shapes, and the corners slide (0.28s, ease-out cubic).
 * Underneath sits a blurred, thresholded copy at 75%: it fattens the shapes and melts them together mid-morph.
 */
function PlayPauseIcon({ playing }: { playing: boolean }) {
  const t = useMotionValue(playing ? 1 : 0)
  const left = useTransform(() => playPauseHalf('left', t.get()))
  const right = useTransform(() => playPauseHalf('right', t.get()))
  const gooId = `jelly-goo-${useId().replace(/:/g, '')}`
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const run = animate(t, playing ? 1 : 0, { duration: reduced ? 0 : 0.28, ease: [0.33, 1, 0.68, 1] })
    return () => run.stop()
  }, [t, playing])
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" className="block shrink-0 overflow-visible fill-current">
      <defs>
        <filter id={gooId} colorInterpolationFilters="sRGB" x="-20%" y="-20%" width="140%" height="140%">
          <feMorphology in="SourceGraphic" operator="dilate" radius={0.625} result="thick" />
          <feGaussianBlur in="thick" stdDeviation={1.32} result="blur" />
          <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" />
        </filter>
      </defs>
      <g filter={`url(#${gooId})`} opacity={0.75}><motion.path d={left} /><motion.path d={right} /></g>
      <motion.path d={left} />
      <motion.path d={right} />
    </svg>
  )
}
