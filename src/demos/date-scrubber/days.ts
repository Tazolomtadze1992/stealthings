import { colour, figures, flowers, landscapes, people, type Photo } from '../../shared/photos'

/** One tick: a day you were somewhere, or the first of a month. */
export type Day = { month: string; day: number; first: boolean }
export type Entry = { tick: number; photo: Photo; w: number; h: number; title: string; who: string }

const YEAR: [string, number[]][] = [
  ['Jan', [6, 14, 20, 27]], ['Feb', [3, 12, 21]], ['Mar', [8, 17, 29]], ['Apr', [5, 19]], ['May', [2, 11, 22, 30]],
  ['Jun', [3, 9, 14, 24, 25]], ['Jul', [5, 9, 18]], ['Aug', [3, 8, 15, 22, 26, 28, 29, 30, 31]],
  ['Sep', [2, 5, 6, 9, 13, 14, 19, 21, 26, 28]], ['Oct', [4, 9, 11, 15, 19, 23]],
]
export const DAYS: Day[] = YEAR.flatMap(([month, days]) => [{ month, day: 1, first: true }, ...days.map((day) => ({ month, day, first: false }))])

// The photos, each with the size it is shown at. Different heights on one floor, like the buildings in the original.
const SHOTS: [Photo, number, number, string][] = [
  [landscapes[6], 188, 78, 'Low Cloud Mountain'], [colour[0], 118, 118, 'Blue Hair'], [landscapes[3], 106, 132, 'Lone Tree'], [flowers[0], 104, 126, 'Night Bloom'],
  [colour[5], 176, 96, 'Yellow Hall'], [people[1], 102, 128, 'Wet Street'], [landscapes[1], 150, 92, 'Cloud Ridge'], [colour[2], 92, 134, 'Cactus House'],
  [figures[6], 88, 128, 'Pleat Tower'], [landscapes[4], 160, 86, 'Gold Slope'], [colour[3], 120, 120, 'Two Vases'], [flowers[4], 98, 122, 'Backlit Garden'],
  [colour[6], 124, 112, 'Paper Garden'], [people[0], 104, 124, 'Wool Collar'], [landscapes[5], 168, 80, 'Red Plain'], [flowers[5], 88, 130, 'Glass Flower'],
  [colour[7], 172, 94, 'Open Eye'], [landscapes[0], 148, 90, 'Dark Hills'], [colour[4], 102, 128, 'Coral Works'], [flowers[1], 110, 116, 'Magnolia Yard'],
  [landscapes[2], 140, 98, 'Long Grass'], [colour[1], 118, 118, 'Fruit Market'], [people[2], 100, 126, 'Half Shadow'], [flowers[3], 96, 124, 'Low Light'],
  [colour[9], 100, 126, 'Knit Stack'],
]
const WHO = ['Nora Lind', 'Sam Ito & 3 others', '', 'Nora Lind', 'Mia Roos & 2 others', 'Leo Park', 'Nora Lind & 6 others', '']

export const ENTRIES: Entry[] = DAYS.flatMap((d, tick) => (d.first ? [] : d.month === 'Jun' && (d.day === 3 || d.day === 25) ? [tick, tick] : [tick]))
  .map((tick, i) => { const [photo, w, h, title] = SHOTS[i % SHOTS.length]; return { tick, photo, w, h, title, who: WHO[(i * 3) % WHO.length] } })
export const START = DAYS.findIndex((d) => d.month === 'Jun' && d.day === 3)
