/**
 * The WebGL part of Aurora Flow: an SVG path in, a glowing animated picture out.
 * Raw WebGL2, four small fragment shaders, each drawn on one full-screen triangle. Shader logic is Lorenzo's.
 *
 *   1 LINE       distance from every pixel to the nearest curve → white line, 7px thick
 *   2 BLUR a     Gaussian, sigma = "Intersection" (2px)
 *   3 THRESHOLD  back to hard black/white at 50%. Blur + threshold is what rounds the corners where
 *                lines cross: the more blur, the rounder the joints. The line itself keeps its width.
 *   4 BLUR b     Gaussian again, sigma = "Blur" (4px): this is the glow
 *   5 COLOUR     the blurred line is used as alpha for two rings of blue that travel outwards from two
 *                opposite corners; a soft squashed circle hides the picture around one point
 *
 * Steps 1 to 4 do not move, so they are redrawn only when a slider changes. Each frame runs step 5 only.
 */

export type AuroraParams = { thickness: number; intersection: number; blur: number; circleRadius: number; circleFade: number }
type Curve = { type: 0 | 2; points: number[] } // 0 = straight segment (2 points), 2 = cubic bezier (4 points)

/** Reads M, L, C and Z (absolute) and returns curves in 0..1 space with y pointing up, as the shader wants. */
export function parsePath(d: string, width: number, height: number): Curve[] {
  const curves: Curve[] = []
  const norm = (x: number, y: number) => [x / width, 1 - y / height]
  let pen = [0, 0], start = [0, 0]
  for (const [, command, rest] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = rest.trim().split(/[\s,]+/).filter(Boolean).map(Number)
    if (command === 'M') { pen = start = norm(n[0], n[1]) }
    if (command === 'L') { const to = norm(n[0], n[1]); curves.push({ type: 0, points: [...pen, ...to, 0, 0, 0, 0] }); pen = to }
    if (command === 'C') { const to = norm(n[4], n[5]); curves.push({ type: 2, points: [...pen, ...norm(n[0], n[1]), ...norm(n[2], n[3]), ...to] }); pen = to }
    if (command === 'Z') { if (pen[0] !== start[0] || pen[1] !== start[1]) curves.push({ type: 0, points: [...pen, ...start, 0, 0, 0, 0] }); pen = start }
  }
  return curves
}

const VERT = `#version 300 es
in vec2 position;
out vec2 vUv;
void main() { vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }`

const lineFrag = (count: number) => `#version 300 es
precision highp float;
#define COUNT ${count}
uniform vec2 uResolution;
uniform float uLineThickness;
uniform vec4 uStart[COUNT];  // p0, p1
uniform vec4 uEnd[COUNT];    // p2, p3
uniform float uType[COUNT];
in vec2 vUv;
out vec4 fragColor;

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}

// No closed form for a cubic: start from 5 points along the curve and let Newton walk each to the nearest point.
float sdCubicBezier(vec2 pos, vec2 p0, vec2 p1, vec2 p2, vec2 p3) {
  vec2 d = p0;
  vec2 c = 3.0 * (p1 - p0);
  vec2 b = 3.0 * (p2 - p1) - c;
  vec2 a = p3 - p0 - c - b;
  float minDist = 1e10;
  for (int i = 0; i <= 4; i++) {
    float t = float(i) / 4.0;
    for (int j = 0; j < 2; j++) {
      vec2 diff = ((a * t + b) * t + c) * t + d - pos;
      vec2 d1 = (3.0 * a * t + 2.0 * b) * t + c;
      vec2 d2 = 6.0 * a * t + 2.0 * b;
      float f1 = dot(diff, d1);
      float f2 = dot(d1, d1) + dot(diff, d2);
      if (abs(f2) > 1e-6) t = clamp(t - f1 / f2, 0.0, 1.0);
    }
    minDist = min(minDist, length(((a * t + b) * t + c) * t + d - pos));
  }
  return min(minDist, min(length(p0 - pos), length(p3 - pos)));
}

void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 uv = vec2(vUv.x * aspect, vUv.y);
  vec2 s = vec2(aspect, 1.0);
  float d = 1e10;
  for (int i = 0; i < COUNT; i++) {
    vec2 p0 = uStart[i].xy * s, p1 = uStart[i].zw * s, p2 = uEnd[i].xy * s, p3 = uEnd[i].zw * s;
    d = min(d, uType[i] < 1.0 ? sdSegment(uv, p0, p1) : sdCubicBezier(uv, p0, p1, p2, p3));
  }
  float thickness = uLineThickness / uResolution.y;
  float outside = smoothstep(thickness, thickness + 1.0 / uResolution.y, d);
  fragColor = vec4(vec3(1.0 - outside), 1.0);
}`

const BLUR_FRAG = `#version 300 es
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 uResolution;
uniform vec2 uDirection;
uniform float uSigma;
in vec2 vUv;
out vec4 fragColor;
void main() {
  vec2 texel = 1.0 / uResolution;
  int radius = int(ceil(uSigma * 2.5));
  float total = 0.0;
  vec4 color = vec4(0.0);
  for (int i = -25; i <= 25; i++) {
    if (abs(i) > radius) continue;
    float x = float(i);
    float weight = exp(-(x * x) / (2.0 * uSigma * uSigma));
    color += texture(tDiffuse, vUv + uDirection * x * texel) * weight;
    total += weight;
  }
  fragColor = color / total;
}`

const THRESHOLD_FRAG = `#version 300 es
precision highp float;
uniform sampler2D tDiffuse;
in vec2 vUv;
out vec4 fragColor;
void main() {
  float luma = dot(texture(tDiffuse, vUv).rgb, vec3(0.299, 0.587, 0.114));
  fragColor = vec4(vec3(smoothstep(0.49, 0.51, luma)), 1.0);
}`

const COLOUR_FRAG = `#version 300 es
precision highp float;
uniform sampler2D tDiffuse;
uniform float uTime;
uniform vec2 uResolution;
uniform float uCircleRadius;
uniform float uCircleFade;
in vec2 vUv;
out vec4 fragColor;
const vec2 CENTER1 = vec2(0.1, 0.9);         // top left
const vec2 CENTER2 = vec2(0.9, 0.1);         // bottom right
const vec2 CIRCLE = vec2(0.423, 0.5);
const float WAVE_FREQ = 18.0;
const vec3 CORE = vec3(0.157, 0.537, 0.992); // #2889fd
const vec3 MID  = vec3(0.337, 0.776, 0.961); // #56c6f5
const vec3 EDGE = vec3(0.675, 0.874, 0.984); // #acdffb

vec3 ring(float wave) {
  return mix(mix(CORE, MID, clamp(wave * 2.0, 0.0, 1.0)), EDGE, clamp((wave - 0.5) * 2.0, 0.0, 1.0));
}

void main() {
  float mask = texture(tDiffuse, vUv).r;
  float aspect = uResolution.x / uResolution.y;
  vec2 uv = vec2(vUv.x * aspect, vUv.y);

  // which corner "owns" this pixel, with a soft seam along the diagonal
  float dist1 = length(uv - vec2(CENTER1.x * aspect, CENTER1.y));
  float dist2 = length(uv - vec2(CENTER2.x * aspect, CENTER2.y));
  float blend = smoothstep(0.35, 0.65, dist1 / (dist1 + dist2));

  // rings travelling outwards from each corner: sin(frequency * distance - time)
  float wave1 = 0.5 + 0.5 * sin(WAVE_FREQ * length(vUv - CENTER1) - uTime);
  float wave2 = 0.5 + 0.5 * sin(WAVE_FREQ * length(vUv - CENTER2) - uTime);
  vec3 color = mix(ring(wave1), ring(wave2), blend);

  // a circle squashed to half height; inside it the picture fades to nothing
  vec2 c = vec2(CIRCLE.x * aspect, CIRCLE.y);
  float dist = length(vec2(uv.x, (uv.y - c.y) / 0.5 + c.y) - c);
  float alpha = mask * smoothstep(uCircleRadius - uCircleFade, uCircleRadius + uCircleFade, dist);
  fragColor = vec4(color * alpha, alpha); // premultiplied, the canvas is transparent
}`

export function createAurora(canvas: HTMLCanvasElement, curves: Curve[]) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true })
  if (!gl) return null

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader))
    return shader
  }
  const vert = compile(gl.VERTEX_SHADER, VERT)
  const program = (frag: string) => {
    const p = gl.createProgram()!
    const f = compile(gl.FRAGMENT_SHADER, frag)
    gl.attachShader(p, vert); gl.attachShader(p, f)
    gl.bindAttribLocation(p, 0, 'position')
    gl.linkProgram(p)
    gl.deleteShader(f)
    return { p, u: (name: string) => gl.getUniformLocation(p, name) }
  }
  const line = program(lineFrag(curves.length)), blur = program(BLUR_FRAG), threshold = program(THRESHOLD_FRAG), colour = program(COLOUR_FRAG)

  // one triangle that covers the screen
  const triangle = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  // curve data never changes
  gl.useProgram(line.p)
  gl.uniform4fv(line.u('uStart'), curves.flatMap((c) => c.points.slice(0, 4)))
  gl.uniform4fv(line.u('uEnd'), curves.flatMap((c) => c.points.slice(4, 8)))
  gl.uniform1fv(line.u('uType'), curves.map((c) => c.type))

  const target = () => {
    const texture = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, texture)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    const fbo = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    return { texture, fbo }
  }
  const lineTarget = target(), a = target(), b = target(), glow = target()
  const targets = [lineTarget, a, b, glow]
  let width = 0, height = 0
  let last: Partial<AuroraParams> = {}

  const draw = (prog: { p: WebGLProgram }, to: { fbo: WebGLFramebuffer } | null, from?: { texture: WebGLTexture }) => {
    gl.useProgram(prog.p)
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fbo : null)
    if (from) gl.bindTexture(gl.TEXTURE_2D, from.texture)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const gaussian = (from: typeof a, via: typeof a, to: typeof a, sigma: number) => {
    gl.useProgram(blur.p)
    gl.uniform2f(blur.u('uResolution'), width, height)
    gl.uniform1f(blur.u('uSigma'), sigma)
    gl.uniform2f(blur.u('uDirection'), 1, 0); draw(blur, via, from)
    gl.uniform2f(blur.u('uDirection'), 0, 1); draw(blur, to, via)
  }

  return {
    /** Rendering happens at CSS pixel size (never above 1x), like his: the blur sigmas are in those pixels. */
    resize(w: number, h: number) {
      width = Math.max(1, Math.round(w)); height = Math.max(1, Math.round(h))
      canvas.width = width; canvas.height = height
      gl.viewport(0, 0, width, height)
      for (const t of targets) { gl.bindTexture(gl.TEXTURE_2D, t.texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null) }
      last = {}
    },
    render(params: AuroraParams, time: number) {
      if (gl.isContextLost() || !width) return
      const lineChanged = last.thickness !== params.thickness
      if (lineChanged) {
        gl.useProgram(line.p)
        gl.uniform2f(line.u('uResolution'), width, height)
        gl.uniform1f(line.u('uLineThickness'), params.thickness)
        draw(line, lineTarget)
      }
      if (lineChanged || last.intersection !== params.intersection || last.blur !== params.blur) {
        gaussian(lineTarget, a, b, params.intersection)
        draw(threshold, a, b)
        gaussian(a, b, glow, params.blur)
      }
      last = { ...params }
      gl.useProgram(colour.p)
      gl.uniform2f(colour.u('uResolution'), width, height)
      gl.uniform1f(colour.u('uTime'), time)
      gl.uniform1f(colour.u('uCircleRadius'), params.circleRadius)
      gl.uniform1f(colour.u('uCircleFade'), params.circleFade)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      draw(colour, null, glow)
    },
    dispose() {
      for (const t of targets) { gl.deleteTexture(t.texture); gl.deleteFramebuffer(t.fbo) }
      for (const prog of [line, blur, threshold, colour]) gl.deleteProgram(prog.p)
      gl.deleteShader(vert); gl.deleteBuffer(triangle)
      // Give the GPU memory back, but only if the canvas is really gone. React's StrictMode unmounts and
      // remounts once on the same canvas, and a lost context would leave that second run blank.
      setTimeout(() => { if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext() }, 0)
    },
  }
}
