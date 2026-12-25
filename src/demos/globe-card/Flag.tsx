/** Five small flags, simplified so they read at 22 by 15 pixels. */
const ART = {
  pt: <><path fill="#d42a1e" d="M0 0h22v15H0z" /><path fill="#11693a" d="M0 0h8.8v15H0z" /><circle cx="8.8" cy="7.5" r="3" fill="#f7d247" /><circle cx="8.8" cy="7.5" r="1.4" fill="#fff" /></>,
  de: <><path fill="#f9c81e" d="M0 0h22v15H0z" /><path fill="#d8150e" d="M0 0h22v10H0z" /><path fill="#000" d="M0 0h22v5H0z" /></>,
  us: <><path fill="#f3e9ea" d="M0 0h22v15H0z" /><path stroke="#b93a4b" strokeWidth="1.15" d="M0 .6h22M0 2.9h22M0 5.2h22M0 7.5h22M0 9.8h22M0 12.1h22M0 14.4h22" /><path fill="#2f3266" d="M0 0h9.5v8H0z" /><path stroke="#c9cbe0" strokeWidth=".7" strokeDasharray=".7 1.2" d="M1 1.6h8M1.6 3.2h7M1 4.8h8M1.6 6.4h7" /></>,
  br: <><path fill="#149a3b" d="M0 0h22v15H0z" /><path fill="#f8dc1c" d="M11 2l8.4 5.5L11 13 2.6 7.5z" /><circle cx="11" cy="7.5" r="2.9" fill="#25307a" /></>,
  jp: <><path fill="#fff" d="M0 0h22v15H0z" /><circle cx="11" cy="7.5" r="4.2" fill="#c20f35" /></>,
}
export default function Flag({ code }: { code: keyof typeof ART }) {
  return <svg className="globe-card-flag" viewBox="0 0 22 15" width="22" height="15" aria-hidden="true">{ART[code]}</svg>
}
