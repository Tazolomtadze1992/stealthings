import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { colour, people } from '../../shared/photos'
import { Cursor, Face, Icon, Side, useStory } from './parts'

/* Three screens that each play one little story and then rest. All names, companies and logos are made up. */

// ---- users: a hand picks a person, their page opens ----
const USERS = [['Nina Harlow', 'ninaharlow', 'April 27, 2026', 'May 1, 2026'], ['Theo Marsh', 'theomarsh', 'May 7, 2026', 'May 1, 2026'], ['Ola Brandt', 'olabrandt', 'May 6, 2026', 'May 2, 2026'], ['Robin Castell', 'robincastell', 'May 3, 2026', 'May 2, 2026'], ['Jo Lindqvist', 'jolindqvist', 'May 6, 2026', 'May 2, 2026']]
const FACES = [people[0], people[3], colour[5]]
const PICK = [['idle', 1000], ['move', 600], ['press', 600], ['page', 0]] as const
const heat = (i: number) => { const x = Math.sin(12.9898 * i + 78.233) * 43758.5453; return Math.floor((x - Math.floor(x)) * 6) }

export function Users({ active }: { active: boolean }) {
  const { since, name, still } = useStory(PICK, active)
  return (
    <div className="ck-dash-users">
      <AnimatePresence initial={false}>
        {!since('page') ? (
          <motion.div key="list" className="ck-dash-layer" exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <h3>Users</h3>
            <div className="ck-dash-tabs"><b>All</b><span>Invitations</span><span>Waitlist</span></div>
            <div className="ck-dash-tools"><span className="ck-dash-field"><Icon name="search" />Search...</span><span className="ck-dash-btn"><Icon name="gear" />Columns<Icon name="down" /></span><span className="ck-dash-btn"><Icon name="filter" /></span><span className="ck-dash-btn is-key"><Icon name="plus" />Create user</span></div>
            <div className="ck-dash-table">
              <div className="ck-dash-head"><span>User</span><span>Username</span><span>Last signed in</span><span>Joined</span></div>
              {USERS.map(([who, user, last, joined], i) => (
                <div key={user} className="ck-dash-row" data-over={i === 3 && since('move')}><span className="ck-dash-who"><Face size={32} src={FACES[i]?.thumb} /><b>{who}</b>{user}@example.com</span><span>{user}</span><span>{last}</span><span>{joined}</span><Icon name="dots" /></div>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div key="page" className="ck-dash-layer ck-dash-person" initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            <small className="ck-dash-back"><Icon name="back" />Users</small>
            <div className="ck-dash-name"><Face size={48} /><h3>Robin Castell</h3><small>Last active: Yesterday at 10:24 AM</small><span className="ck-dash-btn">Show JSON</span><span className="ck-dash-btn is-key">Actions<Icon name="down" /></span></div>
            <div className="ck-dash-tabs"><b>Profile</b><span>Organizations</span><span>Settings</span></div>
            <div className="ck-dash-cols">
              <div>
                <div className="ck-dash-box"><h4>User activity</h4><div className="ck-dash-heat">
                  <span className="ck-dash-days">{[...'MTWTFSS'].map((d, i) => <i key={i}>{d}</i>)}</span>
                  <svg viewBox="0 0 700 108" width="700" height="108">{Array.from({ length: 364 }, (_, i) => <rect key={i} x={(i % 52) * 13.51} y={Math.floor(i / 52) * 16} width="11.500" height="11.500" rx="4" fill={heat(i) ? '#6c47ff' : '#eeeef0'} fillOpacity={heat(i) ? heat(i) / 5 : 1} />)}</svg>
                  <span className="ck-dash-months">{['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m) => <i key={m}>{m}</i>)}</span>
                </div></div>
                <div className="ck-dash-box"><h4>Personal information</h4><div className="ck-dash-photo"><Face size={48} /><span className="ck-dash-btn">Upload image</span><small>Recommended size 1:1, up to 2mb</small></div></div>
              </div>
              <div className="ck-dash-facts">
                {[['User ID', 'usr_7kq2v...T4w8LpNa'], ['Username', 'robincastell'], ['Primary email', 'robin@example.com'], ['User since', 'May 2, 2026']].map(([k, v], i) => <p key={k}>{k}<b data-code={!i}>{v}</b>{i < 3 && <Icon name="copy" />}</p>)}
                <small>Profile updated <b>1 day ago</b></small>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {!still && <Cursor top={834} to={name === 'idle' ? [40, 40] : since('page') ? [-160, -160] : [-240, -216]} gone={since('page')} press={name === 'press'} />}
    </div>
  )
}

// ---- rules: a hand presses "Manage", a dialog opens and stays ----
const RULES = [['Lockout policy', 'Set how many sign-in attempts are allowed before an account is locked.'], ['Device Trust', 'Helps protect against stolen passwords by treating every new device as unknown until the person confirms it', 'Recommended'], ['Bot sign-up protection', 'New sign-ups will include a short browser check before the account is made'], ['User enumeration protection', 'Stops attackers from finding out whether a single email address or phone number already has an account', 'Bulk']]
const MANAGE = [['idle', 1000], ['move', 700], ['open', 1600], ['end', 0]] as const

export function Rules({ active }: { active: boolean }) {
  const { since, name, still } = useStory(MANAGE, active)
  return (
    <div className="ck-dash-set">
      <Side open="Protect" here="Rules" />
      <div className="ck-dash-main">
        <h3>Rules</h3><hr />
        <div className="ck-dash-tabs is-one"><b>System rules</b></div>
        <div className="ck-dash-rules">
          <h4>User &amp; authentication</h4>
          <div className="ck-dash-cap"><span>Rule</span><span>Status</span></div>
          {RULES.map(([title, text, tag]) => <div key={title} className="ck-dash-rulerow"><div><b>{title}</b>{tag && <em className="is-blue">{tag}</em>}<small>{text}</small></div><em>Enabled</em><span className="ck-dash-btn">Manage</span></div>)}
        </div>
      </div>
      {!still && <Cursor top={444} to={name === 'idle' ? [40, 40] : since('end') ? [368, 16] : [448, -56]} gone={since('end')} press={name === 'open'} />}
      <motion.div className="ck-dash-dim" initial={{ opacity: 0 }} animate={{ opacity: since('open') ? 1 : 0 }} transition={{ duration: still ? 0 : 0.2 }}>
        <motion.div className="ck-dash-dialog" initial={{ scale: 0.97 }} animate={{ scale: since('open') ? 1 : 0.97 }} transition={{ duration: still ? 0 : 0.2 }}>
          <header><h3>Lockout policy</h3><small>Set how many sign-in attempts are allowed before an account is locked.</small></header>
          <div className="ck-dash-enable"><i />Enable</div>
          <div className="ck-dash-form">
            <b>Maximum attempt limit</b><small>The number of failed sign-in attempts in a row before protection starts.</small><span className="ck-dash-input" style={{ width: 240 }}>10</span>
            <b>Lockout duration</b><small>How long a person stays locked out of their account after 10 failed attempts. This time also counts for lockouts made by hand in the dashboard.</small>
            <div className="ck-dash-radio"><i /><b>Indefinite lockout</b><small>The person stays locked out of their account until somebody unlocks it by hand in the dashboard</small></div>
            <div className="ck-dash-radio"><i className="is-on" /><b>Time limit</b><span className="ck-dash-input" style={{ width: 144 }}>1</span><span className="ck-dash-input" style={{ width: 80 }}>hour<Icon name="down" size={12} /></span></div>
          </div>
          <footer><span className="ck-dash-btn">Cancel</span><span className="ck-dash-btn is-key">Save</span></footer>
        </motion.div>
      </motion.div>
    </div>
  )
}

// ---- single sign-on: menu, second line, a panel slides in ----
const LOGO: Record<string, ReactNode> = {
  Orbit: <><circle cx="8" cy="8" r="5.500" fill="none" stroke="#2f6bff" strokeWidth="2.600" /><circle cx="12" cy="4" r="2.300" fill="#ff8a3c" /></>,
  Pomelo: <path d="M8 4c3.600-1.500 6 .8 6 4s-2.300 6.500-4.300 6.500c-.8 0-1-.4-1.700-.4s-.9.4-1.700.4C4.300 14.500 2 11.200 2 8s2.400-5.500 6-4ZM8 3c0-1.500 1-2.500 2.500-2.500C10.500 2 9.500 3 8 3Z" fill="#111" />,
  Stacker: <path d="M8 1.500 14 5 8 8.500 2 5ZM2.500 8 8 11.300 13.500 8M2.500 11 8 14.300 13.500 11" fill="none" stroke="#111" strokeWidth="1.500" strokeLinejoin="round" />,
  Quadra: <><path d="M2 2h12L8 8Z" fill="#17b978" /><path d="M2 2v12l6-6Z" fill="#3b6cf6" /><path d="M14 14V2L8 8Z" fill="#ffb52e" /><path d="M2 14h12L8 8Z" fill="#8b5cf6" /></>,
  Halo: <circle cx="8" cy="8" r="5" fill="none" stroke="#111" strokeWidth="3" strokeDasharray="2.600 1.327" />,
  SAML: <path d="M8 2.500 13.500 12.500h-11Z" fill="none" stroke="#e0383e" strokeWidth="2" strokeLinejoin="round" />,
  OIDC: <><path d="M9 2v12L6.500 13V3.200Z" fill="#f39a2d" /><path d="M6 5.500c-6 1-6 6.500 0 7.500M10 5.500c1.500.2 2.500.6 3.500 1.300" fill="none" stroke="#a3a7b0" strokeWidth="1.500" /></>,
}
const Logo = ({ name }: { name: string }) => <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">{LOGO[name]}</svg>
const SSO = [['Orbit', 'Social provider', 'Used for sign-in', 'Shared credentials'], ['Pomelo', 'Social provider', 'Used for sign-in'], ['Stacker', 'Social provider', 'Used for sign-in'], ['Orbit', 'northlane.example', 'Org linked']]
const GROUPS: [string, string[][]][] = [['QUICK', [['Orbit', 'Orbit'], ['Quadra', 'Quadra']]], ['SAML', [['Halo', 'Halo Workforce'], ['Quadra', 'Quadra Directory'], ['Orbit', 'Orbit Workspace'], ['SAML', 'Custom SAML Provider']]], ['OpenID Connect (OIDC)', [['OIDC', 'Custom OIDC Provider']]]]
const CONNECT = [['idle', 1000], ['toAdd', 1000], ['add', 1000], ['toLine', 400], ['line', 500], ['panel', 1000], ['end', 0]] as const

export function Sso({ active }: { active: boolean }) {
  const { since, name, still } = useStory(CONNECT, active)
  return (
    <div className="ck-dash-set">
      <Side open="User & authentication" here="SSO Connections" />
      <div className="ck-dash-main">
        <h3>SSO Connections</h3><span className="ck-dash-btn is-key is-add">Add connection<Icon name="down" /></span>
        <div className="ck-dash-tabs is-low"><b>All</b><span>Social</span><span>Enterprise</span></div>
        <div className="ck-dash-table is-sso">
          <div className="ck-dash-head"><span>Provider</span><span>Configuration</span></div>
          {SSO.map(([logo, text, a, b], i) => <div key={i} className="ck-dash-row"><span className="ck-dash-who"><i><Logo name={logo} /></i><b>{logo}</b>{text}{i === 3 && <> <s /> <em>QUICK</em></>}</span><span><em className={i === 3 ? 'is-violet' : ''}>{a}</em>{b && <em className="is-orange">{b}</em>}</span><Icon name="gear" /></div>)}
        </div>
        <AnimatePresence>{since('add') && !since('panel') && (
          <motion.div className="ck-dash-menu" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.15 }}><b>For users</b><small>Add social connections for all users</small><b>For specific domains or organizations</b><small>Add enterprise connections for single customers</small></motion.div>
        )}</AnimatePresence>
      </div>
      {!still && <Cursor top={500} to={name === 'idle' ? [40, 40] : since('panel') ? [-160, -160] : since('toLine') ? [448, -256] : [432, -360]} gone={since('panel')} press={name === 'add' || name === 'line'} />}
      <motion.div className="ck-dash-panelin" initial={{ x: 440 }} animate={{ x: since('panel') ? 0 : 440 }} transition={still ? { duration: 0 } : { type: 'spring', duration: 0.3, bounce: 0.05 }}>
        <header><h4>Create enterprise connection</h4><small>Start by choosing your identity provider. We&apos;ll lead you through the detailed setup next.</small><Icon name="close" /></header>
        {GROUPS.map(([title, rows], i) => <div key={title}><b>{title}</b>{!i && <small>Sign-in for many companies with one setup. <u>Learn more</u></small>}{rows.map(([logo, label]) => <span key={label}><Logo name={logo} />{label}</span>)}</div>)}
      </motion.div>
    </div>
  )
}
