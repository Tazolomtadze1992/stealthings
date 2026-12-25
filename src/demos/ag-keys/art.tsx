/**
 * The fob, the key, the ring and the phone, drawn on the 1216 x 600 board at the places they have on the site.
 * Light comes from the top left: every edge has a light line on the inside and the faces get darker downwards.
 */
// two circles and the two lines that touch them both: a drop
const FOB = 'M547.3 216.4A56 56 0 0 1 651.9 216.4L677.4 279.2A83 83 0 1 1 521.8 279.2Z'
const SLOT = 'M591.5 205h16a8.2 8.2 0 0 1 0 16.4h-16a8.2 8.2 0 0 1 0-16.4z'

const Defs = () => (
  <defs>
    <linearGradient id="ag-keys-face" x1="0" y1="180" x2="0" y2="392" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#69747c" /><stop offset="0.5" stopColor="#59616a" /><stop offset="0.82" stopColor="#484f57" /><stop offset="1" stopColor="#4d535f" /></linearGradient>
    <linearGradient id="ag-keys-edge" x1="530" y1="200" x2="680" y2="390" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fff" stopOpacity="0.1" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.16" /><stop offset="1" stopColor="#fff" stopOpacity="0.3" /></linearGradient>
    <radialGradient id="ag-keys-dish" cx="602" cy="356" r="104" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#484e56" /><stop offset="0.55" stopColor="#50575f" /><stop offset="1" stopColor="#5a636c" /></radialGradient>
    <linearGradient id="ag-keys-dishline" x1="0" y1="244" x2="0" y2="378" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#7d8891" /><stop offset="0.3" stopColor="#444c54" /><stop offset="0.75" stopColor="#444c54" /><stop offset="1" stopColor="#7a838d" /></linearGradient>
    <linearGradient id="ag-keys-bow" x1="575" y1="176" x2="690" y2="286" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#555d64" /><stop offset="0.6" stopColor="#4a5158" /><stop offset="1" stopColor="#434950" /></linearGradient>
    <linearGradient id="ag-keys-inset" x1="600" y1="180" x2="690" y2="280" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#4b5157" /><stop offset="0.65" stopColor="#4a4d55" /><stop offset="1" stopColor="#41474d" /></linearGradient>
    <linearGradient id="ag-keys-blade" x1="614" y1="0" x2="652" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#444951" /><stop offset="0.27" stopColor="#3c4148" /><stop offset="0.29" stopColor="#434850" /><stop offset="0.53" stopColor="#474d55" /><stop offset="0.55" stopColor="#3d4249" /><stop offset="0.74" stopColor="#3e434a" /><stop offset="0.77" stopColor="#4c525b" /><stop offset="1" stopColor="#42474f" /></linearGradient>
    <linearGradient id="ag-keys-ring" x1="556" y1="130" x2="642" y2="176" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#f4f4f6" /><stop offset="0.35" stopColor="#b9b9c0" /><stop offset="0.75" stopColor="#8f9098" /><stop offset="1" stopColor="#a0a1a9" /></linearGradient>
    <linearGradient id="ag-keys-ringend" x1="0" y1="160" x2="0" y2="176" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
    <mask id="ag-keys-ringmask" maskUnits="userSpaceOnUse" x="540" y="100" width="120" height="130"><rect x="540" y="100" width="90" height="130" fill="#fff" /><rect x="630" y="100" width="30" height="76" fill="url(#ag-keys-ringend)" /></mask>
    <filter id="ag-keys-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16" /></filter>
    <filter id="ag-keys-near" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
    {/* brushed metal: fine noise, cut to the key's shape */}
    <filter id="ag-keys-metal" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" result="n" /><feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.3 0 0 0 -0.12" result="w" /><feComposite in="w" in2="SourceAlpha" operator="in" result="g" /><feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="g" /></feMerge></filter>
  </defs>
)

/** The old key: a slanted head with a window, and a blade with teeth. */
export const KeyArt = () => (
  <svg className="ag-keys-art" viewBox="0 0 1216 600">
    <Defs />
    <g filter="url(#ag-keys-metal)">
      <path d="M614 360V396L609.5 399.5V402L614 406.5 606.2 413V421L609 424 606.2 427.5V433L611.5 440.5 607.2 445V452L611.8 458 610.6 460V465L614 468.5 634.6 486 652 470.5V360z" fill="url(#ag-keys-blade)" />
      <path fillRule="evenodd" d="M580 176h86.5a9 9 0 0 1 8.5 6.2L699.2 270a9 9 0 0 1-8.6 12H640L622 203L573 187.5a8 8 0 0 1 7-11.5zM617 193l10 26a5 5 0 0 0 4.6 3H656a5 5 0 0 0 4.8-6.5L654.6 196.5a5 5 0 0 0-4.8-3.5z" fill="url(#ag-keys-bow)" />
    </g>
    <path d="M589 182.5h72.5a7 7 0 0 1 6.6 4.9L690.5 268a6 6 0 0 1-5.8 7.5H648L627 221.5h29a5 5 0 0 0 4.8-6.5L654.6 196.5a5 5 0 0 0-4.8-3.5H617z" fill="url(#ag-keys-inset)" opacity="0.75" />
    <path d="M589 182.5h72.5a7 7 0 0 1 6.6 4.9L690.5 268a6 6 0 0 1-5.8 7.5H670" fill="none" stroke="#6d757d" strokeWidth="0.7" />
    <path d="M580 176.4h86.5a9 9 0 0 1 8.5 6.2L699.2 270a9 9 0 0 1-8.6 11.6H676" fill="none" stroke="#7b848c" strokeWidth="0.7" />
    <path d="M626 221l1.5 1h28.5a5 5 0 0 0 4.8-6.5" fill="none" stroke="#6b737b" strokeWidth="0.8" />
    <path d="M642.7 360V478.5M652 360V470.5L634.6 486 614 468.5V360" fill="none" stroke="#6a727b" strokeWidth="0.6" opacity="0.8" />
  </svg>
)

/** The plastic fob that hangs in front. */
export const FobArt = () => (
  <svg className="ag-keys-art" viewBox="0 0 1216 600">
    <path d={FOB} transform="translate(0 8)" fill="#17171a" opacity="0.4" filter="url(#ag-keys-soft)" />
    <path d={FOB} transform="translate(0 2)" fill="#17171a" opacity="0.35" filter="url(#ag-keys-near)" />
    <path fillRule="evenodd" d={FOB + SLOT} fill="url(#ag-keys-face)" />
    <path d={FOB} fill="none" stroke="url(#ag-keys-edge)" strokeWidth="2.4" />
    <path d={FOB} fill="none" stroke="#252a2f" strokeOpacity="0.55" strokeWidth="0.6" />
    <path d={SLOT} fill="none" stroke="#3e454c" strokeWidth="1.6" />
    <path d="M590 221.3h19" stroke="#8d979f" strokeWidth="0.9" strokeLinecap="round" />
    <circle cx="600" cy="311" r="66" fill="url(#ag-keys-dish)" opacity="0.8" />
    <circle cx="600" cy="311" r="66" fill="none" stroke="url(#ag-keys-dishline)" strokeWidth="1.1" />
  </svg>
)

/** The ring: over the fob on the left, through its slot at the bottom, behind the key on the right. */
export const RingArt = () => (
  <svg className="ag-keys-art" viewBox="0 0 1216 600">
    <g mask="url(#ag-keys-ringmask)" fill="none">
      <path d="M613 209.6A39.2 48.2 0 1 1 637.6 172" stroke="#5b5c64" strokeWidth="4" />
      <path d="M613 209.6A39.2 48.2 0 1 1 637.6 172" stroke="url(#ag-keys-ring)" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M560.1 164A38.2 47.2 0 0 1 598.6 116.2" stroke="#fff" strokeOpacity="0.6" strokeWidth="0.8" />
    </g>
  </svg>
)
/** The soft shadow the ring throws on the fob. It belongs to the fob, so it swings with it. */
export const RingShadow = () => <svg className="ag-keys-art" viewBox="0 0 1216 600"><path d="M561 186c4 13 14 24 27 28" fill="none" stroke="#14171a" strokeOpacity="0.45" strokeWidth="4.5" strokeLinecap="round" filter="url(#ag-keys-near)" /></svg>

/** The empty phone: rim, screen edge, side buttons and the small things in the top bar. */
export const PhoneArt = () => (
  <svg className="ag-keys-art" viewBox="0 0 1216 600">
    <g fill="none">
      <path d="M441 640V128C441 88 465 65 502 65H714C751 65 775 88 775 128V640" stroke="#42424a" strokeWidth="4" />
      <path d="M443.1 640V128C443.1 90 466 67.4 503 67.4H713C750 67.4 772.9 90 772.9 128V640" stroke="#6a6b76" strokeWidth="0.6" />
      <path d="M445.3 640V129C445.3 92 467 69.2 504 69.2H712C749 69.2 770.7 92 770.7 129V640" stroke="#42424a" strokeWidth="1" />
      <path d="M438 207v33M438 264v51M438 331v51M778 282v84" stroke="#3a3a40" strokeWidth="2" />
      <rect x="560.9" y="82.5" width="95.3" height="27" rx="13.5" stroke="#3a3a40" />
      <rect x="712" y="89.6" width="21" height="13" rx="4" stroke="#3a3a40" />
    </g>
    <path d="M685 99.5a1 1 0 0 1 1-1h1.2a1 1 0 0 1 1 1v2.3a1 1 0 0 1-1 1H686a1 1 0 0 1-1-1zM690 97a1 1 0 0 1 1-1h1.2a1 1 0 0 1 1 1v4.8a1 1 0 0 1-1 1H691a1 1 0 0 1-1-1zM695 93.6a1 1 0 0 1 1-1h1.2a1 1 0 0 1 1 1v8.2a1 1 0 0 1-1 1H696a1 1 0 0 1-1-1zM700 90.3a1 1 0 0 1 1-1h1.2a1 1 0 0 1 1 1v11.5a1 1 0 0 1-1 1H701a1 1 0 0 1-1-1zM734.6 93.8c1 .4 1.6 1.2 1.6 2.3s-.6 1.9-1.6 2.3z" fill="#3a3a40" />
    <rect x="714" y="91.6" width="17" height="9" rx="2.4" fill="#3a3a40" />
  </svg>
)
