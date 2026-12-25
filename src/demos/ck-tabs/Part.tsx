import type { ReactNode } from 'react'
import { Accounts, Consent, NewTeam, Plans, Sign, Switcher, UserMenu, Waitlist } from './cards'
import { Arrow } from './bits'
import { Invite, MyBills, Phone, Profile, Roles, Sso, Sync, Team, TeamBills } from './panels'
import { FILMS, STILL, useRun, type Run } from './steps'

const DRAW: Record<string, (run: Run) => ReactNode> = {
  signup: (run) => <Sign run={run} up />, signin: (run) => <Sign run={run} />, waitlist: () => <Waitlist />, plans: () => <Plans />, neworg: () => <NewTeam />, accounts: () => <Accounts />,
  switcher: (run) => <Switcher run={run} />, user: (run) => <UserMenu run={run} />, menu: (run) => <UserMenu run={run} bare />, consent: (run) => <Consent run={run} />,
  profile: (run) => <Profile run={run} />, profileBilling: () => <MyBills />, org: () => <Team />, orgBilling: () => <TeamBills />, invite: (run) => <Invite run={run} />, roles: (run) => <Roles run={run} />, sso: (run) => <Sso run={run} />, sync: (run) => <Sync run={run} />,
}
/** Parts that are not one closed card. They bring their own shadow and glow. */
const OPEN = ['switcher', 'user', 'menu', 'consent']
const inside = (id: string, run: Run, phone: boolean) => (phone && id in PHONES ? <Phone id={id} /> : DRAW[id](run))
const PHONES = { profile: 1, org: 1, invite: 1, sso: 1, roles: 1, sync: 1 }

/** One part in the background: pale and still. */
export const Still = ({ id, phone }: { id: string; phone: boolean }) => <div data-k={OPEN.includes(id) ? 'whole' : 'whole part'}>{inside(id, STILL, phone)}</div>

/** The part in the middle: it plays its film, with the arrow on top. On a phone it stands still, like on the site. */
export function Live({ id, phone, active }: { id: string; phone: boolean; active: boolean }) {
  const { film, arrow, clicks } = FILMS[id], run = useRun(film, active && !phone), [x, y] = run.pick(arrow)!
  const [shut, open] = id === 'user' ? ['clickClose', 'clickOpen'] : id === 'consent' ? ['acting', 'reset'] : ['clickOwn', 'clickButton']
  const dark = id === 'user' || id === 'consent' ? run.during(shut, open) : id === 'switcher' && (run.during(shut, open) || run.during('clickTeam', 'clickButtonB'))
  return (
    <div data-k={OPEN.includes(id) ? 'whole' : 'whole part'}>
      <div data-k={`glow ${dark ? 'gone' : ''}`} style={{ top: id === 'user' ? 40 : id === 'switcher' ? 36 : 0 }} />
      {inside(id, run, phone)}
      {!phone && <div data-k={`arrow ${id === 'consent' && run.during('granted', 'reset') ? 'gone' : ''} ${id === 'sync' ? 'calm' : ''}`} style={{ transform: `translate(${x}px, ${y}px)` }}><i key={clicks.includes(run.now) ? run.now : 'rest'} data-k={clicks.includes(run.now) ? 'press' : ''}><Arrow /></i></div>}
    </div>
  )
}
