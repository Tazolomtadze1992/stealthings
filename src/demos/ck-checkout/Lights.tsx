import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'

export type Fire = { start: () => void; stop: () => void }
type Point = [number, number]

/** Draws on a canvas from `start` until `draw` says it is finished, or until `stop`. */
function useCanvas(ref: Ref<Fire>, setup: (c: HTMLCanvasElement, box: DOMRect) => (g: CanvasRenderingContext2D, t: number) => boolean) {
  const canvas = useRef<HTMLCanvasElement>(null), frame = useRef(0)
  const stop = () => { cancelAnimationFrame(frame.current); const c = canvas.current; if (c) c.width = 0 }
  useImperativeHandle(ref, () => ({
    stop,
    start: () => {
      stop()
      const c = canvas.current!, box = c.getBoundingClientRect(), w = c.offsetWidth, h = c.offsetHeight, r = Math.min(2, devicePixelRatio || 1)
      if (!w) return
      const draw = setup(c, box), g = c.getContext('2d')!, t0 = performance.now()
      c.width = w * r; c.height = h * r; g.scale(r, r)
      const tick = (now: number) => { g.clearRect(0, 0, w, h); if (draw(g, now - t0)) frame.current = requestAnimationFrame(tick) }
      frame.current = requestAnimationFrame(tick)
    },
  }))
  useEffect(() => stop, [])
  return canvas
}

/** Two short lights that follow the lines from the plan card to the edges of the new card. 0.4px each millisecond. */
export function Lights({ ref }: { ref: Ref<Fire> }) {
  const canvas = useCanvas(ref, (c) => {
    const demo = c.closest<HTMLElement>('.ck-checkout-demo')!, all = demo.getBoundingClientRect(), k = all.width / demo.offsetWidth
    const at = (s: string) => { const b = demo.querySelector(s)!.getBoundingClientRect(); return { l: (b.left - all.left) / k, t: (b.top - all.top) / k, w: b.width / k, h: b.height / k } }
    const plan = at('.ck-checkout-dark'), hub = at('.ck-checkout-hub'), user = at('.ck-checkout-person > .ck-checkout-card'), paid = at('.ck-checkout-paid > .ck-checkout-card')
    const from = plan.l + plan.w, to = user.l, x = hub.l + hub.w / 2, y = hub.t + hub.h / 2, out = hub.w / 2 + 22, floor = user.t + user.h + 36, mid = user.l + user.w / 2
    const line = (up: number, side: number): Point[] => {
      const start: Point[] = hub.w ? [[from, y - up * 17 - up * (x - out - from)], [x - out, y - up * 17], [x, y - up * 17], [x, y + up * 17], [x + out, y + up * 17], [to, y + up * 17 + up * (to - x - out)]] : up > 0 ? [[from, 80], [from + 12, 80], [to - 12, 160], [to, 160]] : [[from, 160], [from + 12, 160], [to - 12, 80], [to, 80]]
      const edge = mid + side * paid.w / 2
      const bend = [0, 1, 2, 3, 4].map((i): Point => { const a = (i / 4) * Math.PI / 2; return [edge - side * 8 + side * 8 * Math.sin(a), floor + 8 - 8 * Math.cos(a)] })
      return [...start, [mid, user.t + user.h], [mid, floor], ...bend, [edge, floor + paid.h - 8]]
    }
    const runs = [{ path: measure(line(-1, 1)), wait: 0 }, { path: measure(line(1, -1)), wait: 500 }]
    return (g, t) => {
      let busy = false
      for (const { path, wait } of runs) {
        const head = (t - wait) * 0.4
        if (head < path.length + 40) busy = true
        if (head < 0) continue
        for (let i = 0; i < 24; i++) {
          const a = head - 36 + i * 1.5, p = place(path, a), q = place(path, a + 1.8)
          if (!p || !q) continue
          const s = (i + 1) / 24
          g.strokeStyle = `rgb(1 97 254 / ${s < 0.5 ? s * 0.4 : 0.2 + (s - 0.5) * 1.6})`; g.lineWidth = 1.5 + s * 0.5; g.lineCap = i === 23 ? 'round' : 'butt'
          g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke()
        }
      }
      return busy
    }
  })
  return <canvas ref={canvas} />
}
function measure(points: Point[]) {
  let length = 0
  const parts = points.slice(1).map((b, i) => { const a = points[i], n = Math.hypot(b[0] - a[0], b[1] - a[1]), part = { a, b, from: length, n }; length += n; return part })
  return { parts, length }
}
function place({ parts, length }: ReturnType<typeof measure>, d: number): Point | null {
  if (d < 0 || d > length) return null
  const p = parts.find((s) => d <= s.from + s.n)!, k = p.n ? (d - p.from) / p.n : 0
  return [p.a[0] + (p.b[0] - p.a[0]) * k, p.a[1] + (p.b[1] - p.a[1]) * k]
}

/** Blue dust between the two cards: 1px dots 3px apart. It spreads from the middle outwards and glitters slowly. */
export function Dots({ ref }: { ref: Ref<Fire> }) {
  const canvas = useCanvas(ref, (c) => {
    const w = c.offsetWidth, h = c.offsetHeight, strength = [0.32, 0.32, 0.32, 0.48, 0.48, 0.48, 0.8, 0.8, 0.8, 0.96]
    const noise = (a: number, b: number) => { const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return n - Math.floor(n) }
    return (g, t) => {
      for (let i = 0; i * 3 < w; i++) for (let j = 0; j * 3 < h; j++) {
        const seed = noise(i + 1, j + 1), far = Math.hypot(i * 3 - w / 2, j * 3) / (w / 2)
        if (t / 1000 < 1.4 + far * 2.2 + seed * 0.25) continue
        const turn = Math.floor(t / 5000 + seed + 1)
        g.fillStyle = `rgb(1 97 254 / ${strength[Math.floor(noise(i + 1, (j + 1) * turn) * 10)]})`
        g.fillRect(i * 3, j * 3, 1, 1)
      }
      return true
    }
  })
  return <canvas ref={canvas} />
}
