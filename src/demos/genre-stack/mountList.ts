/**
 * Phase 4 — which genres have their <img> layers in the DOM.
 *
 * This is the part that makes the interaction impossible to break by
 * spam-clicking. The rules, in priority order:
 *
 *   1. MUST keep: anything a card might still be showing or fading.
 *      Because of the ripple, the outer cards can lag the click by up to
 *      320ms + a 400ms fade, so "the previous genre" isn't enough — after
 *      three fast clicks, three different genres may be on screen at once.
 *   2. MUST keep: the current selection (and on click, the new one).
 *   3. NICE to keep: the hovered/focused chip's genre (preload), then
 *      whatever was mounted before — but only up to a floor of 3 layers.
 *
 * Rule 1+2 can exceed 3 during a burst; the list is never cut below what's
 * visible. The cap only limits the optional extras.
 */

const MIN_LAYERS = 3

const inRange = (n: number) => (g: number) => g >= 0 && g < n

function pushUnique(into: number[], items: number[], n: number, limit = Infinity) {
  for (const g of items) {
    if (into.length >= limit) break
    if (inRange(n)(g) && !into.includes(g)) into.push(g)
  }
}

export function nextMountList({
  previous,
  required,
  preferred = [],
  fading,
  genreCount,
}: {
  /** Currently mounted genres (oldest-first order is preserved). */
  previous: number[]
  /** Genres that must be mounted (current / newly selected). */
  required: number[]
  /** Optional extras to add first, e.g. a hovered chip to preload. */
  preferred?: number[]
  /** Genres that some card may still be showing or fading out. */
  fading: number[]
  genreCount: number
}) {
  const list: number[] = []
  pushUnique(list, [...fading, ...required], genreCount)
  const cap = Math.max(MIN_LAYERS, list.length)
  pushUnique(list, [...preferred, ...previous], genreCount, cap)
  return list
}

/** How long after a click every card has finished swapping and fading. */
// Outermost card swaps at 3·80 + 80 = 320ms, then fades for 400ms.
export const SETTLE_MS = 720
