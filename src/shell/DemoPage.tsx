import { Suspense, useEffect, useState } from 'react'
import { demoComponent, demos, demoSource } from './registry'
import { playlist, toggleFavourite } from './favourites'
import { Heart } from './Heart'

const FROM = { code: 'From his shipped code', walkthrough: 'From his own walkthrough', video: 'From his video', page: 'Measured on the live ElevenLabs page' }
const btn = 'grid size-9 cursor-pointer place-items-center rounded-full outline-none transition-colors duration-200 hover:bg-white focus-visible:ring-2 focus-visible:ring-black/30'

export function DemoPage({ slug }: { slug: string }) {
  const [list] = useState(() => playlist(slug)) // taken once, so un-hearting here does not lose your place
  const index = list.findIndex((d) => d.slug === slug)
  const demo = demos.find((d) => d.slug === slug)!
  const at = (d: number) => list[(index + d + list.length) % list.length].slug
  const [code, setCode] = useState(false)
  const [files, setFiles] = useState<{ name: string; text: string }[]>([])
  const [file, setFile] = useState(0)
  const [copied, setCopied] = useState(false)
  const Demo = demoComponent(demo.slug)

  useEffect(() => { document.title = `${demo.title} · Learning from Lorenzo`; window.scrollTo(0, 0) }, [demo.title])
  useEffect(() => { if (code && !files.length) demoSource(demo.slug).then(setFiles) }, [code, files.length, demo.slug])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A demo that uses a key itself calls preventDefault.
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement
      if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.getAttribute?.('role') === 'slider') return
      // Arrow keys belong to the demo while keyboard focus is inside it.
      if (e.key.startsWith('Arrow') && t.closest?.('main') && t.matches(':focus-visible')) return
      if (e.key === 'Escape') { if (code) setCode(false); else location.hash = '' }
      else if (e.key === 'ArrowLeft') location.hash = list[(index - 1 + list.length) % list.length].slug
      else if (e.key === 'ArrowRight') location.hash = list[(index + 1) % list.length].slug
      else if (e.key.toLowerCase() === 'c') setCode((v) => !v)
      else if (e.key.toLowerCase() === 'f' && !e.repeat) toggleFavourite(slug)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [code, index, list, slug])

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-start justify-between gap-x-10 gap-y-2 px-5 pt-5">
        <div className="max-w-[46ch]">
          <h1 className="text-[15px] leading-6 font-medium">{demo.title}</h1>
          <p className="text-[15px] leading-6 text-pretty text-black/60">{demo.blurb}</p>
        </div>
        <div className="text-[15px] leading-6 text-black/60 sm:text-right">
          {demo.from && <p>{demo.author ? `Original by ${demo.author}` : FROM[demo.from]}{demo.differs ? `. ${demo.differs}` : ''}</p>}
          <p className="flex gap-4 sm:justify-end">
            {demo.post && <a className="text-black underline decoration-black/25 underline-offset-3 hover:decoration-black" href={demo.post} target="_blank" rel="noreferrer">{demo.author ? 'Original post' : 'His post'}</a>}
            {demo.live && <a className="text-black underline decoration-black/25 underline-offset-3 hover:decoration-black" href={demo.live} target="_blank" rel="noreferrer">Live original</a>}
          </p>
        </div>
      </header>

      <main className="relative grid flex-1 place-items-center pt-6 pb-24" hidden={code}>
        <Suspense><Demo active={!code} /></Suspense>
      </main>

      {code && (
        <section aria-label="Source" className="mx-auto w-full max-w-[940px] flex-1 px-3 pt-6 pb-24">
          <div className="overflow-hidden rounded-2xl bg-[#141414] text-[#e9e6e3]">
            <div className="flex items-center gap-1 overflow-x-auto p-2">
              {files.map((f, i) => (
                <button key={f.name} type="button" onClick={() => setFile(i)} aria-pressed={i === file}
                  className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-[13px] leading-5 ${i === file ? 'bg-white/14 text-white' : 'text-white/60 hover:text-white'}`}>{f.name}</button>
              ))}
              <button type="button" className="ml-auto shrink-0 cursor-pointer rounded-full bg-white/14 px-3 py-1 text-[13px] leading-5"
                onClick={async () => { await navigator.clipboard.writeText(files[file]?.text ?? ''); setCopied(true); setTimeout(() => setCopied(false), 1400) }}>{copied ? 'Copied' : 'Copy'}</button>
            </div>
            <pre className="max-h-[calc(100dvh-240px)] overflow-auto px-5 pt-2 pb-6 font-mono text-[13px] leading-[1.65]">{files[file]?.text}</pre>
          </div>
        </section>
      )}

      <nav aria-label="Gallery" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-full bg-[#efedeb]/85 p-1 text-sm backdrop-blur-md">
          <a href="#" className={btn} aria-label="All demos (Esc)" title="All demos (Esc)"><Icon d="M3 3h4v4H3zM9 3h4v4H9zM3 9h4v4H3zM9 9h4v4H9z" /></a>
          <a href={`#${at(-1)}`} className={btn} aria-label="Previous demo (←)" title="Previous (←)"><Icon d="M10 3.5 5.5 8l4.5 4.5" /></a>
          <span className="min-w-14 text-center tabular-nums">{index + 1} / {list.length}</span>
          <a href={`#${at(1)}`} className={btn} aria-label="Next demo (→)" title="Next (→)"><Icon d="M6 3.5 10.5 8 6 12.5" /></a>
          <Heart slug={slug} title={demo.title} hint=" (F)" className={`${btn} active:scale-90`} />
          <button type="button" className={`${btn} aria-pressed:bg-black aria-pressed:text-white`} aria-pressed={code} aria-label="Source code (C)" title="Source code (C)" onClick={() => setCode((v) => !v)}><Icon d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" /></button>
        </div>
      </nav>
    </div>
  )
}

function Icon({ d }: { d: string }) {
  return <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
}
