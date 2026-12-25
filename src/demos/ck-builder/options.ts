export type Option = { id: string; name: string; colour: string; path: string }

/** The three ways that need a field. */
export const FIELDS: Option[] = [
  { id: 'email', name: 'Email', colour: '#131316', path: 'M1 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2L8 8.500 1 5Zm0 1.700V11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6.700l-7 3.500-7-3.500Z' },
  { id: 'phone', name: 'Phone number', colour: '#131316', path: 'M2 3.500A1.500 1.500 0 0 1 3.500 2h.9c.7 0 1.300.5 1.500 1.200l.3 1.400c.1.600-.1 1.200-.6 1.500l-.7.500a8 8 0 0 0 4.500 4.500l.5-.7c.3-.5.900-.7 1.500-.6l1.400.3c.7.200 1.200.800 1.200 1.500v.9a1.500 1.500 0 0 1-1.500 1.500C6.700 14 2 9.300 2 3.500Z' },
  { id: 'username', name: 'Username', colour: '#131316', path: 'M8 15A7 7 0 1 0 8 1a7 7 0 0 0 0 14Zm0-7.500a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400Zm-4 3.700C4.800 9.700 6.300 9 8 9s3.200.7 4 2.200A5.300 5.300 0 0 1 8 13a5.300 5.300 0 0 1-4-1.800Z' },
]

/** Twenty-four made-up companies with simple marks, 16 by 16. */
export const COMPANIES: Option[] = ([
  ['Orbit', '#e5484d', 'M8 1a7 7 0 1 0 7 7H8V5.500h2.500A7 7 0 0 0 8 1Zm0 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z'],
  ['Fennel', '#1b7ff2', 'M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1ZM5 5h6v2H7v1.500h3v2H7V13H5V5Z'],
  ['Quince', '#131316', 'M8 4c1-3 3-3 3-3s0 2-2 3.200c3-.7 5 1 5 4S11.500 15 8 15s-6-3.800-6-6.800 2.500-5 6-4.200Z'],
  ['Hangar', '#131316', 'M8 1 1 6v9h4V9h6v6h4V6L8 1Z'],
  ['Tandem', '#6264d9', 'M5.500 2a4 4 0 0 0-2 7.500V14h4V9.500A4 4 0 0 0 5.500 2Zm6 3a3 3 0 0 0-1.500 5.600V14h3v-3.400A3 3 0 0 0 11.500 5Z'],
  ['Marble', '#0f9d76', 'M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm0 2a5 5 0 0 1 4.800 3.500L4 11A5 5 0 0 1 8 3Z'],
  ['Lumen', '#f2a100', 'M7 1h2v3H7V1Zm0 11h2v3H7v-3ZM1 7h3v2H1V7Zm11 0h3v2h-3V7ZM8 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z'],
  ['Kite', '#d6409f', 'M8 1 14 7 8 15 2 7l6-6Zm-.8 3.600L4.500 7h2.700V4.600Zm1.600 0V7h2.700L8.800 4.600Z'],
  ['Rally', '#e54d2e', 'M2 1h2v1h10l-2 3.500L14 9H4v6H2V1Z'],
  ['Drift', '#00a2c7', 'M1 4c3-3 5 1 7 0s4-2 7-1v3c-3-1-5 1-7 1S4 5 1 7V4Zm0 6c3-3 5 1 7 0s4-2 7-1v3c-3-1-5 1-7 1s-4-2-7 0v-3Z'],
  ['Nectar', '#ffb224', 'M4.500 2h7L15 8l-3.500 6h-7L1 8l3.500-6ZM8 5.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z'],
  ['Pixel', '#7c3aed', 'M1 1h6v6H1V1Zm8 0h6v6H9V1ZM1 9h6v6H1V9Zm10 0h4v4h-4V9Z'],
  ['Harbor', '#0b68cb', 'M7 1h2v3h3v2H9v6.500c2-.3 3.500-1.500 4-3.500h2c-.5 4-3.500 6-7 6s-6.500-2-7-6h2c.5 2 2 3.200 4 3.500V6H4V4h3V1Z'],
  ['Comet', '#131316', 'M10.500 1.500a4 4 0 1 1-3 6.700L2 14l-1-1 5.800-5.500a4 4 0 0 1 3.700-6Z'],
  ['Sprout', '#30a46c', 'M7 15V9C3 9 1 7 1 3c4 0 6 1.500 7 4 .5-2.500 3-5 7-5 0 4.500-2 7-6 7v6H7Z'],
  ['Cobalt', '#1e40ff', 'M3 1h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2Zm2 4v6h6V5H5Z'],
  ['Ember', '#f76808', 'M8.500 1c.5 3 4.500 4.500 4.500 9a5 5 0 0 1-10 0c0-2 1-3.500 2-4.500 0 1.500.5 2.500 1.500 3C6 6 7 3 8.500 1Z'],
  ['Juniper', '#2b9a66', 'M8 1l3.500 4.500H10L13 9.500h-2l3 4H9V15H7v-1.500H2l3-4H3l3-4H4.500L8 1Z'],
  ['Pebble', '#8d8d98', 'M5 3c4-2.500 10 0 10 5s-4 6-8 5.500S1 11 1 8s2-4 4-5Z'],
  ['Relay', '#e93d82', 'M1 5h9V2l5 4.500L10 11V8H1V5Zm0 6h6v3H1v-3Z'],
  ['Saffron', '#c98a00', 'M8 1l1.800 4.500L14.500 4 12 8l2.500 4-4.700-1.500L8 15l-1.800-4.500L1.500 12 4 8 1.500 4l4.700 1.500L8 1Z'],
  ['Tundra', '#5b8def', 'M1 13 6 4l3 5 1.500-2.500L15 13H1Z'],
  ['Willow', '#4d7c0f', 'M8 15C3 13 2 9 3 3c5 0 9 2 10 5s-1 6-5 7Zm-1-3c.5-2-.5-4-2-6 3 1 4 3.500 3.500 6H7Z'],
  ['Zephyr', '#8145b5', 'M2 2h12v3L6.500 12H14v2H2v-3l7.500-7H2V2Z'],
] as const).map(([name, colour, path]) => ({ id: name.toLowerCase(), name, colour, path }))

export const START = ['email', 'orbit']
/** How many buttons fit in a row for a given number of companies, so no row looks lonely. */
export const perRow = (n: number) => (n <= 6 ? n : n <= 8 ? 4 : n <= 10 ? 5 : n <= 12 ? 6 : n === 13 ? 5 : n === 14 ? 4 : n <= 16 ? 6 : n === 17 ? 5 : n === 19 ? 5 : 6)
