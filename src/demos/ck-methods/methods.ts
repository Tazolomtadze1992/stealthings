/** The nine ways in. `cursor` is where the arrow stands while waiting, typing and pressing, in px from the middle of the form. `ms` is how long each of the three lasts. Together they are the time the site gives this way. */
export type Mark = 'orbit' | 'kite' | 'lumen' | 'vault' | 'prism' | 'onyx'
export type Method = { label: string; social?: Mark[]; field: string; hint: string; types?: string; speed?: number; phone?: boolean; passkey?: boolean; press?: 'continue' | 'passkey'; ms: [number, number, number]; cursor: [number, number][] }

const mail = { field: 'Email address', hint: 'Enter your email address', types: 'maya@example.com', speed: 45 }
const social: Mark[] = ['orbit']

export const METHODS: Method[] = [
  { label: 'Email', social, ...mail, passkey: true, press: 'continue', ms: [1200, 1500, 3500], cursor: [[96, -48], [96, -16], [96, 64]] },
  { label: 'Phone', field: 'Phone number', hint: 'Enter your phone number', types: '(303)-555-0142', speed: 50, phone: true, passkey: true, press: 'continue', ms: [1200, 1500, 6800], cursor: [[96, -48], [96, -48], [96, 0]] },
  { label: 'Username', social, field: 'Username', hint: 'Enter your username', types: 'mayalindon', speed: 40, passkey: true, press: 'continue', ms: [1200, 1500, 4500], cursor: [[96, -8], [96, -8], [96, 48]] },
  { label: 'Social SSO', social: ['orbit', 'kite', 'lumen'], ...mail, types: undefined, ms: [1000, 1000, 500], cursor: [[-96, 0], [-96, 0], [-96, 0]] },
  { label: 'Enterprise SSO', ...mail, press: 'continue', ms: [500, 1000, 2500], cursor: [[96, -16], [96, -16], [96, 48]] },
  { label: 'Passkey', social, ...mail, passkey: true, press: 'passkey', ms: [1000, 1500, 6500], cursor: [[96, 0], [96, 0], [0, 108]] },
  { label: 'OTP', social, ...mail, press: 'continue', ms: [1000, 1500, 10100], cursor: [[96, 16], [96, 16], [96, 80]] },
  { label: 'Magic Link', social, ...mail, press: 'continue', ms: [1000, 1200, 9000], cursor: [[96, 16], [96, 16], [96, 72]] },
  { label: 'Web3 Wallet', social: ['vault', 'prism', 'onyx'], ...mail, types: undefined, ms: [1000, 1000, 1500], cursor: [[-96, 0], [-96, 0], [-96, 0]] },
]

export const NAMES: Record<Mark, string> = { orbit: 'Orbit', kite: 'Kite', lumen: 'Lumen', vault: 'Vault', prism: 'Prism', onyx: 'Onyx' }
