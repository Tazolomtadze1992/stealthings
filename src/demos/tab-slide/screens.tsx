import type { ReactNode } from 'react'
import { landscapes } from '../../shared/photos'
import { AMBER, BLUE, GREEN, ORANGE, PINK, VIOLET } from './data'
import { Icon, Spinner, type IconName } from './icons'

const PROJECTS: [IconName, string | undefined, string, string][] = [['palette', PINK, 'Spring campaign', ''], ['house', BLUE, 'Apartment move', '1d'], ['list', GREEN, 'Training', '1d'], ['sun', AMBER, 'Balcony garden', '2d'], ['bucket', undefined, 'Weeknight recipes', '3d'], ['bucket', undefined, 'Spanish practice', '4d']]
const TASKS: [string, string, 'busy' | 'new'][] = [['Add guest checkout', 'shop/guest-checkout', 'busy'], ['Shrink product photos', 'shop/gallery-photos', 'busy'], ['Snooze for watering reminders', 'Waiting for you · garden/snooze', 'new'], ['Fix the scroll stutter', 'shop/plant-list-scroll', 'busy'], ['Dark mode for the design tokens', 'Waiting for you · design/dark-tokens', 'new'], ['Allow orders without an account', 'Waiting for you · shop/guest-orders', 'new'], ['Saved addresses at checkout', 'shop/saved-addresses · +31 −0', 'new'], ['Cart total is a cent off', 'shop/rounding · +4 −4', 'new']]

const Row = ({ icon, color, text, end }: { icon: IconName; color?: string; text: string; end: ReactNode }) => <li><Icon name={icon} color={color} /><span>{text}</span><small>{end || <Spinner />}</small></li>

/** The four screens. Only the part above the tab bar that the film shows. */
const SCREENS: ReactNode[] = [
  <div className="tab-slide-chat">
    <p className="tab-slide-said">Can you put the whole plan in one place so I can share it?</p>
    <p className="tab-slide-quiet">Pulled the plan together ›</p>
    <div className="tab-slide-doc"><Icon name="card" color={BLUE} /><div>Four days in Lisbon<small>Slides</small></div></div>
    <p>Here it is, one card a day with walking times. I kept Monday light so you’re not racing to the airport.</p>
    <p>Want me to add a rainy-day backup for Sintra?</p>
    <div className="tab-slide-tools">{(['copy', 'share', 'heart', 'bubble', 'again'] as const).map((n) => <Icon key={n} name={n} />)}</div>
    <p className="tab-slide-quiet">Answers can contain mistakes.</p>
  </div>,
  <div className="tab-slide-list">
    <h3>Pinned</h3><ul><Row icon="card" color={VIOLET} text="Checkout redesign" end="" /><Row icon="plane" color={ORANGE} text="Lisbon trip" end="21h" /></ul>
    <h3>All</h3><ul>{PROJECTS.map(([icon, color, text, end]) => <Row key={text} {...{ icon, color, text, end }} />)}</ul>
  </div>,
  <div className="tab-slide-tasks"><h3>Recent tasks</h3><ul>{TASKS.map(([t, s, k]) => <li key={t}><span>{t}<small>{s}</small></span>{k === 'busy' ? <Spinner /> : <i className="tab-slide-new" />}</li>)}</ul></div>,
  <div className="tab-slide-files">
    <figure><div><img src={landscapes[6].thumb} alt="" draggable={false} /><b>Four days<br />in Lisbon</b></div><figcaption>Four days in Lisbon<small>Slides · 23h</small></figcaption></figure>
    <figure><div className="tab-slide-q1"><b>Q1</b><i /><i /><i /></div><figcaption>Q1 roadmap<small>Slides · 1d</small></figcaption></figure>
  </div>,
]
export const Screen = ({ i }: { i: number }) => SCREENS[i]
