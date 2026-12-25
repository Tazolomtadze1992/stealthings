import { useEffect, useRef, useState } from 'react'
import { genres } from '../../shared/covers'
import { nextMountList, SETTLE_MS } from './mountList'
import { usePlayer } from '../../shared/player'
import { GenreChips } from './GenreChips'
import { GenreStack, type Layer } from './GenreStack'

export function GenreStackDemo() {
  const [selected, setSelected] = useState(0)
  // Genres whose <img> layers are in the DOM. See mountList.ts for the rules.
  const [mounted, setMounted] = useState<number[]>([0])
  // Genres some card may still be showing or fading out of. Grows with each
  // click in a burst, emptied once everything has settled.
  const [fading, setFading] = useState<number[]>([])
  // Bumped on every genre change. Each card watches it and runs its own
  // delayed hop + swap (see Card in GenreStack).
  const [runId, setRunId] = useState(0)
  const settleTimer = useRef<number | null>(null)
  const { close: closePreview } = usePlayer()

  useEffect(() => () => clearSettle(), [])

  function clearSettle() {
    if (settleTimer.current !== null) {
      window.clearTimeout(settleTimer.current)
      settleTimer.current = null
    }
  }

  // Hover / focus on a chip: mount that genre's covers now, invisibly, so
  // they're downloaded and decoded before the click lands.
  function preload(genre: number) {
    setMounted((previous) =>
      nextMountList({
        previous,
        required: [selected],
        preferred: [genre],
        fading,
        genreCount: genres.length,
      }),
    )
  }

  function select(next: number) {
    if (next === selected) return
    // The cover being previewed is about to swap out — stop it.
    closePreview()
    // Everything that might be on screen right now: the outgoing selection
    // plus anything still mid-ripple from earlier clicks.
    const nextFading = [selected, ...fading.filter((g) => g !== selected)]
    clearSettle()
    setFading(nextFading)
    setMounted((previous) =>
      nextMountList({ previous, required: [selected, next], fading: nextFading, genreCount: genres.length }),
    )
    setSelected(next)
    setRunId((n) => n + 1)

    // Once the slowest card has swapped and faded, drop the stragglers.
    // A newer click clears this timer, so cleanup only ever runs after the
    // *last* click of a burst.
    settleTimer.current = window.setTimeout(() => {
      settleTimer.current = null
      setFading([])
      setMounted((previous) =>
        nextMountList({ previous, required: [next], fading: [], genreCount: genres.length }),
      )
    }, SETTLE_MS)
  }

  const layersPerSlot: Layer[][] = Array.from({ length: 7 }, (_, slot) =>
    mounted.map((g) => ({ book: genres[g].books[slot], genreIndex: g })),
  )

  return (
    <div className="flex w-full items-center justify-center">
      <section className="mx-auto flex w-full max-w-[1280px] flex-col items-center gap-14 px-5 md:px-10">
        <GenreStack layersPerSlot={layersPerSlot} selected={selected} runId={runId} />
        <GenreChips genres={genres} selected={selected} onSelect={select} onPreload={preload} />
      </section>
    </div>
  )
}
