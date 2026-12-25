/** A tiny spring. Give it a goal and step it every frame; it keeps its speed when the goal changes. */
export class Spring {
  v: number; goal: number; speed = 0
  constructor(v: number) { this.v = v; this.goal = v }
  step(dt: number, stiffness: number, damping: number) {
    for (let left = dt; left > 0; left -= 0.004) {
      const t = Math.min(left, 0.004)
      this.speed += (stiffness * (this.goal - this.v) - damping * this.speed) * t
      this.v += this.speed * t
    }
    if (Math.abs(this.goal - this.v) < 0.05 && Math.abs(this.speed) < 2) { this.v = this.goal; this.speed = 0; return false }
    return true
  }
  jump(v = this.goal) { this.v = this.goal = v; this.speed = 0 }
}

const n = (x: number) => x.toFixed(2)

export function roundRect(x: number, y: number, w: number, h: number, round: number) {
  const r = Math.max(0, Math.min(round, w / 2, h / 2))
  return `M${n(x + r)} ${n(y)}H${n(x + w - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x)} ${n(y + h - r)}V${n(y + r)}A${n(r)} ${n(r)} 0 0 1 ${n(x + r)} ${n(y)}Z`
}

/** Thickness of a neck: as thick as the bead while they touch, a thread once they are `far` apart. */
const thick = (gap: number, full: number, far: number, thin: number) => {
  const t = Math.max(0, Math.min(1, 1 - gap / far))
  return thin + (full - thin) * t * t
}

/** Neck between two beads side by side. a = right edge of the left one, b = left edge of the right one. */
export function sideNeck(a: number, ha: number, b: number, hb: number, mid: number, round: number) {
  const gap = b - a, ka = Math.min(round, ha / 2), kb = Math.min(round, hb / 2)
  if (gap <= 0) { // touching: just fill the corners
    const x1 = Math.min(a - ka, b), h = Math.min(ha, hb)
    return `M${n(x1)} ${n(mid - h / 2)}H${n(Math.max(x1, b + kb))}V${n(mid + h / 2)}H${n(x1)}Z`
  }
  const t = thick(gap, Math.min(ha, hb), 13, 3) / 2, f = Math.min(gap / 2, 3.5)
  const half = (s: 1 | -1) => [`${n(a - ka)} ${n(mid - (s * ha) / 2)}`, `${n(a)} ${n(mid - (s * ha) / 2)} ${n(a - 1)} ${n(mid - s * t)} ${n(a + f)} ${n(mid - s * t)}`, `${n(b - f)} ${n(mid - s * t)}`, `${n(b + 1)} ${n(mid - s * t)} ${n(b)} ${n(mid - (s * hb) / 2)} ${n(b + kb)} ${n(mid - (s * hb) / 2)}`]
  const [p0, c0, p1, c1] = half(1), [q0, , q1] = half(-1)
  const back = `${n(b)} ${n(mid + hb / 2)} ${n(b + 1)} ${n(mid + t)} ${q1}`, home = `${n(a - 1)} ${n(mid + t)} ${n(a)} ${n(mid + ha / 2)} ${q0}`
  return `M${p0}C${c0}L${p1}C${c1}V${n(mid + hb / 2)}C${back}L${n(a + f)} ${n(mid + t)}C${home}Z`
}

/** Neck from the bottom of a bead (x1, y1) down to the top of the menu (x2, y2). It may lean. */
export function dropNeck(x1: number, y1: number, x2: number, y2: number, room: number) {
  const t = thick(y2 - y1, Math.min(44, room), 9, 4) / 2, f = t + 5, m = (y1 + y2) / 2, c = (x1 + x2) / 2
  return `M${n(x2 - f)} ${n(y2 + 1)}Q${n(x2 - t)} ${n(y2)} ${n(c - t)} ${n(m)}Q${n(x1 - t)} ${n(y1)} ${n(x1 - f)} ${n(y1 - 1)}H${n(x1 + f)}Q${n(x1 + t)} ${n(y1)} ${n(c + t)} ${n(m)}Q${n(x2 + t)} ${n(y2)} ${n(x2 + f)} ${n(y2 + 1)}Z`
}
