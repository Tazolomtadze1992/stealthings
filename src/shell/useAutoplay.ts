import { useEffect, useRef } from 'react'

/**
 * Loops a short scripted interaction while `on` is true (grid tile hovered).
 * `wait` rejects when the tile stops, which ends the script cleanly.
 *
 *   useAutoplay(autoplay, async ({ wait }) => { select(1); await wait(900); select(0); await wait(900) })
 */
export function useAutoplay(on: boolean | undefined, script: (t: { wait: (ms: number) => Promise<void> }) => Promise<void>) {
  const latest = useRef(script)
  useEffect(() => { latest.current = script })
  useEffect(() => {
    if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let stopped = false
    const wait = (ms: number) => new Promise<void>((ok, no) => setTimeout(() => (stopped ? no(new Error('stopped')) : ok()), ms))
    ;(async () => { while (!stopped) { await wait(150); await latest.current({ wait }) } })().catch((e) => { if (e?.message !== 'stopped') throw e })
    return () => { stopped = true }
  }, [on])
}
