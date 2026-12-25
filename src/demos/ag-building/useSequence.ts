import { useLayoutEffect, useRef, type RefObject } from 'react'

/**
 * Runs one list of animations as a single film.
 * `build` makes every part at once, each with its own delay. The page's CSS is always the LAST frame, the animations only
 * lead up to it, so nothing has to be cleaned up when they end.
 * Closed: it stops where it is, and 320ms later (the next picture has covered it by then) goes back to its first frame,
 * or to its last one with rest = 'end'. Opened: always from the start.
 * With reduced motion nothing runs and the finished picture shows.
 */
export function useSequence(root: RefObject<HTMLElement | null>, active: boolean, rest: 'start' | 'end', variant: number, build: (el: HTMLElement) => Animation[]) {
  const film = useRef<Animation[]>([])
  const latest = useRef(build)
  useLayoutEffect(() => { latest.current = build })
  useLayoutEffect(() => {
    const el = root.current!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const load = () => {
      film.current.forEach((a) => a.cancel())
      film.current = reduce.matches ? [] : latest.current(el)
      if (active) return
      film.current.forEach((a) => { if (rest === 'end') a.finish(); else a.pause() })
    }
    let timer = 0
    const running = film.current.filter((a) => a.playState === 'running')
    if (active || !running.length) load()
    else { running.forEach((a) => a.pause()); timer = window.setTimeout(load, 320) }
    reduce.addEventListener('change', load)
    return () => { clearTimeout(timer); reduce.removeEventListener('change', load) }
  }, [root, active, rest, variant])
}
