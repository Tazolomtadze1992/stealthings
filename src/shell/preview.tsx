// Dev only: preview.html#<slug> renders a demo folder before it is in the registry. ?tile = grid tile size with autoplay.
import { StrictMode, Suspense } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import '../index.css'
import { PlayerProvider } from '../shared/player'
import { demoComponent } from './registry'

const Demo = demoComponent(location.hash.slice(1))
const tile = location.search.includes('tile')
const el = document.getElementById('root') as HTMLElement & { _r?: Root }
;(el._r ??= createRoot(el)).render(
  <StrictMode><PlayerProvider>
    <main className={tile ? 'm-8 grid h-[280px] w-[700px] max-w-[calc(100vw-4rem)] place-items-center overflow-hidden rounded-2xl bg-[#f7f5f4]' : 'grid min-h-dvh place-items-center pt-6 pb-24'}>
      <Suspense><Demo active autoplay={tile} /></Suspense>
    </main>
  </PlayerProvider></StrictMode>,
)
