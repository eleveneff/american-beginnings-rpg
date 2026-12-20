// world/terrain.js — v3.5.1 graphics stage 3: terrain and water, one shared hook for all nine levels
// (plan: never edit levels one by one). Runs after the sky hook and before scenery.js, so plants sit on the
// wrapped ground and scenery skips its old ripple texture when this shader is in place.
//  • terrain: heightfield normals (kills the tiled-slab lighting crease), a little open-field roll that
//    matches walkable groundH, greener lower slopes, grass-to-sand (or mud) at the waterline, a wobbly
//    shore colour band, and a sloped, irregular perimeter apron so aerial views no longer show a hard rectangular slab edge;
//  • water: one stylized shader (deep-blue or fresh green-brown base, darker troughs, lighter crests,
//    thin foam lines only). No sky reflection, no sun glint, no broad whitecaps. Short wave detail fades
//    with distance; a wide swell fade keeps any ring from showing. Boats and canoes ride the same wave
//    function (kept unmerged — see keepWatercraftUnmerged). Fog is on.
//  • shore: a foam ribbon at the waterline, a shallow tint band (turquoise on salt water; darker
//    green-brown on fresh rivers and lakes), and a few period-accurate life props. Small landings only
//    where a harbour shore is bare.
// No save data. Visual ground keeps matching walkable / groundH (landmarks, paths, rings and buildings
// stay open and un-rolled). Materials stay Lambert-lit (the water shader is Lambert with no specular).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { SUN_DIR } from './sky.js';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, z) => 0.55 * vnoise(x, z) + 0.3 * vnoise(x * 2.1 + 17, z * 2.1 - 9) + 0.15 * vnoise(x * 4.3 - 31, z * 4.3 + 5);
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const C = h => new THREE.Color(h);

// kind: salt (Atlantic, Caribbean, harbours), fresh (rivers and inland lakes), ice (Beringia melt and braided river)
// bump is the open-field roll in metres (±); landmarks, paths and buildings are kept flat
const ERA = {
  s1: { kind: 'ice',  bump: 0.12, sand: '#c2b48a', mud: '#7a6e58', wet: '#5a6a58', slope: '#8a9a62', foot: null, docks: false },
  s2: { kind: 'salt', bump: 0.22, sand: '#d2c39a', mud: '#6b5a3c', wet: '#4a6a58', slope: '#5f8a46', foot: '#6a8a58', docks: false },
  s3: { kind: 'salt', bump: 0.16, sand: '#e2d2a4', mud: '#6b5a3c', wet: '#3a8a80', slope: '#6a8a48', foot: null, docks: true },
  s4: { kind: 'salt', bump: 0.18, sand: '#e0c890', mud: '#6b5a3c', wet: '#3a7a78', slope: '#6a8a46', foot: '#7a8a68', docks: true },
  s5: { kind: 'salt', bump: 0.18, sand: '#d8c896', mud: '#6b5a3c', wet: '#3a6a68', slope: '#5f8444', foot: '#6a8a58', docks: true },
  s6: { kind: 'salt', bump: 0.14, sand: '#d4c49a', mud: '#6b5a3c', wet: '#3a6a64', slope: '#5f8444', foot: '#6a8a58', docks: true },
  s7: { kind: 'fresh', bump: 0.20, sand: '#c8b888', mud: '#5a4a32', wet: '#3a4e40', slope: '#6a7a40', foot: '#6a7a4a', docks: true },
  s8: { kind: 'salt', bump: 0.10, sand: '#cfc4a0', mud: '#5a4e3a', wet: '#3a5560', slope: '#5a7044', foot: '#6a7a58', docks: false },
  s9: { kind: 'fresh', bump: 0.16, sand: '#c8b888', mud: '#6b5a3c', wet: '#3a4e40', slope: '#5f8444', foot: '#6a8a52', docks: false }
};
const WAVE = {
  salt:  { amp: 0.055, base: '#163a58', trough: '#0c2438', crest: '#3a7a96', foam: '#d8e8ee', shallow: '#2eb8b0', opacity: 0.86 },
  fresh: { amp: 0.032, base: '#163830', trough: '#0c241e', crest: '#3a5c50', foam: '#c8d4cc', shallow: '#2a4a3c', opacity: 0.90 },
  ice:   { amp: 0.018, base: '#2a4a5c', trough: '#1a3444', crest: '#6a8a9a', foam: '#d0dce2', shallow: '#3a5860', opacity: 0.84 }
};

// One shared wave field. The shader (GLSL below) and boats (JS) must stay in lock-step.
export function waveHeight(x, z, t, kind = 'salt') {
  const a = (WAVE[kind] || WAVE.salt).amp;
  const s1 = Math.sin(x * 0.11 + z * 0.07 + t * 0.55);
  const s2 = Math.sin(x * 0.07 - z * 0.13 + t * 0.37 + 1.7);
  const s3 = Math.sin(x * 0.23 + z * 0.19 + t * 0.85 + 0.6);
  const s4 = Math.sin(x * 0.41 - z * 0.29 + t * 1.15 + 2.1);
  return a * (0.55 * s1 + 0.35 * s2 + 0.18 * s3 + 0.12 * s4);
}
export function waveSlope(x, z, t, kind = 'salt', e = 0.45) {
  const dx = (waveHeight(x + e, z, t, kind) - waveHeight(x - e, z, t, kind)) / (2 * e);
  const dz = (waveHeight(x, z + e, t, kind) - waveHeight(x, z - e, t, kind)) / (2 * e);
  return { dx, dz };
}

// Call once, before the level is built, so hulls in the statics group are not baked into a merged cell.
export function keepWatercraftUnmerged(mergeAO, B) {
  if (!mergeAO || !mergeAO.mergeStatic) return;
  const raw = mergeAO.mergeStatic.bind(mergeAO), WY = typeof B.WATER_Y === 'number' ? B.WATER_Y : -0.4, wp = new THREE.Vector3();
  mergeAO.mergeStatic = function (root, opts) {
    root.updateMatrixWorld(true);
    root.traverse(o => {
      if (!o.isMesh || o.userData.noMerge) return;
      o.getWorldPosition(wp);
      if (wp.y > WY + 2.2 || wp.y < WY - 2.2) return;
      if (B.onStone && B.onStone(wp.x, wp.z, 2)) return;
      if (B.groundH && B.groundH(wp.x, wp.z) > WY - 0.1) return;   // bank reeds stay merged; only hulls sitting in the water
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const rad = o.geometry.boundingSphere ? o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.z) : 0;
      if (rad < 0.7) return;
      o.userData.noMerge = true; o.userData.watercraft = true;
    });
    return raw(root, opts);
  };
}

const VERT = `varying vec3 vWorld;
uniform float uTime, uAmp, uDisplace;
uniform vec3 uCam;
#include <common>
#include <fog_pars_vertex>
float waveH(vec2 xz, float t){
  float a = uAmp;
  float s1 = sin(xz.x * 0.11 + xz.y * 0.07 + t * 0.55);
  float s2 = sin(xz.x * 0.07 - xz.y * 0.13 + t * 0.37 + 1.7);
  float s3 = sin(xz.x * 0.23 + xz.y * 0.19 + t * 0.85 + 0.6);
  float s4 = sin(xz.x * 0.41 - xz.y * 0.29 + t * 1.15 + 2.1);
  float swell = a * (0.55 * s1 + 0.35 * s2 + 0.18 * s3);
  float detail = a * 0.12 * s4;
  float d = length(uCam.xz - xz);
  float detFade = 1.0 - smoothstep(18.0, 55.0, d);
  float swellFade = 1.0 - smoothstep(80.0, 220.0, d);
  return swell * swellFade + detail * detFade;
}
void main(){
  vec4 world = modelMatrix * vec4(position, 1.0);
  if (uDisplace > 0.5) world.y += waveH(world.xz, uTime);
  vWorld = world.xyz;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = `varying vec3 vWorld;
uniform float uTime, uAmp, uOpacity;
uniform vec3 uBase, uTrough, uCrest, uFoam, uCam, uSun, uSunCol, uHemiS, uHemiG;
uniform float uSunI, uHemiI;
#include <common>
#include <fog_pars_fragment>
float waveH(vec2 xz, float t){
  float a = uAmp;
  float s1 = sin(xz.x * 0.11 + xz.y * 0.07 + t * 0.55);
  float s2 = sin(xz.x * 0.07 - xz.y * 0.13 + t * 0.37 + 1.7);
  float s3 = sin(xz.x * 0.23 + xz.y * 0.19 + t * 0.85 + 0.6);
  float s4 = sin(xz.x * 0.41 - xz.y * 0.29 + t * 1.15 + 2.1);
  float swell = a * (0.55 * s1 + 0.35 * s2 + 0.18 * s3);
  float detail = a * 0.12 * s4;
  float d = length(uCam.xz - xz);
  float detFade = 1.0 - smoothstep(18.0, 55.0, d);
  float swellFade = 1.0 - smoothstep(80.0, 220.0, d);
  return swell * swellFade + detail * detFade;
}
void main(){
  vec2 xz = vWorld.xz;
  float h = waveH(xz, uTime);
  float a = max(uAmp, 0.0008);
  float n = clamp(0.5 + 0.5 * (h / a), 0.0, 1.0);
  vec3 col = mix(uTrough, uBase, clamp(n * 1.15, 0.0, 1.0));
  col = mix(col, uCrest, smoothstep(0.62, 0.92, n));
  float d = length(uCam.xz - xz);
  float foam = smoothstep(0.88, 0.96, n) * (1.0 - smoothstep(0.985, 1.0, n));
  foam *= (1.0 - smoothstep(14.0, 36.0, d));
  // v3.9: fade pale crest foam when the camera is high (aerial views of the open sea, e.g. San Salvador), keeping the sea colour.
  float camH = max(0.0, uCam.y - vWorld.y);
  foam *= (1.0 - smoothstep(7.0, 18.0, camH));
  col = mix(col, uFoam, foam * 0.85);
  float e = 0.45;
  vec3 N = normalize(vec3(-(waveH(vec2(xz.x + e, xz.y), uTime) - waveH(vec2(xz.x - e, xz.y), uTime)) / (2.0 * e), 1.0,
                           -(waveH(vec2(xz.x, xz.y + e), uTime) - waveH(vec2(xz.x, xz.y - e), uTime)) / (2.0 * e)));
  float diff = max(dot(N, normalize(uSun)), 0.0);
  vec3 hemi = mix(uHemiG, uHemiS, N.y * 0.5 + 0.5);
  vec3 lit = col * (hemi * uHemiI + uSunCol * diff * uSunI);
  // v4.1 (Gemini audit #3, lean-adapted): a small Blinn-Phong sun glint in the shared water shader instead of a MeshPhong swap
  // (three-water-and-sky: mid-gray specular, high shininess; faded with distance so far water never turns into a white sheet)
  vec3 V = normalize(uCam - vWorld); vec3 Hh = normalize(normalize(uSun) + V);
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0) * 0.32;
  lit = mix(lit, uHemiS * 0.92, fres * (1.0 - smoothstep(45.0, 160.0, d)));
  float spec = pow(max(dot(N, Hh), 0.0), 90.0) * (1.0 - smoothstep(25.0, 90.0, d));
  lit += uSunCol * spec * 0.32 * uSunI;
  gl_FragColor = vec4(lit, uOpacity);
  #include <fog_fragment>
}`;

function waterMaterial(kind, lvl) {
  const W = WAVE[kind] || WAVE.salt;
  const sun = (lvl && lvl.sun) || null, hemi = (lvl && lvl.hemi) || null;
  const U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uTime: { value: 0 }, uAmp: { value: W.amp }, uDisplace: { value: 0 }, uOpacity: { value: W.opacity },
    uBase: { value: C(W.base) }, uTrough: { value: C(W.trough) }, uCrest: { value: C(W.crest) }, uFoam: { value: C(W.foam) },
    uCam: { value: new THREE.Vector3() }, uSun: { value: SUN_DIR.clone() },
    uSunCol: { value: sun ? sun.color.clone() : C('#ffe9d0') }, uSunI: { value: sun ? Math.min(1.15, sun.intensity * 0.45) : 0.9 },
    uHemiS: { value: hemi ? hemi.color.clone() : C('#e4eefc') }, uHemiG: { value: hemi ? hemi.groundColor.clone() : C('#9a8f74') },
    uHemiI: { value: hemi ? Math.min(0.85, hemi.intensity * 0.7) : 0.7 }
  }]);
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true, toneMapped: true });
  const dummy = new THREE.Texture(); dummy.colorSpace = THREE.NoColorSpace; dummy.generateMipmaps = false; dummy.minFilter = THREE.NearestFilter; dummy.magFilter = THREE.NearestFilter;
  dummy.offset = new THREE.Vector2(); dummy.repeat = new THREE.Vector2(1, 1);
  mat.map = dummy;   // Beringia still writes melt.material.map.offset; the shader does not sample this
  mat.userData.kind = kind; mat.userData.waveAmp = W.amp;
  return mat;
}

function segsOf(geo) {
  const p = geo.parameters;
  if (p && (p.widthSegments != null || p.radialSegments != null)) return Math.max(p.widthSegments || 0, p.heightSegments || 0, p.radialSegments || 0);
  const n = geo.attributes.position && geo.attributes.position.count || 0;
  return n > 8 ? Math.round(Math.sqrt(n)) : 1;
}

// B is an ES-module namespace (frozen), so we cannot assign B.groundH. Return a Proxy instead.
function wrapModule(B, origH, bump) {
  const groundH = (x, z) => origH(x, z) + bump(x, z);
  const walkY = (x, z) => { const s = B.onStone && B.onStone(x, z); return s ? s.top : groundH(x, z); };
  return new Proxy(B, {
    get(t, p) {
      if (p === 'groundH') return groundH;
      if (p === 'walkY') return walkY;
      const v = Reflect.get(t, p, t);
      return (typeof v === 'function') ? v.bind(t) : v;
    }
  });
}

function makeBump(B, sid, rings, lvl, amp) {
  const WY = typeof B.WATER_Y === 'number' ? B.WATER_Y : -0.4;
  const st = B.STATIONS || {}, mats = B.MATS || [], cols = (lvl.colliders && (lvl.colliders.out || lvl.colliders)) || [];
  const ringPts = (rings || []).map(r => r.pos || r.position || r).filter(r => r && typeof r.x === 'number');
  return function bump(x, z) {
    if (!(amp > 0)) return 0;
    if (sid === 's1' && z > 108) return 0;
    let k = 1;
    if (B.pathDist) { const pd = B.pathDist(x, z); if (pd < 0.9) return 0; k *= smooth(0.9, 3.2, pd); }
    for (const key in st) { const s = st[key], d = Math.hypot(x - s.x, z - s.z), r = (s.r || 8) + 4; if (d < r) k *= smooth(r * 0.45, r, d); }
    for (const r of ringPts) { const d = Math.hypot(x - r.x, z - r.z); if (d < 4) k *= smooth(1.6, 4, d); }
    for (const m of mats) { if (Math.abs(x - m.x) < 3.5 && Math.abs(z - m.z) < 3.5) k *= smooth(1.6, 3.5, Math.max(Math.abs(x - m.x), Math.abs(z - m.z))); }
    for (const o of cols) {
      if (o.type === 'c') { const d = Math.hypot(x - o.x, z - o.z), r = (o.r || 1) + 4; if (d < r) k *= smooth(r * 0.4, r, d); }
      else if (o.hx != null) { const dx = Math.abs(x - o.x) - (o.hx + 0.8), dz = Math.abs(z - o.z) - (o.hz + 0.8), d = Math.max(dx, dz); if (d < 4) k *= smooth(0, 4, d); }
    }
    if (k < 0.03) return 0;
    return amp * k * (fbm(x * 0.035 + 11, z * 0.035 - 7) - 0.5) * 2;
  };
}

function setHeightfieldNormals(geo, hfn) {
  const p = geo.attributes.position; if (!p) return;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const n = geo.attributes.normal, e = 0.8, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    v.set(-(hfn(x + e, z) - hfn(x - e, z)) / (2 * e), 1, -(hfn(x, z + e) - hfn(x, z - e)) / (2 * e)).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  n.needsUpdate = true;
}

function tintTerrain(mesh, B, cfg, origH, bump) {
  const g = mesh.geometry, p = g.attributes.position, col = g.attributes.color; if (!p || !col) return;
  const WY = typeof B.WATER_Y === 'number' ? B.WATER_Y : -0.4;
  const sand = C(cfg.sand), mud = C(cfg.mud), wet = C(cfg.wet), slope = C(cfg.slope), c = new THREE.Color();
  const beachCol = (cfg.kind === 'salt') ? sand : mud;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h0 = origH(x, z), above = h0 - WY;
    p.setY(i, h0 + bump(x, z));
    c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    if (above < 1.5 && above > -0.25) {
      const wob = 0.45 * (fbm(x * 0.17 + 3, z * 0.17 - 5) - 0.5);
      c.lerp(beachCol, smooth(1.45, 0.04, above + wob) * 0.88);
    }
    if (above < 0.4) c.lerp(wet, smooth(0.4, -0.15, above) * 0.55);
    if (h0 > 1.0 && above > 0.6) {
      const e = 1.2, sl = Math.hypot(origH(x + e, z) - origH(x - e, z), origH(x, z + e) - origH(x, z - e)) / (2 * e);
      if (sl > 0.12 && sl < 0.85) c.lerp(slope, Math.min(0.4, (sl - 0.12) * 0.7) * smooth(8, 1.6, h0));
    }
    const keep = B.pathDist ? Math.max(0, 1 - Math.max(0, B.pathDist(x, z) - 0.8) / 2.2) : 0;
    if (keep < 0.8 && above > 0.2) {
      const k = (fbm(x * 0.055 + 8, z * 0.055 - 4) - 0.5) * 0.16 * (1 - keep);
      c.offsetHSL(0, 0, k);
    }
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true; p.needsUpdate = true;
  setHeightfieldNormals(g, (x, z) => origH(x, z) + bump(x, z));
  g.computeBoundingSphere(); g.computeBoundingBox();
}

function buildSkirt(tiles, B, origH, bump, fog) {
  // v3.9: a sloped, noise-irregular apron instead of a vertical rectangular drop, so aerial views no longer show a boxy slab edge.
  if (!tiles.length) return null;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const t of tiles) { const bb = t.geometry.boundingBox || (t.geometry.computeBoundingBox(), t.geometry.boundingBox); if (!bb) continue;
    t.updateMatrixWorld(true); const b = bb.clone().applyMatrix4(t.matrixWorld); x0 = Math.min(x0, b.min.x); x1 = Math.max(x1, b.max.x); z0 = Math.min(z0, b.min.z); z1 = Math.max(z1, b.max.z); }
  if (!(x1 > x0 && z1 > z0)) return null;
  const step = 2.6, drop = 16, apron = 12, rings = 2, pos = [], col = [], idx = [];
  const topC = C('#6a7a58'), botC = (fog ? fog.clone() : C('#c1d2df')).lerp(C('#2a3228'), 0.35);
  // four sides: outward unit (ox, oz). Sample along the map edge, push a sloped strip out, and wrinkle the outline.
  const sides = [
    { n: Math.max(3, Math.round((x1 - x0) / step)), at: (i, n) => [x0 + (x1 - x0) * (i / n), z0], ox: 0, oz: -1 },
    { n: Math.max(3, Math.round((x1 - x0) / step)), at: (i, n) => [x0 + (x1 - x0) * (i / n), z1], ox: 0, oz: 1 },
    { n: Math.max(3, Math.round((z1 - z0) / step)), at: (i, n) => [x0, z0 + (z1 - z0) * (i / n)], ox: -1, oz: 0 },
    { n: Math.max(3, Math.round((z1 - z0) / step)), at: (i, n) => [x1, z0 + (z1 - z0) * (i / n)], ox: 1, oz: 0 }
  ];
  const yAt = (x, z) => origH(x, z) + bump(x, z);
  const tint = (k) => { const c = topC.clone().lerp(botC, k); return [c.r, c.g, c.b]; };
  for (const s of sides) {
    const rows = [];
    for (let r = 0; r <= rings; r++) {
      const t = r / rings, pts = [];
      for (let i = 0; i <= s.n; i++) {
        const [ex, ez] = s.at(i, s.n);
        const wrinkle = (fbm(ex * 0.09 + 4, ez * 0.09 - 7) - 0.5) * 5.5 * t;
        const jag = (fbm(ex * 0.21 - 11, ez * 0.21 + 3) - 0.5) * 2.4 * t;
        const ox = s.ox * (apron * t + wrinkle) + s.oz * jag * 0.35;
        const oz = s.oz * (apron * t + wrinkle) - s.ox * jag * 0.35;
        const x = ex + ox, z = ez + oz;
        const y = yAt(ex, ez) - drop * (t * t * (3 - 2 * t)) + (r === 0 ? 0.02 : 0);
        pts.push([x, y, z]);
      }
      rows.push(pts);
    }
    for (let r = 0; r < rings; r++) {
      for (let i = 0; i < s.n; i++) {
        const a = pos.length / 3;
        const q = [rows[r][i], rows[r][i + 1], rows[r + 1][i + 1], rows[r + 1][i]];
        for (const [x, y, z] of q) { pos.push(x, y, z); col.push(...tint((r + 0.5) / rings)); }
        idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
      }
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, fog: true, side: THREE.DoubleSide }));
  m.name = 'terrain-skirt'; m.userData.noMerge = true; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
  return m;
}

function shoreThreshold(x, z, WY) { return WY + 0.06 + 0.42 * (fbm(x * 0.16 + 2, z * 0.16 - 9) - 0.5); }

function buildShore(B, origH, cfg, bounds) {
  const WY = typeof B.WATER_Y === 'number' ? B.WATER_Y : -0.4;
  const x0 = bounds.x0 - 4, x1 = bounds.x1 + 4, z0 = bounds.z0 - 4, z1 = bounds.z1 + 4;
  const step = 2.1, nx = Math.max(2, Math.round((x1 - x0) / step)), nz = Math.max(2, Math.round((z1 - z0) / step));
  const field = new Float32Array((nx + 1) * (nz + 1));
  const at = (i, j) => field[j * (nx + 1) + i];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * (i / nx), z = z0 + (z1 - z0) * (j / nz);
    field[j * (nx + 1) + i] = origH(x, z) - shoreThreshold(x, z, WY);
  }
  const segs = [];
  const lerp = (ax, az, av, bx, bz, bv) => { const t = av / (av - bv || 1e-6); return [ax + (bx - ax) * t, az + (bz - az) * t]; };
  const X = (i) => x0 + (x1 - x0) * (i / nx), Z = (j) => z0 + (z1 - z0) * (j / nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const v00 = at(i, j), v10 = at(i + 1, j), v01 = at(i, j + 1), v11 = at(i + 1, j + 1);
    const bits = (v00 > 0 ? 1 : 0) | (v10 > 0 ? 2 : 0) | (v11 > 0 ? 4 : 0) | (v01 > 0 ? 8 : 0);
    if (bits === 0 || bits === 15) continue;
    const pts = [];
    const edge = (maskA, maskB, ax, az, av, bx, bz, bv) => { if (((bits & maskA) ? 1 : 0) !== ((bits & maskB) ? 1 : 0)) pts.push(lerp(ax, az, av, bx, bz, bv)); };
    edge(1, 2, X(i), Z(j), v00, X(i + 1), Z(j), v10);
    edge(2, 4, X(i + 1), Z(j), v10, X(i + 1), Z(j + 1), v11);
    edge(4, 8, X(i + 1), Z(j + 1), v11, X(i), Z(j + 1), v01);
    edge(8, 1, X(i), Z(j + 1), v01, X(i), Z(j), v00);
    if (pts.length >= 2) segs.push([pts[0], pts[1]]);
  }
  if (!segs.length) return { foam: null, shallow: null, segs };
  const W = WAVE[cfg.kind] || WAVE.salt, foamC = C('#e8f0f2'), foamC2 = C('#c8d4d0'), shC = C(W.shallow);
  const fpos = [], fcol = [], fidx = [], spos = [], scol = [], sidx = [];
  const hwF = cfg.kind === 'ice' ? 0.35 : 0.55, hwS = cfg.kind === 'salt' ? 2.4 : 1.5;
  for (const [a, b] of segs) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1, px = -dz / len, pz = dx / len;
    const y = WY + 0.045;
    const pushRibbon = (pos, col, idx, hw, inward, yOff, c0, c1, inwardSign) => {
      const base = pos.length / 3;
      const ax = a[0] + px * hw * inwardSign, az = a[1] + pz * hw * inwardSign, bx = b[0] + px * hw * inwardSign, bz = b[1] + pz * hw * inwardSign;
      const cx = a[0] - px * inward, cz = a[1] - pz * inward, dx2 = b[0] - px * inward, dz2 = b[1] - pz * inward;
      pos.push(ax, y + yOff, az, bx, y + yOff, bz, cx, y + yOff, cz, dx2, y + yOff, dz2);
      col.push(c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, c1.r, c1.g, c1.b, c1.r, c1.g, c1.b);
      idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    };
    // land-side foam, a thin ribbon; shallow tint sits slightly water-side and wider
    const land = (origH(a[0] + px, a[1] + pz) >= origH(a[0] - px, a[1] - pz)) ? 1 : -1;
    pushRibbon(fpos, fcol, fidx, hwF, hwF * 0.7, 0.01, foamC, foamC2, land);
    pushRibbon(spos, scol, sidx, hwS, hwS * 0.15, -0.02, shC, shC, -land);
  }
  const mesh = (pos, col, idx, name, opacity, renderOrder) => {
    if (!idx.length) return null;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false, fog: true, side: THREE.DoubleSide }));
    m.name = name; m.userData.noMerge = true; m.castShadow = false; m.receiveShadow = false; m.renderOrder = renderOrder; return m;
  };
  return { foam: mesh(fpos, fcol, fidx, 'shore-foam', cfg.kind === 'ice' ? 0.35 : 0.62, 3), shallow: mesh(spos, scol, sidx, 'shore-shallow', cfg.kind === 'salt' ? 0.42 : 0.32, 2), segs };
}

function reedGeo(rnd) {
  const g = []; const n = 4 + (rnd() * 4 | 0);
  for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = 0.06 + rnd() * 0.32, h = 0.55 + rnd() * 0.85;
    g.push((() => { const q = new THREE.ConeGeometry(0.03 + rnd() * 0.025, h, 3); q.translate(Math.cos(a) * r, h / 2, Math.sin(a) * r); const c = C(rnd() < 0.5 ? '#3a5a2c' : '#4a6a34');
      const col = new Float32Array(q.attributes.position.count * 3); for (let k = 0; k < q.attributes.position.count; k++) col.set([c.r, c.g, c.b], k * 3); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); return q; })()); }
  return mergeGeometries(g);
}
function grassTuftGeo(rnd) {
  const g = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + rnd() * 0.4, q = new THREE.PlaneGeometry(0.08, 0.34 + rnd() * 0.16);
    q.rotateY(a); q.translate(Math.cos(a) * 0.08, 0.18, Math.sin(a) * 0.08);
    const c = C(rnd() < 0.5 ? '#c8be88' : '#8a9a58'); const col = new Float32Array(q.attributes.position.count * 3);
    for (let k = 0; k < q.attributes.position.count; k++) col.set([c.r, c.g, c.b], k * 3); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.push(q); }
  return mergeGeometries(g);
}
function pierGeo() {
  const box = (w, h, d, hex, x, y, z) => { const q = new THREE.BoxGeometry(w, h, d); q.translate(x, y, z); const c = C(hex), col = new Float32Array(q.attributes.position.count * 3);
    for (let k = 0; k < q.attributes.position.count; k++) col.set([c.r, c.g, c.b], k * 3); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); return q; };
  const g = [box(3.4, 0.12, 1.15, '#6a5440', 1.5, 0.22, 0)];
  for (const x of [0.25, 1.5, 2.8]) for (const z of [-0.42, 0.42]) g.push(box(0.14, 0.7, 0.14, '#5a4632', x, -0.12, z));
  for (let i = 0; i < 5; i++) g.push(box(0.55, 0.05, 1.05, i % 2 ? '#7a6448' : '#6e5a40', 0.3 + i * 0.65, 0.29, 0));
  return mergeGeometries(g);
}

function placeLife(scene, segs, B, origH, cfg, rings, lvl) {
  if (!segs.length) return 0;
  const rnd = rng((cfg.kind === 'salt' ? 1492 : 1775) + segs.length), WY = B.WATER_Y, bake = [];
  const st = B.STATIONS || {}, cols = (lvl.colliders && (lvl.colliders.out || lvl.colliders)) || [];
  const ringPts = (rings || []).map(r => r.pos || r.position || r).filter(r => r && typeof r.x === 'number');
  const free = (x, z) => {
    const h = origH(x, z); if (h < WY - 0.05 || h > WY + 1.3) return false;
    if (B.pathDist && B.pathDist(x, z) < 1.8) return false;
    if (B.onStone && B.onStone(x, z, 1.2)) return false;
    for (const k in st) { const s = st[k]; if (Math.hypot(x - s.x, z - s.z) < (s.r || 6) + 2) return false; }
    for (const r of ringPts) if (Math.hypot(x - r.x, z - r.z) < 3) return false;
    for (const o of cols) { if (o.type === 'c' ? Math.hypot(x - o.x, z - o.z) < o.r + 0.8 : Math.abs(x - o.x) < (o.hx || 0) + 0.8 && Math.abs(z - o.z) < (o.hz || 0) + 0.8) return false; }
    return true;
  };
  const proto = cfg.kind === 'salt' ? grassTuftGeo(rnd) : reedGeo(rnd);
  const obj = new THREE.Object3D(); let n = 0;
  const stride = Math.max(1, Math.floor(segs.length / 64));
  for (let i = 0; i < segs.length; i += stride) {
    const [a, b] = segs[i], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1, px = -dz / len, pz = dx / len;
    const land = origH(x + px, z + pz) >= origH(x - px, z - pz) ? 1 : -1;
    const lx = x + px * land * (0.7 + rnd() * 0.8), lz = z + pz * land * (0.7 + rnd() * 0.8);
    if (!free(lx, lz) || rnd() < 0.25) continue;
    obj.position.set(lx, origH(lx, lz), lz); obj.rotation.set(0, rnd() * 6.28, 0); obj.scale.setScalar(0.85 + rnd() * 0.5); obj.updateMatrix();
    const g = proto.clone(); g.applyMatrix4(obj.matrix); bake.push(g); n++; if (n >= 64) break;
  }
  if (!bake.length) return 0;
  const m = new THREE.Mesh(mergeGeometries(bake), new THREE.MeshLambertMaterial({ vertexColors: true, fog: true, side: THREE.DoubleSide }));
  m.name = 'gfx-shore-life'; m.userData.noMerge = true; m.castShadow = false; m.receiveShadow = true; scene.add(m); return n;
}

function placeDocks(scene, boats, B, origH, cfg, lvl, rings = []) {
  if (!cfg.docks || !boats.length) return 0;
  const WY = B.WATER_Y, cols = (lvl.colliders && (lvl.colliders.out || lvl.colliders)) || [], proto = pierGeo(), bake = [], used = [];
  const ringPts = (rings || []).map(r => r.pos || r.position || r).filter(r => r && typeof r.x === 'number');
  const blocked = (x, z, pad) => {
    if (ringPts.some(r => Math.hypot(x - r.x, z - r.z) < 6)) return true;
    for (const o of cols) { if (o.type === 'c' ? Math.hypot(x - o.x, z - o.z) < o.r + pad : Math.abs(x - o.x) < (o.hx || 0) + pad && Math.abs(z - o.z) < (o.hz || 0) + pad) return true; }
    return false;
  };
  for (const b of boats) {
    if (used.length >= 2) break;
    const bx = b.rest.x, bz = b.rest.z; let best = null, bestD = 14;
    for (let a = 0; a < 16; a++) {
      const ang = a / 16 * Math.PI * 2; for (let r = 3; r <= 12; r += 1.2) {
        const x = bx + Math.sin(ang) * r, z = bz + Math.cos(ang) * r;
        if (origH(x, z) < WY + 0.12 || origH(x, z) > WY + 1.1) continue;
        if (B.pathDist && B.pathDist(x, z) < 1.4) continue;
        if (blocked(x, z, 2.4) || (B.onStone && B.onStone(x, z, 2))) continue;
        let shore = false; for (let k = 1; k <= 4; k++) { const ix = x + (bx - x) / r * k, iz = z + (bz - z) / r * k; if (origH(ix, iz) < WY + 0.08) { shore = true; break; } }
        if (!shore) continue; const d = Math.hypot(x - bx, z - bz); if (d < bestD) { bestD = d; best = { x, z }; }
      }
    }
    if (!best) continue;
    if (used.some(u => Math.hypot(u.x - best.x, u.z - best.z) < 10)) continue;
    const yaw = Math.atan2(bx - best.x, bz - best.z);
    const obj = new THREE.Object3D(); obj.position.set(best.x, origH(best.x, best.z), best.z); obj.rotation.y = yaw; obj.updateMatrix();
    const g = proto.clone(); g.applyMatrix4(obj.matrix); bake.push(g); used.push(best);
    if (lvl.colliders && lvl.colliders.out) lvl.colliders.out.push({ type: 'c', x: best.x + Math.sin(yaw) * 1.5, z: best.z + Math.cos(yaw) * 1.5, r: 1.7, tag: 'pier' });
  }
  if (!bake.length) return 0;
  const m = new THREE.Mesh(mergeGeometries(bake), new THREE.MeshLambertMaterial({ vertexColors: true, fog: true }));
  m.name = 'gfx-piers'; m.userData.noMerge = true; m.castShadow = true; m.receiveShadow = true; scene.add(m); return used.length;
}

function collectWaters(lvl, scene) {
  const set = new Set();
  if (lvl.water) set.add(lvl.water);
  for (const n of ['water', 'sea', 'meltwater', 'concord-water']) { const o = scene.getObjectByName(n); if (o) set.add(o); }
  if (scene.userData && scene.userData.concordWater) set.add(scene.userData.concordWater);
  return [...set].filter(w => w && w.isMesh && w.geometry);
}

function collectBoats(scene, B, origH) {
  const WY = typeof B.WATER_Y === 'number' ? B.WATER_Y : -0.4, out = [], wp = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    if (o.userData.merged || (o.name && /terrain|sky|water|sea|floor|skirt|foam|shallow|shore|cloud|band|motes|gfx-|ring:|label|sprite/i.test(o.name))) return;
    o.getWorldPosition(wp);
    if (wp.y > WY + 2.0 || wp.y < WY - 2.0) return;
    if (B.onStone && B.onStone(wp.x, wp.z, 2)) return;
    if (origH(wp.x, wp.z) > WY - 0.1) return;
    if (!o.userData.watercraft && !(o.geometry.boundingSphere && o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.z) >= 0.7)) return;
    if (!o.geometry || !o.geometry.boundingSphere) { try { o.geometry.computeBoundingSphere(); } catch (e) { return; } }
    const r = o.geometry.boundingSphere ? o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.z) : 1;
    out.push({ mesh: o, rest: { x: wp.x, z: wp.z }, restY: o.position.y, restRX: o.rotation.x, restRZ: o.rotation.z, restRY: o.rotation.y, rollable: r >= 1.1 });
  });
  return out;
}

export function enhanceTerrain({ lvl, B, sid, rings = [], getCam, getFocus }) {
  const cfg = ERA[sid]; if (!cfg || !lvl || !lvl.scene || !B || !B.groundH) return { update() {}, freeze() {}, parts: {} };
  const scene = lvl.scene, out = { sid, parts: {} }, kind = cfg.kind, W = WAVE[kind];
  const tiles = []; scene.traverse(o => { if (o.name === 'terrain-tile' && o.geometry) tiles.push(o); });
  const bump = makeBump(B, sid, rings, lvl, cfg.bump);
  const origH = B.groundH.bind(B);
  out.origH = origH; out.bump = bump; out.groundH = (x, z) => origH(x, z) + bump(x, z);
  out.wrapB = () => wrapModule(B, origH, bump);
  out.waveHeight = (x, z, t) => waveHeight(x, z, t == null ? out.time() : t, kind);
  out.kind = kind;
  for (const t of tiles) tintTerrain(t, B, cfg, origH, bump);
  out.parts.tiles = tiles.length;
  const fog = scene.fog && scene.fog.color; const skirt = buildSkirt(tiles, B, origH, bump, fog); if (skirt) { scene.add(skirt); out.parts.skirts = true; }
  const bounds = B.BOUNDS || { x0: -70, x1: 70, z0: -70, z1: 70 };
  const shore = buildShore(B, origH, cfg, bounds);
  if (shore.foam) { scene.add(shore.foam); out.parts.foam = true; }
  if (shore.shallow) { scene.add(shore.shallow); out.parts.shallow = true; }
  out.parts.life = placeLife(scene, shore.segs || [], B, origH, cfg, rings, lvl);
  const waters = collectWaters(lvl, scene), mats = [];
  for (const w of waters) {
    const old = w.material, disp = segsOf(w.geometry) >= 8 ? 1 : 0;
    const mat = waterMaterial(kind, lvl); mat.uniforms.uDisplace.value = disp;
    w.material = mat; w.renderOrder = Math.max(2, w.renderOrder || 0); w.userData.noMerge = true;
    if (old) { if (old.map && old.map.dispose) old.map.dispose(); if (old.dispose) old.dispose(); }
    if (w.userData.baseY && w.geometry && w.geometry.attributes.position) {
      const p = w.geometry.attributes.position, base = w.userData.baseY;
      for (let i = 0; i < p.count && i < base.length; i++) p.setY(i, base[i]); p.needsUpdate = true;
    }
    w.userData.restY = w.position.y; mats.push(mat);
  }
  if (scene.userData) scene.userData.concordWater = null;   // stop the level's own JS vertex-wave so the shared shader owns the motion
  out.parts.shader = mats.length; out.parts.fog = mats.every(m => m.fog !== false); out.waters = waters; out.mats = mats;
  const boats = collectBoats(scene, B, origH);
  if (boats.length) {
    const fleet = new THREE.Group(); fleet.name = 'fleet'; fleet.userData.noMerge = true; scene.add(fleet);
    for (const b of boats) { if (b.mesh.parent) fleet.attach(b.mesh); if (!b.mesh.name) b.mesh.name = 'watercraft'; }
  }
  out.boats = boats; out.parts.boats = boats.length;
  out.parts.docks = placeDocks(scene, boats, B, origH, cfg, lvl, rings);
  let t = 0, frozen = null;
  out.time = () => (frozen != null ? frozen : t);
  out.freeze = v => { frozen = (v === false || v == null) ? null : (typeof v === 'number' ? v : 10); const T = out.time(); for (const m of mats) m.uniforms.uTime.value = T; };
  const camV = new THREE.Vector3();
  out.update = (dt) => {
    if (frozen == null) t += dt || 0; const T = out.time();
    const cam = getCam && getCam(); if (cam) camV.copy(cam.position); else if (getFocus) { const f = getFocus(); if (f) camV.set(f.x, f.y || 0, f.z); }
    for (const m of mats) { m.uniforms.uTime.value = T; m.uniforms.uCam.value.copy(camV); }
    for (const w of waters) { if (w.userData.restY != null) w.position.y = w.userData.restY; }
    for (const b of boats) {
      const y = b.restY + waveHeight(b.rest.x, b.rest.z, T, kind);
      b.mesh.position.y = y;
      if (!b.rollable) continue;
      const sl = waveSlope(b.rest.x, b.rest.z, T, kind), yaw = b.restRY;
      b.mesh.rotation.x = b.restRX + Math.atan(sl.dx * Math.sin(yaw) + sl.dz * Math.cos(yaw));
      b.mesh.rotation.z = b.restRZ + Math.atan(-sl.dx * Math.cos(yaw) + sl.dz * Math.sin(yaw));
    }
  };
  return out;
}
