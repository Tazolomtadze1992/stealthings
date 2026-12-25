import { useEffect, useState, type RefObject } from 'react'

/** True while at least `share` of the element is on screen. The shows rest when nobody can see them. */
export function useSeen(ref: RefObject<HTMLElement | null>, share = 0) {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const watch = new IntersectionObserver((list) => setSeen(list[list.length - 1].isIntersecting), { threshold: share })
    watch.observe(ref.current!)
    return () => watch.disconnect()
  }, [ref, share])
  return seen
}
