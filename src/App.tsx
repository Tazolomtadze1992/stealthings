import { useEffect, useState } from 'react'
import { DemoPage } from './shell/DemoPage'
import { Gallery } from './shell/Gallery'
import { demos } from './shell/registry'
import { usePlayer } from './shared/player'

// The route is the URL hash: '' is the grid, '#jelly' a demo. Reloads and links land where you were.
const read = () => window.location.hash.replace(/^#\/?/, '')

export default function App() {
  const [slug, setSlug] = useState(read)
  const { close } = usePlayer()

  useEffect(() => {
    const onHash = () => {
      close() // don't keep playing a cover that's no longer on screen
      setSlug(read())
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [close])

  return demos.some((d) => d.slug === slug) ? <DemoPage key={slug} slug={slug} /> : <Gallery />
}
