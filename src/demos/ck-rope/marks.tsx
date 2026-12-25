import type { ReactNode } from 'react'

/** Eleven made-up marks, 24 by 24, in the size and weight of real login logos. */
export type Mark = { name: string; art: ReactNode }
const petal = 'M11.500 11.500v-9a9 9 0 0 0-9 9z'
export const MARKS: Mark[] = [
  { name: 'Slate', art: <path d="M3 20 9.500 4h4L7 20zM11 20l6.500-16h3.500l-6.500 16z" fill="#111" /> },
  { name: 'Layers', art: <path d="m12 2.500 9 5-9 5-9-5zM3 12.500l2.500-1.400L12 14.700l6.500-3.600 2.500 1.400-9 5zM3 17l2.500-1.400L12 19.200l6.500-3.600L21 17l-9 5z" fill="#1f8ced" /> },
  { name: 'Harbor', art: <><rect x="2" y="2" width="20" height="20" rx="3" fill="#0f7fb8" /><circle cx="8" cy="8" r="2" fill="#fff" /><path d="M5.500 16.500c2.200-3 4.300-3 6.500 0s4.300 3 6.500 0M14 8h4" stroke="#fff" strokeWidth="2.600" /></> },
  { name: 'Cirrus', art: <path d="M7 19a5 5 0 0 1-.9-9.920A6.500 6.500 0 0 1 18.600 10 4.600 4.600 0 0 1 17.500 19zM12 11a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" fill="#5b63ee" fillRule="evenodd" /> },
  { name: 'Quarter', art: <><path d={petal} fill="#f2694a" /><path d={petal} fill="#4cb563" transform="rotate(90 12 12)" /><path d={petal} fill="#f5b82e" transform="rotate(180 12 12)" /><path d={petal} fill="#2f8ff0" transform="rotate(270 12 12)" /></> },
  { name: 'Halden', art: <g strokeWidth="5.200">{['#7b5cf5', '#f0567a', '#f7a934', '#22b8a6'].map((c, i) => <path key={c} d="M12 3.100a8.900 8.900 0 0 1 8.900 8.900" stroke={c} transform={`rotate(${i * 90 + 45} 12 12)`} />)}</g> },
  { name: 'Summit', art: <><circle cx="12" cy="12" r="10.500" fill="#000" /><path d="m4.500 17.500 5-8 2.700 4.200L14 11l5.500 6.500a10.500 10.500 0 0 1-15 0z" fill="#fff" /></> },
  { name: 'Dusk', art: <path d="M2.200 9.500a10.300 10.300 0 0 1 19.600 0zM1.700 11.200h20.600v2.300H1.700zM2.200 15.200h19.600l-1 2H3.200zM4.600 19h14.800a10.300 10.300 0 0 1-14.800 0z" fill="#5c64cf" /> },
  { name: 'Folio', art: <><path d="M5 2.500h10L20 7.500v14H5z" fill="#fff" stroke="#000" strokeWidth="1.800" strokeLinejoin="round" /><path d="M8.500 11h8M8.500 14h8M8.500 17h5" stroke="#000" strokeWidth="1.800" /></> },
  { name: 'Drift', art: <><path d="M2 20c5 0 6-6 6.500-10L13 20z" fill="#1d63d8" /><path d="M9 3c6 2 8 9 13 17h-8C12 13 10 9 9 3z" fill="#2f86ff" /></> },
  { name: 'Relay', art: <><path d="M6 6.500 12 12l6-6M12 12v6.500" stroke="#ff7a59" strokeWidth="2.400" /><circle cx="5.500" cy="6" r="2.800" fill="#ff7a59" /><circle cx="18.500" cy="5.500" r="2.800" fill="#ff7a59" /><circle cx="12" cy="19" r="2.800" fill="#ff7a59" /><circle cx="12" cy="12" r="2.200" fill="#ff7a59" /></> },
]
export const MarkIcon = ({ mark, size = 24 }: { mark: Mark; size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">{mark.art}</svg>
