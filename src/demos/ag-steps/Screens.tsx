import { useState, type ReactNode } from 'react'

/* The five pictures: small product screens, drawn with plain elements so they stay sharp. Only the play button is real. */
const MAP = ['.AAB.', 'CADBE', 'CCDDE', '.FGG.'] // a letter next to itself means "joined"
export const Mark = ({ size = 40 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 56 56" fill="currentColor">
    {MAP.flatMap((row, r) => [...row].flatMap((name, c) => {
      if (name === '.') return []
      const x = 1 + c * 11.1, y = 6.5 + r * 11.1
      return [
        <rect key={`${r}${c}`} x={x} y={y} width="9.6" height="9.6" rx="3.2" />,
        row[c + 1] === name && <rect key={`${r}${c}r`} x={x + 6} y={y + 1.7} width="9" height="6.2" />,
        MAP[r + 1]?.[c] === name && <rect key={`${r}${c}d`} x={x + 1.7} y={y + 6} width="6.2" height="9" />,
      ]
    }))}
  </svg>
)
const Field = ({ label, value, extra, lit }: { label: string; value: string; extra?: string; lit?: boolean }) => (
  <div className="ag-steps-field"><b>{label}{extra && <span>{extra}</span>}</b><p className={lit ? 'is-lit' : ''}>{value}</p></div>
)
const Two = ({ a, b, wide }: { a: string; b: string; wide?: boolean }) => <div className={`ag-steps-two ${wide ? 'is-wide' : ''}`}><b>{a}</b><span>{b}</span></div>
const Foot = ({ children }: { children: ReactNode }) => <div className="ag-steps-foot">{children}</div>
const kinds: [string, ReactNode][] = [
  ['Corporate ID', <><rect x="1.75" y="3.75" width="20.5" height="16.5" rx="2" /><circle cx="8.5" cy="10" r="2.25" /><path d="M5 16.250c.4-1.7 1.7-2.5 3.5-2.500s3.1.8 3.5 2.500M15 9.500h4M15 13h4" /></>],
  ['Hospitality', <><rect x="1.75" y="1.75" width="20.5" height="20.5" rx="2" /><circle cx="15" cy="9" r="3.25" /><path d="m12.7 11.3-6.2 6.200v1.750h2.750V17.500H11v-1.750l2-2" /></>],
  ['Multifamily', <path key="p" d="M3.75 9.75 12 2.250l8.25 7.500v11.500H15v-6.500H9v6.500H3.750Z" />],
]
export const Template = () => (
  <div className="ag-steps-card is-512" aria-hidden="true">
    <div className="ag-steps-kinds">{kinds.map(([name, art], i) => <span key={name} className={i ? '' : 'is-on'}><svg width="24" height="24" viewBox="0 0 24 24">{art}</svg>{name}</span>)}</div>
    <div className="ag-steps-between"><Two a="Wallet one" b="Wallet two" /><i className="ag-steps-button">Edit</i></div>
    <div className="ag-steps-pass"><i /><small>Company, Inc</small><big>Employee name</big></div>
    <Foot><i className="ag-steps-button is-blue">Confirm</i></Foot>
  </div>
)
export const Configure = () => (
  <div className="ag-steps-card is-544" aria-hidden="true">
    <div><h4>Configure your reader</h4><p>Follow the steps to enable your readers to read Tessera’s credentials</p></div>
    <div className="ag-steps-guide">
      <svg width="62" height="62" viewBox="0 0 62 62"><rect x="15" y="7" width="32" height="49" rx="3.5" fill="#2b2b31" /><path d="M15 12h32v-1.500A3.5 3.5 0 0 0 43.5 7h-25a3.5 3.5 0 0 0-3.5 3.500Z" fill="#4a4a53" /><rect x="18" y="8.5" width="26" height="1.6" rx=".8" fill="#285df5" /><path d="M47 12v41a3 3 0 0 1-3 3H30Z" fill="#37373e" /><rect x="28.5" y="50" width="5" height="1.6" fill="#b8b9c1" /></svg>
      <div><b>Configure Norda Slim reader</b><p>We wrote a guide to help you enable your reader to read Tessera’s credentials.</p><b className="is-link">Read the guide</b></div>
    </div>
    <Foot><i className="ag-steps-button">Help</i><i className="ag-steps-button is-blue">I configured the reader</i></Foot>
  </div>
)
export const Connect = () => (
  <div className="ag-steps-card is-512" aria-hidden="true">
    <div className="ag-steps-pair"><span><Mark /></span><span><svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="#12476b"><circle cx="20" cy="20" r="18.2" strokeWidth="2.6" /><path d="M11 25V15l9-5 9 5v10l-9 5-5-2.800V18M20 18v7" strokeWidth="3.2" strokeLinejoin="round" /></svg></span></div>
    <div><h4>Tessera &amp; Orvo</h4><p>Connect your Orvo account to automatically synchronize mobile keys from Tessera to your Orvo install.</p></div>
    <Field label="Install IP + Port (static)" value="Static IP (ex http://192.0.2.10:81)" />
    <Field label="SDK User" value="The user with SDK permissions enabled" />
    <Field label="SDK User Password" value="The password for the user with SDK permissions enabled" />
    <div className="ag-steps-agree"><i /><p>I understand that compatible readers are required to issue mobile keys for phones and watches with my Orvo install.</p></div>
    <Foot><i className="ag-steps-button is-blue">Connect</i></Foot>
  </div>
)

/** Two printed sheets. The second one is a film still with a play button on it. */
export function Material() {
  const [played, setPlayed] = useState(false)
  return (
    <div className="ag-steps-sheets">
      <div className="ag-steps-sheet is-flyer" aria-hidden="true">
        <svg viewBox="0 0 328 266">
          <rect width="328" height="266" fill="#fdfcf9" /><path d="M18 0v266" stroke="#eee9df" strokeWidth=".7" />
          <g transform="translate(30 12)" fill="none" stroke="#1ba7b5" strokeWidth="2.4"><path d="M1 0v10h9M15 0v9h9V0M29 10V1h7l7 0v9M36 1v9M49 1h9v8h-9Z" /></g>
          <text x="29" y="42" fontSize="13" fontWeight="500">Your Building.</text><text x="29" y="57" fontSize="13" fontWeight="500">On Your Phone.</text>
          <g fill="#8d8a84">{[[69, 120], [92, 70]].map(([y, w]) => <rect key={y} x="29" y={y} width={w} height="2.6" rx="1.3" />)}</g><rect x="29" y="84" width="92" height="2.6" rx="1.3" fill="#6cc2cb" /><rect x="29" y="118" width="58" height="2.4" rx="1.2" fill="#6cc2cb" />
          <path d="M163 0h165v107H163Z" fill="#8cc4e8" /><path d="M163 62h165v45H163Z" fill="#5fa9a6" /><path d="M184 8h24v88h-24ZM212 26h16v70h-16Z" fill="#e9eef1" /><path d="M188 14v78M193 14v78M198 14v78M203 14v78M217 32v60M222 32v60" stroke="#86a6ba" strokeWidth="1.6" /><path d="M163 84h165v23H163Z" fill="#3f7d63" />
          <rect x="230" y="16" width="60" height="101" rx="9" fill="#26262b" /><rect x="233" y="19" width="54" height="95" rx="6.5" fill="#f1f2f6" /><rect x="238" y="30" width="44" height="28" rx="3" fill="#cfd8ee" /><rect x="238" y="90" width="44" height="5" fill="#e6bd4e" /><rect x="238" y="95" width="44" height="5" fill="#63a97f" />
          <g fill="none" stroke="#8d8a84" strokeWidth=".8">{[30, 122, 214].map((x) => <rect key={x} x={x} y="131" width="6" height="6" rx="1.5" />)}</g>
          {[30, 122, 214].map((x) => <g key={x}><rect x={x} y="143" width="42" height="2.8" fill="#3a3a40" /><g fill="#b6b3ad"><rect x={x} y="151" width="76" height="2.2" /><rect x={x} y="156" width="58" height="2.2" /></g></g>)}
          <path d="M18 172h310" stroke="#eee9df" strokeWidth=".7" /><rect x="29" y="182" width="299" height="13" fill="#ecebe8" /><rect x="33" y="187" width="62" height="2.8" fill="#3a3a40" /><rect x="178" y="187" width="80" height="2.8" fill="#3a3a40" />
          {[203, 217, 231, 245].map((y, i) => <g key={y}><path d={`m33 ${y} 1.5 1.5 2.5-3`} fill="none" stroke="#3f7d63" strokeWidth=".9" /><circle cx="180" cy={y} r="1.6" fill="#b6b3ad" /><rect x="41" y={y - 1} width={100 - i * 9} height="2.2" fill="#b6b3ad" /><rect x="186" y={y - 1} width={84 + i * 7} height="2.2" fill="#b6b3ad" /><path d={`M29 ${y + 6.5}h299`} stroke="#eee9df" strokeWidth=".6" /></g>)}
          <rect x="8" y="234" width="24" height="24" rx="4" fill="#e5484d" /><path d="M14 239h8l4 4v10H14Z" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /><path d="M17 246h6M17 249.500h6" stroke="#fff" strokeWidth="1.3" />
        </svg>
      </div>
      <div className="ag-steps-sheet is-film">
        <svg viewBox="0 0 232 352" aria-hidden="true">
          <rect width="232" height="352" fill="#0b62f6" /><text x="116" y="41" fontSize="16" fontWeight="500" fill="#fff" textAnchor="middle">Add your pass to Wallet</text>
          <path d="M20 352V112a34 34 0 0 1 34-34h124a34 34 0 0 1 34 34v240" fill="#fff" stroke="#dfe3ee" strokeWidth="2.5" /><g fill="#dfe3ee"><rect x="17" y="160" width="3" height="26" /><rect x="17" y="194" width="3" height="26" /><rect x="212" y="176" width="3" height="42" /></g>
          <text x="40" y="103" fontSize="9.5" fontWeight="500">10:05</text><rect x="88" y="91" width="56" height="16" rx="8" fill="none" stroke="#26262b" strokeDasharray="1.5 1.2" strokeWidth=".9" /><circle cx="95" cy="99" r="2.5" /><circle cx="136" cy="99" r="4" />
          <g fill="#26262b"><rect x="156" y="100" width="2" height="3" /><rect x="159" y="98" width="2" height="5" /><rect x="162" y="96" width="2" height="7" /><rect x="181" y="96" width="13" height="7" rx="2" /></g><path d="M168 99a6 6 0 0 1 8 0l-4 4Z" />
          <rect x="30" y="118" width="172" height="21" rx="6" fill="#f3f4f6" /><path d="M36 125.500h9M36 128.500h9M36 131.500h9M189 125l7 7M196 125l-7 7" stroke="#26262b" /><text x="116" y="132" fontSize="9.5" textAnchor="middle">my.tesserakey.co</text>
          <g transform="translate(39 194)" color="#0b62f6"><Mark size={24} /></g>
          <text x="41" y="242" fontSize="9.5" fontWeight="500">Install the Tessera Key</text><text x="41" y="265" fontSize="9">Tap the button below to install your</text><text x="41" y="277" fontSize="9">mobile wallet key!</text>
          <rect x="40" y="303" width="88" height="29" rx="6" fill="#26262b" /><rect x="48" y="310" width="17" height="14" rx="2" fill="#c9ced8" /><path d="M48 314h17M48 318h17" stroke="#e6794e" strokeWidth="2" /><text x="73" y="315.5" fontSize="7.5" fill="#fff">Add to</text><text x="73" y="325" fontSize="7.5" fill="#fff">your Wallet</text>
          <path d="M184 352c-8-18-20-38-15-58s32-24 45-8l18 24v42Z" fill="#b9b9cd" /><path d="M182 316c6 14 24 19 35 11 9-7 10-18 4-28" fill="none" stroke="#7a7a92" strokeWidth="1.2" />
        </svg>
      </div>
      <button type="button" className="ag-steps-play" aria-label="Play the film" aria-pressed={played} onClick={() => setPlayed((v) => !v)}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">{played ? <path d="M4 2.500h3.500v13H4ZM10.5 2.500H14v13h-3.500Z" /> : <path d="M4 3.300v11.400c0 .9 1 1.4 1.7 1l9.3-5.700c.7-.5.7-1.5 0-2L5.7 2.300c-.7-.4-1.7.1-1.7 1Z" />}</svg>
      </button>
    </div>
  )
}
export const Credential = () => (
  <div className="ag-steps-card is-376" aria-hidden="true">
    <h4>Add credential</h4>
    <div className="ag-steps-field"><b>Credential type</b><Two a="Card" b="Mobile" wide /></div>
    <div className="ag-steps-cols"><Field label="Card number" value="••••" /><Field label="Facility code" value="1234" extra="Optional" /></div>
    <Field label="Description" value="Tessera - Phone" extra="Optional" lit />
    <Foot><i className="ag-steps-button">Cancel</i><i className="ag-steps-button is-blue">Submit</i></Foot>
  </div>
)
