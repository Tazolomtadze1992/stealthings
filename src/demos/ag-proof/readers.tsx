/** The catalogue both lists read from: made-up makers, models and card types, plus a small drawing for each. */
export type Reader = { maker: string; model: string; tag: string; art: number }

const CATALOGUE: [string, string, string[]][] = [
  ['Norda', 'Seal', ['Slim 20', 'Slim 40', 'Slim 20K', 'Slim 40K', 'Slim 40T']],
  ['Norda', 'Seal', ['Multipass SE R10', 'Multipass SE RMK40', 'Multipass SE RMP40', 'Multipass SE RP40', 'Multipass SE RP15', 'Multipass SE RPK40']],
  ['Luvium', 'Seal', ['Rondo', 'Touch']],
  ['Sprig', 'Fireline', ['Kite', 'Zenith', 'Uno', '3-in-1', 'Standard Duty Cylinder', 'Heavy Duty Deadbolt']],
  ['Pontis', 'Fireline', ['Tap 50', 'Tap 100', 'Tap 25']],
  ['Ekkart', 'Fireline', ['Secura MU20', 'Secura SG30', 'Secura SQ80', 'TN4 MultiBand 2 BLE', 'TN4 MultiBand 2 LF HF', 'TN4 MultiBand 2 HF', 'TN4 MultiBand 3 BLE', 'TN4 MultiBand 3 LF HF', 'TN4 USB Front Reader', 'TN4 Slim', 'TN4 Compact']],
  ['Farholm', 'Fireline', ['CS-35L', 'CS-6.2L', 'CS-6.4L']],
  ['Stela', 'Fireline', ['Architect One Mullion', 'Architect Reader', 'Architect QR Code', 'Architect Keypad', 'Architect Wide']],
  ['Ovando', 'Seal', ['Arc Mini', 'Arc Wall', 'Arc Keypad', 'Arc Outdoor']],
  ['Brisk', 'Plus', ['Gate 1', 'Gate 2', 'Gate 2 Keypad', 'Lift Panel', 'Desk USB']],
  ['Quillon', 'Plus', ['B100 Narrow', 'B100 Wide', 'B200 Keypad', 'B300 Turnstile']],
]
export const READERS: Reader[] = CATALOGUE.flatMap(([maker, tag, models], m) => models.map((model, i) => ({ maker, model, tag, art: m * 5 + i })))
export const nameOf = (r: Reader) => `${r.maker} ${r.model}`

const LIGHT = ['#3275ff', '#e5484d', '#30a46c', '#8e8c99']
const SHAPE = [[46, 92, 8], [64, 92, 10], [60, 60, 12], [38, 100, 14], [70, 84, 6]]

/** A wall reader, drawn. Shape, light and keys follow its number. */
export function ReaderArt({ n, label }: { n: number; label?: string }) {
  const [w, h, r] = SHAPE[n % 5], x = 50 - w / 2, y = 58 - h / 2, light = LIGHT[(n * 7 + 1) % 4], pale = n % 6 === 4, keys = n % 5 === 1 || n % 5 === 4
  const line = pale ? '#9a9aa6' : '#8b8b97'
  return (
    <svg viewBox="0 0 100 116" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <rect x={x + 3} y={y + 6} width={w - 6} height={h} rx={r} fill="#26262b" opacity=".08" />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={pale ? '#e9e9ec' : '#2b2b31'} />
      <rect x={x} y={y} width={w * 0.5} height={h} rx={r} fill={pale ? '#f6f6f8' : '#3a3a42'} />
      <rect x={x + w * 0.25} y={y} width={w * 0.5} height={h} fill={pale ? '#f0f0f2' : '#333339'} />
      <rect x={50 - w * 0.28} y={y + 7} width={w * 0.56} height="3" rx="1.5" fill={light} />
      {keys
        ? Array.from({ length: 12 }, (_, k) => <circle key={k} cx={50 + ((k % 3) - 1) * 13} cy={y + 26 + Math.floor(k / 3) * 13} r="3.4" fill="none" stroke={line} />)
        : [5, 10, 15].map((q) => <path key={q} d={`M${42 + q * 0.6} ${58 - q * 0.8}a${q} ${q} 0 0 1 0 ${q * 1.6}`} fill="none" stroke={line} strokeWidth="1.8" strokeLinecap="round" />)}
    </svg>
  )
}
