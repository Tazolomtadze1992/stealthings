import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'

/**
 * The 320 x 240 board every drawing sits on, and the one clock that runs it.
 *
 * The movement inside the drawings is SMIL: animation tags written straight into the SVG, next to the shape they move.
 * An SVG has its own clock, and the browser lets you stop it, set it and start it again. So "play from the start" is two
 * calls, and nothing in React runs while a drawing plays.
 *
 * To lift one drawing out, take this file and the drawing's file. Both need only React.
 */
export type DrawingProps = { active: boolean; take: number }

type BoardProps = DrawingProps & {
  /** The second at which the drawing is whole. Shown still with reduced motion, and before the first play. */
  still: number
  children: ReactNode
}

export function Board({ active, take, still, children }: BoardProps) {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = ref.current!
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    svg.pauseAnimations()
    if (!active || calm) {
      // Stopped while playing: it simply stays where it is. Never played: show it whole.
      if (calm || svg.getCurrentTime() === 0) svg.setCurrentTime(still)
      return
    }
    svg.setCurrentTime(0)
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { svg.pauseAnimations(); svg.setCurrentTime(0) }
      else if (e.intersectionRatio >= 0.6 && svg.animationsPaused()) { svg.setCurrentTime(0); svg.unpauseAnimations() }
    }, { threshold: [0, 0.6] })
    watch.observe(svg)
    return () => { watch.disconnect(); svg.pauseAnimations() }
  }, [active, take, still])

  // Lines stay 1px wide however big the board is drawn.
  useEffect(() => {
    const svg = ref.current!
    const watch = new ResizeObserver(() => {
      const scale = Math.min(svg.clientWidth / 320, svg.clientHeight / 240)
      if (scale) svg.style.strokeWidth = `${1 / scale}`
    })
    watch.observe(svg)
    return () => watch.disconnect()
  }, [])

  return <svg ref={ref} className="ag-principles__board" viewBox="0 0 320 240" fill="none" stroke="currentColor" aria-hidden="true">{children}</svg>
}

/** How a step between two keys moves. LINE is even, SOFT starts and ends gently, POP arrives fast and settles. */
export const LINE = '0 0 1 1', SOFT = '0.45 0 0.25 1', POP = '0.23 1 0.32 1', DROP = '0.75 0 0.55 1'

const Start = createContext(0)
/** Everything inside begins this many seconds later. */
export const After = Start.Provider

type KeysProps = {
  of: string
  /** The seconds at which each value is reached. The last one is the length of the loop. */
  at: number[]
  to: (string | number)[]
  ease?: string[]
  begin?: number
  once?: boolean
  jump?: boolean
}

/** One animated property: values at times in seconds. `move` and `scale` are the two kinds of transform. */
export function Keys({ of, at, to, ease, begin = 0, once, jump }: KeysProps) {
  const start = useContext(Start) + begin, dur = at[at.length - 1]
  const shared = {
    values: to.join(';'), keyTimes: at.map((s) => +(s / dur).toFixed(5)).join(';'), dur: `${dur}s`, begin: `${start}s`,
    calcMode: jump ? 'discrete' : ease ? 'spline' : 'linear', keySplines: ease?.join(';'),
    ...(once ? { fill: 'freeze' } : { repeatCount: 'indefinite' }),
  }
  return of === 'move' || of === 'scale'
    ? <animateTransform attributeName="transform" type={of === 'move' ? 'translate' : 'scale'} {...shared} />
    : <animate attributeName={of} {...shared} />
}

/** Dashes of 1.71 with gaps of 2.57, the fine dotted line all the drawings share. */
export const DASH = '1.71 2.57'
/** A line whose length counts as 1, hidden until its dash offset goes from 1 to 0. */
export const UNDRAWN = { pathLength: 1, strokeDasharray: '1 1', strokeDashoffset: 1 } as const
