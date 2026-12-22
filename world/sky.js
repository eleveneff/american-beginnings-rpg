// world/sky.js — v3.5.0 graphics stage 2: sky, light and fog, one shared hook for all nine levels (plan: never edit levels one by one).
// Runs right after a level is built (before scenery.js, which hazes its horizon ridges toward the fog colour it finds here):
//  • sky: the level's vertex-colour dome gets one shared gradient shader (zenith, mid sky, horizon band), a soft warm bloom toward the sun,
//    a small soft sun disc and one baked, drifting cloud layer. Same mesh, same draw call; the baked 256x128 cloud texture is made at load (no download);
//  • fog: the fog colour IS the dome's horizon colour (output as plain sRGB, so far ground melts into the horizon with no seam) and it is a
//    deeper blue-grey than the old pale haze, so the horizon no longer washes out to white. Fog starts at 90 m or more (never close to her);
//  • light: per-era sun and hemisphere colours for all nine levels (s6–s9 had none), a per-era tone-map exposure (v3.10: modest 0.96–0.99 ACES, slightly cooler ground fill so frames do not wash out or go muddy brown);
//  • the old fixed-position glow sprites (Beringia, Native Nations, Voyage) are hidden: the dome's disc now sits where the sun light comes from.
// No colliders, no save data, no new draw calls. Mesh stays at lvl.sky so world.js keeps it on the camera.
import * as THREE from 'three';
import { SUN_OFFSET } from './gfx.js';

const hex = h => { const c = new THREE.Color(h), o = {}; c.getRGB(o, THREE.SRGBColorSpace); return new THREE.Vector3(o.r, o.g, o.b); };
// top: zenith, mid: mid sky, hor: horizon band = fog colour, glow: warm bloom colour, cloud: strength 0..1, cloudCol, disc: sun disc strength
// fog: [near, far]; light: sun colour, sun intensity, hemisphere sky colour, ground colour, hemisphere intensity, exposure
const ERA = {
  s1: { top: '#3570b8', mid: '#7ea8d4', hor: '#bcd2e4', glow: '#eaf4ff', cloud: 0.28, cloudCol: '#f2f7fc', disc: 0.52, fog: [95, 330], light: ['#eff6ff', 1.88, '#b4d2f4', '#869492', 1.12, 0.97] },
  s2: { top: '#3b82cc', mid: '#86b6dc', hor: '#d2e0e6', glow: '#ffefd0', cloud: 0.32, cloudCol: '#ffffff', disc: 0.60, fog: [90, 330], light: ['#ffe6be', 2.0, '#e6eef6', '#8f9370', 1.10, 0.99] },
  s3: { top: '#2478d4', mid: '#76b4e6', hor: '#bde0ec', glow: '#fff0d0', cloud: 0.34, cloudCol: '#ffffff', disc: 0.62, fog: [95, 340], light: ['#ffeed0', 2.02, '#dff0fa', '#92967c', 1.10, 0.99] },
  s4: { top: '#347ec8', mid: '#82b2da', hor: '#d2dce2', glow: '#ffebd0', cloud: 0.30, cloudCol: '#fffdf8', disc: 0.58, fog: [90, 330], light: ['#ffe4be', 2.0, '#e6edf4', '#8c8a70', 1.10, 0.98] },
  s5: { top: '#447cb8', mid: '#86accb', hor: '#cbd9df', glow: '#ffe6c0', cloud: 0.36, cloudCol: '#f8fafc', disc: 0.48, fog: [90, 330], light: ['#ffe0b2', 1.94, '#dfe8f0', '#888a6e', 1.11, 0.98] },
  s6: { top: '#387bc4', mid: '#86b2d8', hor: '#d4dfe4', glow: '#fff0d4', cloud: 0.35, cloudCol: '#ffffff', disc: 0.60, fog: [90, 340], light: ['#ffebd0', 2.0, '#e6eef8', '#84987a', 1.10, 0.99] },
  s7: { top: '#4279b6', mid: '#8fb0cc', hor: '#ddd3c0', glow: '#ffe2b6', cloud: 0.38, cloudCol: '#fcf6ea', disc: 0.52, fog: [90, 330], light: ['#ffe0b0', 1.98, '#eae6f0', '#8a8266', 1.10, 0.98] },
  s8: { top: '#507ca8', mid: '#90aec6', hor: '#c8d4dc', glow: '#f8eee0', cloud: 0.52, cloudCol: '#eaf0f4', disc: 0.24, fog: [90, 320], light: ['#f2ebde', 1.84, '#b0c8e6', '#767a74', 1.14, 0.96] },
  s9: { top: '#3c7bc8', mid: '#88b2d8', hor: '#d6e0e8', glow: '#fff2d6', cloud: 0.36, cloudCol: '#ffffff', disc: 0.58, fog: [90, 340], light: ['#fff0d0', 1.98, '#e4ecf6', '#7a8a68', 1.10, 0.98] },
};
export const SUN_DIR = new THREE.Vector3(...SUN_OFFSET).normalize();   // the one sun vector: gfx.js puts the shadow sun at this offset from Abigail (elevation about 42°)

// one tileable cloud texture: periodic value noise, 4 octaves, soft threshold (white = cloud, alpha in the red channel)
let _cloudTex = null;   // v4.0: built once and shared by all nine eras (it used to rebuild 4-octave noise on every level load)
function cloudTex() {
  if (_cloudTex) return _cloudTex;
  const W = 256, H = 128, N = new Float32Array(W * H); let s = 20261128; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const oct = (cells, amp) => { const gx = cells * 2, gy = cells, g = new Float32Array(gx * gy); for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const fx = x / W * gx, fy = y / H * gy, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, ux = tx * tx * (3 - 2 * tx), uy = ty * ty * (3 - 2 * ty);
      const a = g[(y0 % gy) * gx + (x0 % gx)], b = g[(y0 % gy) * gx + ((x0 + 1) % gx)], c = g[((y0 + 1) % gy) * gx + (x0 % gx)], d = g[((y0 + 1) % gy) * gx + ((x0 + 1) % gx)];
      N[y * W + x] += amp * (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy); } };
  oct(3, 0.5); oct(6, 0.28); oct(12, 0.15); oct(24, 0.07);
  const data = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { const v = Math.max(0, Math.min(1, (N[i] - 0.5) / 0.28)), k = Math.round(v * v * (3 - 2 * v) * 255); data[i * 4] = k; data[i * 4 + 1] = k; data[i * 4 + 2] = k; data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; _cloudTex = t; return t;
}
const VERT = 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAG = `varying vec3 vDir;
uniform vec3 uTop, uMid, uHor, uGlow, uCloudCol, uSun; uniform float uCloud, uDisc, uTime; uniform sampler2D uClouds;
void main(){
  vec3 d = normalize(vDir); float h = d.y, t = clamp(h, 0.0, 1.0);
  vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.20, t)); col = mix(col, uTop, smoothstep(0.14, 0.80, t));
  float sd = max(dot(d, uSun), 0.0), low = 1.0 - smoothstep(0.0, 0.65, t);
  col += uGlow * (pow(sd, 5.0) * 0.07 + pow(sd, 36.0) * 0.12) * low;
  col = mix(col, col * vec3(0.92, 0.96, 1.06), max(-dot(d, uSun), 0.0) * 0.18 * (1.0 - t * 0.5));
  if (h > 0.02) { vec2 uv = d.xz / (h + 0.16) * 0.55 + vec2(uTime * 0.0035, uTime * 0.0012);
    vec2 uv2 = d.xz / (h + 0.28) * 1.15 + vec2(uTime * 0.0011, -uTime * 0.0007);
    float c = (texture2D(uClouds, uv).r * 0.78 + texture2D(uClouds, uv2).r * 0.22) * uCloud * smoothstep(0.03, 0.30, h);
    vec3 cc = mix(uCloudCol * 0.88, uCloudCol, smoothstep(0.0, 0.5, t)) + uGlow * pow(sd, 8.0) * 0.06;
    col = mix(col, cc, clamp(c, 0.0, 0.85)); }
  float disc = smoothstep(0.99935, 0.99975, sd);                                          // small, soft sun: never a hard white glint
  col = mix(col, mix(uGlow, vec3(1.0), 0.35), disc * uDisc * step(0.0, h));
  gl_FragColor = vec4(col, 1.0);
}`;

export function enhanceSky({ lvl, sid }) {
  const E = ERA[sid]; if (!E || !lvl || !lvl.scene) return { update() {}, freeze() {}, parts: {} };
  const scene = lvl.scene, out = { sid, parts: {} };
  const tex = cloudTex(), U = { uTop: { value: hex(E.top) }, uMid: { value: hex(E.mid) }, uHor: { value: hex(E.hor) }, uGlow: { value: hex(E.glow) }, uCloudCol: { value: hex(E.cloudCol) },
    uSun: { value: SUN_DIR.clone() }, uCloud: { value: E.cloud }, uDisc: { value: E.disc }, uTime: { value: 0 }, uClouds: { value: tex } };
  const sky = lvl.sky || scene.getObjectByName('sky');
  if (sky) { const old = sky.material; sky.material = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false });
    if (old && old.dispose) old.dispose(); out.parts.dome = true; }
  const glow = scene.userData && scene.userData.glow; if (glow) { glow.visible = false; out.parts.oldGlowHidden = true; }
  // fog: colour = the horizon colour exactly (fog colours are output as plain sRGB), pushed to start 90 m+ away
  if (scene.fog) { scene.fog.color.set(E.hor); scene.fog.near = E.fog[0]; scene.fog.far = E.fog[1]; out.parts.fog = E.fog.slice(); }
  lvl.fogColor = scene.fog && scene.fog.color;
  // world-space labels and ring icons are actionable: they never fade into the fog (digest: material.fog = false)
  let spr = 0; scene.traverse(o => { if (o.isSprite && o.material && o.material.fog !== false) { o.material.fog = false; o.material.needsUpdate = true; spr++; } }); out.parts.spritesNoFog = spr;
  // light
  const [sc, si, hs, hg, hi, ex] = E.light;
  if (lvl.sun) { lvl.sun.color.set(sc); lvl.sun.intensity = si; }
  if (lvl.hemi) { lvl.hemi.color.set(hs); lvl.hemi.groundColor.set(hg); lvl.hemi.intensity = hi; }
  out.exposure = ex; out.parts.light = true;
  let t = 0, frozen = null;
  out.freeze = v => { frozen = (v === false || v == null) ? null : (typeof v === 'number' ? v : 10); U.uTime.value = frozen != null ? frozen : t; };
  out.update = dt => { if (frozen != null) { U.uTime.value = frozen; return; } t += dt || 0; U.uTime.value = t; };
  out.uniforms = U; out.era = E;
  return out;
}
