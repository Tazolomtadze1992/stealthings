// What is on the tiles: photos from the shared list, and a few flat drawings made here so the wall is not all photos.
import { colour, figures, flowers, landscapes } from '../../shared/photos'

const SIZE = 300 // every picture is prepared once at this width, so drawing 100 of them per frame is cheap
export type Picture = { canvas: HTMLCanvasElement; tall: number }

const photos = [
  flowers[0], colour[1], figures[8], flowers[2], colour[8], figures[6], colour[0], landscapes[3], colour[2], flowers[1], colour[3], figures[9], colour[4],
  landscapes[1], flowers[5], colour[6], figures[1], flowers[3], colour[10], landscapes[4], colour[9], figures[4], flowers[4], landscapes[5], figures[11],
]
const TALL = [1.24, 0.82, 1, 0.8, 1.2, 1.02, 0.84] // height divided by width, dealt out in turn

type G = CanvasRenderingContext2D
const fill = (g: G, c: string, d: string) => { g.fillStyle = c; g.fill(new Path2D(d)) }
const line = (g: G, c: string, w: number, d: string) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)) }
/** Each one draws on a 100 by 100 square. */
const drawings: [string, (g: G) => void][] = [
  ['#e0201b', (g) => { fill(g, '#111', 'M20 100V52L34 26L44 44H58L70 22L82 54V100Z'); fill(g, '#ffd800', 'M36 60h9v6h-9zM60 60h9v6h-9z') }],
  ['#fbfbf8', (g) => line(g, '#222', 1.6, 'M18 74C10 40 40 12 62 22C80 30 78 48 68 52C88 60 80 88 56 84C44 82 44 66 56 64M34 46C40 40 48 42 50 48M26 88H80')],
  ['#19a94b', (g) => { fill(g, '#fff', 'M-5 60L60 -5H105V40L40 105H-5Z'); fill(g, '#ef86d2', 'M18 78L52 44L70 62L36 96Z') }],
  ['#f36bc4', (g) => { for (const [x, y] of [[30, 30], [66, 26], [48, 58], [78, 70], [22, 76]]) { fill(g, '#ffd62e', `M${x - 13} ${y}a13 13 0 1 0 26 0a13 13 0 1 0-26 0`); line(g, '#221', 2, `M${x - 6} ${y - 2}v3M${x + 5} ${y - 2}v3M${x - 6} ${y + 5}q5 5 11 0`) } }],
  ['#fff', (g) => { for (let i = 0; i < 9; i++) line(g, '#151515', 1.2, `M12 ${18 + i * 8}q${10 + i} ${i % 2 ? 9 : -9} 26 0t26 0t${22 - i} 0`) }],
  ['#f9d423', (g) => { fill(g, '#d8261c', 'M-5 105C10 50 50 70 60 -5H105V20C80 60 50 60 40 105Z'); fill(g, '#fff', 'M55 105C60 80 90 70 105 50V105Z') }],
  ['#1b2fd0', (g) => { for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) fill(g, '#8fb7ff', `M${x * 20} ${y * 20}h20v20h-20z`); fill(g, '#fff', 'M50 22a28 28 0 1 0 .1 0zM50 36a14 14 0 1 1-.1 0z') }],
  ['#f7f7f4', (g) => { line(g, '#1a1a1a', 1.8, 'M50 90V40M50 62C30 60 26 46 28 34C44 36 50 48 50 62M50 50C66 48 74 36 72 22C58 24 50 34 50 50'); line(g, '#1a1a1a', 1.2, 'M30 90H72') }],
]

function blank(tall: number) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d')!
  canvas.width = SIZE; canvas.height = Math.round(SIZE * tall)
  g.beginPath(); g.roundRect(0, 0, canvas.width, canvas.height, 9); g.clip()
  return { canvas, g }
}

/** Starts loading. `ready` is fulfilled when nearly all are there, or after a second and a half at the latest. */
export function loadPictures(onEach: () => void) {
  const wait: Promise<void>[] = []
  const list: Picture[] = photos.map((p, i) => {
    const tall = TALL[i % TALL.length], { canvas, g } = blank(tall)
    const sky = g.createLinearGradient(0, 0, 0, canvas.height)
    sky.addColorStop(0, `hsl(${i * 47} 45% 55%)`); sky.addColorStop(1, `hsl(${i * 47 + 40} 50% 22%)`)
    g.fillStyle = sky; g.fillRect(0, 0, SIZE, canvas.height) // in case the photo never comes
    const img = new Image()
    wait.push(new Promise((ok) => {
      img.onerror = () => ok()
      img.onload = () => {
        const k = Math.max(SIZE / img.width, canvas.height / img.height), w = img.width * k, h = img.height * k
        g.drawImage(img, (SIZE - w) / 2, (canvas.height - h) * 0.42, w, h)
        onEach(); ok()
      }
    }))
    img.src = p.thumb
    return { canvas, tall }
  })
  drawings.forEach(([back, draw], i) => {
    const tall = TALL[(i * 3 + 1) % TALL.length], { canvas, g } = blank(tall), k = (SIZE * Math.max(1, tall)) / 100
    g.fillStyle = back; g.fillRect(0, 0, SIZE, canvas.height)
    g.translate((SIZE - 100 * k) / 2, (canvas.height - 100 * k) / 2); g.scale(k, k); draw(g)
    list.splice(i * 4 + 2, 0, { canvas, tall }) // mixed in between the photos
  })
  let late = 0
  const ready = Promise.race([Promise.all(wait), new Promise((ok) => { late = window.setTimeout(ok, 1500) })]).then(() => clearTimeout(late))
  return { list, ready }
}
