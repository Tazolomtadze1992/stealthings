/**
 * The orb: one fragment shader on one canvas (WebGL 2, no libraries).
 *
 * The recipe is his, with his numbers:
 * 1. A soft colour picture is wrapped over a fake sphere (the UVs are pushed outwards towards the rim).
 * 2. Slow layered noise (fbm) and simplex noise push the UVs around, which is what makes it look liquid.
 * 3. Every word of the wheel has its own framing of the picture (zoom 1.5 to 2.2, any rotation, offset up
 *    to 0.25). The orb is one word tall: as the wheel turns, a soft seam sweeps through it and the next
 *    framing comes in behind it.
 * 4. Speed flattens the sphere (1.5 down to 0.9) and pushes its bulge up or down (the "lean").
 * 5. The voice level adds a rotating highlight and speeds the noise up.
 *
 * Left out: his fluid simulation (it moves the picture by a thousandth of its size) and his film grain.
 * The picture itself is painted here on a 2D canvas instead of being his photo.
 */

const VERTEX = `#version 300 es
in vec2 position;
out vec2 vUv;
void main() {
  vec2 uv = position * 0.5 + 0.5;
  vUv = vec2(1.0 - uv.x, uv.y);
  gl_Position = vec4(position, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform float uTime;
uniform vec4 uAudio;        // smoothed voice level: low, mid, high, all
uniform vec4 uAudioSum;     // the same, added up over time (so loud passages move things further)
uniform float uSphereScale;
uniform vec2 uSphereCenter;
uniform sampler2D uTexture;
uniform vec4 uFrames[5];    // framing of the words -2..+2 around the one being left: zoom, rotation, offset xy
uniform vec4 uCarousel;     // x progress past the word being left, y seam softness, z lens, w direction
uniform vec3 uArc;          // xy centre of the wheel in orb space, z radians per word
uniform float uFadeIn;

const float SPHERE_POWER = 1.1;
const float NOISE_SPEED = 0.25, NOISE_AMPLITUDE = 0.15, NOISE_SCALE = 0.65;
const float FBM_SCALE = 3.25, FBM_POWER = 2.75, FBM_AMPLITUDE = 0.65, FBM_SPEED = 4.5;
const float RING_OPACITY = 0.25, EXPOSURE = 0.15, PARALLAX = 0.15;

vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + 2.0 * C.xxx;
  vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec3 ns = (1.0 / 7.0) * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float random(vec2 st) { return fract(sin(dot(st, vec2(12.9898, 78.233))) * 43758.5453123); }
float noise(vec2 st) {
  vec2 i = floor(st), f = fract(st);
  float a = random(i), b = random(i + vec2(1.0, 0.0)), c = random(i + vec2(0.0, 1.0)), d = random(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}
float fbm(vec2 st) {
  float v = 0.0, a = 0.5;
  mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
  for (int i = 0; i < 4; ++i) { v += a * noise(st); st = rot * st * 2.0 + vec2(100.0); a *= 0.5; }
  return v;
}

vec4 frameOf(float k) {
  if (k < -1.5) return uFrames[0];
  if (k < -0.5) return uFrames[1];
  if (k < 0.5) return uFrames[2];
  if (k < 1.5) return uFrames[3];
  return uFrames[4];
}

// The picture as word k frames it, turned about the wheel's centre by how far that word is from the middle.
vec3 sampleWord(float k, vec2 uv, vec2 arcRel, vec2 lens, float arcSide, vec2 gradX, vec2 gradY) {
  vec4 frame = frameOf(k);
  float turn = (uCarousel.x - k) * uArc.z * uCarousel.w * arcSide;
  vec2 screenOffset = uArc.xy + mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * arcRel - vUv + lens;
  vec2 parallax = vec2(0.0, (uCarousel.x - k) * PARALLAX * uCarousel.w);
  float c = cos(frame.y), s = sin(frame.y);
  vec2 framed = mat2(c, -s, s, c) * (uv - 0.5) / frame.x + 0.5 + frame.zw;
  return textureGrad(uTexture, framed + (vec2(-screenOffset.x, screenOffset.y) + parallax) / frame.x, gradX / frame.x, gradY / frame.x).rgb;
}

void main() {
  vec2 uv = vec2(1.0 - vUv.x, vUv.y);

  // 1. Fake sphere. The shift fades to nothing at the rim, so the outline never moves, only the bulge.
  vec2 rim = (uv - 0.5) * 2.0;
  vec2 shift = uSphereCenter * (1.0 - clamp(dot(rim, rim), 0.0, 1.0));
  vec2 dotUv = rim - shift * 2.0;
  float depth = pow(sqrt(1.0 - clamp(dot(dotUv, dotUv), 0.0, 1.0)), SPHERE_POWER);
  vec3 normals = vec3(dotUv, depth);
  dotUv /= (vec2(depth) + 1.0) / uSphereScale;
  uv = (dotUv + 1.0) * 0.5 + shift;

  // 2. Liquid: layered noise warped by itself, plus a slow simplex drift.
  float fbmTime = uTime * FBM_SPEED * 0.5 + uAudioSum.x * 0.25;
  vec2 fbmUv = uv * FBM_SCALE;
  vec2 q = vec2(fbm(fbmUv), fbm(fbmUv + vec2(1.0)));
  vec2 r = vec2(fbm(fbmUv + q + vec2(91.3, 0.55) + 0.15 * fbmTime), fbm(fbmUv + q - vec2(45.33, 1.2) + 0.126 * fbmTime));
  float f = fbm(fbmUv + r);
  float flow = mix(0.8, 0.66, clamp(f * f * FBM_POWER, 0.0, 1.0));
  flow = mix(flow, 0.0, clamp(length(q), 0.0, 1.0));
  flow = mix(flow, 1.0, clamp(abs(r.x), 0.0, 1.0));
  vec2 drift = vec2(
    snoise(vec3(vUv * NOISE_SCALE, uTime * NOISE_SPEED * 0.5 + uAudioSum.z * 0.1)),
    snoise(vec3(vUv * NOISE_SCALE + vec2(54.0), uTime * NOISE_SPEED))
  ) * (1.0 + uAudio.z * 0.25);
  uv += normals.xy * (flow - 0.5) * FBM_AMPLITUDE;
  uv += drift * NOISE_AMPLITUDE;

  // 3. One word per slice of arc, with a feathered seam between slices.
  vec2 arcRel = vUv - uArc.xy;
  float arcSide = arcRel.x < 0.0 ? 1.0 : -1.0;
  float arcAngle = atan(arcRel.y, abs(arcRel.x)) * uCarousel.w;
  float item = uCarousel.x + 0.5 - arcAngle / uArc.z;
  float slot = floor(item);
  float inSlot = item - slot;
  float toSeam = inSlot < 0.5 ? inSlot : inSlot - 1.0;
  float neighbour = inSlot < 0.5 ? slot - 1.0 : slot + 1.0;
  float feather = max(uCarousel.y, 0.001);
  float neighbourWeight = 0.5 * (1.0 - smoothstep(0.0, feather, abs(toSeam)));
  float lensProfile = (toSeam / feather) * exp(-(toSeam * toSeam) / (feather * feather));
  vec2 tangent = vec2(-arcRel.y, arcRel.x) * arcSide / max(length(arcRel), 0.001);
  vec2 lens = tangent * lensProfile * uCarousel.z * sin(3.14159265 * uCarousel.x);
  vec2 gradX = dFdx(uv), gradY = dFdy(uv);
  vec3 color = mix(
    sampleWord(slot, uv, arcRel, lens, arcSide, gradX, gradY),
    sampleWord(neighbour, uv, arcRel, lens, arcSide, gradX, gradY),
    neighbourWeight
  );

  // 5. A highlight that circles the orb while the voice is speaking.
  vec2 ringUv = (vUv - 0.5) * 2.0 * 0.75;
  float ang = atan(ringUv.y, ringUv.x);
  float len = length(ringUv);
  float ringTime = -uTime * 0.5 - uAudioSum.a * 0.2;
  ringUv.x += 1.0 + uAudio.y * 1.5;
  float n0 = snoise(vec3(ringUv * (0.65 + uAudio.x * 0.4), ringTime * 0.5)) * 0.5 + 0.5;
  float ring = cos(ang + ringTime * 2.0) * 0.5 + 0.5;
  ring *= smoothstep(1.0, mix(0.25, 1.0, n0 * 0.5), len) * pow(smoothstep(0.25, mix(0.25, 1.0, n0 * 0.75), len), 2.0);
  ring = clamp(pow(ring * min(uAudio.a * 4.0, 1.0), 3.0), 0.0, 1.0);
  color += vec3(ring) * RING_OPACITY;
  color = clamp(color * (1.0 + EXPOSURE), 0.0, 1.0);

  float dist = length(vUv - 0.5) * 2.0;
  float alpha = (1.0 - smoothstep(1.0, 1.0 + max(fwidth(dist), 1e-4), dist)) * uFadeIn;
  outColor = vec4(color * alpha, alpha);
}`

/** The picture the orb is made of: warm corals with dark greens and pale streaks, heavily blurred. */
function paintPicture() {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#e9603f'
  ctx.fillRect(0, 0, size, size)
  ctx.filter = 'blur(28px)'
  const blobs: [number, number, number, number, string][] = [
    [0.16, 0.2, 0.3, 0.42, '#143a2a'], [0.86, 0.12, 0.26, 0.3, '#1d4a33'], [0.52, 0.5, 0.12, 0.46, '#f8d2b4'],
    [0.3, 0.74, 0.3, 0.2, '#f2452c'], [0.84, 0.72, 0.2, 0.34, '#0f2c1f'], [0.7, 0.4, 0.14, 0.2, '#f59a72'],
    [0.08, 0.6, 0.12, 0.24, '#f6c3a2'], [0.44, 0.1, 0.2, 0.1, '#6d7a3f'], [0.6, 0.9, 0.24, 0.1, '#f7b08c'],
  ]
  for (const [x, y, rx, ry, fill] of blobs) {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.ellipse(x * size, y * size, rx * size, ry * size, (x - y) * 2, 0, Math.PI * 2)
    ctx.fill()
  }
  return canvas
}

/** Each word's framing of the picture: seeded by its index, so a word always looks the same. */
function framing(index: number): [number, number, number, number] {
  let t = (index + 1) * 0x9e3779b9
  const next = () => {
    let e = Math.imul((t = (t + 0x6d2b79f5) | 0) ^ (t >>> 15), 1 | t)
    e = (e + Math.imul(e ^ (e >>> 7), 61 | e)) ^ e
    return ((e ^ (e >>> 14)) >>> 0) / 0x100000000
  }
  const [zoom, turn, x, y] = [next(), next(), next(), next()]
  return [1.5 + 0.7 * zoom, (2 * turn - 1) * Math.PI, (2 * x - 1) * 0.25, (2 * y - 1) * 0.25]
}

export type OrbInput = {
  /** Wheel rotation in steps (one step = one word), its speed in steps per second, how many words there are. */
  turns: number
  speed: number
  count: number
  /** Simulated voice: low, mid, high and overall level, each 0 to 1. */
  voice: [number, number, number, number]
}

export function createOrb(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('emotion-wheel orb:', gl.getProgramInfoLog(program))
    return null
  }
  gl.useProgram(program)
  const triangle = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintPicture())
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)

  const u = (name: string) => gl.getUniformLocation(program, name)
  const uniforms = { time: u('uTime'), audio: u('uAudio'), audioSum: u('uAudioSum'), sphereScale: u('uSphereScale'), sphereCenter: u('uSphereCenter'), frames: u('uFrames'), carousel: u('uCarousel'), arc: u('uArc'), fadeIn: u('uFadeIn') }

  // Everything below eases towards its target with its own time constant (ms).
  const ease = (ms: number, dt: number) => 1 - Math.exp(-dt / ms)
  let time = 0, lean = 0, carouselSpeed = 0, sphereSpeed = 0
  const audio = [0, 0, 0, 0], audioSum = [0, 0, 0, 0]
  const frames = new Float32Array(20)

  return {
    resize(cssSize: number) {
      const pixels = Math.round(cssSize * Math.min(devicePixelRatio, 2))
      if (canvas.width !== pixels) canvas.width = canvas.height = pixels
      gl.viewport(0, 0, pixels, pixels)
    },
    /** Advance by dt milliseconds and draw. Pass 0 to redraw without moving time. */
    render(dt: number, { turns, speed, count, voice }: OrbInput) {
      time += (dt / 1000) * 1.4
      // Lean: 0.03 per step/second of wheel speed, at most 0.2, 160ms behind.
      lean += (Math.max(-0.2, Math.min(0.2, speed * 0.03)) - lean) * ease(160, dt)
      // Flatten: the sphere scale drops by 0.1 per step/second, never below 0.9.
      carouselSpeed += (Math.abs(speed) - carouselSpeed) * ease(120, dt)
      sphereSpeed += (carouselSpeed - sphereSpeed) * ease(80, dt)
      for (let i = 0; i < 4; i++) {
        audioSum[i] += voice[i] * (dt / 1000) * 60 * 1.4 * 0.25
        audio[i] += (voice[i] - audio[i]) * 0.55
      }
      const leaving = Math.floor(-turns)
      for (let k = -2; k <= 2; k++) frames.set(framing((((leaving + k) % count) + count) % count), (k + 2) * 4)

      gl.uniform1f(uniforms.time, time)
      gl.uniform4fv(uniforms.audio, audio)
      gl.uniform4fv(uniforms.audioSum, audioSum)
      gl.uniform1f(uniforms.sphereScale, Math.max(0.9, 1.5 - 0.1 * sphereSpeed))
      gl.uniform2f(uniforms.sphereCenter, 0, -lean)
      gl.uniform4fv(uniforms.frames, frames)
      // Seam softness 0.2, softer with speed (up to 0.6). Lens 0.04.
      gl.uniform4f(uniforms.carousel, -turns - leaving, Math.min(0.6, 0.2 + 0.04 * carouselSpeed), 0.04, 1)
      // The wheel's centre is 50 orb-widths away, so the seams are almost straight and the orb is one word tall.
      gl.uniform3f(uniforms.arc, 50.5, 0.5, 1 / 50)
      gl.uniform1f(uniforms.fadeIn, Math.min(time, 1))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    /** True while the lean, flattening and voice glow have not died down yet. */
    get busy() {
      return Math.abs(lean) > 1e-3 || carouselSpeed > 1e-2 || audio[3] > 1e-3
    },
    showNow() {
      time = Math.max(time, 1)
    },
    dispose() {
      gl.deleteTexture(texture)
      gl.deleteBuffer(triangle)
      gl.deleteProgram(program)
      // Give the GPU memory back, but only if the canvas is really gone. React's StrictMode unmounts and
      // remounts once on the same canvas, and a lost context would leave that second run blank.
      setTimeout(() => { if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext() }, 0)
    },
  }
}

export type Orb = NonNullable<ReturnType<typeof createOrb>>
