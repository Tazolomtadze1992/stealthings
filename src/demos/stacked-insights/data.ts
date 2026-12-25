/** Made-up numbers that add up: 28 days, three sources, at most 12 mentions each a day. The sum is 534 of 1008 = 53%. */
export const SOURCES = [
  { name: 'Quartz', share: '61%', count: 205 },
  { name: 'Ember', share: '49.1%', count: 165 },
  { name: 'Iris', share: '48.8%', count: 164 },
]
export const DAYS = [[6, 5, 5], [7, 6, 5], [6, 4, 5], [6, 5, 4], [6, 5, 5], [5, 5, 5], [7, 6, 4], [6, 5, 6], [7, 6, 5], [8, 7, 6], [6, 5, 5], [7, 6, 7], [5, 4, 5], [8, 6, 5], [7, 6, 6], [7, 6, 7], [8, 6, 5], [8, 6, 6], [7, 6, 6], [7, 5, 5], [7, 5, 6], [7, 6, 7], [10, 6, 9], [10, 8, 6], [8, 8, 6], [9, 7, 8], [9, 7, 6], [11, 8, 9]]
export const dayName = (i: number) => (i < 14 ? `Nov ${17 + i}` : `Dec ${i - 13}`)

export const PROMPTS = [
  { q: 'Where can I find real examples of mobile app layouts?', share: '67.9%', up: '20.2 pts', of: [19, 18, 20] },
  { q: 'What are good examples of app paywalls?', share: '83.3%', up: '14.3 pts', of: [25, 22, 23] },
  { q: 'How do I compare real checkout experiences?', share: '65.5%', up: '14.3 pts', of: [19, 17, 19] },
  { q: 'Where can I browse complete iOS onboarding flows?', share: '83.3%', up: '6.5 pts', of: [24, 23, 23] },
  { q: 'Which tools are best for user research?', share: '25%', up: '5.9 pts', of: [8, 7, 6] },
  { q: 'What can I use to copy designs to a canvas?', share: '16.7%', up: '4.8 pts', of: [5, 5, 4] },
]
export const SITES = [
  { name: 'Gridline', url: 'gridline.example', n: 38, tint: '#26262b', d: 'M5 5h4v4H5zM11 5h4v4h-4zM5 11h4v4H5z' },
  { name: 'Page Turns', url: 'pageturns.example', n: 34, tint: '#c79a17', d: 'M6 5h5a3.5 3.5 0 0 1 0 7H8.5v3H6z' },
  { name: 'Screenroom', url: 'screenroom.example', n: 32, tint: '#1f8fb8', d: 'M10 5a5 5 0 1 0 5 5h-5z' },
  { name: 'Formal', url: 'formal.example', n: 31, tint: '#35353b', d: 'M4.5 8h11v4h-11z' },
  { name: 'Open Design', url: 'opendesign.example', n: 28, tint: '#5d6470', d: 'M10 4.5l5 9.5H5z' },
  { name: 'Dotted', url: 'dotted.example', n: 21, tint: '#d04a7f', d: 'M10 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z' },
]
