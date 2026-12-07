// world/people-kit.js — v3.10 loader for the vendored CC0 Quaternius people kit.
// Meshes are bind-pose only (no animations). Period clothing is applied with the
// existing per-instance palette shader in world/npcs.js. Falls back to null if
// the kit file cannot be fetched (the procedural templates still work).
import * as THREE from 'three';

export const KIT_URL = new URL('../assets/people/kit.json', import.meta.url);
const SLOT_V = [0.02, 0.12, 0.18, 0.28, 0.50, 0.68, 0.86, 0.96]; // skin, eye, iris, hair, cloth, trim, dark, white

let _kit = null, _failed = false;
export async function loadPeopleKit() {
  if (_kit || _failed) return _kit;
  try {
    const r = await fetch(KIT_URL.href);
    if (!r.ok) throw new Error('kit ' + r.status);
    _kit = await r.json();
  } catch (e) { console.warn('[people-kit] ' + e); _failed = true; _kit = null; }
  return _kit;
}

export function kitKey(p) {
  const pal = p.pal || '', role = p.role || 'man';
  const native = /^(l1-|l2-)|taino|wamp|ohio/.test(pal);
  if (role === 'child') return 'child';
  if (role === 'woman') return native ? 'womanBare' : 'woman';
  if (role === 'hunter') return 'manBare';
  if (role === 'soldier') return 'soldier';
  if (role === 'militia') return 'man';
  if (/sailor/.test(pal)) return 'sailor';
  if (native) return 'manBare';
  return 'man';
}

export function geometryFromTemplate(kit, name) {
  const t = kit && kit.templates && kit.templates[name]; if (!t) return null;
  const n = t.slot.length, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = t.pos[i * 3] / 1000; pos[i * 3 + 1] = t.pos[i * 3 + 1] / 1000; pos[i * 3 + 2] = t.pos[i * 3 + 2] / 1000;
    nrm[i * 3] = t.norm[i * 3] / 127; nrm[i * 3 + 1] = t.norm[i * 3 + 1] / 127; nrm[i * 3 + 2] = t.norm[i * 3 + 2] / 127;
    const s = SLOT_V[t.slot[i] ] || 0.50;
    col[i * 3] = s; col[i * 3 + 1] = 0; col[i * 3 + 2] = 0;
  }
  // v3.12: drop the kit's own legs where they are wrong for the period (the Pirate mesh has a peg leg; the women and girls wear
  // modern trousers) and build period legs or skirts instead (see LEGS below). Decided on the source heights, before reshaping.
  const spec = LEGS[name], H0 = t.height, src = SRCS[SRC_OF[name] || 'pirate'];
  let index = t.index;
  if (spec) { const cut = (spec.cut || src.crotch) * H0, ax = 0.085 * H0, out = [];
    for (let i = 0; i < index.length; i += 3) { const a = index[i], b = index[i + 1], c = index[i + 2];
      const my = Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1]), cx = Math.abs(pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3;
      const cl = t.slot[a] >= 4 && t.slot[b] >= 4 && t.slot[c] >= 4;   // cloth / trim / dark / white: trousers, never the hands
      if (my < cut && (cx < ax || (spec.skirt != null && cl))) continue; out.push(a, b, c); }
    index = out; }
  const H1 = reproportion(pos, t.slot, t.height, name);
  let P = pos, N = nrm, C = col;
  if (spec) { const ex = buildLegs(spec, H1, name === 'child' ? PROP.child : PROP.adult); const base = n;
    P = new Float32Array(pos.length + ex.pos.length); P.set(pos); P.set(ex.pos, pos.length);
    N = new Float32Array(nrm.length + ex.nrm.length); N.set(nrm); N.set(ex.nrm, nrm.length);
    C = new Float32Array(col.length + ex.col.length); C.set(col); C.set(ex.col, col.length);
    index = index.concat(ex.index.map(k => k + base)); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.setIndex(index);
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  geo.userData.height = H1;
  return geo;
}

// v3.12: the Quaternius kit is chibi (about 3.5 heads tall: a huge head, stubby legs, hands at the hips). Re-proportion each
// template once at load to a realistic adult of about 7.3 heads (children about 6): the head and hair shrink to ~47%, the legs
// lengthen so the crotch sits near half height, and the arms and coat skirts reach mid-thigh. Same vertices and triangles, so
// the 36-person cap, the 4-draw-call budget and the triangle baseline are unchanged. Returns the new height.
export const PROP = {
  adult: { grow: 1.04, crotch: 0.48, shoulder: 0.835, chin: 0.862, headXZ: 0.5, reach: 0.37 },
  child: { grow: 1.08, crotch: 0.45, shoulder: 0.8, chin: 0.83, headXZ: 0.62, reach: 0.36 }
};
// measured on each kit mesh in tests/people-audit.html (fractions of the template height): where the legs part, the top of
// the shoulders, and the chin. The Pirate meshes (man, soldier, sailor) have the biggest heads.
const SRCS = { pirate: { crotch: 0.22, neck: 0.53, chin: 0.552 }, worker: { crotch: 0.25, neck: 0.64, chin: 0.665 },
  woman: { crotch: 0.35, neck: 0.605, chin: 0.64 }, child: { crotch: 0.27, neck: 0.61, chin: 0.636 } };
const SRC_OF = { man: 'pirate', soldier: 'pirate', sailor: 'pirate', manBare: 'worker', woman: 'woman', womanBare: 'woman', child: 'child' };
function pw(y, k) { for (let i = 1; i < k.length; i++) if (y <= k[i][0] || i === k.length - 1) { const a = k[i - 1], b = k[i], t = (y - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * t; } return y; }
export function reproportion(pos, slot, H, name) {
  const P = name === 'child' ? PROP.child : PROP.adult, Ht = H * P.grow, n = pos.length / 3, SRC = SRCS[SRC_OF[name] || 'pirate'];
  const core = [[0, 0], [SRC.crotch * H, P.crotch * Ht], [SRC.neck * H, P.shoulder * Ht], [SRC.chin * H, P.chin * Ht], [H, Ht]];
  // the arms and coat skirts hang lower than the torso core: their hip-level vertices go to mid-thigh
  const outer = [[0, 0], [SRC.crotch * H * 0.62, P.reach * Ht * 0.62], [SRC.crotch * H, P.reach * Ht + 0.06 * Ht], [SRC.neck * H, P.shoulder * Ht], [SRC.chin * H, P.chin * Ht], [H, Ht]];
  // the head's centre line (front/back) from the face-height vertices, so it shrinks about its own axis
  let zc = 0, zn = 0; for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1]; if (y > (SRC.chin + 0.08) * H) { zc += pos[i * 3 + 2]; zn++; } } zc = zn ? zc / zn : 0;
  const armX = 0.085 * H, wrist = 0.27 * H;
  // the kit's chibi hands are about twice life size: find each hand's centre so it can shrink about it
  let hx = 0, hz = 0, hn = 0; for (let i = 0; i < n; i++) { const ax = Math.abs(pos[i * 3]); if (ax > armX + 0.02 * H && pos[i * 3 + 1] < wrist && pos[i * 3 + 1] > 0.08 * H) { hx += ax; hz += pos[i * 3 + 2]; hn++; } }
  hx = hn ? hx / hn : 0.2 * H; hz = hn ? hz / hn : 0;
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], hair = slot[i] === 3;
    const headK = hair ? 1 : Math.max(0, Math.min(1, (y - (SRC.neck + 0.012) * H) / ((SRC.chin - SRC.neck) * H)));
    let ny;
    if (hair && y < SRC.chin * H) ny = P.chin * Ht - (SRC.chin * H - y) * 0.47;   // a ponytail or queue stays attached to the small head
    else { const ax = Math.abs(x), ok = Math.max(0, Math.min(1, (ax - armX) / (0.03 * H))) * (y < SRC.neck * H && y > SRC.crotch * H * 0.62 ? 1 : 0); ny = pw(y, core) * (1 - ok) + pw(y, outer) * ok; }
    const s = 1 + (P.headXZ - 1) * headK;
    let ox = x * s, oz = zc + (z - zc) * s;
    if (Math.abs(x) > armX && y < wrist && y > 0.06 * H && !hair) { const wT = pw(wrist, outer), sg = Math.sign(x), k = 0.62;
      ox = sg * (hx + (Math.abs(x) - hx) * k); oz = hz + (z - hz) * k; ny = wT - (wT - ny) * 0.55; }
    pos[i * 3] = ox; pos[i * 3 + 1] = ny; pos[i * 3 + 2] = oz;
  }
  return Ht;
}

// Period legs. Slots: 0 skin, 2 shoe-dark, 4 cloth, 5 trim, 6 dark, 7 white. `rigid` skirts do not split in the walk shader.
//   town man: dark knee breeches, white stockings, dark shoes. Redcoat: white breeches, black gaiters to the knee (1770s British
//   infantry). Sailor: canvas trousers ("slops"). Colonial women and girls: an ankle-length petticoat; Native women: a wrap skirt
//   below the knee over bare legs and moccasins.
const LEGS = {
  man: { thigh: 6, shin: 7, shoe: 2 }, soldier: { thigh: 7, shin: 6, shoe: 2, gaiter: true }, sailor: { thigh: 7, shin: 7, shoe: 2, wide: true },
  woman: { skirt: 4, hem: 0.035, shoe: 2, cut: 0.42 }, womanBare: { skirt: 4, hem: 0.2, legs: 0, shoe: 6, cut: 0.42 },
  child: { skirt: 4, hem: 0.06, shoe: 2, cut: 0.4 }
};
function buildLegs(L, Ht, P) {
  const parts = [];
  const add = (g, slot, rigid = 0) => { g = g.index ? g.toNonIndexed() : g; parts.push({ g, v: SLOT_V[slot], rigid }); };
  const lathe = (pts, seg = 10) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
  const crotch = P.crotch * Ht, knee = 0.285 * Ht, ankle = 0.045 * Ht;
  for (const sx of [-1, 1]) {
    const x = sx * 0.082 * (Ht / 1.72);
    const shoe = new THREE.SphereGeometry(0.05, 8, 6); shoe.scale(0.85, 0.5, 1.9); shoe.translate(x, 0.03, 0.035); add(shoe, L.shoe);
    if (L.skirt != null) { if (L.legs != null) { const g = lathe([[0.001, ankle], [0.034, ankle], [0.044, knee * 0.55], [0.05, knee], [0.052, L.hem * Ht + 0.06], [0.001, L.hem * Ht + 0.08]]); g.translate(x, 0, 0); add(g, L.legs); }
      else { const g = lathe([[0.001, 0.02], [0.034, 0.04], [0.036, 0.12], [0.001, 0.14]], 8); g.translate(x, 0, 0); add(g, 2); } continue; }
    const w = L.wide ? 1.18 : 1;
    const thigh = lathe([[0.001, crotch + 0.05], [0.07 * w, crotch + 0.04], [0.074 * w, crotch - 0.06], [0.062 * w, knee + 0.08], [0.055 * w, L.wide ? ankle + 0.05 : knee - 0.01], [0.001, L.wide ? ankle + 0.04 : knee - 0.02]], 10);
    thigh.translate(x, 0, 0); add(thigh, L.thigh);
    if (!L.wide) { const r = L.gaiter ? 1.12 : 1; const shin = lathe([[0.001, knee + 0.02], [0.05 * r, knee + 0.01], [0.054 * r, knee - 0.1], [0.044 * r, knee - 0.26], [0.035 * r, ankle + 0.02], [0.036 * r, ankle], [0.001, ankle - 0.01]], 10); shin.translate(x, 0, 0); add(shin, L.shin);
      if (L.gaiter) for (let k = 0; k < 5; k++) { const b = new THREE.SphereGeometry(0.007, 4, 3); b.translate(x + sx * 0.05, knee - 0.04 - k * 0.07, -0.01); add(b, 5); } }
  }
  if (L.skirt != null) {   // petticoat from the jacket hem to the ankle (or below the knee), a slightly fuller back, gentle folds
    const top = 0.58 * Ht, hem = L.hem * Ht, pts = [[0.001, top + 0.02], [0.13, top + 0.01], [0.16, top - 0.07], [0.19, top - 0.25], [0.215, (top + hem) * 0.4], [0.235, hem + 0.03], [0.232, hem], [0.001, hem]];
    const g = lathe(pts, 22); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 0.02) continue; const a = Math.atan2(x, z), k = Math.max(0, (top - y) / (top - hem));
      const d = (1 - 0.04 * k * (0.5 + 0.5 * Math.cos(a * 9))) * (z < 0 ? 1.06 : 1); p.setXYZ(i, x * d * 0.95, y, z * d * 0.9); }
    g.computeVertexNormals(); add(g, L.skirt, 1);
    const band = new THREE.TorusGeometry(0.135, 0.012, 4, 18); band.rotateX(Math.PI / 2); band.scale(0.95, 1, 0.9); band.translate(0, top - 0.005, 0); add(band, 5, 1);
  }
  let n = 0; for (const q of parts) n += q.g.attributes.position.count;
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 3), index = [];
  let o = 0; for (const q of parts) { const gp = q.g.attributes.position, gn = q.g.attributes.normal; for (let i = 0; i < gp.count; i++, o++) { pos.set([gp.getX(i), gp.getY(i), gp.getZ(i)], o * 3); nrm.set([gn.getX(i), gn.getY(i), gn.getZ(i)], o * 3); col.set([q.v, q.rigid, 0], o * 3); index.push(o); } }
  return { pos, nrm, col, index };
}
