import { useId, type ReactNode } from 'react'

/** Four drawn people, 72 by 84. Drawn instead of photographed: the board needs cut-out heads on one shared background. */
type Look = { skin: [light: string, mid: string, dark: string]; hair: [string, string]; top: [string, string]; lips: string; brow: string; back?: ReactNode; front: ReactNode; beard?: ReactNode; collar?: ReactNode; smile?: boolean }

const LOOKS: Look[] = [
  // Short hair, full beard, blue knit
  { skin: ['#a96e4a', '#8a5437', '#5b3323'], hair: ['#2b211e', '#120d0c'], top: ['#6f9ac8', '#456f9f'], lips: '#7c4336', brow: '#17100e', smile: true,
    front: <path d="M24.4 27.5C23.6 16 27.5 9.5 36.2 9.5S48.7 16 47.7 27.5C47.2 24 46.7 21.7 45.5 19.9 40 18.4 32.3 18.4 26.7 19.9 25.5 21.7 24.9 24 24.4 27.5Z" />,
    beard: <path d="M24.9 32C25.4 43.5 29.7 50.2 36.1 50.2S46.8 43.5 47.3 32C46.4 35.9 45.4 38 43.5 38.3 41 37.3 38.8 37.1 36.1 37.7 33.4 37.1 31.2 37.3 28.7 38.3 26.8 38 25.8 35.9 24.9 32Z" />,
    collar: <path d="M27.5 58.6C31 63.5 41.5 63.5 44.8 58.6" fill="none" stroke="#35597f" strokeWidth="1.7" /> },
  // Long dark hair, pale top
  { skin: ['#f7d8c1', '#eabf9f', '#c08f70'], hair: ['#3a2b29', '#171011'], top: ['#e6dbe6', '#c3b2c9'], lips: '#c0625c', brow: '#4a3630', smile: true,
    back: <path d="M23.5 30C22.5 15.5 28.5 9.7 36.3 9.7S50.3 15.5 49.2 30C49 38 50.7 46 51.6 53.5 47 59 26 59 21.2 54.5 22.6 46.5 23.7 38 23.5 30Z" />,
    front: <path d="M24.9 30C24.4 19 29 12.7 35.3 12.7 43.5 12.7 48 19 47.3 30.5 46.8 25.5 44.3 20.7 38 17.4 34.5 21 27 23.4 24.9 30Z" />,
    collar: <path d="M26.3 59.5C30.5 65.7 42 65.7 46.2 59.5" fill="none" stroke="#a995b1" strokeWidth="1" /> },
  // Short bleached curls, light blue shirt
  { skin: ['#c58a62', '#a66c48', '#6f422b'], hair: ['#f0e4cf', '#b59f81'], top: ['#cde5f4', '#94bfdc'], lips: '#8f4a41', brow: '#5e4030',
    front: <><path d="M24 26.5C21.3 22.7 22.3 18 25.2 16.3 25.6 12.3 29.7 9.5 32.7 10 35.7 7.5 40.5 8.3 42.2 10.7 46.2 11.3 48.4 14.3 47.9 17.4 50.3 20 49.6 24.3 48 26.7 47.7 23.7 46.6 21.7 44.7 20.7 39 19 32.5 19.2 27.3 20.9 25.5 22 24.5 23.7 24 26.5Z" /><g fill="#8f795c" opacity="0.35"><circle cx="28.5" cy="15.5" r="1.6" /><circle cx="33.5" cy="13" r="1.7" /><circle cx="38.7" cy="14.5" r="1.6" /><circle cx="43.5" cy="15.3" r="1.7" /><circle cx="36" cy="17.2" r="1.3" /></g></>,
    collar: <><path d="M27.8 57 36.2 69.5 31.5 74 24.3 60.5ZM44.6 57 36.2 69.5 40.9 74 48.1 60.5Z" fill="#e4f2fb" stroke="#86b1cf" strokeWidth="0.6" /><path d="M36.2 70v14" stroke="#7faac9" strokeWidth="0.7" /></> },
  // Swept black hair, short beard, dark shirt
  { skin: ['#efc7a4', '#d9a57d', '#a06f4f'], hair: ['#33302f', '#121112'], top: ['#6d7f92', '#40505f'], lips: '#a65a4e', brow: '#1f1a19', smile: true,
    front: <path d="M24.5 28C22.5 17 26.5 9.3 36.5 8.7 45.5 8.7 49.7 15.5 47.7 28 47.2 24.5 46.5 22.5 45.3 20.7 41 20.5 35.5 19.5 31.7 16.8 30 19.5 27.5 20.7 26.3 21.5 25.3 23.5 24.9 25.5 24.5 28Z" />,
    beard: <path d="M25.7 36C27.2 44.5 31 49.6 36.1 49.6S45 44.5 46.5 36C45.5 40.5 43.7 43.4 41.8 43.7 41.5 40.2 39.5 38.9 36.1 38.9S30.7 40.2 30.4 43.7C28.5 43.4 26.7 40.5 25.7 36Z" opacity="0.72" />,
    collar: <><path d="M28 57.5 36.2 66 33 70.5 25.5 60.5ZM44.4 57.5 36.2 66 39.4 70.5 46.9 60.5Z" fill="#4d5e6f" stroke="#33414f" strokeWidth="0.5" /><path d="M36.2 66.5V84" stroke="#33414f" strokeWidth="0.7" /></> },
]

export function Portrait({ who }: { who: number }) {
  const l = LOOKS[who], id = useId().replace(/[^\w-]/g, ''), u = (n: string) => `url(#${id}${n})`
  return (
    <svg viewBox="5 3.5 62.6 73" aria-hidden="true">
      <defs>
        <radialGradient id={id + 's'} cx="0.42" cy="0.36" r="0.72"><stop stopColor={l.skin[0]} /><stop offset="0.6" stopColor={l.skin[1]} /><stop offset="1" stopColor={l.skin[2]} /></radialGradient>
        <linearGradient id={id + 'n'} x2="0" y2="1"><stop stopColor={l.skin[2]} /><stop offset="1" stopColor={l.skin[1]} /></linearGradient>
        <linearGradient id={id + 'h'} x1="0.3" x2="0.7" y2="1"><stop stopColor={l.hair[0]} /><stop offset="1" stopColor={l.hair[1]} /></linearGradient>
        <linearGradient id={id + 't'} x1="0.25" x2="0.6" y2="1"><stop stopColor={l.top[0]} /><stop offset="1" stopColor={l.top[1]} /></linearGradient>
        <filter id={id + 'b'} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1" /></filter>
        <clipPath id={id + 'c'}><path d="M24.8 28C24.8 17.5 29 13.5 36.1 13.5S47.4 17.5 47.4 28C47.4 41 42.5 49.3 36.1 49.3S24.8 41 24.8 28Z" /></clipPath>
      </defs>
      {l.back && <g fill={u('h')}>{l.back}</g>}
      <path d="M-1 84C1 71.5 7 65.5 17 62.7 24 60.5 28 58.5 29.5 55.5H42.9C44.4 58.5 48.4 60.5 55.4 62.7 65.4 65.5 71.4 71.5 73.4 84Z" fill={u('t')} />
      <path d="M29.8 43V56C28.8 58.3 27.6 59.2 26.5 59.9 30 65.3 42.4 65.3 45.9 59.9 44.8 59.2 43.6 58.3 42.6 56V43Z" fill={u('n')} />
      {l.collar}
      <ellipse cx="24.6" cy="31.5" rx="1.7" ry="3.3" fill={l.skin[2]} /><ellipse cx="47.6" cy="31.5" rx="1.7" ry="3.3" fill={l.skin[2]} />
      <g clipPath={u('c')}>
        <rect x="20" y="10" width="32" height="42" fill={u('s')} />
        <g filter={u('b')}>
          <path d="M47.5 20C49 34 45 46 36 50.5L50 52Z" fill={l.skin[2]} opacity="0.55" />
          <ellipse cx="30.7" cy="28.6" rx="3.1" ry="1.7" fill={l.skin[2]} opacity="0.45" /><ellipse cx="41.5" cy="28.6" rx="3.1" ry="1.7" fill={l.skin[2]} opacity="0.45" />
          <path d="M37.7 29.5 38.7 35.3 35.5 36.4Z" fill={l.skin[2]} opacity="0.5" />
          <ellipse cx="30" cy="34.5" rx="2.4" ry="1.7" fill={l.skin[0]} opacity="0.6" />
          <rect x="24" y="12" width="24" height="8.5" fill={l.hair[1]} opacity="0.28" />
        </g>
        {l.beard && <g fill={u('h')}>{l.beard}</g>}
      </g>
      <g fill="none" stroke={l.brow} strokeLinecap="round" strokeWidth="1"><path d="M28.2 26.3Q30.7 24.9 33 26M39.2 26Q41.5 24.9 44 26.3" /></g>
      <g fill="#fff" opacity="0.75"><ellipse cx="30.8" cy="29" rx="1.7" ry="0.85" /><ellipse cx="41.4" cy="29" rx="1.7" ry="0.85" /></g>
      <g fill="#1c1312"><circle cx="30.9" cy="28.95" r="0.92" /><circle cx="41.3" cy="28.95" r="0.92" /></g>
      <g fill="none" stroke="#1c1312" strokeLinecap="round" strokeWidth="0.55"><path d="M28.9 28.6Q30.8 27.4 32.6 28.7M39.6 28.7Q41.4 27.4 43.3 28.6" /></g>
      <path d="M34.2 35.7Q36.1 36.9 38 35.7" fill="none" stroke={l.skin[2]} strokeLinecap="round" strokeWidth="0.8" />
      {l.smile
        ? <><path d="M31.9 40.2Q36.1 41.2 40.3 40.2 39 44.1 36.1 44.1T31.9 40.2Z" fill={l.lips} /><path d="M32.9 40.7Q36.1 41.5 39.3 40.7 38.2 42.7 36.1 42.7T32.9 40.7Z" fill="#fffaf5" /></>
        : <path d="M32.8 41.1Q34.8 40 36.1 40.6 37.4 40 39.4 41.1 38 43.1 36.1 43.1T32.8 41.1Z" fill={l.lips} />}
      <g fill={u('h')}>{l.front}</g>
    </svg>
  )
}
