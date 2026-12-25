/**
 * A field of tiny square dots that twinkle: each dot keeps its strength for 5 seconds, then takes a new one, each at its own moment.
 * Only the dots that change are painted, so even a big field costs next to nothing.
 * `intro`: the field first grows out of the middle in a ragged circle, each new dot a little brighter for its first tenth of a second.
 * Returns a function that stops it. `still` paints it once and leaves it.
 */
type Options = { colors: string[]; opacities: number[]; gap?: number; dot?: number; intro?: boolean; still?: boolean }
const KEEP = 5, FRAME = 1000 / 30

export function playDots(canvas: HTMLCanvasElement, { colors, opacities, gap = 3, dot = 1, intro = false, still = false }: Options) {
  const g = canvas.getContext('2d')
  if (!g) return () => {}
  let raf = 0, last = 0, start = 0, done = 0, cols = 0, count = 0, begins = new Float32Array(), shown = new Uint8Array(), queue = new Uint32Array()
  const dpr = Math.min(window.devicePixelRatio || 1, 2), step = gap * dpr, side = Math.max(1, Math.round(dot * dpr))
  const paint = (i: number, boost = 1) => {
    const x = Math.round((i % cols) * step), y = Math.round(Math.floor(i / cols) * step)
    g.clearRect(x, y, side, side)
    g.globalAlpha = Math.min(1, opacities[Math.floor(Math.random() * opacities.length)] * boost)
    g.fillStyle = colors[Math.floor(((i * 0.618034) % 1) * colors.length)]
    g.fillRect(x, y, side, side)
  }
  const size = () => {
    const w = Math.round(canvas.offsetWidth * dpr), h = Math.round(canvas.offsetHeight * dpr)
    if (!w || !h || (w === canvas.width && h === canvas.height && count)) return
    canvas.width = w; canvas.height = h
    cols = Math.ceil(w / step); const rows = Math.ceil(h / step); count = cols * rows; done = 0
    queue = Uint32Array.from({ length: count }, (_, i) => i)
    for (let i = count - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]] }
    shown = new Uint8Array(count)
    begins = Float32Array.from({ length: count }, (_, i) => Math.hypot(cols / 2 - (i % cols), rows / 2 - Math.floor(i / cols)) * 0.01 + Math.random() * 0.15)
    if (!intro || still) { shown.fill(2); for (let i = 0; i < count; i++) paint(i) }
  }
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    if (now - last < FRAME - 2) return
    last = now; start ||= now
    const t = (now - start) / 1000
    if (intro && t < 5) for (let i = 0; i < count; i++) {
      const want = t < begins[i] ? 0 : t < begins[i] + 0.1 ? 1 : 2
      if (want !== shown[i]) { shown[i] = want; paint(i, want === 1 ? 1.25 : 1) }
    }
    const due = Math.floor((t / KEEP) * count)
    if (due - done > count) done = due - count // the tab was asleep
    for (; done < due; done++) { const i = queue[done % count]; if (shown[i] === 2) paint(i) }
  }
  size()
  const watch = new ResizeObserver(size); watch.observe(canvas)
  if (!still) raf = requestAnimationFrame(tick)
  return () => { cancelAnimationFrame(raf); watch.disconnect() }
}
