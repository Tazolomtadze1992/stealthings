import { useEffect, useRef, useState } from 'react'
import { usePlayer } from '../../shared/player'
import { GenreChips } from '../genre-stack/GenreChips'
import { nextMountList, SETTLE_MS } from '../genre-stack/mountList'
import { AlbumStack, type AlbumLayer } from './AlbumStack'
import { categories } from './categories'

/**
 * Same orchestration as the genre-stack demo (mount list, fading set,
 * delayed cleanup, hover preload). With real covers, the hover preload now
 * matters: hovering a chip loads that category's 7 images before the click.
 */
export function AlbumStackDemo() {
  const [selected, setSelected] = useState(0)
  const [mounted, setMounted] = useState<number[]>([0])
  const [fading, setFading] = useState<number[]>([])
  const [runId, setRunId] = useState(0)
  const settleTimer = useRef<number | null>(null)
  const { close: closePreview } = usePlayer()

  const clearSettle = () => {
    if (settleTimer.current !== null) window.clearTimeout(settleTimer.current)
    settleTimer.current = null
  }
  useEffect(() => clearSettle, [])

  function preload(category: number) {
    setMounted((previous) =>
      nextMountList({ previous, required: [selected], preferred: [category], fading, genreCount: categories.length }),
    )
  }

  function select(next: number) {
    if (next === selected) return
    closePreview() // the cover being previewed is about to swap out
    const nextFading = [selected, ...fading.filter((g) => g !== selected)]
    clearSettle()
    setFading(nextFading)
    setMounted((previous) =>
      nextMountList({ previous, required: [selected, next], fading: nextFading, genreCount: categories.length }),
    )
    setSelected(next)
    setRunId((n) => n + 1)
    settleTimer.current = window.setTimeout(() => {
      settleTimer.current = null
      setFading([])
      setMounted((previous) => nextMountList({ previous, required: [next], fading: [], genreCount: categories.length }))
    }, SETTLE_MS)
  }

  const layersPerSlot: AlbumLayer[][] = Array.from({ length: 7 }, (_, slot) =>
    mounted.map((c) => ({ categoryIndex: c, slot: categories[c].slots[slot] })),
  )

  return (
    <div className="flex w-full items-center justify-center">
      <section className="mx-auto flex w-full max-w-[1280px] flex-col items-center gap-14 px-5 md:px-10">
        <AlbumStack layersPerSlot={layersPerSlot} selected={selected} runId={runId} />
        <GenreChips genres={categories} selected={selected} onSelect={select} onPreload={preload} />
      </section>
    </div>
  )
}
