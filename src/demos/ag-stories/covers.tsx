import { landscapes } from '../../shared/photos'

/* Three covers, 384 by 264. Made-up customers. */
const word = { fontFamily: "'Inter Tight', 'Inter', sans-serif", fontWeight: 500 } as const

/** Flat plates and dashed cubes. Where the second plate and a cube cross, the colour gets stronger. */
export const Plates = () => (
  <svg viewBox="0 0 384 264" role="img" aria-label="Bramwell">
    <rect width="384" height="264" fill="#f7f7f8" /><rect x="20" y="49" width="88" height="24" fill="#eeeef0" />
    <clipPath id="ag-stories-cut"><path d="m277 84 62 11 22 60-41 49-64-12-21-57Z" /></clipPath>
    <path d="m277 84 62 11 22 60-41 49-64-12-21-57Z" fill="#f1f8f4" /><rect x="296" y="180" width="88" height="48" fill="#97fd86" /><rect x="296" y="180" width="88" height="48" fill="#4dfb00" clipPath="url(#ag-stories-cut)" />
    <g fill="none" stroke="#45454d" strokeWidth=".9" strokeDasharray="3.5 3">
      <path d="m277 84 62 11 22 60-41 49-64-12-21-57ZM277 84l-6 24M361 155l-50-9M256 192l22-34" /><path d="m51 144 34-5 15 31-9 23-33 6-20-25ZM38 174l37-5M75 169l16 24M75 169l10-30" />
    </g>
    <rect x="76" y="97" width="232" height="70" fill="#97fd86" /><text x="192" y="145" textAnchor="middle" textLength="166" fontSize="36" fill="#26262b" stroke="#26262b" strokeWidth=".7" {...word}>Bramwell</text>
  </svg>
)
/** Rings on the dark, three dots riding on them. */
export const Rings = () => (
  <svg viewBox="0 0 384 264" role="img" aria-label="Varnapass">
    <rect width="384" height="264" fill="#26262b" />
    <g fill="none" stroke="#5e5f6b"><circle cx="129" cy="132" r="120" /><g strokeDasharray="3 4" opacity=".8"><circle cx="129" cy="132" r="96" /><circle cx="129" cy="132" r="144" /><circle cx="129" cy="132" r="200" /></g></g>
    <g fill="#747583"><circle cx="39" cy="165" r="4" /><circle cx="241" cy="224" r="4" /><circle cx="320" cy="75" r="4" /></g>
    <circle cx="113" cy="139" r="17" fill="none" stroke="#0d85b8" strokeWidth="10" /><path d="M135 104v57" stroke="#0d85b8" strokeWidth="9" strokeLinecap="round" /><circle cx="113" cy="139" r="8.5" fill="#f2a33a" />
    <text x="150" y="147" textLength="137" fontSize="22" fill="#fff" {...word}>VARNAPASS</text>
  </svg>
)
/** A photo with the name across it. */
export const Photo = () => (
  <svg viewBox="0 0 384 264" role="img" aria-label="Lumo Highlands">
    <image href={landscapes[6].src} width="470" height="264" x="-43" preserveAspectRatio="xMidYMid slice" />
    <path d="M121 119v27h31M162 119v27h28v-27M201 149v-27h32v27M217 122v27M244 122h23v24h-23Z" fill="none" stroke="#fff" strokeWidth="5" />
  </svg>
)
