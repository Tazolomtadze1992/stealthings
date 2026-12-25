/** Made-up price history of a made-up coin. `days` counts back from today, `at` gives the price on that day. */
export const ENTRY = 61.437

// [days ago, price]. The last 25 days are drawn in more detail, because the closest view shows only those.
const PTS: [number, number][] = [
  [400, 21], [372, 24], [350, 20], [330, 23], [312, 19.5], [298, 20.5], [288, 17.8], [280, 20], [272, 15.5], [264, 22], [252, 19.5], [240, 23], [230, 35], [222, 33.5], [212, 37], [200, 34], [192, 37.2], [183, 33.8],
  [176, 48], [170, 52], [163, 74], [157, 57], [149, 73.6], [144, 64], [135, 71], [126, 69.8], [118, 60.5], [112, 53], [105, 51.4], [99, 55], [92, 55.6], [88, 70], [84, 83.5], [79, 86], [74, 92.5], [70, 91],
  [65, 82.4], [60, 98], [56, 101.6], [51, 97.6], [46, 96.8], [43, 98.2], [40, 89.4], [37, 86], [34, 87.4], [32, 83.2], [29.5, 93.2], [27, 90.2], [25, 88.9],
  [24.2, 85.7], [22.8, 86.8], [21.8, 85.3], [20.4, 77.6], [19.2, 79.8], [17.8, 80.3], [16, 78.5], [15, 73.7], [14.4, 76.6], [13.3, 73.4], [12.2, 74], [11.1, 71.6], [9.8, 74.8], [9, 69.3], [8, 64.7], [7.2, 68.2],
  [6.4, 66.6], [5.4, 70.2], [4.6, 69.4], [3.8, 69.1], [3, 67.8], [2.2, 68.8], [1.5, 68.4],
]
// The last day, hour by hour.
const DAY = [67.1, 67, 68.6, 67.3, 66.1, 66.6, 65.6, 66.4, 66.2, 66.1, 65.5, 65, 65.4, 65.5, 64.9, 64.6, 65.1, 65.3, 65.4, 65, 64.9, 64.8, 64.2, 63.6, 62.6, 63.3, 63.4, 62.2, ENTRY]
const ALL: [number, number][] = [...PTS, ...DAY.map((p, i): [number, number] => [1 - i / (DAY.length - 1), p])]

/** Points of the line for a window of `days`, oldest first: [days ago, price]. The first one sits exactly on the edge. */
export function line(days: number): [number, number][] {
  const i = ALL.findIndex(([d]) => d < days)
  const [[d0, p0], [d1, p1]] = [ALL[i - 1], ALL[i]]
  const rest = ALL.slice(i)
  return [[days, p0 + ((p1 - p0) * (d0 - days)) / (d0 - d1)], ...(days > 3 ? rest.filter(([d], k) => d >= 1 || k === rest.length - 1 || Math.round(d * 28) % 9 === 0) : rest)]
}

const lerp = (list: number[], x: number) => { const i = Math.min(list.length - 2, Math.floor(x)); return list[i] + (list[i + 1] - list[i]) * (x - i) }

/** How far the limit is, as a share of the price. 10 gives 0.053, 2 gives 0.474, as in the original. */
export const away = (lev: number) => (1 / lev - 0.05) / 0.95
/** How many days the chart shows for each setting from 1 to 10. Further away needs a longer look back. */
export const daysFor = (lev: number) => lerp([345, 290, 236, 205, 186, 166, 124, 86, 46, 25], lev - 1)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const dateLabel = (daysAgo: number, long: boolean) => {
  const d = new Date(Date.UTC(2026, 10, 20) - daysAgo * 864e5)
  return `${MONTHS[d.getUTCMonth()]} ${long ? d.getUTCFullYear() : d.getUTCDate()}`
}
export const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(n).toFixed(2)}`
/** Up to three decimals, no trailing zeros: $61.45, $101. */
export const price = (n: number) => `$${+n.toFixed(3)}`
