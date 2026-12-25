import type { ReactNode } from 'react'
import { Mark, PROVIDERS } from '../ck-providers/marks'
import { MARKS, MarkIcon } from '../ck-rope/marks'
import { B, Caret, Dark, Icon, Line, Logo, Swipe, T } from './bits'
import { Face, MAIL, ME } from './cards'
import { useTyped, type Run } from './steps'

/** The wide parts, 720 by 506: settings with a side list, and two pages of the dashboard. */
type Panel = { run: Run }
type Item = [string, string]
const TEAM_ITEMS: Item[] = [['house', 'General'], ['people', 'Members'], ['card', 'Billing'], ['code', 'API keys']], MY_ITEMS: Item[] = [['user', 'Profile'], ['shield', 'Security'], ['card', 'Billing'], ['code', 'API keys']]

function Shell({ title, sub, items, on, over, children }: { title: string; sub: string; items: Item[]; on: string; over?: string; children: ReactNode }) {
  return (
    <>
      <T at={[20, 18]} k="17 b">{title}</T><T at={[20, 42]} k="11 r q">{sub}</T>
      {items.map(([icon, name], i) => <B key={name} at={[10, 74 + i * 26, 160, 26]} k={`item 10 ${name === on ? 'on' : ''} ${name === over ? 'over' : ''}`}><Icon name={icon} size={14} />{name}</B>)}
      <B at={[180, 0, 540, 506]} k="sheet" />{children}
    </>
  )
}
/** Rows with a name on the left and one or more lines on the right, split by thin lines. */
const Rule = ({ y }: { y: number }) => <Line at={[204, y, 492, 1]} />
const Title = ({ children }: { children: string }) => <T at={[204, 20]} k="14 b">{children}</T>
const Add = ({ y, children }: { y: number; children: string }) => <><Icon name="plus" size={14} at={[384, y + 3]} /><T at={[404, y]} k="11">{children}</T></>

function Bills({ team }: { team?: boolean }) {
  return (
    <>
      <Title>Billing</Title>{['Plan', 'Statements', 'Payments'].map((x, i) => <T key={x} at={[[204, 247, 325][i], 52]} k={`11 ${i ? 'q' : 'under'}`}>{x}</T>)}<Rule y={77} />
      <T at={[204, 92]} k="11">Plan</T><B at={[376, 90, 320, 42]} k="frame" />{team && <B at={[388, 96, 14, 14]} k="flow"><MarkIcon mark={MARKS[0]} size={14} /></B>}<T at={[team ? 405 : 388, 96]} k="10">Copper</T><T at={[388, 112]} k="9 q">Starts again on 7 May</T><T at={[600, 104, 84]} k="10 r end-text">$14.99 <span data-k="q">/ month</span></T>
      <Icon name="swap" size={14} at={[384, 139]} /><T at={[404, 139]} k="10">Change plan</T><Icon name="gear" size={14} at={[628, 139]} /><T at={[646, 139]} k="10">Manage</T><Rule y={172} />
      <T at={[204, 187]} k="11">Ways to pay</T><Icon name="card" size={14} at={[384, 192]} /><T at={[404, 191]} k="11 r">Card ····0182</T><T at={[480, 192, 43, 14]} k="tag 9">Default</T><Add y={217}>Add another way to pay</Add>
    </>
  )
}
export const TeamBills = () => <Shell title="Organization" sub="Manage your organization" items={TEAM_ITEMS} on="Billing"><Bills team /></Shell>
export const MyBills = () => <Shell title="Account" sub="Manage your account info." items={MY_ITEMS} on="Billing"><Bills /></Shell>
export const Team = () => (
  <Shell title="Organization" sub="Manage your organization" items={TEAM_ITEMS} on="General">
    <Title>General details</Title><Rule y={52} /><T at={[204, 67]} k="11">Team profile</T><B at={[384, 69, 40, 40]} k="team round"><Logo size={22} /></B><T at={[436, 82]} k="10">Tessera Samples</T><T at={[616, 83, 72]} k="9 end-text">Edit profile</T><Rule y={125} />
    <T at={[204, 140]} k="11">Own domains</T><Add y={142}>Add a domain</Add><T at={[404, 162, 284]} k="11 r q">People with an address at this domain join by themselves, or ask to be let in.</T><Rule y={206} />
    <T at={[204, 221]} k="11">Leave</T><T at={[384, 221]} k="11 red">Leave the team</T><Rule y={255} /><T at={[204, 270]} k="11">Delete</T><T at={[384, 270]} k="11 red">Delete the team</T>
  </Shell>
)

/** "Account": the arrow visits Security, Billing, API keys and comes back to Profile. */
export function Profile({ run }: Panel) {
  const page = run.pick({ idle: 'Profile', clickSecurity: 'Security', clickBilling: 'Billing', clickKeys: 'API keys', clickProfile: 'Profile' })!
  const over = run.pick({ idle: '', toSecurity: 'Security', toBilling: 'Billing', toKeys: 'API keys', toProfile: 'Profile', reset: '' })
  return (
    <Shell title="Account" sub="Manage your account info." items={MY_ITEMS} on={page} over={over}>
      <div key={page} data-k={run.now === 'idle' ? 'page' : 'page arrive'}>
        {page === 'Billing' && <Bills />}
        {page === 'Profile' && <>
          <Title>Profile details</Title><Rule y={52} /><T at={[204, 67]} k="11">Profile</T><Face at={[384, 69, 40, 40]} k="round" /><T at={[436, 82]} k="10">{ME}</T><T at={[616, 83, 72]} k="9 end-text">Edit profile</T><Rule y={125} />
          <T at={[204, 140]} k="11">Email addresses</T><T at={[384, 142]} k="11">{MAIL}</T><Add y={170}>Add an email address</Add><Rule y={206} /><T at={[204, 221]} k="11">Phone number</T><T at={[384, 223]} k="11">+1 (555) 010-2368</T><Add y={251}>Add a phone number</Add><Rule y={287} />
          <T at={[204, 302]} k="11">Connected accounts</T><B at={[384, 307, 14, 14]} k="flow"><MarkIcon mark={MARKS[4]} size={14} /></B><T at={[404, 304]} k="11">Quarter <span data-k="q"> · {MAIL}</span></T><Add y={332}>Connect an account</Add>
        </>}
        {page === 'Security' && <>
          <Title>Security</Title><Rule y={52} /><T at={[204, 67]} k="11">Password</T><T at={[384, 67]} k="11">••••••••••</T><T at={[596, 70, 92]} k="9 end-text">New password</T><Rule y={102} />
          <T at={[204, 116]} k="11">Second step</T>{[['lock', 'Code from an app'], ['phone', 'Text to +1 (555) 010-2368'], ['key', 'Spare codes']].map(([icon, x], i) => <span key={x}><Icon name={icon} size={14} at={[384, 121 + i * 28]} /><T at={[404, 118 + i * 28]} k="11">{x}</T></span>)}<T at={[508, 121, 43, 14]} k="tag 9">First</T><Add y={202}>Add a text message</Add><Rule y={239} />
          <T at={[204, 253]} k="11">Where you are signed in</T>{[['phone', 'Phone', 'Harbor 17.1'], ['laptop', 'Laptop', 'Slate 119.0']].map(([icon, x, app], i) => <span key={x}><Icon name={icon} size={24} at={[384, 256 + i * 79]} /><T at={[424, 255 + i * 79]} k="11">{x}</T><T at={[424, 274 + i * 79, 200]} k="11 r q">{app}<br />203.0.113.24 (Lisbon, PT)<br />Today, 4:51 pm</T></span>)}<T at={[466, 258, 60, 14]} k="tag 9">This device</T><Rule y={424} />
          <T at={[204, 439]} k="11">Close the account</T><T at={[384, 439]} k="11 red">Delete account</T>
        </>}
        {page === 'API keys' && <>
          <Title>API keys</Title><Rule y={52} /><B at={[204, 67, 174, 26]} k="field 11 r"><em>Search keys</em></B><Dark at={[612, 67, 84, 26]} k="11">Add new key</Dark><B at={[204, 108, 492, 148]} k="frame" />
          {[['Name', 'Last used', 'Ends'], ['Build server', '2 hours ago', 'Never'], ['Weekly report', 'Yesterday', 'in 30 days'], ['Old laptop', 'in March', 'in 6 days']].map((row, i) => <span key={row[0]}>{row.map((x, c) => <T key={x} at={[[220, 420, 570][c], 115 + i * 38]} k={i ? `11 ${c ? 'r q' : ''}` : '9 q'}>{x}</T>)}{i > 0 && <><Icon name="dots" size={14} at={[668, 118 + i * 38]} /><Line at={[204, 106 + i * 38, 492, 1]} /></>}</span>)}
        </>}
      </div>
    </Shell>
  )
}

/** Step 1 of 3 of the company sign-in: the arrow looks at two providers and takes the third. */
export function Sso({ run }: Panel) {
  const over = run.pick({ idle: '', toMeridian: 'Meridian Entry ID', toNorden: 'Norden Workforce', toHalden: '' }), chosen = run.during('clickHalden', 'swiped'), hot = run.during('toHalden', 'clickHalden')
  const names = [PROVIDERS[0], PROVIDERS[2], PROVIDERS[3], PROVIDERS[1]]
  return (
    <Shell title="Organization" sub="Manage your organization" items={[TEAM_ITEMS[0], TEAM_ITEMS[1], ['lock', 'Access']]} on="Access">
      <Icon name="left" size={14} at={[200, 14]} /><T at={[218, 14]} k="11 r q">Policy</T><Icon name="close" size={14} at={[682, 14]} /><Line at={[180, 43, 540, 1]} />
      <T at={[204, 58]} k="14 b">Choose where your people sign in</T><T at={[204, 78]} k="11 r q">The details of the connection come in the next step</T><Line at={[180, 107, 540, 1]} /><T at={[204, 121]} k="11">SAML</T>
      {names.map((p, i) => <B key={p.label} at={[204 + (i % 2) * 250, 143 + (i >> 1) * 90, 242, 82]} k={`tile 11 r ${p.label === over || (i === 2 && hot) ? 'over' : ''} ${i === 2 && chosen ? 'chosen' : ''}`}><Mark shapes={p.shapes} size={26} />{p.label}</B>)}
      <T at={[204, 327]} k="11">OpenID Connect (OIDC)</T><B at={[204, 349, 242, 82]} k="tile 11 r"><MarkIcon mark={MARKS[9]} size={24} />OIDC Provider</B>
      <B at={[180, 458, 540, 48]} k="foot" /><T at={[204, 475]} k="11 r q">Step <b data-k="m">1 of 3</b></T>{[0, 1, 2].map((i) => <B key={i} at={[273 + i * 28, 481, 24, 3]} k={i ? 'dash' : 'dash on'} />)}
      <Dark at={[616, 470, 80, 26]} k={`11 ${chosen ? '' : 'pale'} ${run.during('toNext', 'swipe') ? 'lit' : ''}`}>Continue<Icon name="right" size={14} /></Dark><Swipe on={run.during('swipe', 'reset')} />
    </Shell>
  )
}

/** Head of a dashboard table: search field, sorting and the violet button. */
const Table = ({ y, h, heads, xs }: { y: number; h: number; heads: string[]; xs: number[] }) => <><B at={[20, y, 680, h]} k="table"><B at={[3, 30, 674, h - 33]} k="sheet" /></B>{heads.map((x, i) => <T key={x} at={[xs[i], y + 9]} k="10 q">{x}</T>)}</>
const Violet = ({ at, over, children }: { at: number[]; over?: boolean; children: string }) => <B at={at} k={`violet 12 ${over ? 'lit' : ''}`}><Icon name="plus" size={14} />{children}</B>
const PLACES = [['Norden · Clinic A', 'Norden', 'Clinic A', 'Active', 'green', '1 hr 20 min ago'], ['Norden · Clinic B', 'Norden', 'Clinic B', 'Error', 'red', '1 hr 20 min ago'], ['Norden · Clinic C', 'Norden', 'Clinic C', 'Not ready yet', 'orange', '·'], ['Harbor Works', 'Cirrus', 'Harbor Works', 'Switched off', 'grey', '4 days ago']]
export function Sync({ run }: Panel) {
  return (
    <>
      <B at={[0, 0, 720, 506]} k="sheet" /><T at={[20, 20]} k="20">Synced directories (SCIM)</T><Line at={[20, 61, 680, 1]} />
      <B at={[21, 82, 202, 27]} k="field 12 r"><Icon name="find" size={14} /><em>Search...</em></B><B at={[230, 82, 128, 27]} k="button 12">Sort by: Newest<Icon name="down" size={14} /></B><Violet at={[588, 82, 112, 27]}>Add directory</Violet>
      <Table y={122} h={294} heads={['Name', 'Organization', 'Status', 'Last sync']} xs={[37, 257, 398, 527]} />
      {PLACES.map(([a, b, c, state, tone, when], i) => <span key={a}>{i > 0 && <Line at={[24, 152 + i * 65, 673, 1]} />}<B at={[37, 171 + i * 65, 27, 27]} k="button">{i < 3 ? <Mark shapes={PROVIDERS[0].shapes} size={15} /> : <Icon name="cloud" />}</B><T at={[74, 167 + i * 65]} k="12">{a}</T><T at={[74, 185 + i * 65]} k="12 r d">{b}</T><T at={[257, 176 + i * 65]} k="12 r d">{c}</T><T at={[398, 178 + i * 65]} k={`state 9 ${tone}`}>{state}</T><T at={[527, 176 + i * 65]} k="12 r d">{when}</T><Icon name="dots" size={14} at={[669, 178 + i * 65]} /></span>)}
      <Swipe on={run.during('swipe', 'reset')} />
    </>
  )
}

/** Inviting somebody: the panel opens, an address is typed and becomes a chip, a role is chosen, the person is in the list. */
const GUEST = 'theo.brandt@example.com'
export function Invite({ run }: Panel) {
  const open = run.during('panel', 'sent'), typed = useTyped(GUEST, run.during('typing', 'sent'), 45), chip = run.during('chip', 'sent'), roles = run.during('roles', 'toSend'), sent = run.during('sent', 'reset'), role = run.pick({ idle: 'Guest', clickMember: 'Member', reset: 'Guest' })!
  const top = open ? 330 : 157
  return (
    <Shell title="Organization" sub="Manage your organization" items={[TEAM_ITEMS[0], TEAM_ITEMS[1], TEAM_ITEMS[2], ['shield', 'Security'], TEAM_ITEMS[3]]} on="Members">
      <T at={[40, 466]} k="9 q">Secured by</T><B at={[92, 469, 60, 14]} k="flow by"><Logo size={15} /></B><T at={[110, 465]} k="11">tessera</T>
      <Icon name="close" size={14} at={[692, 14]} /><T at={[204, 24]} k="14 b">Members</T><T at={[204, 54]} k="11 q">Members <span data-k="tag 9 flow">1</span></T><T at={[284, 54]} k="11 under">Invitations <span data-k="tag 9 flow">{sent ? 1 : 0}</span></T><Rule y={79} />
      <B at={[204, 104, 174, 26]} k="field 11 r"><Icon name="find" size={12} /><em>Search people...</em></B><Dark at={[652, 104, 44, 26]} k={`11 ${run.during('toInvite', 'panel') ? 'lit' : ''}`}>Invite</Dark>
      <div data-k={`fold ${open ? '' : 'gone'}`}>
        <B at={[204, 144, 492, 172]} k="frame" /><T at={[216, 154]} k="11">Invite new people</T><T at={[216, 170]} k="10 r q">Type or paste one or more email addresses, with a space or a comma in between.</T>
        <B at={[216, 192, 468, 70]} k={`field area 11 r ${run.during('clickInput', 'clickRole') ? 'focus' : ''}`}>{chip ? <span data-k="tag 10 flow">{GUEST}</span> : <span>{typed}{run.during('clickInput', 'chip') && <Caret />}</span>}</B>
        <B at={[216, 276, 124, 26]} k="button 10"><span data-k="q">Role:</span>{role}<Icon name="down" size={14} /></B><T at={[552, 281]} k="10">Skip</T><Dark at={[586, 276, 98, 26]} k={`10 ${chip ? '' : 'pale'} ${run.during('toSend', 'sent') ? 'lit' : ''}`}>Send invitations</Dark>
      </div>
      <div data-k="slide" style={{ transform: `translateY(${top - 157}px)` }}>
        <B at={[204, 157, 492, sent ? 74 : 67]} k="frame" />{['Person', 'Joined', 'Role', 'Actions'].map((x, i) => <T key={x} at={[[216, 470, 565, 640][i], 163]} k="9 q">{x}</T>)}<Line at={[204, 185, 492, 1]} />
        {sent ? <span data-k="arrive"><B at={[216, 196, 24, 24]} k="plus"><Icon name="user" size={14} /></B><T at={[248, 198]} k="11">{GUEST}</T><T at={[470, 198]} k="11 r q">Today</T><T at={[565, 198]} k="11 r">{role}</T><Icon name="dots" size={14} at={[652, 201]} /></span> : <T at={[204, 196, 492]} k="11 c">No invitations yet</T>}
      </div>
      {roles && <B at={[216, 304, 124, 60]} k="sheet raised pop"><T at={[12, 8]} k="10">Guest</T><B at={[4, 30, 116, 24]} k="item on" /><T at={[12, 35]} k="10">Member</T></B>}
    </Shell>
  )
}

/** A new role: from the list into a form that fills itself, one right is ticked, saved, and it stands in the list. */
export function Roles({ run }: Panel) {
  const form = run.during('form', 'back'), name = useTyped('Guest', run.during('typeName', 'back'), 80), key = useTyped('guest', run.during('typeKey', 'back'), 80), text = useTyped('Role with little access.', run.during('typeText', 'back'), 80)
  const rows = [['Member', 'org:member', '2 rights', 'May see the team and read what others share.'], ['Admin', 'org:admin', '9 rights', 'May change everything in this organization.'], ...(run.during('back', 'idle') || run.now === 'done' || run.now === 'back' ? [['Guest', 'org:guest', '1 right', 'Role with little access.']] : [])]
  const toast = run.pick({ idle: '', toast: 'Not saved yet', saving: 'Saving…', created: 'Role created', back: '' })
  const box = (at: number[], on: boolean, value: string) => <B at={at} k={`field area 12 r ${on ? 'focus violet-edge' : ''}`}><span>{value}{on && <Caret />}</span></B>
  return (
    <>
      <B at={[0, 0, 720, 506]} k="sheet" /><T at={[20, 20]} k="20">Roles and rights</T><T at={[20, 57]} k="12 r d">Role sets</T><T at={[91, 57]} k="12 r under">All roles</T><Line at={[20, 84, 680, 1]} />
      <B at={[21, 105, 202, 27]} k="field 12 r"><Icon name="find" size={14} /><em>Search...</em></B><T at={[540, 110]} k="12 d">{rows.length} of 10 used</T><Violet at={[616, 105, 84, 27]} over={run.during('toCreate', 'form')}>New role</Violet>
      <Table y={145} h={33 + rows.length * 65} heads={['Role', 'Key', 'Rights']} xs={[37, 333, 468]} />
      {rows.map(([a, b, c, d], i) => <span key={a} data-k={i > 1 ? 'arrive' : ''}>{i > 0 && <Line at={[24, 175 + i * 65, 673, 1]} />}<T at={[37, 190 + i * 65]} k="12">{a}</T><T at={[37, 208 + i * 65, 270]} k="12 r d">{d}</T><T at={[333, 199 + i * 65]} k="12 r d">{b}</T><T at={[468, 199 + i * 65]} k="12 r d">{c}</T><Icon name="dots" size={14} at={[669, 201 + i * 65]} /></span>)}
      <div data-k={`film ${form ? '' : 'gone'}`}><div data-k="roll" style={{ transform: `translateY(${run.during('scroll', 'back') ? -324 : 0}px)` }}>
        <Icon name="go" size={14} at={[20, 19]} k="flip" /><T at={[38, 17]} k="11 r">Roles</T><T at={[20, 42]} k="20">{name || 'New role'}</T>
        <B at={[20, 90, 680, 254]} k="table"><B at={[3, 40, 674, 211]} k="sheet" /></B><T at={[36, 102]} k="12">Basic information</T>
        <T at={[38, 146]} k="12">Name</T>{box([38, 170, 312, 28], run.during('typeName', 'typeKey'), name)}<T at={[370, 146]} k="12">Key</T>{box([370, 170, 312, 28], run.during('typeKey', 'typeText'), key)}
        <T at={[38, 226]} k="12">Description</T><T at={[634, 228, 48, 14]} k="tag 9">Optional</T>{box([38, 254, 644, 74], run.during('typeText', 'scroll'), text)}
        <T at={[20, 372]} k="12 under">Own rights</T><T at={[104, 372]} k="12 r d">System rights</T><Line at={[20, 396, 680, 1]} />
        <B at={[20, 416, 680, 380]} k="table"><B at={[3, 46, 674, 331]} k="sheet" /></B><T at={[36, 430]} k="12">Rights by feature</T><T at={[600, 430, 84]} k="12 link end-text">+ New feature</T>
        {['Pages', 'Pictures', 'Comments', 'Reports'].map((x, i) => <span key={x}><T at={[38, 476 + i * 78]} k="11">{x}</T>{['See', 'Change'].map((v, c) => <span key={v}><B at={[c ? 520 : 414, 480 + i * 78, 14, 14]} k={`check ${i || c || !run.during('clickView', 'back') ? 'empty' : ''}`}><Icon name="tick" size={12} /></B><T at={[c ? 542 : 436, 479 + i * 78]} k="11 r">{v}</T></span>)}<T at={[38, 496 + i * 78]} k="11 r q">Who may see and who may change {x.toLowerCase()}.</T></span>)}
      </div></div>
      {toast && <B at={[200, 444, 330, 42]} k="toast 12"><span>{toast}</span>{toast === 'Not saved yet' && <><span data-k="q">Undo</span><B at={[256, 8, 64, 26]} k={`violet 11 ${run.during('toSave', 'saving') ? 'lit' : ''}`}>Save</B></>}{toast === 'Role created' && <Icon name="tick" />}</B>}
    </>
  )
}

/** The phone versions of the wide parts: no side list, one block under the other. They stand still, like on the site. */
const HOME: Record<string, { bar: string; title: string; rows: [string, ...string[]][] }> = {
  profile: { bar: 'Account', title: 'Profile details', rows: [['Profile', ME, 'Edit profile'], ['Email addresses', MAIL, '+ Add an email address'], ['Phone number', '+1 (555) 010-2368', '+ Add a phone number'], ['Connected accounts', `Quarter · ${MAIL}`, '+ Connect an account'], ['Close the account', 'Delete account']] },
  org: { bar: 'Organization', title: 'General details', rows: [['Team profile', 'Tessera Samples', 'Edit profile'], ['Own domains', '+ Add a domain']] },
  invite: { bar: 'Organization', title: 'Members', rows: [['Invite new people', 'One or more email addresses', 'Role: Guest'], ['Members', `${ME} · Admin`, 'Theo Brandt · Member'], ['Invitations', 'No invitations yet']] },
  sso: { bar: 'Organization', title: 'Choose where your people sign in', rows: [['SAML', 'Norden Workforce', 'Meridian Entry ID', 'Halden Workspace', 'Custom SAML Provider'], ['OpenID Connect (OIDC)', 'OIDC Provider'], ['Step 1 of 3', 'Continue']] },
  roles: { bar: 'Dashboard', title: 'Roles and rights', rows: [['Member', 'org:member', '2 rights'], ['Admin', 'org:admin', '9 rights'], ['Guest', 'org:guest', '1 right']] },
  sync: { bar: 'Dashboard', title: 'Synced directories (SCIM)', rows: PLACES.map(([a, b, , state, , when]) => [a, `${b} · ${state}`, when]) },
}
export function Phone({ id }: { id: string }) {
  const { bar, title, rows } = HOME[id]
  return <><T at={[52, 14]} k="17 b">{bar}</T><Icon name="lines" at={[18, 18]} /><Icon name="close" at={[318, 18]} /><B at={[0, 52, 352]} k="sheet" style={{ bottom: 0 }} /><div data-k="list"><b data-k="14">{title}</b>{rows.map(([a, ...lines]) => <section key={a}><span data-k="11">{a}</span>{lines.map((x, i) => <span key={x + i} data-k={/^Delete/.test(x) ? '11 red' : '12 r d'}>{x}</span>)}</section>)}</div></>
}
