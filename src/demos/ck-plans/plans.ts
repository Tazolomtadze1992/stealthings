/** A line is text with, here and there, a dotted word that explains itself. */
export type Feature = { text: (string | { term: string; note: string })[]; sub?: string; tiers?: [string, string][] }
/** `price` is a word, or [monthly, yearly]. */
type Plan = { name: string; price: string | [number, number]; note?: string; about: string; button: string; lit?: boolean; intro: string; features: Feature[] }

const line = (...text: string[]): Feature => ({ text })
const seat = { term: 'MAU', note: 'A monthly active user is a person who comes back to your app at least one day after signing up. People who never return are not billed.' }

export const PLANS: Plan[] = [
  {
    name: 'Starter', price: 'Free', note: 'No credit card needed', about: 'Everything you need to get going.', button: 'Start building for free', lit: true, intro: 'Included in Starter:',
    features: [line('Up to 3 team seats'), line('Unlimited projects'), { text: ['40,000 ', seat, ' limit per app'] }, line('Up to 5 preview links'), { text: ['Hosted pages and widgets for sign-up, sign-in, and profile'], sub: '+ most of the basics' }, line('Custom domain')],
  },
  {
    name: 'Pro', price: [30, 24], about: 'Grow with every feature switched on.', button: 'Upgrade to Pro plan', intro: 'Everything in Starter, plus:',
    features: [
      { text: ['40,000 ', seat, ' included per app'], sub: 'Additional $0.03/mo each', tiers: [['40,001 to 100,000', '$0.03/mo each'], ['100,001 to 1,000,000', '$0.02/mo each'], ['1,000,001 and more', '$0.01/mo each']] },
      { text: ['1 ', { term: 'SSO connection', note: 'One link to a company that signs in its people with its own accounts.' }, ' included'], sub: 'Additional $60/mo each', tiers: [['2 to 10', '$60/mo each'], ['11 to 50', '$45/mo each'], ['51 and more', '$25/mo each']] },
      line('Remove our branding'), line('Two-step sign-in (MFA)'), { text: ['Extra domains'], sub: 'Additional $12/mo each' }, line('Custom session length'),
    ],
  },
  {
    name: 'Business', price: [320, 260], about: 'Handle compliance and larger teams.', button: 'Upgrade to Business plan', intro: 'Everything in Pro, plus:',
    features: [{ text: ['10 team seats included'], sub: 'Additional $18/mo each' }, line('SOC2 report'), line('Detailed team roles'), line('Company sign-in for the team'), { text: [{ term: 'Priority support', note: 'Your tickets are answered before those of the Starter and Pro plans.' }] }, { text: ['Project and admin logs'], sub: '30 days of history' }],
  },
  {
    name: 'Enterprise', price: 'Custom', note: 'Only billed annually', about: 'Tailored setup and guarantees.', button: 'Talk to sales', intro: 'Everything in Business, plus:',
    features: [line('Discounts for yearly volume'), line('99.99% uptime promise'), { text: ['Premium support options'], sub: 'Your own technical contact and promised answer times' }, line('Private chat channel'), { text: ['Project and admin logs'], sub: 'History as long as you want' }, line('Moving in with hands-on help')],
  },
]
