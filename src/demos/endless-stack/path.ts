// The endless stack's "director": where every card lands, what the camera does, which words appear, and how long
// each beat lasts. Everything is generated on demand from seeded random numbers, so card 5000 is as defined as
// card 5, and scrubbing backwards shows exactly what you saw before.
//
// Units: 1 = 1rem of his 90 x 51.2rem stage. A card is 15 x 20. The CSS perspective is 64.
// Time: "story time" in seconds. One loop is 28 cards in 7.23s, cut like a film: 4 quick cards with three stacked
// words, 9 calm reveals, 7 cascading, then 8 in a rush that end on the two-word finale.

export type V3 = [number, number, number]
type V2 = [number, number]
export type Place = 'left' | 'right' | 'above' | 'below'
export type Word = { text: string; place: Place; dy: number; enter: 'left' | 'right'; compact: { place: Place; dy: number }; delay?: number }
export type Card = { index: number; spawn: number; position: V3; photo: number; frame: number | null; words: Word[]; near: boolean }
export type Camera = { target: V3; distance: number; yaw: number; pitch: number; roll: number }
type Turn = { yaw: number; pitch: number; roll: number }

export const LOOP = 217 / 30
const BEATS = [0, 17, 30, 39, 53, 62, 73, 79, 93, 97, 102, 105, 110, 119, 129, 139, 151, 157, 162, 166, 181, 184, 186, 189, 193, 195, 197, 200].map((f) => f / 30) // his cuts, in frames at 30fps
export const PER_LOOP = BEATS.length
const FINALE = PER_LOOP - 1
const WORD_CARDS = new Set([1, 2, 3, 19, 21, 23, 25, FINALE])
const DEG = Math.PI / 180
const PERSPECTIVE = 64
const DISTANCE = 40 // camera to its target
const NEAR = PERSPECTIVE / DISTANCE // on-screen scale of something sitting exactly at the target
const CARD_W = 960 / DISTANCE, CARD_H = 1280 / DISTANCE // a card's footprint as the pattern maker sees it
export const WORD_SIZE = 4.1
export const WORD_GAP = { side: 1.2, end: 0.35 }
export const PHOTOS = 12

/**
 * Word sets. Each has the same letter counts as his, because word width feeds the layout (the camera makes room
 * for words), so with these the whole path stays identical to the original.
 */
const SETS = [
  { opening: ['every look', 'light', 'frame'], phrase: 'takes shape', makes: ['shadow', 'cloth', 'lines'] },
  { opening: ['a model', 'a studio', 'a light'], phrase: 'let it happen', makes: ['fabric', 'folds', 'texture'] },
  { opening: ['the pose', 'the pause', 'the shadow'], phrase: 'make it stay', makes: ['black', 'white', 'greys'] },
  { opening: ['see it', 'turn it', 'light it'], phrase: 'make it yours', makes: ['angles', 'edges', 'outline'] },
  { opening: ['a coat', 'a wing', 'a cloud'], phrase: 'bring it close', makes: ['ribbon', 'glass', 'feather'] },
]
const FINALE_WORDS = ['you', 'choose']
/** Flipbooks: in these loops a run of cards is one burst, stacked almost on top of each other, 0.07s apart. */
const BOOKS: Record<number, number[]> = { 0: [4, 5, 6, 7, 8, 9, 10, 11, 12, 19], 2: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 4: [4, 5, 6, 7, 8, 9, 10, 11, 12, 19] }

// ── small tools ─────────────────────────────────────────────────────────────────────────────────────────────

/** A list you can only append to; forgets the distant past so an all-day run does not grow without bound. */
class Tape<T> {
  private base = 0
  private items: T[] = []
  get length() { return this.base + this.items.length }
  push(item: T) {
    this.items.push(item)
    if (this.items.length > 2400) { const drop = this.items.length - 1200; this.items.splice(0, drop); this.base += drop }
  }
  at(i: number) { return this.items[Math.max(0, i - this.base)] }
  last(n: number) { return this.items.slice(-n) }
}
/** Seeded random numbers (mulberry32): same seed, same sequence, on every machine. */
function seeded(seed: number) {
  return () => {
    let x = Math.imul((seed = (seed + 0x6d2b79f5) | 0) ^ (seed >>> 15), 1 | seed)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 0x100000000
  }
}
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const smooth = (v: number) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t) }
const round = (v: number) => Math.round(1000 * v) / 1000
const loopOf = (card: number) => Math.floor(card / PER_LOOP)
export const spawnTime = (card: number) => loopOf(card) * LOOP + BEATS[card % PER_LOOP]
/** Which card is the newest one at this time? */
export function cardAt(time: number) {
  const loop = Math.floor((time + 1e-6) / LOOP), local = time - loop * LOOP + 1e-6
  let beat = 0
  while (beat + 1 < PER_LOOP && BEATS[beat + 1] <= local) beat++
  return loop * PER_LOOP + beat
}
function bookOf(card: number) {
  const cards = BOOKS[loopOf(card) % SETS.length]
  const i = cards ? cards.indexOf(card % PER_LOOP) : -1
  return cards && i >= 0 ? { cards, i } : null
}
/** A flipbook page that follows the previous page directly. */
function isPage(card: number) {
  const book = bookOf(card)
  return !!book && book.i > 0 && book.cards[book.i - 1] === (card % PER_LOOP) - 1
}

// ── camera geometry: world <-> screen ───────────────────────────────────────────────────────────────────────

/** World point -> stage position relative to the centre, plus how big things look there (1 = true size). */
function project(cam: Camera, p: V3): V3 {
  let x = p[0] - cam.target[0], y = p[1] - cam.target[1], z = p[2] - cam.target[2]
  const yaw = cam.yaw * DEG, pitch = -cam.pitch * DEG, roll = cam.roll * DEG
  ;[x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)]
  ;[y, z] = [y * Math.cos(pitch) - z * Math.sin(pitch), y * Math.sin(pitch) + z * Math.cos(pitch)]
  ;[x, y] = [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll)]
  const scale = PERSPECTIVE / (PERSPECTIVE - (z + PERSPECTIVE - cam.distance))
  return [x * scale, y * scale, scale]
}
/** A point given in the camera's own axes (right, down, towards the viewer) -> world. */
function fromCamera(cam: Camera, [x, y, z]: V3): V3 {
  const roll = cam.roll * DEG, pitch = -cam.pitch * DEG, yaw = cam.yaw * DEG
  const x1 = Math.cos(roll) * x + Math.sin(roll) * y, y1 = -Math.sin(roll) * x + Math.cos(roll) * y
  const y2 = Math.cos(pitch) * y1 + Math.sin(pitch) * z, z2 = -Math.sin(pitch) * y1 + Math.cos(pitch) * z
  return [cam.target[0] + Math.cos(yaw) * x1 - Math.sin(yaw) * z2, cam.target[1] + y2, cam.target[2] + Math.sin(yaw) * x1 + Math.cos(yaw) * z2]
}
/** Stage position -> the world point under it, on the plane through the camera's target. */
const unproject = (cam: Camera, x: number, y: number) => fromCamera(cam, [(x * cam.distance) / PERSPECTIVE, (y * cam.distance) / PERSPECTIVE, 0])
const eyeOf = (cam: Camera) => fromCamera(cam, [0, 0, cam.distance])

// ── 1. steps: how far and which way each new card is thrown from the last ──────────────────────────────────

const PHASE = (beat: number) => (beat < 4 ? 'flipbook' : beat < 13 ? 'reveal' : beat < 20 ? 'cascade' : 'rush')
const REACH = { flipbook: [0, 0.01], reveal: [0.045, 0.09], cascade: [0.1, 0.19], rush: [0.03, 0.06] } // step length, as a share of the stage width
type Kind = 'zigzag' | 'pendulum' | 'arc' | 'ribbon' | 'spiral' | 'coil' | 'stairs' | 'bounce'
/** Now and then 5 to 8 cards in a row draw a figure. Each returns the heading of step i. */
const FIGURES: Record<Kind, (base: number, side: number, i: number, n: number) => { way: number; stretch?: number }> = {
  zigzag: (base, side, i) => ({ way: base + side * (i % 2 ? -1 : 1) * 55 * DEG }),
  pendulum: (base, side, i) => ({ way: base + side * (i % 2 ? -1 : 1) * Math.max(10, 75 - 12 * i) * DEG }),
  arc: (base, side, i) => ({ way: base + side * (i - 1.5) * 28 * DEG }),
  ribbon: (base, side, i, n) => ({ way: base + 40 * side * (i < Math.ceil(n / 2) ? i : n - 1 - i) * DEG }),
  spiral: (base, side, i) => ({ way: base + side * i * 32 * DEG }),
  coil: (base, side, i, n) => ({ way: base + side * (24 * i + 2 * i * (i - 1)) * DEG, stretch: 1 - (i / Math.max(1, n - 1)) * 0.25 }),
  stairs: (base, side, i) => ({ way: i % 2 ? (Math.PI / 2) * side : Math.cos(base) < 0 ? Math.PI : 0 }),
  bounce: (base, side, i) => ({ way: (Math.cos(base) < 0 ? Math.PI : 0) + side * [-1, 0, 1][i % 3] * 58 * 0.7 ** Math.floor(i / 3) * DEG }),
}
const FIGURE_DECK: Kind[] = ['spiral', 'spiral', 'spiral', 'spiral', 'spiral', 'spiral', 'spiral', 'coil', 'coil', 'coil', 'ribbon', 'ribbon', 'bounce', 'bounce', 'zigzag', 'pendulum', 'arc', 'stairs']
const TIGHT = new Set<Kind | null>(['spiral', 'coil'])

const steps = new Tape<V2>()
const figureOf = new Tape<Kind | null>() // which figure (if any) each card belongs to
const stepDice = seeded(11)
let heading = 2 * stepDice() * Math.PI
let bookHeading: number | null = null
let figure: { kind: Kind; base: number; side: number; i: number; n: number; left: number; path: V2[] } | null = null
function endFigure() {
  if (figure && figure.path.length > 2) {
    const [x, y] = figure.path[figure.path.length - 1]
    if (Math.hypot(x, y) > 1) heading = Math.atan2(y, x) // carry on in the direction the figure went overall
  }
  figure = null
}
const turnTowards = (from: number, to: number, share: number) => from + share * Math.atan2(Math.sin(to - from), Math.cos(to - from))

function step(card: number): V2 {
  while (steps.length <= card) {
    const index = steps.length, beat = index % PER_LOOP
    const sharp = stepDice() < 0.05
    heading += (2 * stepDice() - 1) * (sharp ? 90 : 20) * DEG // wander: ±20deg, 1 in 20 times up to ±90
    // The phrase card and the finale want room above or below for words: steer vertical over the two cards before.
    const cue = [19, FINALE].find((c) => c >= beat && c - beat <= 2)
    if (cue !== undefined) {
      const vertical = (Math.PI / 2) * (Math.sin(heading) < 0 ? -1 : 1)
      heading = cue === beat ? vertical + (2 * stepDice() - 1) * 12 * DEG : turnTowards(heading, vertical, (3 - (cue - beat)) / 3)
    }
    const phase = PHASE(beat)
    const [lo, hi] = REACH[phase]
    const wordy = WORD_CARDS.has(beat) || WORD_CARDS.has(beat + 1) || cue !== undefined
    const leap = phase !== 'flipbook' && !wordy && stepDice() < 0.2 // 1 in 5 goes 2.2x as far
    const reach = 90 * Math.min((lo + stepDice() * (hi - lo)) * (leap ? 2.2 : 1), 0.3)
    const page = isPage(index)
    if (!figure && !page && !wordy && (phase === 'reveal' || phase === 'cascade') && stepDice() < 0.75) {
      const count = Math.min(5 + Math.floor(stepDice() * 4), 12 - beat + 1)
      if (count >= 5) {
        figure = { kind: FIGURE_DECK[Math.floor(stepDice() * FIGURE_DECK.length)], base: heading, side: stepDice() < 0.5 ? -1 : 1, i: 0, n: count, left: count, path: [[0, 0]] }
        if (TIGHT.has(figure.kind)) figure.n = figure.left = Math.min(count, 6)
      }
    }
    if (figure && (page || wordy)) endFigure()
    if (!page) bookHeading = null
    let way = heading, length = reach, kind: Kind | null = null
    if (page) { // flipbook pages creep 2.25 units in one fixed direction
      bookHeading ??= heading
      way = heading = bookHeading
      length = 2.25
    } else if (figure) {
      const f = FIGURES[figure.kind](figure.base, figure.side, figure.i, figure.n)
      const len = 0.85 * CARD_W * (f.stretch ?? 1) // figure steps are almost a card wide, so the cards read as a chain
      const [x, y] = figure.path[figure.path.length - 1]
      const next: V2 = [x + Math.cos(f.way) * len, y + Math.sin(f.way) * len]
      const [bx, by] = figure.path[Math.max(0, figure.path.length - 1 - 4)]
      const [tx, ty] = [x - bx, y - by] // where the last four steps went
      const doublesBack = Math.hypot(tx, ty) > 4 && Math.cos(f.way) * tx + Math.sin(f.way) * ty < -Math.cos(110 * DEG) * Math.hypot(tx, ty)
      const landsOnItself = figure.path.slice(0, -1).some(([px, py]) => Math.abs(next[0] - px) < 0.9 * CARD_W && Math.abs(next[1] - py) < 0.9 * CARD_H)
      if (doublesBack || landsOnItself) endFigure()
      else {
        way = f.way; length = len; kind = figure.kind; heading = way
        figure.path.push(next); figure.i++
        if (--figure.left === 0) endFigure()
      }
    }
    figureOf.push(kind)
    // The stage is wide, so vertical travel is damped (and capped at ±20% of the height) unless a figure needs it.
    const rise = kind ? (Math.sin(way) * length) / 51.2 : clamp((Math.sin(way) * length * 0.85) / 51.2, -0.2, 0.2)
    let dx = Math.cos(way) * length, dy = 51.2 * rise
    const room = kind ? 0.88 : 0.7
    const over = Math.max(Math.abs(dx) / (room * CARD_W), Math.abs(dy) / (room * CARD_H))
    if (over > 1) { dx /= over; dy /= over } // never a full card away: the new card always overlaps the last
    steps.push([dx, dy])
  }
  return steps.at(card)
}

// ── 2. the cut: how long each beat lasts in real time ───────────────────────────────────────────────────────

const SECTIONS = [0, 4, 13, 20]
const beatEdges = () => [...BEATS, LOOP]
const cuts = new Tape<{ start: number; cuts: number[] }>()
/** Real-time length of every beat in a loop. Loop 0 is his edit; later loops stretch and squeeze it a little. */
function cutOf(loop: number) {
  while (cuts.length <= loop) {
    const l = cuts.length
    const edges = beatEdges()
    const base = edges.slice(1).map((t, i) => t - edges[i])
    let len = base
    if (l > 0) {
      const dice = seeded(0xec4ba7 * (l + 1))
      len = base.slice()
      let drift = 0
      SECTIONS.forEach((from, s) => {
        const to = SECTIONS[s + 1] ?? FINALE
        const tempo = 0.8 + 0.45 * dice() // the whole section 0.8x to 1.25x as fast
        const wanted = base.slice(from, to).reduce((a, b) => a + b, 0) / tempo
        let fixed = 0, free = 0
        for (let i = from; i < to; i++) {
          if (base[i] < 0.11) { fixed += base[i]; continue } // very short beats keep their length
          drift = 0.6 * drift + 0.4 * (2 * dice() - 1) * 0.28 // neighbouring beats drift together
          len[i] = base[i] * Math.exp(drift)
          free += len[i]
        }
        const fit = Math.max(0.1, (wanted - fixed) / free)
        for (let i = from; i < to; i++) if (base[i] >= 0.11) len[i] *= fit
      })
      len[FINALE] = 0.6 + 0.2 * dice()
    }
    len = len.map((d, i) => (isPage(l * PER_LOOP + i + 1) ? 0.07 : d)) // flipbook pages: 0.07s each
    len.forEach((_, i) => { if (WORD_CARDS.has(i)) len[i] += 0.3 }) // words get 0.3s more to be read
    const edgesOut = [0]
    for (const d of len) edgesOut.push(edgesOut[edgesOut.length - 1] + d)
    const prev = l > 0 ? cuts.at(l - 1) : undefined
    cuts.push({ start: prev ? prev.start + prev.cuts[prev.cuts.length - 1] : 0, cuts: edgesOut })
  }
  return cuts.at(loop)
}
/** Story time -> seconds on the clock. */
export function clockOf(story: number) {
  const loop = Math.floor(story / LOOP)
  const { start, cuts: c } = cutOf(loop)
  const edges = beatEdges(), local = story - loop * LOOP
  let i = 0
  while (i + 2 < edges.length && edges[i + 1] <= local) i++
  const k = Math.min(1, (local - edges[i]) / (edges[i + 1] - edges[i]))
  return start + c[i] + k * (c[i + 1] - c[i])
}
let lastLoop = 0
/** Seconds on the clock -> story time. */
export function storyOf(clock: number) {
  let loop = lastLoop
  while (loop > 0 && cutOf(loop).start > clock) loop--
  while (cutOf(loop + 1).start <= clock) loop++
  lastLoop = loop
  const { start, cuts: c } = cutOf(loop)
  const edges = beatEdges(), local = clock - start
  let i = 0
  while (i + 2 < c.length && c[i + 1] <= local) i++
  const k = Math.min(1, (local - c[i]) / (c[i + 1] - c[i]))
  return loop * LOOP + edges[i] + k * (edges[i + 1] - edges[i])
}

/**
 * Inside a beat time is eased: 58% "arrive at once and settle" + 42% "start slowly". The bigger the step to
 * this card, the more of that easing is mixed in; tiny steps stay linear.
 */
function easeInBeat(local: number, loop: number) {
  if (local <= 0 || local >= LOOP) return local
  let beat = 0
  while (beat + 1 < PER_LOOP && BEATS[beat + 1] <= local) beat++
  const from = BEATS[beat], to = beat + 1 < PER_LOOP ? BEATS[beat + 1] : LOOP
  const p = (local - from) / (to - from)
  const eased = 0.58 * (1 - Math.pow(1 - p, 10.74)) + 0.42 * Math.pow(p, 2.58)
  const [dx, dy] = step(loop * PER_LOOP + beat)
  return from + (to - from) * (p + (eased - p) * smooth((Math.hypot(dx, dy) / 90 - 0.06) / 0.12))
}
export function eased(story: number) {
  const loop = Math.floor(story / LOOP)
  return loop * LOOP + easeInBeat(story - loop * LOOP, loop)
}
/** The inverse of `eased`, by bisection. */
export function uneased(time: number) {
  const loop = Math.floor(time / LOOP), local = time - loop * LOOP
  if (local <= 0) return time
  let beat = 0
  while (beat + 1 < PER_LOOP && BEATS[beat + 1] <= local) beat++
  let lo = BEATS[beat], hi = beat + 1 < PER_LOOP ? BEATS[beat + 1] : LOOP
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (easeInBeat(mid, loop) < local) lo = mid; else hi = mid }
  return loop * LOOP + (lo + hi) / 2
}

// ── 3. the camera's turn: his hand-keyed yaw / pitch / roll for one loop ────────────────────────────────────

const KEYS: [t: number, yaw: number, pitch: number, roll: number][] = [
  [0, -0.56, -0.03, 0], [0.5667, -0.14, -0.14, -0.03], [1, 0.87, -0.24, -0.1], [1.3, 4.37, -0.26, -0.2], [1.7667, 8.72, -0.18, -0.32], [2.0667, 12.21, 0.03, -0.46],
  [2.4333, 15.92, 0.35, -0.54], [2.6333, 17.77, 0.8, -0.65], [3.1, 17.9, 1.14, -0.7], [3.5, 16.65, 0.97, -0.64], [3.9667, 14.29, 0.67, -0.5], [4.3, 11.57, 0.45, -0.37],
  [4.6333, 8.6, 0.42, -0.31], [5.0333, 5.94, 0.55, -0.45], [5.4, 3.86, 0.82, -0.85], [6.0333, 2.04, 1.23, -1.26], [6.2, 1.25, 1.54, -1.59], [6.4333, -0.04, 1.62, -1.63],
  [6.6667, -0.83, 1.45, -1.53], [7.2, -1.98, 1.1, -1.48], [7.6, -2.67, 0.71, -1.41], [9, -2.67, 0.71, -1.41],
]
/** A smooth curve through keyframes that never overshoots them (monotone cubic). */
function curve(column: 1 | 2 | 3) {
  const n = KEYS.length, t = KEYS.map((k) => k[0]), v = KEYS.map((k) => k[column])
  const slope = t.slice(1).map((tt, i) => (v[i + 1] - v[i]) / (tt - t[i]))
  const m: number[] = Array(n)
  m[0] = slope[0]; m[n - 1] = slope[n - 2]
  for (let i = 1; i < n - 1; i++) m[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) { m[i] = m[i + 1] = 0; continue }
    const a = m[i] / slope[i], b = m[i + 1] / slope[i], s = a * a + b * b
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * slope[i]; m[i + 1] = k * b * slope[i] }
  }
  return (at: number) => {
    if (at <= t[0]) return v[0]
    if (at >= t[n - 1]) return v[n - 1]
    let i = 0
    while (at > t[i + 1]) i++
    const h = t[i + 1] - t[i], p = (at - t[i]) / h, p2 = p * p, p3 = p2 * p
    return (2 * p3 - 3 * p2 + 1) * v[i] + (p3 - 2 * p2 + p) * h * m[i] + (-2 * p3 + 3 * p2) * v[i + 1] + (p3 - p2) * h * m[i + 1]
  }
}
const keyed = { yaw: curve(1), pitch: curve(2), roll: curve(3) }
const mirrors: number[] = []
const mirrorDice = seeded(3571)
/** One loop's turn. Later loops reuse the same curve, mirrored in runs of 1 to 3, swung 0.75x to 1.25x, leaned ±1.6deg. */
function turnInLoop(local: number, loop: number): Turn {
  const dice = seeded(7919 * (loop + 1))
  const swing = loop === 0 ? 1 : 0.75 + 0.5 * dice()
  const lean = loop === 0 ? 0 : (2 * dice() - 1) * 1.6
  while (mirrors.length <= loop) {
    const side = mirrors.length === 0 ? 1 : -mirrors[mirrors.length - 1]
    const run = mirrors.length === 0 ? 1 : 1 + Math.floor(3 * mirrorDice())
    for (let i = 0; i < run; i++) mirrors.push(side)
  }
  const mirror = mirrors[loop]
  return { yaw: mirror * swing * keyed.yaw(local), pitch: keyed.pitch(local) + lean, roll: mirror * keyed.roll(local) }
}
const turnDiff = (a: Turn, b: Turn, per = 1): Turn => ({ yaw: (a.yaw - b.yaw) / per, pitch: (a.pitch - b.pitch) / per, roll: (a.roll - b.roll) / per })
const seams = new Tape<{ carry: Turn; speed: Turn }>()
seams.push({ carry: { yaw: 0, pitch: 0, roll: 0 }, speed: { yaw: 0, pitch: 0, roll: 0 } })
/** The turn at any time. Loops do not end where the next begins, so the mismatch (and its speed) is carried over and eased out during the first 1.5s. */
function turnAt(time: number): Turn {
  const loop = Math.floor(time / LOOP), local = time - loop * LOOP
  const own = turnInLoop(local, loop)
  while (seams.length <= loop) {
    const prev = seams.length - 1
    const end = (prev + 1) * LOOP - 1e-9
    const atEnd = turnAt(end), fresh = turnInLoop(0, prev + 1)
    seams.push({ carry: turnDiff(atEnd, fresh), speed: turnDiff(turnDiff(atEnd, turnAt(end - 0.001), 0.001), turnDiff(turnInLoop(0.001, prev + 1), fresh, 0.001)) })
  }
  const { carry, speed } = seams.at(loop)
  const p = Math.min(1, local / 1.5)
  const keep = 1 - p * p * (3 - 2 * p), glide = local * Math.pow(1 - p, 3)
  return { yaw: own.yaw + keep * carry.yaw + glide * speed.yaw, pitch: own.pitch + keep * carry.pitch + glide * speed.pitch, roll: own.roll + keep * carry.roll + glide * speed.roll }
}

// ── 4. the camera's travel: one soft push per card ──────────────────────────────────────────────────────────

type Push = { back: V3; across: V3; before: V3; time: number }
const pushes = new Tape<Push>()
/** How the camera reacts to a card: pull `back` so the stack recedes, slide `across` to keep card and words framed. */
function pushOf(card: number): Push {
  while (pushes.length <= card) {
    const index = pushes.length
    const c = cardOf(index)
    const cam = cameraAt(c.spawn)
    const eye = eyeOf(cam)
    const out = add(eye, cam.target, -1).map((v) => v / cam.distance) as V3 // unit vector, target -> eye
    const [dx, dy] = step(index)
    const far = smooth((Math.hypot(dx, dy) / 90 - 0.045) / (0.13 - 0.045)) // 0 for a tiny step, 1 for a long throw
    const size = project(cam, c.position)[2] / NEAR
    const s = clamp(size, 0.5, 1.5)
    const tight = TIGHT.has(figureOf.at(index))
    const share = Math.max(isPage(index) ? 0 : c.near ? 0.3 : clamp(s * (0.125 - 0.105 * far), 0.02, 0.2), c.near ? 0 : 1 - 1.5 / Math.max(1.5, size))
    const depth = dot(add(eye, c.position, -1), out) // eye to card, along the view
    const flat = (v: V3) => add(v, out, -dot(v, out)) // drop the depth part
    const offCentre = flat(add(c.position, cam.target, -1))
    const [nx, ny] = step(index + 1)
    const k = cam.distance / PERSPECTIVE
    const ahead = flat(add(fromCamera(cam, [nx * k, ny * k, 0]), cam.target, -1)) // lean towards where the next card will land
    const prev = index > 0 ? pushes.at(index - 1) : undefined
    const back = out.map((v) => v * (tight && s < 1.5 ? 0.3 : Math.max(index < 5 ? 10 : 2, (depth * share) / (1 - share)))) as V3
    const across = add(c.words.length ? (flat(add(frameCentre(c.position, c.words), cam.target, -1)).map((v) => 0.9 * v) as V3) : (offCentre.map((v) => 0.6 * v * far) as V3), ahead, 0.35)
    const before: V3 = prev ? add(add(prev.before, prev.back), prev.across) : [0, 0, 0]
    let time = 0.08
    if (!isPage(index)) { // settle time: 10% of the beat (at least 0.08s, 0.3s with words), up to 1.6x longer for big moves
      const from = spawnTime(index), to = (index + 1) % PER_LOOP ? spawnTime(index + 1) : (loopOf(index) + 1) * LOOP
      const stretch = (to - from) / Math.max(1e-6, clockOf(to) - clockOf(from))
      const big = smooth((Math.hypot(...add(back, across)) - 4) / (14 - 4))
      time = Math.max(c.words.length ? 0.3 : 0.08, 0.1 * stretch) * (1 + 0.6 * big)
    }
    pushes.push({ back, across, before, time })
  }
  return pushes.at(card)
}
/** Step response of a critically damped spring: 1 at once, 0 in the end, no bounce. */
const remaining = (t: number, time: number) => (1 + t / time) * Math.exp(-t / time)
/** Where the camera looks: all pushes so far, each still easing in during its first 4.5s. */
function targetAt(time: number): V3 {
  let card = cardAt(time)
  if (time - spawnTime(card) <= 1e-9) card--
  if (card < 0) return [0, 0, 0]
  const last = pushOf(card)
  let p = add(add(last.before, last.back), last.across)
  for (let i = card; i >= 0; i--) {
    const age = time - spawnTime(i)
    if (age > 4.5) break
    const push = pushOf(i)
    p = add(p, add(push.back, push.across), -remaining(age, push.time))
  }
  return p
}
export const cameraAt = (story: number): Camera => ({ target: targetAt(story), distance: DISTANCE, ...turnAt(eased(story)) })
/** Positions are written relative to this, re-based every loop, so numbers in the CSS never grow huge. */
export const originAt = (story: number) => targetAt(Math.floor(story / LOOP) * LOOP)
export function cameraCss(cam: Camera, origin: V3) {
  const [x, y, z] = cam.target.map((v, i) => round(v - origin[i]))
  return `translateZ(${round(PERSPECTIVE - cam.distance)}rem) rotateZ(${round(cam.roll)}deg) rotateX(${round(-cam.pitch)}deg) rotateY(${round(cam.yaw)}deg) translate3d(${-x}rem, ${-y}rem, ${-z}rem)`
}
export function cardCss(card: Card, origin: V3) {
  const [x, y, z] = card.position.map((v, i) => round(v - origin[i]))
  return `translate3d(${x}rem, ${y}rem, ${z}rem)`
}

// ── 5. words: where they go beside a card ───────────────────────────────────────────────────────────────────

/** A word's box around a card at 0,0: [left, right, top, bottom]. Width is guessed from the letter count. */
function wordBox({ text, place, dy }: Pick<Word, 'text' | 'place' | 'dy'>): [number, number, number, number] {
  const w = 0.55 * text.length * WORD_SIZE, h = WORD_SIZE
  switch (place) {
    case 'left': return [-7.5 - WORD_GAP.side - w, -7.5 - WORD_GAP.side, dy - h / 2, dy + h / 2]
    case 'right': return [7.5 + WORD_GAP.side, 7.5 + WORD_GAP.side + w, dy - h / 2, dy + h / 2]
    case 'above': return [-w / 2, w / 2, -10 - WORD_GAP.end - dy - h, -10 - WORD_GAP.end - dy]
    case 'below': return [-w / 2, w / 2, 10 + WORD_GAP.end + dy, 10 + WORD_GAP.end + dy + h]
  }
}
/** Centre of card + words together: what the camera should frame. */
function frameCentre(p: V3, words: Word[]): V3 {
  const boxes = [[-7.5, 7.5, -10, 10], ...words.map(wordBox)]
  const l = Math.min(...boxes.map((b) => b[0])), r = Math.max(...boxes.map((b) => b[1]))
  const t = Math.min(...boxes.map((b) => b[2])), b = Math.max(...boxes.map((b) => b[3]))
  return [p[0] + (l + r) / 2, p[1] + (t + b) / 2, p[2]]
}
const wordCentre = (p: V3, w: Word): V3 => { const [l, r, t, b] = wordBox(w); return [p[0] + (l + r) / 2, p[1] + (t + b) / 2, p[2]] }
/** Share of the words that would sit on top of the previous 16 cards, seen from this camera. */
function covered(card: number, cam: Camera, p: V3, words: Word[]) {
  const [x, y, scale] = project(cam, p)
  const others: V3[] = []
  for (let i = Math.max(0, card - 16); i < card; i++) others.push(project(cam, cardOf(i).position))
  let hit = 0, all = 0
  for (const w of words) {
    const [l, r, t, b] = wordBox(w)
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) {
      const px = x + (l + ((i + 0.5) / 10) * (r - l)) * scale, py = y + (t + ((j + 0.5) / 3) * (b - t)) * scale
      all++
      if (others.some(([ox, oy, os]) => Math.abs(px - ox) < 7.5 * os && Math.abs(py - oy) < 10 * os)) hit++
    }
  }
  return all ? hit / all : 0
}
const openingSide = new Map<number, Place>()
const lastMakeAt = new Map<number, V3>()
function wordsFor(card: number, cam: Camera, p: V3): Word[] {
  const beat = card % PER_LOOP, loop = loopOf(card)
  const set = SETS[loop % SETS.length]
  const above = { place: 'above' as Place, dy: 0 }, below = { place: 'below' as Place, dy: 0 }
  const word = (text: string, place: Place, dy: number, compact: Word['compact'], more: Partial<Word> = {}): Word => ({ text, place, dy, enter: place === 'left' ? 'left' : 'right', compact, ...more })
  // Judge a layout now and also where the camera will be once it has moved over to frame it.
  const cover = (words: Word[]) => {
    const shift = add(frameCentre(p, words), cam.target, -1)
    return Math.max(covered(card, cam, p, words), covered(card, { ...cam, target: add(cam.target, shift, 0.9) }, p, words))
  }
  const best = (options: Word[][], score = cover) => options.reduce((a, b) => (score(b) < score(a) ? b : a))
  const aboveOrBelow = (text: string, compact: Word['compact'], more: Partial<Word> = {}) => (['above', 'below'] as Place[]).map((place) => [word(text, place, 0, compact, more)])
  const opening = (i: number, place: Place) => word(set.opening[i], place, (i - 1) * 4.6, below) // three lines, 4.6 apart, on three cards
  const openingStack = (place: Place) => [opening(0, place), opening(1, place), opening(2, place)]
  switch (beat) {
    case 1: { // pick the side where all three lines will be free, then show the first
      const [first] = best([openingStack('right'), openingStack('left')])
      openingSide.set(loop, first.place)
      return [first]
    }
    case 2:
    case 3:
      return [opening(beat - 1, openingSide.get(loop) ?? 'right')]
    case 19:
      return best(aboveOrBelow(set.phrase, below, { delay: 0.08 }))
    case 21:
    case 23:
    case 25: { // three single words: free of cards, and not far from where the last one was
      const text = set.makes[(beat - 21) / 2]
      const compact = beat === 23 ? below : above
      const prev = beat === 21 ? undefined : lastMakeAt.get(loop)
      const [px, py] = prev ? project(cam, prev) : [0, 0]
      const [w] = best([...(['right', 'left'] as Place[]).map((place) => [word(text, place, 0, compact)]), ...aboveOrBelow(text, compact)], (o) => {
        if (!prev) return cover(o)
        const at = project(cam, wordCentre(p, o[0]))
        return cover(o) + 0.05 * Math.hypot(at[0] - px, at[1] - py)
      })
      lastMakeAt.set(loop, wordCentre(p, w))
      return [w]
    }
    case FINALE: {
      const more = { delay: 0.08 }
      return best([[word(FINALE_WORDS[0], 'left', 0, above, more), word(FINALE_WORDS[1], 'right', 0, below, more)], [word(FINALE_WORDS[0], 'above', 0, above, more), word(FINALE_WORDS[1], 'below', 0, below, more)]])
    }
    default:
      return []
  }
}
/** CSS that hangs a word off its card. */
export function wordCss(w: Word, compact: boolean) {
  const { place, dy } = compact ? w.compact : w
  const side = `calc(100% + ${WORD_GAP.side}rem)`
  const end = `calc(100% + ${WORD_GAP.end + (place === 'above' || place === 'below' ? dy : 0)}rem)`
  const mid = `calc(50% + ${dy}rem)`
  const none = { left: 'auto', right: 'auto', top: 'auto', bottom: 'auto' }
  switch (place) {
    case 'left': return { ...none, right: side, top: mid, transform: 'translateY(-50%)' }
    case 'right': return { ...none, left: side, top: mid, transform: 'translateY(-50%)' }
    case 'above': return { ...none, left: '50%', bottom: end, transform: 'translateX(-50%)' }
    case 'below': return { ...none, left: '50%', top: end, transform: 'translateX(-50%)' }
  }
}

// ── 6. cards ────────────────────────────────────────────────────────────────────────────────────────────────

const cards = new Tape<Card>()
const nearDice = seeded(1067)
let frontZ = -Infinity // every card lands in front of the one before
const bookWay = new Map<number, V2>()
const photoOrder = new Tape<number>()
const photoDice = seeded(341)
/** Shuffled decks of all photos, skipping any seen in the last five. */
function photoFor(card: number) {
  while (photoOrder.length <= card) {
    const deck = Array.from({ length: PHOTOS }, (_, i) => i)
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(photoDice() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]] }
    while (deck.length) {
      const recent = photoOrder.last(5)
      const pick = deck.findIndex((p) => !recent.includes(p))
      photoOrder.push(deck.splice(pick < 0 ? 0 : pick, 1)[0])
    }
  }
  return photoOrder.at(card)
}
/** A flipbook keeps one direction: the way the stack was already travelling when the book opened. */
function pageStep(card: number, cam: Camera, length: number, fallback: V2): V2 {
  let first = card
  while (first > 0 && isPage(first)) first--
  let way = bookWay.get(first)
  if (!way) {
    const [ax, ay] = project(cam, cardOf(Math.max(0, first - 4)).position), [bx, by] = project(cam, cardOf(first).position)
    const d = Math.hypot(bx - ax, by - ay)
    way = d > 1 ? [(bx - ax) / d, (by - ay) / d] : [fallback[0] / (length || 1), fallback[1] / (length || 1)]
    bookWay.set(first, way)
    for (const k of bookWay.keys()) if (k < first - 2 * PER_LOOP) bookWay.delete(k)
  }
  return [way[0] * length, way[1] * length]
}

export function cardOf(index: number): Card {
  while (cards.length <= index) {
    const i = cards.length, beat = i % PER_LOOP
    const spawn = spawnTime(i)
    const cam = cameraAt(spawn) // the camera as it is when this card appears: the card is placed in ITS view
    let [x, y] = step(i)
    const raw = step(i)
    const inFigure = figureOf.at(i) !== null
    if (isPage(i) || inFigure) {
      const [px, py] = project(cam, cardOf(i - 1).position)
      if (isPage(i)) [x, y] = pageStep(i, cam, Math.hypot(x, y), [x, y])
      x += px; y += py
    } else if (i > 0) {
      // A loose card: the step is a position on screen. Keep it from doubling back over the last four cards, and
      // within 70% of a card of the previous one so they always overlap.
      const [px, py, ps] = project(cam, cardOf(i - 1).position)
      let dx = x - px, dy = y - py
      if (i > 4) {
        const [qx, qy] = project(cam, cardOf(i - 1 - 4).position)
        const tx = px - qx, ty = py - qy
        const travelled = Math.hypot(tx, ty), len = Math.hypot(dx, dy)
        const along = travelled > 4 && len > 4 ? (dx * tx + dy * ty) / travelled : 0
        if (along < -Math.cos(110 * DEG) * len) { dx -= (2 * along * tx) / travelled; dy -= (2 * along * ty) / travelled }
        x = px + dx; y = py + dy
      }
      const over = Math.max(Math.abs(dx) / (10.5 * ps), Math.abs(dy) / (14 * ps))
      if (over > 1) { x = px + dx / over; y = py + dy / over }
    }
    let p = unproject(cam, x, y)
    if (inFigure) { // figures are laid out in the world, not on screen: exact offset from the previous card
      const o = unproject(cam, 0, 0), s = unproject(cam, raw[0], raw[1]), prev = cardOf(i - 1).position
      p = [prev[0] + s[0] - o[0], prev[1] + s[1] - o[1], prev[2] + s[2] - o[2]]
    }
    const gap = TIGHT.has(figureOf.at(i)) && project(cam, p)[2] / NEAR < 1.5 ? 3 : 1.5
    if (p[2] < frontZ + gap) { // slide it along the line of sight until it is in front: same spot on screen, nearer
      const eye = eyeOf(cam)
      const k = (frontZ + gap - eye[2]) / (p[2] - eye[2])
      p = [eye[0] + k * (p[0] - eye[0]), eye[1] + k * (p[1] - eye[1]), frontZ + gap]
    }
    const beatLength = (beat + 1 < PER_LOOP ? BEATS[beat + 1] : LOOP) - BEATS[beat]
    // On unhurried, wordless beats, 3 in 10 cards land much closer to the lens.
    const near = !WORD_CARDS.has(beat) && !bookOf(i) && beatLength >= 0.25 && nearDice() < 0.3 && project(cam, p)[2] / NEAR <= 1.2
    if (near) { const eye = eyeOf(cam); p = add(eye, add(p, eye, -1), 1 / 1.35) }
    frontZ = p[2]
    const book = bookOf(i)
    cards.push({ index: i, spawn, position: p, photo: book ? (loopOf(i) * 5 + 3) % PHOTOS : photoFor(i), frame: book ? book.i : null, words: wordsFor(i, cam, p), near })
  }
  return cards.at(index)
}
