import type { ReactNode } from 'react'
import { figures, people } from '../../shared/photos'
import { ART } from './art'

export const G = ({ d, full }: { d: string; full?: boolean }) => <svg viewBox="0 0 20 20" data-full={full || undefined} aria-hidden="true"><path d={d} /></svg>
const Check = () => <svg className="action-fan-check" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" /><path d="m5 8.200 2.200 2.100L11 6" /></svg>
const Thumbs = ({ list }: { list: { thumb: string; alt: string }[] }) => <span className="action-fan-thumbs">{list.map((p) => <img key={p.thumb} src={p.thumb} alt={p.alt} draggable={false} />)}</span>

const Entry = ({ icon, tint, ink, title, meta, time, children }: { icon: string; tint: string; ink: string; title: string; meta: string; time: string; children?: ReactNode }) => (
  <li><i style={{ background: tint, color: ink }}><G d={icon} full /></i>
    <article><h4>{title}</h4><p>{meta}<span>{time} <Check /></span></p>{children && <div>{children}</div>}</article></li>
)
const Day = ({ name, count, children }: { name: string; count: number; children: ReactNode }) => <><h3>{name}<span>{count} records</span></h3><ul>{children}</ul></>

const WAVE = [2, 4, 3, 9, 16, 24, 14, 5, 3, 8, 13, 6, 3, 4, 3, 10, 22, 12, 3, 2]
/** The screen behind the button: a made-up diary. */
export const Timeline = () => (
  <div className="action-fan-page">
    <div className="action-fan-top">{[24, 25, 26, 27, 28, 29].map((d) => <span key={d} data-on={d === 29 || undefined}>{d}</span>)}</div>
    <div className="action-fan-sheet">
      <Day name="Today · Oct 16, 2026" count={2}>
        <Entry icon={ART.run} tint="#e4f7dc" ink="#2c6a2b" title="Dance class" meta="Activities · Mo" time="4:10 PM"><Thumbs list={[figures[4], figures[5], figures[11], figures[10]]} /></Entry>
        <Entry icon={ART.bag} tint="#fdebe4" ink="#7c3320" title="Bag packed for school" meta="Education · Mo, Lu" time="7:40 AM" />
      </Day>
      <Day name="Yesterday · Oct 15, 2026" count={3}>
        <Entry icon={ART.two} tint="#e0f0fd" ink="#1b4a86" title="Evening by the lake" meta="Outdoors · Mo, Lu" time="7:00 PM">
          <span className="action-fan-voice"><G d="M6.500 4v12l9-6z" full /><span>{WAVE.map((h, i) => <i key={i} style={{ height: h }} />)}</span>0:42</span>
          <Thumbs list={[people[0], people[3]]} />
        </Entry>
        <Entry icon={ART.mail} tint="#e2f5ee" ink="#3d8a70" title="Messages about school fees" meta="Finance · Lu" time="5:20 PM" />
      </Day>
    </div>
    <span className="action-fan-filter"><i /> Filter</span>
    <nav aria-hidden="true">
      {[['Timeline', 'M4.500 4h11A1.500 1.500 0 0 1 17 5.500v9a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 3 14.500v-9A1.500 1.500 0 0 1 4.500 4ZM3 7.500h14M7 2.500V5M13 2.500V5'], ['Reports', 'M5 2.800h6.500L15 6.300v10.900H5ZM7.500 9.500h5M7.500 12h5'], ['Search', 'M9 14.500a5.500 5.500 0 1 0 0-11 5.500 5.500 0 0 0 0 11ZM13 13l4 4']].map(([n, d], i) => <span key={n} data-on={!i || undefined}><G d={d} />{n}</span>)}
    </nav>
  </div>
)
