// Draws the notes (WebGL2) and lets the pointer swat them. One draw call per note, back to front.
// The flight itself comes from flight.ts; this file adds what happens live: a swatted note is released from its
// flight, falls under gravity and fades, and its paper bends where it was hit.
import { buildNotes, NOTE_LENGTH, poseAt, warp, WARP_END, type Note, type Pose } from './flight'

// ── shaders ─────────────────────────────────────────────────────────────────────────────────────────────────
// A note is a 24 x 6 grid bent in the vertex shader: its long axis (the "spine") is a chain of 12 segments whose
// angles come from an arc (bend), an S-curve, a flutter at the ends, and the live bending from a swat (a small
// float texture, two rows per note: now and half a frame ago, so motion blur knows how the shape moved).
const VERT = `#version 300 es
precision highp float;
in vec2 aCorner;     // -0.5..0.5 across the note
in vec4 aPosSize;    // x, y, z, length (px)
in vec4 aRot;        // flip (about the long axis), tilt, spin, tint
in vec4 aDeform;     // bend, s-curve, twist, cup
in vec4 aMisc;       // alpha, flutter, note index, flutter phase
in vec4 aPrevPos;    // the same half a frame ago, for motion blur; w = extra smear from bending
in vec4 aPrevRot;
uniform vec2 uView;
uniform float uDpr;
uniform float uSimTime;
uniform float uShadow;        // 1 while drawing this note's shadow onto the notes behind it
uniform vec2 uShadowOffset;
uniform highp sampler2D uSpine;
out vec2 vUv;
out vec3 vNormal;
out vec2 vVelocity;
out float vTint;
out float vAlpha;
out float vBendSign;
out float vBendAmount;
flat out float vLength;

mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0, -s, c, 0, 0, 0, 1); }

float swatBend(float u, int row) { // live bending at u, linear between the 12 segment centres
  float f = clamp((u + 0.5) * 12.0 - 0.5, 0.0, 11.0);
  int i = int(f);
  return mix(texelFetch(uSpine, ivec2(i, row), 0).r, texelFetch(uSpine, ivec2(min(i + 1, 11), row), 0).r, f - float(i));
}
float spineAngle(float u, float len, vec4 d, int row) {
  float s = u * len;
  float arc = 8.0 * d.x / len;
  float sCurve = 48.0 * d.y / (len * len);
  float flutter = aMisc.y * 0.22 * sin(14.0 * u + 45.0 * uSimTime + aMisc.w) * smoothstep(0.1, 0.5, abs(u)); // only the free ends flap
  return arc * s + 0.5 * sCurve * s * s + flutter + swatBend(u, row);
}
// A point on the bent note. Walking along the spine keeps its length: paper bends, it does not stretch.
vec3 sheet(vec2 c, float len, vec4 d, int row) {
  const int N = 12;
  float du = c.x / float(N);
  vec4 shift = texelFetch(uSpine, ivec2(12, row), 0);
  vec2 spine = shift.xy * len / ${NOTE_LENGTH};
  for (int i = 0; i < N; i++) {
    float th = spineAngle((float(i) + 0.5) * du, len, d, row);
    spine += du * len * vec2(cos(th), sin(th));
  }
  spine.y -= len * d.x / 3.0;
  float th = spineAngle(c.x, len, d, row);
  vec3 normal = vec3(-sin(th), 0.0, cos(th));
  float twist = (d.z + shift.z) * c.x;
  float width = len * 0.43;
  vec3 p = vec3(spine.x, 0.0, spine.y) + c.y * width * (cos(twist) * vec3(0.0, 1.0, 0.0) + sin(twist) * normal);
  p.z += len * d.w * 0.43 * (4.0 * c.y * c.y - 1.0 / 3.0);
  return p;
}
vec2 project(vec3 world) { return (world.xy - 0.5 * uView) / (1.0 - world.z / 600.0); }

void main() {
  float len = aPosSize.w;
  vec2 size = vec2(len, len * 0.43);
  // The mesh is a little larger than the note: room for soft edges, the blur smear and the shadow.
  float smear = length(aPosSize.xy - aPrevPos.xy) + 0.5 * len * length(aRot.xyz - aPrevRot.xyz) + aPrevPos.w;
  vec2 c = aCorner * (1.0 + 2.0 * (1.5 + smear + 3.0 * uShadow) / size);
  int row = int(aMisc.z + 0.5) * 2;
  vec3 p = sheet(c, len, aDeform, row);
  const float e = 0.01;
  vec3 dx = sheet(c + vec2(e, 0.0), len, aDeform, row) - sheet(c - vec2(e, 0.0), len, aDeform, row);
  vec3 dy = sheet(c + vec2(0.0, e), len, aDeform, row) - sheet(c - vec2(0.0, e), len, aDeform, row);
  mat3 r = rotZ(aRot.z) * rotY(aRot.y) * rotX(aRot.x);
  vec3 world = r * p + aPosSize.xyz;
  vNormal = r * normalize(cross(dx, dy));
  mat3 r0 = rotZ(aPrevRot.z) * rotY(aPrevRot.y) * rotX(aPrevRot.x);
  vec3 world0 = r0 * sheet(c, len, aDeform, row + 1) + aPrevPos.xyz;
  vVelocity = (project(world) - project(world0)) * vec2(1.0, -1.0) * uDpr; // how far this point moved on screen during the "shutter"
  world.xy += uShadow * uShadowOffset * clamp(len / 30.0, 0.35, 1.0); // bigger (nearer) notes throw their shadow further
  float w = 1.0 - world.z / 600.0; // perspective: 600px to the eye
  gl_Position = vec4(2.0 * (world.x - 0.5 * uView.x) / uView.x, -2.0 * (world.y - 0.5 * uView.y) / uView.y, 0.0, w);
  vUv = c + 0.5;
  vLength = len;
  vTint = aRot.w;
  vAlpha = aMisc.x;
  vBendSign = sign(aDeform.x);
  vBendAmount = clamp(abs(aDeform.x) * 2.0, 0.0, 1.0);
}`
const FRAG = `#version 300 es
precision highp float;
uniform vec3 uLight;
uniform sampler2D uFace;
uniform float uShadow;
uniform vec4 uWordRect;   // the amount's box in canvas px
uniform float uEmerge;    // 1 at the impact, 0 after 0.18s: notes are hidden where they overlap the amount
uniform float uDprFrag;
uniform vec2 uViewFrag;
in vec2 vUv;
in vec3 vNormal;
in vec2 vVelocity;
in float vTint;
in float vAlpha;
in float vBendSign;
in float vBendAmount;
flat in float vLength;
out vec4 outColor;
const int TAPS = 3;

vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }
float coverage(vec2 uv, vec2 size, float feather) { // rounded rectangle with a soft edge
  vec2 k = abs((uv - 0.5) * size) - size * 0.5 + 0.01 * vLength;
  float d = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - 0.01 * vLength;
  return 1.0 - smoothstep(-feather, feather, d);
}
void main() {
  vec2 size = vec2(vLength, vLength * 0.43);
  float feather = max(length(fwidth((vUv - 0.5) * size)) * 0.9, 1e-3);
  if (uShadow > 0.5) {
    outColor = vec4(0.0, 0.0, 0.0, 0.2 * coverage(vUv, size, max(feather, 2.5)) * vAlpha);
    return;
  }
  bool front = gl_FrontFacing;
  float back = front ? 0.0 : 1.0;
  vec3 n = normalize(front ? vNormal : -vNormal);
  const vec3 view = vec3(0.0, 0.0, 1.0);
  // Soft wrap lighting plus a little sky from above; the inside of a curl is darker.
  float ndl = dot(n, uLight);
  float ndv = max(dot(n, view), 0.0);
  float wrap = 0.5 + 0.5 * ndl;
  float up = 0.5 - 0.5 * n.y;
  float concave = (vBendSign > 0.0) == front ? 1.0 : 0.0;
  float along = vUv.x - 0.5;
  float occlusion = 1.0 - 0.4 * concave * vBendAmount * (1.0 - 4.0 * along * along);
  float light = mix(0.76, 0.98, 0.7 * wrap + 0.3 * up) * occlusion;
  float through = max(-ndl, 0.0) * 0.15; // paper lets some light through
  vec3 halfway = normalize(uLight + view);
  float sheen = (0.02 * pow(max(dot(n, halfway), 0.0), 6.0) + 0.04 * pow(1.0 - ndv, 4.0)) * light;
  // Motion blur: three samples along the path this pixel travelled, taken in the note's own uv.
  mat2 toUv = mat2(dFdx(vUv), dFdy(vUv));
  vec4 sum = vec4(0.0);
  for (int i = 0; i < TAPS; i++) {
    float k = (float(i) + 0.5) / float(TAPS) - 0.5;
    vec2 uv = vUv + toUv * (vVelocity * k);
    float a = coverage(uv, size, feather);
    vec2 tuv = vec2(uv.x, mix(uv.y, 1.0 - uv.y, back));
    float mottle = 1.0 + 0.03 * sin(13.0 * uv.x + 6.0 * vTint) * sin(7.0 * uv.y + 3.0 * vTint);
    float fold = 1.0 - 0.05 * step(0.6, vTint) * exp(-pow((uv.x - 0.5) * vLength / 1.2, 2.0)); // some notes have a wallet crease
    vec3 face = toLinear(texture(uFace, clamp(tuv, 0.0, 1.0)).rgb) * vec3(0.85, 0.88, 0.85);
    vec3 albedo = face * mix(vec3(1.0), vec3(1.0, 0.975, 0.93), 0.6 * vTint) * mottle * fold;
    vec3 col = albedo * (light + through) + sheen;
    col = 0.02 + 0.98 * pow(col, vec3(1.0 / 2.2));
    col = mix(col, vec3(0.95, 0.96, 0.93), 0.55 * pow(1.0 - ndv, 6.0)); // edge-on you see the pale paper edge
    sum += vec4(col * a, a);
  }
  outColor = sum / float(TAPS) * vAlpha;
  if (uEmerge > 0.0) {
    vec2 px = vec2(gl_FragCoord.x, uViewFrag.y * uDprFrag - gl_FragCoord.y) / uDprFrag;
    vec2 inside = smoothstep(uWordRect.xy - 1.5, uWordRect.xy + 1.5, px) * (1.0 - smoothstep(uWordRect.zw - 1.5, uWordRect.zw + 1.5, px));
    outColor *= 1.0 - uEmerge * inside.x * inside.y;
  }
}`

// ── a generic banknote, drawn once ──────────────────────────────────────────────────────────────────────────
function drawNote() {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 440
  const g = c.getContext('2d')!
  g.fillStyle = '#e4e7d6'; g.fillRect(0, 0, 1024, 440)
  g.fillStyle = '#b9c7ae'; g.fillRect(34, 34, 956, 372) // printed panel
  g.strokeStyle = '#51705a'; g.lineWidth = 7; g.strokeRect(34, 34, 956, 372)
  g.lineWidth = 2; g.strokeRect(52, 52, 920, 336)
  g.strokeStyle = 'rgba(64,96,74,0.45)'; g.lineWidth = 1.5
  for (let i = 0; i < 46; i++) { g.beginPath(); for (let x = 60; x <= 964; x += 8) { const y = 70 + i * 6.6 + 5 * Math.sin(x / 34 + i * 0.5); if (x === 60) g.moveTo(x, y); else g.lineTo(x, y) } g.stroke() } // wavy engraving lines
  g.fillStyle = '#dfe5d0'; g.beginPath(); g.ellipse(512, 220, 118, 142, 0, 0, 7); g.fill() // the medallion: a rosette, no portrait
  g.strokeStyle = '#3f6049'; g.lineWidth = 5; g.stroke()
  g.lineWidth = 2
  for (let i = 0; i < 18; i++) { g.beginPath(); g.ellipse(512, 220, 96, 34, (i * Math.PI) / 18, 0, 7); g.stroke() }
  g.fillStyle = '#35553f'; g.font = '700 92px Inter, system-ui, sans-serif'; g.textBaseline = 'middle'
  g.textAlign = 'left'; g.fillText('100', 78, 112); g.fillText('100', 78, 332)
  g.textAlign = 'right'; g.fillText('100', 946, 112); g.fillText('100', 946, 332)
  return c
}

// ── helpers ─────────────────────────────────────────────────────────────────────────────────────────────────
type Offsets = { x: number; y: number; z: number; vx: number; vy: number; vz: number; flip: number; vflip: number; spin: number; vspin: number }
const noOffsets = (): Offsets => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, flip: 0, vflip: 0, spin: 0, vspin: 0 })
type Placed = { cx: number; cy: number; cz: number; flip: number; tilt: number; spin: number; pxPerM: number }
/** The bendable spine of an aimed note: 13 points, 12 angles. `pull` is what a swat adds on top of the rest shape. */
type Sheet = { x: Float64Array; z: Float64Array; vx: Float64Array; vz: Float64Array; px: Float64Array; pz: Float64Array; restAngle: Float64Array; pull: Float64Array; pullV: Float64Array; twist: number; vtwist: number; awake: boolean; quiet: number; bend: number; sCurve: number; ready: boolean }
type Nudge = { u: number; y: number; dx: number; dy: number; dz: number }
type Hit = { u: number; y: number; z: number; distance: number; sx: number; sy: number }
const SEG = NOTE_LENGTH / 12

/** Lay the spine out from its angles, starting at the middle and walking both ways. */
function layOut(s: Sheet, x: Float64Array, z: Float64Array, pulled: boolean) {
  const angle = (i: number) => s.restAngle[i] + (pulled ? s.pull[i] : 0)
  x[6] = 0; z[6] = (-NOTE_LENGTH * s.bend) / 3
  for (let i = 6; i < 12; i++) { x[i + 1] = x[i] + SEG * Math.cos(angle(i)); z[i + 1] = z[i] + SEG * Math.sin(angle(i)) }
  for (let i = 5; i >= 0; i--) { x[i] = x[i + 1] - SEG * Math.cos(angle(i)); z[i] = z[i + 1] - SEG * Math.sin(angle(i)) }
}
/** One exact step of a damped spring (frequency in Hz, damping ratio): stable at any frame rate. */
function spring(x: number, v: number, to: number, hz: number, ratio: number, dt: number): [number, number] {
  const w = 2 * Math.PI * hz, d = x - to
  if (ratio >= 1) { const c = v + w * d, e = Math.exp(-w * dt); return [to + (d + c * dt) * e, (v - w * c * dt) * e] }
  const a = ratio * w, wd = w * Math.sqrt(1 - ratio * ratio), cos = Math.cos(wd * dt), sin = Math.sin(wd * dt), e = Math.exp(-a * dt)
  return [to + e * (d * cos + ((v + a * d) / wd) * sin), e * (v * cos - ((a * v + w * w * d) / wd) * sin)]
}
/** Note-local point -> rotated (flip about the long axis, then tilt, then spin). */
function rotate(p: Placed, x: number, y: number, z: number) {
  let c = Math.cos(p.flip), s = Math.sin(p.flip)
  const y1 = c * y - s * z, z1 = s * y + c * z
  c = Math.cos(p.tilt); s = Math.sin(p.tilt)
  const x2 = c * x + s * z1, z2 = -s * x + c * z1
  c = Math.cos(p.spin); s = Math.sin(p.spin)
  return { x: c * x2 - s * y1, y: s * x2 + c * y1, z: z2 }
}
/** Where on the (bent) note is the pointer? Samples each of the 12 strips on a 5 x 7 grid, nearest wins. */
function hitTest(sheet: Sheet, p: Placed, px: number, py: number, cx: number, cy: number, reach: number): Hit | null {
  const onScreen = (x: number, y: number, z: number) => {
    const r = rotate(p, x * p.pxPerM, y * p.pxPerM, z * p.pxPerM)
    r.x += p.cx; r.y += p.cy; r.z += p.cz
    const w = 1 - r.z / 600
    return { x: cx + (r.x - cx) / w, y: cy + (r.y - cy) / w, z: r.z }
  }
  let best: Hit | null = null
  for (let i = 0; i < 12; i++) {
    const a = onScreen(sheet.x[i], -0.0335, sheet.z[i]), b = onScreen(sheet.x[i + 1], -0.0335, sheet.z[i + 1]), c = onScreen(sheet.x[i + 1], 0.0335, sheet.z[i + 1]), d = onScreen(sheet.x[i], 0.0335, sheet.z[i])
    const pad = reach + 4
    if (px < Math.min(a.x, b.x, c.x, d.x) - pad || px > Math.max(a.x, b.x, c.x, d.x) + pad || py < Math.min(a.y, b.y, c.y, d.y) - pad || py > Math.max(a.y, b.y, c.y, d.y) + pad) continue
    for (let j = 0; j <= 4; j++) for (let k = 0; k <= 6; k++) {
      const s = j / 4, t = k / 6
      const x = (a.x * (1 - s) + b.x * s) * (1 - t) + (d.x * (1 - s) + c.x * s) * t
      const y = (a.y * (1 - s) + b.y * s) * (1 - t) + (d.y * (1 - s) + c.y * s) * t
      const z = (a.z * (1 - s) + b.z * s) * (1 - t) + (d.z * (1 - s) + c.z * s) * t
      const dist = Math.hypot(x - px, y - py)
      if (dist > reach + 4) continue
      if (!best || dist < best.distance - 0.5 || (Math.abs(dist - best.distance) <= 0.5 && z > best.z)) best = { u: (i + s) / 12, y: (t - 0.5) * 0.067, z, distance: dist, sx: x, sy: y }
    }
  }
  if (!best) return null
  best.distance = Math.max(0, best.distance - 4)
  return best.distance <= reach ? best : null
}
/** Even points along the pointer's path since the last frame, so a fast swipe cannot jump over a note. */
function alongPath(path: { x: number; y: number }[]) {
  const out: { x: number; y: number }[] = []
  let length = 0
  for (let i = 1; i < path.length; i++) length += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y)
  const every = Math.max(3, length / 32)
  let next = every
  for (let i = 1; i < path.length && out.length < 31; i++) {
    const a = path[i - 1], b = path[i], d = Math.hypot(b.x - a.x, b.y - a.y)
    for (; next < d && out.length < 31; next += every) out.push({ x: a.x + ((b.x - a.x) * next) / d, y: a.y + ((b.y - a.y) * next) / d })
    next -= d
  }
  const last = path[path.length - 1]
  if (last) out.push(last)
  return out
}
/** Bend the spine around the hit point and let it spring back. Returns true while it is still moving. */
function bendSheet(s: Sheet, hit: (Nudge & { face: number }) | null, dt: number) {
  if (dt <= 0 || (!s.awake && !hit)) return false
  if (hit && !s.awake) { s.awake = true; s.quiet = 0 }
  const hz = hit ? 3.5 : 6, ratio = hit ? 0.6 : 0.78 // soft while pushed, snappier on the way back
  const dx = hit?.dx ?? 0, dy = hit?.dy ?? 0
  const dz = hit ? hit.dz + 0.25 * hit.face * Math.hypot(dx, dy) : 0
  const size = Math.hypot(0.078, dx, dy, dz)
  for (let i = 0; i < 12; i++) {
    const u = (i + 0.5) / 12, rest = s.restAngle[i]
    const push = (Math.cos(rest) * dz - Math.sin(rest) * dx) / size
    const want = hit ? -0.45 * Math.tanh((u - hit.u) / 0.28) * push : 0 // a kink at the hit, opposite ways on each side
    ;[s.pull[i], s.pullV[i]] = spring(s.pull[i], s.pullV[i], want, hz, ratio, dt)
  }
  const wantTwist = hit ? 0.35 * Math.tanh((dy + 2 * (hit.y / 0.0335) * hit.dz) / 0.078) : 0 // hit off-centre: it twists
  ;[s.twist, s.vtwist] = spring(s.twist, s.vtwist, wantTwist, hz, ratio, dt)
  const still = !hit && s.pull.every((v) => Math.abs(v) < 1e-4) && s.pullV.every((v) => Math.abs(v) < 0.001) && Math.abs(s.twist) < 1e-4 && Math.abs(s.vtwist) < 0.001
  s.quiet = still ? s.quiet + dt : 0
  const asleep = s.quiet >= 0.15
  if (asleep) { s.pull.fill(0); s.pullV.fill(0); s.twist = 0; s.vtwist = 0 }
  s.px.set(s.x); s.pz.set(s.z)
  layOut(s, s.x, s.z, true)
  for (let i = 0; i <= 12; i++) { s.vx[i] = asleep ? 0 : (s.x[i] - s.px[i]) / dt; s.vz[i] = asleep ? 0 : (s.z[i] - s.pz[i]) / dt }
  s.awake = !asleep
  return s.awake
}

// ── the effect ──────────────────────────────────────────────────────────────────────────────────────────────
export type PaperOptions = {
  canvas: HTMLCanvasElement
  box: HTMLElement // his 187 x 111 layout box, centred on the amount
  word: HTMLElement
  /** performance.now() of the impact; Infinity until known. */
  impactAt: () => number
  onReady: () => void // flights are computed: the stamp may start
  onDone: () => void // every note has faded (or WebGL is unavailable)
}
/** Starts the effect. Returns controls: `setActive` pauses the loop, `dispose` frees the GL context. */
export function startPaper({ canvas, box, word, impactAt, onReady, onDone }: PaperOptions) {
  const abort = new AbortController()
  let raf = 0, active = false, looping = false, wake = () => {}
  let gl: WebGL2RenderingContext | null = null
  let pointer: { x: number; y: number; vx: number; vy: number } | null = null
  let pointerType = 'mouse', pointerTime = 0
  let path: { x: number; y: number }[] = []
  const forget = () => { pointer = null; path = [] }
  let onResize = () => {}
  const fail = () => { abort.abort(); cancelAnimationFrame(raf); onReady(); onDone() }
  canvas.addEventListener('webglcontextlost', fail)

  const onMove = (e: PointerEvent) => {
    if (!active || document.hidden) return
    pointerType = e.pointerType
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
    if (!(x > -60 && y > -60 && x < r.width + 60 && y < r.height + 60)) return forget()
    const now = performance.now()
    if (pointer && now > pointerTime) {
      const dt = Math.min((now - pointerTime) / 1000, 0.05)
      pointer.vx = 0.6 * pointer.vx + 0.4 * ((x - pointer.x) / dt); pointer.vy = 0.6 * pointer.vy + 0.4 * ((y - pointer.y) / dt)
      pointer.x = x; pointer.y = y
    } else pointer = { x, y, vx: 0, vy: 0 }
    pointerTime = now
    path.push({ x, y })
    if (path.length > 64) path.splice(1, path.length - 64)
    wake()
  }
  const onVisibility = () => { if (document.hidden) { cancelAnimationFrame(raf); looping = false; forget() } else wake() }

  ;(async () => {
    try {
      const g = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true })
      if (!g) throw new Error('WebGL2 unavailable')
      gl = g
      const program = g.createProgram()!
      for (const [type, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
        const sh = g.createShader(type)!
        g.shaderSource(sh, src); g.compileShader(sh)
        if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(sh) ?? 'shader')
        g.attachShader(program, sh); g.deleteShader(sh)
      }
      g.linkProgram(program)
      if (!g.getProgramParameter(program, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(program) ?? 'link')
      g.useProgram(program)

      const notes = await buildNotes(abort.signal)
      const count = notes.length

      // geometry: one 24 x 6 grid, reused for every note
      const grid = new Float32Array(25 * 7 * 2)
      for (let r = 0, i = 0; r <= 6; r++) for (let c = 0; c <= 24; c++) { grid[i++] = c / 24 - 0.5; grid[i++] = r / 6 - 0.5 }
      const index = new Uint16Array(24 * 6 * 6)
      for (let r = 0, i = 0; r < 6; r++) for (let c = 0; c < 24; c++) { const a = 25 * r + c, b = a + 25; index.set([a, b, a + 1, a + 1, b, b + 1], i); i += 6 }
      g.bindVertexArray(g.createVertexArray())
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
      g.bufferData(g.ARRAY_BUFFER, grid, g.STATIC_DRAW)
      const corner = g.getAttribLocation(program, 'aCorner')
      g.enableVertexAttribArray(corner); g.vertexAttribPointer(corner, 2, g.FLOAT, false, 0, 0)
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer())
      g.bufferData(g.ELEMENT_ARRAY_BUFFER, index, g.STATIC_DRAW)
      const PER = 24 // floats per note: six vec4 attributes
      const instances = new Float32Array(PER * count)
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
      g.bufferData(g.ARRAY_BUFFER, instances.byteLength, g.DYNAMIC_DRAW)
      const attribs = ['aPosSize', 'aRot', 'aDeform', 'aMisc', 'aPrevPos', 'aPrevRot'].map((name) => { const l = g.getAttribLocation(program, name); g.enableVertexAttribArray(l); g.vertexAttribDivisor(l, 1); return l })
      const pointAt = (slot: number) => attribs.forEach((l, i) => g.vertexAttribPointer(l, 4, g.FLOAT, false, PER * 4, (PER * slot + 4 * i) * 4))
      g.disable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.clearColor(0, 0, 0, 0)
      const U = (name: string) => g.getUniformLocation(program, name)
      const light = [-0.3, -0.6, 0.75], ll = Math.hypot(...light)
      g.uniform3f(U('uLight'), light[0] / ll, light[1] / ll, light[2] / ll)
      g.uniform1i(U('uFace'), 0)
      g.uniform1f(U('uEmerge'), 0)
      g.uniform2f(U('uShadowOffset'), 1.6, 3.2)
      const uView = U('uView'), uDpr = U('uDpr'), uSimTime = U('uSimTime'), uEmerge = U('uEmerge'), uShadow = U('uShadow'), uViewFrag = U('uViewFrag'), uDprFrag = U('uDprFrag'), uWordRect = U('uWordRect')
      // the printed face
      g.bindTexture(g.TEXTURE_2D, g.createTexture())
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, drawNote())
      g.generateMipmap(g.TEXTURE_2D)
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
      // live bending: 16 texels x 2 rows per note
      const spine = new Float32Array(2 * count * 64), spineBefore = new Float32Array(64)
      g.activeTexture(g.TEXTURE1)
      g.bindTexture(g.TEXTURE_2D, g.createTexture())
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, 16, 2 * count, 0, g.RGBA, g.FLOAT, spine)
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST)
      g.activeTexture(g.TEXTURE0)
      g.uniform1i(U('uSpine'), 1)

      // layout box -> canvas px
      let view = { scale: 1, left: 0, top: 0, w: 1, h: 1 }
      const resize = () => {
        const c = canvas.getBoundingClientRect(), b = box.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2)
        const w = Math.round(c.width * dpr), h = Math.round(c.height * dpr)
        if (canvas.width !== w) canvas.width = w
        if (canvas.height !== h) canvas.height = h
        g.viewport(0, 0, w, h)
        g.uniform2f(uView, c.width, c.height); g.uniform1f(uDpr, dpr); g.uniform2f(uViewFrag, c.width, c.height); g.uniform1f(uDprFrag, dpr)
        const wr = word.getBoundingClientRect()
        g.uniform4f(uWordRect, wr.left - c.left, wr.top - c.top, wr.right - c.left, wr.bottom - c.top)
        view = { scale: b.width / 187, left: b.left - c.left, top: b.top - c.top, w: c.width, h: c.height }
      }

      // per-note live state
      const offsets = notes.map(noOffsets) // how far a note has been knocked off its flight
      const placed: Placed[] = notes.map(() => ({ cx: 0, cy: 0, cz: 0, flip: 0, tilt: 0, spin: 0, pxPerM: 1 }))
      const f64 = (n: number) => new Float64Array(n)
      const sheets: (Sheet | null)[] = notes.map((n) => (n.target ? { x: f64(13), z: f64(13), vx: f64(13), vz: f64(13), px: f64(13), pz: f64(13), restAngle: f64(12), pull: f64(12), pullV: f64(12), twist: 0, vtwist: 0, awake: false, quiet: 0, bend: 0, sCurve: 0, ready: false } : null))
      const bendSmear = new Float32Array(count)
      const nudges: (Nudge | null)[] = notes.map(() => null)
      const falling = new Float64Array(count).fill(-1) // seconds since swatted, -1 = still on its flight
      const edgeFade = new Float32Array(count).fill(1) // notes dissolve before they reach the canvas edge
      const frozen: (Pose | null)[] = notes.map(() => null) // a swatted note keeps the pose it had
      const shadowed = new Uint8Array(count)

      const swat = (i: number, hit: Hit, vx: number, vy: number, pose: Pose) => {
        frozen[i] = { ...pose }
        const o = offsets[i], p = placed[i], speed = Math.hypot(vx, vy)
        falling[i] = 0
        const ax = p.cx - hit.sx, ay = p.cy - hit.sy, away = Math.hypot(ax, ay) || 1
        o.vx = 0.8 * vx + (ax / away) * speed * 0.15 // takes 80% of the pointer's speed, plus a shove away from the hit
        o.vy = 0.8 * vy + (ay / away) * speed * 0.15 - 60
        o.vz = (Math.random() - 0.5) * 100
        o.vspin = Math.max(-10, Math.min(10, ((((hit.sx - p.cx) * (vy / speed) - (hit.sy - p.cy) * (vx / speed)) * speed) / 2500) * (1 + 1.5 * Math.abs(hit.u - 0.5) * 2))) // hit off-centre: it spins
        o.vflip = (Math.random() < 0.5 ? -1 : 1) * (4 + 6 * Math.random())
        // The push, turned into the note's own axes, bends the paper for a moment.
        const px = 0.04 * vx, py = 0.04 * vy
        let c = Math.cos(p.spin), s = Math.sin(p.spin)
        const x1 = c * px + s * py, y1 = -s * px + c * py
        c = Math.cos(p.tilt); s = Math.sin(p.tilt)
        const x2 = c * x1, z2 = s * x1
        c = Math.cos(p.flip); s = Math.sin(p.flip)
        nudges[i] = { u: hit.u, y: hit.y, dx: x2 / p.pxPerM, dy: (c * y1 + s * z2) / p.pxPerM, dz: (-s * y1 + c * z2) / p.pxPerM }
        const sh = sheets[i]
        if (sh && !sh.awake) { sh.awake = true; sh.quiet = 0 }
      }

      /** One frame. `time` = seconds since the impact, `shutter` = how far back the "previous" pose is, `dt` = frame time. */
      const frame = (time: number, shutter: number, dt: number) => {
        const { scale, left, top } = view
        const poses = notes.map((n, i) => frozen[i] ?? poseAt(n, time))
        const settled = time >= WARP_END
        let moving = false
        if (dt > 0) {
          poses.forEach((pose, i) => {
            const o = offsets[i], p = placed[i]
            p.cx = left + pose.x * scale + o.x; p.cy = top + pose.y * scale + o.y; p.cz = pose.z * scale + o.z
            p.flip = pose.flip + o.flip; p.tilt = pose.tilt; p.spin = pose.spin + o.spin
            p.pxPerM = (pose.width * scale) / NOTE_LENGTH
            const sh = sheets[i]
            if (sh && (!sh.ready || sh.bend !== pose.bend || sh.sCurve !== pose.sCurve)) {
              sh.bend = pose.bend; sh.sCurve = pose.sCurve; sh.ready = true
              for (let k = 0; k < 12; k++) { const u = (k + 0.5) / 12 - 0.5; sh.restAngle[k] = 8 * pose.bend * u + 24 * pose.sCurve * u * u }
              if (!sh.awake) layOut(sh, sh.x, sh.z, true)
            }
          })
          const fadeNudge = Math.exp(-dt / 0.15)
          nudges.forEach((n, i) => { if (!n) return; n.dx *= fadeNudge; n.dy *= fadeNudge; n.dz *= fadeNudge; if (Math.hypot(n.dx, n.dy, n.dz) < 1e-5) nudges[i] = null })
          const ptr = pointer
          if (ptr && Math.hypot(ptr.vx, ptr.vy) > 60 && pointerType !== 'touch') { // only a moving mouse swats
            const points = alongPath(path.length > 1 ? path : [ptr])
            sheets.forEach((sh, i) => {
              if (!sh || falling[i] >= 0 || edgeFade[i] <= 0 || poses[i].alpha < 0.3) return
              for (const pt of points) { const hit = hitTest(sh, placed[i], pt.x, pt.y, view.w / 2, view.h / 2, 3); if (hit) return swat(i, hit, ptr.vx, ptr.vy, poses[i]) }
            })
          }
          path = pointer ? [{ x: pointer.x, y: pointer.y }] : []
        }
        notes.forEach((_, i) => {
          if (dt <= 0) return
          const pose = poses[i], o = offsets[i], sh = sheets[i], p = placed[i], len = pose.width * scale
          { // fade out within 80px of the canvas edge
            const w = Math.max(1 - (pose.z * scale + o.z) / 600, 0.2)
            const sx = view.w / 2 + (left + pose.x * scale + o.x - view.w / 2) / w, sy = view.h / 2 + (top + pose.y * scale + o.y - view.h / 2) / w
            const room = Math.min(sx, sy, view.w - sx, view.h - sy) - (0.6 * len + 12 + bendSmear[i]) / w
            edgeFade[i] = Math.min(edgeFade[i], Math.min(Math.max(room / 80, 0), 1))
          }
          if (!settled && falling[i] < 0) return
          if (sh) {
            const n = nudges[i]
            const hit = n ? { ...n, face: rotate(p, 0, 0, 1).z >= 0 ? 1 : -1 } : null
            const row = 2 * i * 64
            spineBefore.set(spine.subarray(row, row + 64))
            if (bendSheet(sh, hit, dt)) moving = true
            spine.fill(0, row, row + 64)
            for (let k = 0; k < 12; k++) spine[row + 4 * k] = sh.pull[k]
            spine[row + 48 + 2] = sh.twist
            for (let k = 0; k < 64; k++) spine[row + 64 + k] = spineBefore[k] + (spine[row + k] - spineBefore[k]) * (1 - shutter / dt)
            let fastest = 0
            for (let k = 0; k <= 12; k++) fastest = Math.max(fastest, Math.hypot(sh.vx[k], sh.vz[k]))
            bendSmear[i] = fastest * p.pxPerM * shutter
            if (!sh.awake) { spine.copyWithin(row + 64, row, row + 64); bendSmear[i] = 0 }
          }
          if (falling[i] >= 0) { // swatted: gravity, air drag, a flutter sideways, gone in under a second
            if (edgeFade[i] <= 0) return
            const t = (falling[i] += dt)
            o.vy += 700 * dt
            o.vx += 90 * Math.sin(9 * t + i) * dt
            const drag = 1 + 0.004 * Math.hypot(o.vx, o.vy) * dt
            o.vx /= drag; o.vy /= drag
            o.x += o.vx * dt; o.y += o.vy * dt
            o.z = Math.max(-150, Math.min(150, o.z + o.vz * dt))
            o.flip += o.vflip * dt; o.spin += o.vspin * dt
            o.vspin *= Math.exp(-0.8 * dt)
            edgeFade[i] = Math.min(edgeFade[i], 1 - Math.pow(Math.min(Math.max((t - 0.3) / 0.6, 0), 1), 2.2))
            moving = true
          } else { // otherwise any offset springs back to the flight, and notes are kept inside the canvas
            ;[o.x, o.vx] = spring(o.x, o.vx, 0, 2.2, 0.9, dt); [o.y, o.vy] = spring(o.y, o.vy, 0, 2.2, 0.9, dt); [o.z, o.vz] = spring(o.z, o.vz, 0, 2.2, 0.9, dt)
            ;[o.flip, o.vflip] = spring(o.flip, o.vflip, 0, 2.8, 0.9, dt); [o.spin, o.vspin] = spring(o.spin, o.vspin, 0, 2.8, 0.9, dt)
            const off = Math.hypot(o.x, o.y, o.z) + 20 * (Math.abs(o.flip) + Math.abs(o.spin)), speed = Math.hypot(o.vx, o.vy, o.vz) + 20 * (Math.abs(o.vflip) + Math.abs(o.vspin))
            if (off < 0.02 && speed < 0.5) offsets[i] = noOffsets(); else moving = true
            const pad = len / 2 + 6, x = left + pose.x * scale + o.x, y = top + pose.y * scale + o.y
            if (x < pad) { o.x += pad - x; o.vx = Math.max(o.vx, 0) }
            if (x > view.w - pad) { o.x -= x - (view.w - pad); o.vx = Math.min(o.vx, 0) }
            if (y < pad) { o.y += pad - y; o.vy = Math.max(o.vy, 0) }
            if (y > view.h - pad) { o.y -= y - (view.h - pad); o.vy = Math.min(o.vy, 0) }
          }
        })
        if (moving) { g.activeTexture(g.TEXTURE1); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 16, 2 * count, g.RGBA, g.FLOAT, spine); g.activeTexture(g.TEXTURE0) }
        // back to front
        notes.map((n, i) => ({ now: poses[i], prev: frozen[i] ?? poseAt(n, Math.max(0, time - shutter)), o: offsets[i], i }))
          .sort((a, b) => a.now.z + a.o.z - (b.now.z + b.o.z))
          .forEach(({ now, prev, o, i }, slot) => {
            instances.set([
              left + now.x * scale + o.x, top + now.y * scale + o.y, now.z * scale + o.z, now.width * scale,
              now.flip + o.flip, now.tilt, now.spin + o.spin, now.tint,
              now.bend, now.sCurve, now.twist, 0.02,
              now.alpha * edgeFade[i], now.flutter, i, 40 * now.tint,
              left + prev.x * scale + o.x - o.vx * shutter, top + prev.y * scale + o.y - o.vy * shutter, prev.z * scale + o.z - o.vz * shutter, bendSmear[i],
              prev.flip + o.flip - o.vflip * shutter, prev.tilt, prev.spin + o.spin - o.vspin * shutter, 0,
            ], PER * slot)
            shadowed[slot] = +(edgeFade[i] > 0.05 && now.alpha > 0.05 && now.width * scale >= 20) // only larger notes cast shadows
          })
        g.uniform1f(uSimTime, warp(time))
        g.uniform1f(uEmerge, 1 - Math.min(Math.max((time - 0.06) / 0.12, 0), 1))
        g.clear(g.COLOR_BUFFER_BIT)
        g.bufferSubData(g.ARRAY_BUFFER, 0, instances)
        for (let slot = 0; slot < count; slot++) {
          if (time > 0 && instances[PER * slot + 12] === 0) continue
          pointAt(slot)
          if (shadowed[slot]) { // its shadow first: only darkens what is already drawn, never the page
            g.uniform1f(uShadow, 1)
            g.blendFuncSeparate(g.ZERO, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE)
            g.drawElementsInstanced(g.TRIANGLES, index.length, g.UNSIGNED_SHORT, 0, 1)
            g.uniform1f(uShadow, 0)
            g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
          }
          g.drawElementsInstanced(g.TRIANGLES, index.length, g.UNSIGNED_SHORT, 0, 1)
        }
        return { moving, finished: time >= WARP_END && poses.every((p, i) => p.alpha * edgeFade[i] === 0) }
      }

      resize(); frame(0, 0, 0); g.clear(g.COLOR_BUFFER_BIT)
      let last = performance.now(), started = false
      const tick = (now: number) => {
        const impact = impactAt()
        if (!active || document.hidden || !Number.isFinite(impact)) { looping = false; return }
        const dt = Math.min((now - last) / 1000, 1 / 30)
        last = now
        let more = true
        if (now >= impact) {
          if (!started) { started = true; resize() }
          const time = Math.min((now - impact) / 1000, 17)
          const { moving, finished } = frame(time, 0.5 * dt, dt)
          if (finished) { looping = false; onDone(); return }
          if (pointer) { const k = Math.exp(-12 * dt); pointer.vx *= k; pointer.vy *= k }
          more = time < 17 || (pointer !== null && Math.hypot(pointer.vx, pointer.vy) > 5) || moving
        }
        looping = more
        if (more) raf = requestAnimationFrame(tick)
      }
      wake = () => { if (active && !document.hidden && !looping && Number.isFinite(impactAt())) { looping = true; last = performance.now(); raf = requestAnimationFrame(tick) } }
      onResize = () => { if (started && active && !document.hidden) { resize(); if (!looping) frame(17, 0, 0) } }
      addEventListener('resize', onResize)
      document.addEventListener('visibilitychange', onVisibility)
      addEventListener('pointermove', onMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', forget)
      onReady()
      wake()
    } catch (e) {
      if (!abort.signal.aborted) { console.warn('[money-burst] paper effect unavailable', String(e)); onReady(); onDone() }
    }
  })()

  return {
    setActive(on: boolean) { active = on; if (on) wake(); else { cancelAnimationFrame(raf); looping = false; forget() } },
    /** Call once the impact time is known. */
    wake: () => wake(),
    dispose() {
      abort.abort(); wake = () => {}
      cancelAnimationFrame(raf)
      canvas.removeEventListener('webglcontextlost', fail)
      removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
      removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', forget)
      // Free the GPU side once the canvas is really gone (React's dev double-mount reuses the same canvas).
      const g = gl
      setTimeout(() => { if (!canvas.isConnected) g?.getExtension('WEBGL_lose_context')?.loseContext() }, 0)
    },
  }
}
export type { Note }
