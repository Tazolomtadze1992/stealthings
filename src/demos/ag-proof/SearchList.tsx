import { useRef, useState } from 'react'
import { useAutoplay } from '../../shell/useAutoplay'
import { READERS, ReaderArt, nameOf, type Reader } from './readers'
import { useSeen } from './useSeen'
import './search-list.css'

/**
 * A list that drifts up until you search it.
 * The drift is slow enough to read: 2.4s for each row, however many there are. The list is there twice, so it can
 * jump back by one whole list without anybody seeing. A mask fades rows in, full in the middle, and out again.
 * Searching puts the drifting list on pause behind the scenes and shows only the matches. Empty the field and it
 * goes on from exactly where it was.
 * The field opens from 176px to the full width in 0.46s. Each new match rises 4px in 0.24s, 16ms after the one above.
 */
const ROW = 2.4 // seconds one row takes to pass

export default function SearchList({ active, autoplay }: { active: boolean; autoplay: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const seen = useSeen(root)
  const [text, setText] = useState('')
  const [near, setNear] = useState<Reader | null>(null) // the match under the pointer
  const [shown, setShown] = useState<Reader>(READERS[0]) // what the picture card shows, also while it fades out
  const q = text.trim().toLowerCase()
  const found = q ? READERS.filter((r) => `${nameOf(r)} ${r.tag}`.toLowerCase().includes(q)) : []
  const point = (r: Reader | null) => { setNear(r); if (r) setShown(r) }
  const type = (value: string) => { setText(value); setNear(null) }

  const [acting, setActing] = useState(false)
  useAutoplay(autoplay, async ({ wait }) => {
    type(''); setActing(false)
    await wait(900); setActing(true); await wait(500)
    for (let i = 1; i <= 6; i++) { type('keypad'.slice(0, i)); await wait(110) }
    await wait(500); point(READERS.find((r) => r.model.includes('Keypad'))!); await wait(1500)
    type(''); setActing(false); await wait(2600)
  })

  const row = (r: Reader, i: number, extra = '') => (
    <li key={`${nameOf(r)}${extra}`} className={`ag-proof-row ${near === r ? 'is-near' : ''}`} style={{ '--i': Math.min(i, 10) } as React.CSSProperties}
      onPointerEnter={q ? (e) => e.pointerType !== 'touch' && point(r) : undefined}>
      <span className="ag-proof-row-name">{nameOf(r)}</span><span className="ag-proof-row-tag">{r.tag}</span>
    </li>
  )

  return (
    <div ref={root} className={`ag-proof-search ${q ? 'is-searching' : ''} ${acting && autoplay ? 'is-open' : ''} ${active && seen ? '' : 'is-paused'}`}>
      <label className="ag-proof-field">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.25" stroke="currentColor" strokeWidth="1.5" /><path d="m15.5 15.5 3.75 3.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        <input type="text" value={text} onChange={(e) => type(e.target.value)} placeholder="Search readers..." aria-label="Search readers" autoComplete="off" spellCheck={false} />
      </label>
      <div className="ag-proof-window" aria-hidden={!!q}>
        <ul className="ag-proof-drift" aria-label="Supported readers" style={{ animationDuration: `${READERS.length * ROW}s` }}>{READERS.map((r, i) => row(r, i))}</ul>
        <ul className="ag-proof-drift" aria-hidden="true" style={{ animationDuration: `${READERS.length * ROW}s` }}>{READERS.map((r, i) => row(r, i, '+'))}</ul>
      </div>
      {q && <div className="ag-proof-window ag-proof-results" onPointerLeave={() => setNear(null)} tabIndex={found.length > 10 ? 0 : -1} role="group" aria-label="Matches"><ul>{found.map((r, i) => row(r, i))}</ul></div>}
      <div className={`ag-proof-photo ${near ? 'is-on' : ''}`} aria-hidden="true"><div key={shown.art}><ReaderArt n={shown.art} /></div></div>
      <p className="ag-proof-hush" role="status">{q ? `${found.length} readers found` : ''}</p>
    </div>
  )
}
