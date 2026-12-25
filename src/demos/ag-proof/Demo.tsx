import type { ReactNode } from 'react'
import type { DemoProps } from '../../shell/registry'
import LogoSlides from './LogoSlides'
import SearchList from './SearchList'
import SupportChat from './SupportChat'
import SwipeGallery from './SwipeGallery'
import './ag-proof.css'

/**
 * THREE PROOFS, THREE SMALL SHOWS
 * Three columns, each with one claim and a small show under it that proves the claim instead of repeating it.
 *
 * HOW IT WORKS
 * 1. "Works with many readers": the readers themselves drift by, and you can search them. SearchList.tsx
 * 2. "Covers every use case": customers in two columns that slide past each other. LogoSlides.tsx
 * 3. "Real support": a chat where the answer arrives while you watch. SupportChat.tsx
 * Each show has its own file, its own styles and its own variables, so it can be taken out alone. Copy readers.tsx or
 * logos.tsx with it, and useSeen.ts, which rests a show that is off screen.
 * The three never move in step: one is steady and slow, one snaps every 2.6s, one follows a conversation. Only one of
 * them asks for your eye at a time.
 * On a phone the drifting list becomes a gallery you swipe (SwipeGallery.tsx), because small moving rows can't be tapped.
 *
 * All sizes, colours, times and curves are the ones the live page uses; each file lists its own.
 * Differs from the original: made-up readers, customers and words, drawn readers instead of photos, Inter Tight
 * instead of ABC Diatype. The finished chat shows at once when the piece is switched off.
 */
const Link = ({ children }: { children: ReactNode }) => (
  <a href="#readers" onClick={(e) => e.preventDefault()}>{children}
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><g><path d="M8 8.5H2.5" pathLength="1" /><path d="m6.5 11.5 3-3-3-3" /></g></svg>
  </a>
)
const icons = {
  hardware: <><path className="is-back" d="M15.7 10.7 16.5 8a2 2 0 0 1 2.4-1.4l12 3.2a2 2 0 0 1 1.4 2.4l-4.7 17.9a2 2 0 0 1-2.5 1.4l-.9-.2" /><rect x="7.75" y="10.75" width="16.5" height="22.5" rx="2" /><path className="is-mark" d="M13 16a4.3 4.3 0 0 1 6 0M15.1 18.1a1.3 1.3 0 0 1 1.8 0" /></>,
  layers: <>{[12, 6, 0].map((y) => <path key={y} className={y ? 'is-back is-sheet' : ''} transform={`translate(0 ${y})`} d="M8.2 13 18.4 6.2a3 3 0 0 1 3.2 0L31.8 13a1.2 1.2 0 0 1 0 2l-10.2 6.8a3 3 0 0 1-3.2 0L8.2 15a1.2 1.2 0 0 1 0-2Z" />)}</>,
  chat: <><path className="is-back" d="M25 17.75c5.1 0 9.25 3.5 9.25 7.85 0 2-.9 3.7-2.3 5.1-.3.3-.4.7-.3 1 .1.9.3 1.5.5 2 .1.2 0 .5-.3.5-1 0-2.1-.2-3-.9-.3-.2-.8-.3-1.2-.2-.8.2-1.7.3-2.65.3-5.1 0-9.25-3.5-9.25-7.8 0-4.35 4.15-7.85 9.25-7.85Z" /><path d="M17 5.75c6.2 0 11.25 4.35 11.25 9.75S23.2 25.2 17 25.2c-1.2 0-2.3-.1-3.4-.4-.4-.1-.8 0-1.15.3-1.15.9-2.75 1.1-3.95 1.1-.3 0-.4-.3-.3-.5.3-.6.6-1.5.7-2.9 0-.3-.1-.6-.3-.8a9 9 0 0 1-2.85-6.5c0-5.4 5.05-9.75 11.25-9.75Z" /></>,
}

export default function Demo({ active = true, autoplay = false }: DemoProps) {
  const column = (icon: ReactNode, title: string, words: ReactNode, show: ReactNode) => (
    <li>
      <svg className="ag-proof-icon" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">{icon}</svg>
      <h3>{title}</h3>
      <p className="ag-proof-copy">{words}</p>
      {show}
    </li>
  )
  return (
    <div className="ag-proof">
      <section className="ag-proof-section" aria-label="Why teams choose Tessera">
        <ul className="ag-proof-columns">
          {column(icons.hardware, 'Widespread hardware support', <>Issue credentials that work on more than 50 different readers today. <Link>View all readers</Link></>,
            <><div className="ag-proof-only-wide"><SearchList active={active} autoplay={autoplay} /></div><div className="ag-proof-only-phone"><SwipeGallery /></div></>)}
          {column(icons.layers, 'Comprehensive use-case coverage', <>Everything from employee badges to student housing. <Link>View customer stories</Link></>,
            <div className="ag-proof-bleed"><LogoSlides active={active} autoplay={autoplay} /></div>)}
          {column(icons.chat, 'Expert support built-in', 'No extra charge for rollout support. Just real people, around the clock.',
            <div className="ag-proof-chat-place"><SupportChat active={active} /></div>)}
        </ul>
      </section>
    </div>
  )
}
