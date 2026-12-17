/* Illustrated render, ported from Puppeter (ToonPass): the cat is drawn in 3D to a buffer,
   and a shader turns it into a drawing with flat color, ink line, halftone, etc. */
import {
  Color, DepthTexture, HalfFloatType, Mesh, MeshBasicMaterial, MeshNormalMaterial, OrthographicCamera,
  PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget,
} from 'three'

/* outline in px. step = drawings per second (0 = smooth). Same values as Puppeter. */
export const LOOKS = {
  plano: { flat: 1, outline: 1.6, bands: 3, sat: 1.04, ink: [0.1, 0.07, 0.09], inkTint: 0.3 },
  cartoon: { outline: 2.5, bands: 3, sat: 1.18, ink: [0.06, 0.05, 0.08], inkTint: 0.18 },
  spider: { outline: 2.5, bands: 4, sat: 1.3, halftone: 1, shift: 1, grain: 0.045, ink: [0.03, 0.02, 0.05], inkTint: 0.05, step: 12 },
  anime: { outline: 1.6, bands: 2, sat: 1.08, ink: [0.16, 0.1, 0.12], inkTint: 0.35 },
  base: { flat: 1, outline: 0, bands: 3, sat: 1.04, ink: [0, 0, 0], inkTint: 0 },
  noche: { flat: 1, night: 1, outline: 1.6, bands: 3, sat: 1.04, ink: [0.1, 0.07, 0.09], inkTint: 0.3 },
  '3d': null,
}

const vertexShader = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`
const fragmentShader = `
#include <packing>
uniform sampler2D tColor, tNormal, tDepth, tFlat;
uniform float flatMode, night, near, far, outline, bands, sat, halftone, shift, grain, seed, inkTint, k;
uniform vec2 res;
uniform vec3 ink;
varying vec2 vUv;
const vec3 LUM = vec3(0.299, 0.587, 0.114);

vec3 disp(vec3 c) { return linearToOutputTexel(vec4(c, 1.0)).rgb; }
vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x);
}
vec3 hsv2rgb(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float dist(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
vec3 nrm(vec2 uv) { return texture2D(tNormal, uv).xyz * 2.0 - 1.0; }

void main() {
  vec2 px = 1.0 / res;
  vec3 c = disp(texture2D(tColor, vUv).rgb);
  if (shift > 0.0) {
    vec2 off = vec2(2.2, 0.6) * k * shift * px;
    c.r = disp(texture2D(tColor, vUv + off).rgb).r;
    c.b = disp(texture2D(tColor, vUv - off).rgb).b;
  }
  float v = rgb2hsv(c).z;

  if (flatMode > 0.5) {
    // Base color: no light, only one flat shadow tone
    vec3 fl = disp(texture2D(tFlat, vUv).rgb);
    if (night > 0.5) {
      // Moon and fire light, cut into three flat tones
      vec3 L = clamp(c / max(fl, vec3(0.035)), 0.0, 3.0);
      float l = dot(L, LUM);
      vec3 hue = mix(vec3(1.0), clamp(L / max(l, 1e-3), 0.0, 1.6), 0.5);
      float q = mix(0.4, 0.7, smoothstep(0.3, 0.34, l));
      q = mix(q, 1.0, smoothstep(0.9, 0.97, l) * smoothstep(0.04, 0.2, L.r - L.b));
      c = fl * hue * q;
    } else {
      float sh = 1.0 - smoothstep(0.5, 0.6, dot(c, LUM) / max(dot(fl, LUM), 1e-3));
      c = mix(fl, fl * vec3(0.74, 0.7, 0.84), sh * 0.6);
    }
  } else {
    // Flat bands of light (cel shading) that keep hue and texture
    vec3 hsv = rgb2hsv(c);
    float f = v * bands;
    float q = (floor(f) + smoothstep(0.42, 0.58, fract(f))) / bands;
    hsv.z = max(mix(q, v, 0.12), v * 0.78);
    hsv.y = clamp(hsv.y * sat, 0.0, 1.0);
    c = hsv2rgb(hsv);
  }

  // Halftone dots in the shadows
  if (halftone > 0.0) {
    float shade = 1.0 - smoothstep(0.18, 0.7, v);
    vec2 p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy;
    float r = sqrt(shade) * 0.48;
    float dotm = 1.0 - smoothstep(r - 0.08, r + 0.08, length(fract(p / (7.0 * k)) - 0.5));
    c = mix(c, c * vec3(0.55, 0.5, 0.75), dotm * halftone * 0.8);
  }

  // Ink line: jumps in depth (silhouette) and in normals (folds)
  float z0 = dist(vUv), w = max(0.5, outline * k), e = 0.0;
  vec3 n0 = nrm(vUv);
  for (int i = 0; i < 8; i++) {
    if (outline <= 0.0) break;
    float a = float(i) * 0.7853982;
    vec2 d = vec2(cos(a), sin(a)) * w * px;
    float z = dist(vUv + d);
    e = max(e, smoothstep(0.025, 0.07, (z - z0) / max(min(z, z0), 1e-3)));
    e = max(e, smoothstep(0.3, 0.55, 1.0 - dot(nrm(vUv + d), n0)) * step(z0, far * 0.9));
  }
  c = mix(c, mix(ink, c * 0.35, inkTint), e);
  if (grain > 0.0) c += (hash(gl_FragCoord.xy + seed) - 0.5) * grain;

  float al = max(texture2D(tColor, vUv).a, e);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0) * al, al);
}`

export class Toon {
  constructor() {
    this.color = new WebGLRenderTarget(2, 2, { samples: 4, type: HalfFloatType })
    this.flat = new WebGLRenderTarget(2, 2, { samples: 4, type: HalfFloatType })
    this.normal = new WebGLRenderTarget(2, 2)
    this.normal.depthTexture = new DepthTexture(2, 2)
    this.normalMat = new MeshNormalMaterial()
    this.unlit = new WeakMap()
    const u = { tColor: this.color.texture, tFlat: this.flat.texture, tNormal: this.normal.texture, tDepth: this.normal.depthTexture, res: new Vector2(), ink: new Color() }
    for (const n of ['flatMode', 'night', 'near', 'far', 'outline', 'bands', 'sat', 'halftone', 'shift', 'grain', 'seed', 'inkTint', 'k']) u[n] = 0
    this.mat = new ShaderMaterial({
      vertexShader, fragmentShader, depthTest: false, depthWrite: false,
      uniforms: Object.fromEntries(Object.entries(u).map(([n, value]) => [n, { value }])),
    })
    const quad = new Mesh(new PlaneGeometry(2, 2), this.mat)
    quad.frustumCulled = false
    this.quad = new Scene().add(quad)
    this.cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  }

  flatVersion(src) {
    let m = this.unlit.get(src)
    if (!m) {
      const { map, color, transparent, side, polygonOffset, polygonOffsetFactor, polygonOffsetUnits, depthWrite } = src
      m = new MeshBasicMaterial({ map, color, transparent, side, polygonOffset, polygonOffsetFactor, polygonOffsetUnits, depthWrite })
      this.unlit.set(src, m)
    }
    return m
  }

  /** `toCanvas` sets the viewport of the final picture. `k` = device pixels per CSS pixel. */
  render(gl, scene, camera, meshes, look, w, h, k, seed, toCanvas) {
    for (const t of [this.color, this.flat, this.normal]) if (t.width !== w || t.height !== h) t.setSize(w, h)
    const u = this.mat.uniforms
    u.res.value.set(w, h)
    u.ink.value.setRGB(...look.ink)
    Object.entries({
      near: camera.near, far: camera.far, outline: look.outline, bands: look.bands, sat: look.sat, inkTint: look.inkTint,
      flatMode: look.flat || 0, night: look.night || 0, halftone: look.halftone || 0, shift: look.shift || 0, grain: look.grain || 0, seed, k,
    }).forEach(([n, v]) => { u[n].value = v })

    gl.setRenderTarget(this.color)
    gl.render(scene, camera)

    if (look.flat) {
      const mats = meshes.map(m => m.material)
      meshes.forEach(m => { m.material = this.flatVersion(m.material) })
      gl.setRenderTarget(this.flat)
      gl.render(scene, camera)
      meshes.forEach((m, i) => { m.material = mats[i] })
    }

    // Normals and depth, without the drawn face
    const faces = meshes.filter(m => m.material.transparent)
    faces.forEach(m => { m.visible = false })
    scene.overrideMaterial = this.normalMat
    gl.setRenderTarget(this.normal)
    gl.render(scene, camera)
    scene.overrideMaterial = null
    faces.forEach(m => { m.visible = true })

    gl.setRenderTarget(null)
    toCanvas()
    gl.render(this.quad, this.cam)
  }
}
