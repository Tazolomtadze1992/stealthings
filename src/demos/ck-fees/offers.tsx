import type { ReactNode } from 'react'

export type Fee = 'all' | 'billing' | 'card'
export type Offer = { name: string; logo: ReactNode; all: string; billing: string; card: string; link?: boolean; via?: string; tip?: string }

/** Made-up companies and made-up numbers. "All in" is the first two added together. */
export const OFFERS: Offer[] = [
  { name: 'Tessera', billing: '0.6%', card: '2.8% + $0.25', all: '3.4% + $0.25', via: 'via Cordel', logo: <><svg viewBox="0 0 32 32"><path d="M8 1h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-1v1a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V8a7 7 0 0 1 7-7Z" opacity="0.6" /><rect x="20" y="1" width="11" height="11" rx="3.500" /><path d="M23 14h5a3 3 0 0 1 3 3v7a7 7 0 0 1-7 7H4a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3h13a3 3 0 0 0 3-3 3 3 0 0 1 3-3Z" /></svg><b style={{ fontWeight: 700, fontSize: 21, letterSpacing: '-0.03em' }}>tessera</b></> },
  { name: 'Cordel', billing: '0.6%', card: '2.8% + $0.25', all: '3.4% + $0.25', link: true, logo: <b style={{ fontWeight: 700, fontSize: 22, letterSpacing: '-0.06em' }}>cordel</b> },
  { name: 'Vantle', billing: '0.5%', card: '4.2% + $0.35', all: '4.7% + $0.35', link: true, tip: 'Takes care of sales tax and other services too, see', logo: <><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.300"><circle cx="10" cy="10" r="9" /><path d="M4 4c4 2 8 2 12 0M4 16c4-2 8-2 12 0M10 1v18" /></svg><b style={{ fontWeight: 400, fontSize: 19, letterSpacing: '-0.02em' }}>Vantle</b></> },
  { name: 'Oskra', billing: 'N/A', card: '5.1% + $0.40', all: '5.1% + $0.40', link: true, tip: 'Sells in your name and pays the taxes for you, see', logo: <><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round"><path d="M10 3v14M3 10h14" /></svg><b style={{ fontWeight: 500, fontSize: 21, letterSpacing: '-0.05em' }}>oskra</b></> },
]
