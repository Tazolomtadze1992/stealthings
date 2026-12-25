/**
 * The big logo. Rounded tiles on a 3 by 4 board, some joined by a short neck, about as big, as thick and as soft as the original's.
 * To use another logo: put its path in place of `shape` and keep the size (about 324 x 410). The light does the rest.
 */
const TILE = 88, GAP = 20, STEP = TILE + GAP, ROUND = 19, NECK = 25 // NECK is half the width of a neck where it meets the tile
const TILES = [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2], [1, 1], [1, 2], [2, 2], [1, 3], [2, 3]]
const ACROSS = [[0, 0], [1, 0], [1, 3]], DOWN = [[0, 0], [0, 1], [1, 1]] // this tile is joined to the next one to the right / below
const g = GAP + 2 // necks reach one pixel into both tiles, so no seam shows
const shape = (
  <>
    {TILES.map(([c, r]) => <rect key={`${c}${r}`} x={c * STEP} y={r * STEP} width={TILE} height={TILE} rx={ROUND} />)}
    {ACROSS.map(([c, r]) => <path key={`a${c}${r}`} d={`M${c * STEP + TILE - 1} ${r * STEP + TILE / 2 - NECK}a${g / 2} ${g / 2} 0 0 0 ${g} 0v${2 * NECK}a${g / 2} ${g / 2} 0 0 0 ${-g} 0z`} />)}
    {DOWN.map(([c, r]) => <path key={`d${c}${r}`} d={`M${c * STEP + TILE / 2 - NECK} ${r * STEP + TILE - 1}a${g / 2} ${g / 2} 0 0 1 0 ${g}h${2 * NECK}a${g / 2} ${g / 2} 0 0 1 0 ${-g}z`} />)}
  </>
)

/** `shade` is only the shadow around the logo, the other one is the white body with a light top edge and a dark bottom edge. */
export function Mark({ shade }: { shade?: boolean }) {
  return (
    <svg className={`ck-start-mark${shade ? ' is-shade' : ''}`} viewBox="0 0 410 410" fill="#fff" aria-hidden="true">
      {!shade && (
        <defs>
          <radialGradient id="ck-start-body" cx="0" cy="0" r="1" gradientTransform="matrix(0 403.643 -318.977 0 162 0)" gradientUnits="userSpaceOnUse">
            <stop offset="0.415" stopColor="#f7f7f8" /><stop offset="1" stopColor="#fff" />
          </radialGradient>
          <filter id="ck-start-edge" x="-10" y="-10" width="430" height="440" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feOffset in="SourceAlpha" dy="2" /><feGaussianBlur stdDeviation="1.5" /><feComposite in2="SourceAlpha" operator="arithmetic" k2="-1" k3="1" result="top" />
            <feFlood floodColor="#fff" /><feComposite in2="top" operator="in" result="light" />
            <feOffset in="SourceAlpha" dy="-1" /><feGaussianBlur stdDeviation="1.5" /><feComposite in2="SourceAlpha" operator="arithmetic" k2="-1" k3="1" result="low" />
            <feFlood floodColor="#000" floodOpacity="0.1" /><feComposite in2="low" operator="in" result="dark" />
            <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="light" /><feMergeNode in="dark" /></feMerge>
          </filter>
        </defs>
      )}
      <g filter={shade ? undefined : 'url(#ck-start-edge)'} fill={shade ? undefined : 'url(#ck-start-body)'}>{shape}</g>
    </svg>
  )
}

/** Two slanted beams, cyan and violet. Laid over everything as an "overlay", which leaves white white and only colours the greys. */
export function Glow() {
  return (
    <svg className="ck-start-glow" viewBox="0 0 1463 1112" fill="none" strokeLinecap="round" aria-hidden="true">
      <defs>
        <linearGradient id="ck-start-cyan" x1="400" y1="370" x2="800" y2="800" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5de3ff" /><stop offset="0.45" stopColor="#5de3ff" stopOpacity="0.74" /><stop offset="1" stopColor="#5de3ff" stopOpacity="0.44" />
        </linearGradient>
        <linearGradient id="ck-start-violet" x1="760" y1="420" x2="1060" y2="690" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6b48ff" stopOpacity="0.4" /><stop offset="0.45" stopColor="#6876ff" stopOpacity="0.27" /><stop offset="1" stopColor="#62b4ff" stopOpacity="0.04" />
        </linearGradient>
        <filter id="ck-start-soft" x="0" y="0" width="1463" height="1112" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="34" /></filter>
      </defs>
      <path d="M668 306 1030 646" stroke="url(#ck-start-violet)" strokeWidth="236" filter="url(#ck-start-soft)" />
      <path d="M200 204 796 806" stroke="url(#ck-start-cyan)" strokeWidth="250" filter="url(#ck-start-soft)" />
    </svg>
  )
}
