import { people } from '../../shared/photos'
import { MARKS, MarkIcon } from '../ck-rope/marks'
import { B, Dark, Field, Icon, Line, Logo, Next, Pilot, Swipe, T } from './bits'
import { useTyped, type Run } from './steps'

/** The narrow parts, 360 wide: forms, menus and lists. `run` says which moment of the film it is. */
type Card = { run: Run }
export const ME = 'Mara Lindt', MAIL = 'mara.lindt@example.com'
export const Face = ({ at, k = '' }: { at: number[]; k?: string }) => <B at={at} k={`face ${k}`}><img src={people[0].thumb} alt="" /></B>
const TEAM = (icon: 'house' | 'logo') => (icon === 'logo' ? <Logo size={22} /> : <Icon name="house" size={22} />)

/** "Create your account" and its smaller sister "Sign in to your account". */
export function Sign({ run, up }: Card & { up?: boolean }) {
  const mail = useTyped(MAIL, run.during('typeEmail', 'swiped')), pass = useTyped('•••••••••••', run.during('typePassword', 'swiped')), foot = up ? 476 : 394
  const social = run.pick({ idle: '', toSocial: 'over', clickSocial: 'press', reset: '' }), second = run.during('swiped', 'reset')
  return (
    <>
      <B at={[0, 0, 360, foot]} k="sheet" />
      <T at={[0, 32, 360]} k="17 b c">{up ? 'Create your account' : 'Sign in to your account'}</T>
      <T at={[0, 60, 360]} k={`${up ? 12 : 13} r q c`}>{up ? 'Hello! A few details and you are on your way.' : 'Good to see you! Sign in to go on.'}</T>
      {[MARKS[4], MARKS[7]].map((mark, i) => <B key={mark.name} at={[32, 102 + i * 40, 296, 32]} k={`button 13 ${i ? '' : social}`}><MarkIcon mark={mark} size={17} />Continue with {mark.name}</B>)}
      {!second && <T at={[270, 94, 64, 18]} k="tag 11">Last used</T>}
      <Line at={[32, 206, 126, 1]} /><T at={[158, 198, 44]} k="13 r q c">or</T><Line at={[202, 206, 126, 1]} />
      <T at={[32, 240]} k="12">Email address</T>{second && <T at={[264, 240, 64, 18]} k="tag 11">Last used</T>}
      <Field at={[32, 266, 296, 32]} hint="Your email address" value={mail} focus={run.during('clickEmail', 'clickPassword')} />
      {up && <><T at={[32, 322]} k="12">Password</T><Field at={[32, 348, 296, 32]} hint="Your password" value={pass} focus={run.during('clickPassword', 'clickSubmit')} /></>}
      <Dark at={[32, up ? 412 : 330, 296, 32]} k={run.during('toSubmit', 'swiped') ? 'lit' : ''}>Continue <Next /></Dark>
      {up && <T at={[0, 492, 360]} k="13 r q c">Already have an account? <b data-k="r">Sign in</b></T>}
      <Swipe on={run.during('swipe', 'swiped') || run.during('clickSocial', 'reset')} />
    </>
  )
}

export const Waitlist = () => (
  <>
    <B at={[0, 0, 360, 280]} k="sheet" />
    <T at={[32, 32, 296]} k="17 b c">Join the waitlist</T><T at={[32, 60, 296]} k="12 r q c">Leave your email address and we will write as soon as there is a place for you.</T>
    <T at={[32, 128]} k="12">Email address</T><Field at={[32, 154, 296, 32]} hint="Your email address" /><Dark at={[32, 218, 296, 30]}>Join the waitlist</Dark>
    <T at={[0, 296, 360]} k="13 r d c">Already have a place? <b data-k="r">Sign in</b></T>
  </>
)
export const Plans = () => (
  <>
    <B at={[0, 0, 360, 186]} k="sheet" /><B at={[0, 250, 360, 170]} k="sheet" />
    <B at={[16, 16, 40, 40]} k="button"><MarkIcon mark={MARKS[0]} size={24} /></B>
    <T at={[16, 68]} k="17 b">Copper</T><T at={[16, 92]} k="13 q">For one person</T><T at={[16, 118]} k="24 b q">$14.99</T><T at={[108, 124]} k="11 q">/ month</T>
    <B at={[16, 152, 24, 16]} k="switch" /><T at={[48, 150]} k="11 q">Pay once a year</T><Dark at={[16, 203, 328, 30]}>Try it for two weeks</Dark>
    {['Soft wool blanket', 'Round paper lamp', 'Tall kitchen chair', 'Green glass bowl', 'Folded linen towel'].map((x, i) => <span key={x}><Icon name="tick" at={[16, 267 + i * 30]} /><T at={[40, 266 + i * 30]} k="13 r">{x}</T></span>)}
    <T at={[0, 422, 360]} k="11 c">Current plan</T>
  </>
)
export const NewTeam = () => (
  <>
    <B at={[0, 0, 360, 386]} k="sheet" /><T at={[20, 16]} k="17 b">Create a team</T>
    <T at={[20, 64]} k="12">Logo</T><B at={[20, 90, 64, 64]} k="drop"><Icon name="photo" size={20} /></B><B at={[100, 93, 64, 30]} k="button 13">Upload</B><T at={[100, 131]} k="11 r q">A square picture, up to 10 MB.</T>
    <T at={[20, 178]} k="12">Name</T><Field at={[20, 204, 320, 32]} hint="Name of the team" /><T at={[20, 260]} k="12">Web address</T><Field at={[20, 286, 320, 32]} hint="my-team" />
    <Dark at={[212, 338, 128, 32]} k="pale">Create the team</Dark>
  </>
)
function Row({ y, art, name, role, button, k = '' }: { y: number; art: 'me' | 'house' | 'logo'; name: string; role?: string; button?: string; k?: string }) {
  return (
    <B at={[0, y, 360, 68]} k={`row ${k}`}>
      {art === 'me' ? <Face at={[20, 16, 36, 36]} /> : <B at={[20, 16, 36, 36]} k="team">{TEAM(art)}</B>}
      <T at={[68, role ? 16 : 25]}>{name}</T>{role && <T at={[68, 34]} k="13 r d">{role}</T>}
      {button && <span data-k="button 12 end">{button === 'Manage' && <Icon name="gear" />}{button}</span>}<Icon name="go" at={[324, 26]} k="go" />
    </B>
  )
}
const More = ({ y, children }: { y: number; children: string }) => <><B at={[28, y + 18, 20, 20]} k="plus"><Icon name="plus" size={12} /></B><T at={[68, y + 19]} k="13 d">{children}</T></>
export const Accounts = () => (
  <>
    <B at={[0, 0, 360, 438]} k="sheet" /><T at={[0, 32, 360]} k="17 b c">Choose an account</T><T at={[0, 60, 360]} k="12 r q c">Pick the account you would like to go on with.</T>
    <Row y={110} art="me" name="Personal account" /><Row y={178} art="logo" name="Tessera App" role="Admin" /><Row y={246} art="logo" name="Tessera Samples" role="Admin" button="Ask to join" /><Row y={314} art="house" name="Tessera Samples" role="Admin" button="Join" />
    <More y={382}>Create a team</More>
  </>
)

/** The switch between teams. Choosing one closes the menu, the button above shows what was chosen. */
export function Switcher({ run }: Card) {
  const mine = run.during('clickOwn', 'clickTeam'), swapped = run.during('toButton', 'toButtonB'), shut = run.during('clickOwn', 'clickButton') || run.during('clickTeam', 'clickButtonB')
  const over = run.pick({ idle: '', toOwn: 'own', clickOwn: '', toTeam: 'team', clickTeam: '' })
  return (
    <>
      <B at={[0, 0, mine ? 170 : 160, 28]} k="chip">{mine ? <Face at={[8, 4, 20, 20]} /> : <B at={[8, 4, 20, 20]} k="team small"><Icon name="house" size={14} /></B>}<T at={[40, 5]} k="12">{mine ? 'Personal account' : 'North Studio'}</T><Icon name="down" at={[mine ? 146 : 136, 6]} /></B>
      <div data-k={`menu ${shut ? 'shut' : ''}`} style={{ top: 36, height: 260, transformOrigin: '0 0' }}>
        <B at={[0, 0, 360, 260]} k="sheet raised" />
        {swapped ? <><Row y={0} art="me" name="Personal account" /><Row y={68} art="house" name="North Studio" role="Member" k={over === 'team' ? 'over' : ''} /></>
          : <><Row y={0} art="house" name="North Studio" role="Member" button="Manage" /><Row y={68} art="me" name="Personal account" k={over === 'own' ? 'over' : ''} /></>}
        <Row y={136} art="logo" name="Tessera App" role="Admin" /><More y={204}>Create a team</More>
      </div>
    </>
  )
}
/** The menu behind your own picture. `bare` leaves out the picture above it. */
export function UserMenu({ run, bare }: Card & { bare?: boolean }) {
  return (
    <>
      {!bare && <Face at={[332, 0, 28, 28]} k={`round ${run.during('clickClose', 'reset') ? 'shine' : ''}`} />}
      <div data-k={`menu ${run.during('clickClose', 'clickOpen') ? 'shut' : ''}`} style={{ top: bare ? 0 : 40, height: 149, transformOrigin: '100% 0' }}>
        <B at={[0, 0, 360, 149]} k="sheet raised" /><Face at={[20, 12, 40, 40]} k="round" /><T at={[76, 14]} k="12">{ME}</T><T at={[76, 33]} k="11 r d">{MAIL}</T>
        <B at={[76, 64, 135, 24]} k="button 12"><Icon name="gear" />Manage account</B><B at={[219, 64, 121, 24]} k="button 12"><Icon name="out" />Sign out</B>
        <Line at={[0, 100, 360, 1]} /><B at={[30, 115, 20, 20]} k="plus"><Icon name="plus" size={12} /></B><T at={[76, 116]} k="12 d">Add an account</T>
      </div>
    </>
  )
}

const ASKS = [['See your email address', MAIL], ['Read your projects', 'Read the projects in your account.'], ['See your phone number', 'Let Pilot look up your phone number.']]
/** A helper asks for access. After "Allow" the page says so, then a small card shows what the helper does with it. */
export function Consent({ run }: Card) {
  const page = !run.during('acting', 'reset'), form = !run.during('granted', 'reset'), done = !page
  return (
    <>
      <div data-k={`fade ${page ? '' : 'gone'}`}>
        <B at={[0, 0, 360, 648]} k="part" />
        <div data-k={`fade ${form ? '' : 'gone'}`}>
          <B at={[0, 0, 360, 600]} k="sheet" />
          <B at={[112, 32, 48, 48]} k="coin"><Pilot size={26} /></B><T at={[160, 42, 40]} k="17 q c">····</T><B at={[200, 32, 48, 48]} k="coin"><B at={[14, 14, 20, 20]} k="team small"><Logo size={13} /></B></B>
          <T at={[32, 96, 296]} k="17 b c">Pilot would like to use your Tessera account</T><T at={[0, 148, 360]} k="13 r q c">Only go on if you trust <b data-k="r">Pilot (pilot.example).</b></T>
          <T at={[32, 190]} k="13 r">Give access to:</T><B at={[32, 216, 296, 32]} k="field" /><B at={[44, 224, 16, 16]} k="team small"><Logo size={10} /></B><T at={[68, 223]} k="13 r q">My workspace</T><Icon name="down" at={[300, 224]} />
          <B at={[32, 268, 296, 204]} k="frame"><B at={[0, 0, 296, 40]} k="top" /></B><T at={[44, 279]} k="13 r">Pilot will be able to:</T>
          {ASKS.map(([a, b], i) => <span key={a}><B at={[44, 318 + i * 55, 16, 16]} k={`check ${i ? '' : 'fixed'}`}><Icon name="tick" size={14} /></B><T at={[68, 317 + i * 55]} k="13 r">{a}</T><T at={[68, 335 + i * 55]} k="12 r q">{b}</T>{i > 0 && <Line at={[32, 308 + i * 55, 296, 1]} />}</span>)}
          <T at={[220, 317, 60, 18]} k="tag 11">Required</T>
          <B at={[32, 492, 143, 32]} k="button 13">Deny</B><Dark at={[185, 492, 143, 32]} k={run.during('toAllow', 'granted') ? 'lit' : ''}>Allow</Dark>
          <T at={[24, 536, 312]} k="11 r q c">If you allow this, you go on to <u>pilot.example</u>. You stay signed in until you sign out or take it back.</T>
          <T at={[0, 615, 360]} k="13 r q c">Signed in as mara@example.com <b data-k="r">Change</b></T>
        </div>
        <div data-k={`fade ${run.during('granted', 'reset') ? '' : 'gone'}`}><B at={[0, 0, 360, 648]} k="sheet" /><B at={[164, 268, 32, 32]} k="yes"><Icon name="tick" /></B><T at={[0, 316, 360]} k="17 b c">Access given</T><T at={[32, 352, 296]} k="13 r q c">Pilot can now work for you in Tessera, within the limits you have set.</T></div>
      </div>
      <div data-k={`fade ${page ? 'gone' : ''}`}>
        <B at={[23, 266, 314, 147]} k="sheet raised" /><B at={[39, 278, 24, 24]} k="coin"><Pilot size={14} /></B><T at={[70, 281]}>Pilot</T><T at={[108, 281, 66, 18]} k="good 11">Connected</T><T at={[243, 282, 78]} k="11 q"><u>Take it back</u></T><Line at={[23, 313, 314, 1]} />
        {done && <><span data-k="arrive" style={{ animationDelay: '0.45s' }}><B at={[39, 340, 16, 16]} k="yes"><Icon name="tick" size={11} /></B><T at={[64, 338]} k="13 r">Read project <b data-k="m">New website</b></T><T at={[64, 359]} k="11 r q">Tessera · My workspace · Projects</T></span><span data-k="arrive" style={{ animationDelay: '0.85s' }}><T at={[39, 387, 129, 19]} k="tag 10 r">right: projects:read</T><T at={[174, 387, 112, 19]} k="tag 10 r">ends in 60 min</T></span></>}
      </div>
    </>
  )
}
