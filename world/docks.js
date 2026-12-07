// world/docks.js — v3.12 Boston docks (ABRT-20): 1760s–70s merchant ships and a Royal Navy warship, ships' boats, and wharf
// cargo (hogsheads, crates, bales, rope, bollards, a handcart). Original geometry, one vertex-coloured merged mesh per object.
// Accuracy (accuracy-log.md, v3.12): the tea ships were the Dartmouth and Eleanor (ships, three masts) and the Beaver (a brig,
// two masts); British merchant ships of the 1770s flew the Red Ensign (the 1707 Union in the canton); hulls were tarred black
// or dark brown with painted strakes; the Royal Navy ship has a yellow-ochre band with black gunports (the common 1770s scheme).
// No steam, no iron hulls, no Stars and Stripes (1777). Ships face +z (bow), y = 0 is the waterline.
import * as THREE from 'three';
import { P, M, CYL, BOX } from './voyage.js';

const SAIL = '#e6dcc4', SPAR = '#6b4f36', TAR = '#2a221c', ROPE = '#4a3a2a';
function loftHull(L, B, D, sheerK, colorAt, stations = 18) {
  const half = t => { const b = B / 2; if (t < 0.12) return b * (0.8 + 0.2 * t / 0.12); if (t > 0.58) return b * Math.sqrt(Math.max(0.004, 1 - Math.pow((t - 0.58) / 0.42, 2))); return b; };
  const sheer = t => sheerK.deck + sheerK.rise * Math.pow(2 * t - 1, 2) + (t < sheerK.qd ? sheerK.qdH : 0);
  const prof = [[0.92, 1], [1.0, 0.62], [0.97, 0.15], [0.86, -0.3], [0.6, -0.72], [0.22, -0.95], [0.0, -1.0]];   // x factor, y factor (y<0 below the waterline: * D)
  const ring = t => { const hb = half(t), sh = sheer(t), z = -L / 2 + t * L, pts = [];
    for (const [fx, fy] of prof) pts.push([fx * hb, fy > 0 ? fy * sh : fy * D, z]);
    const full = pts.slice(); for (let i = prof.length - 2; i >= 0; i--) full.push([-pts[i][0], pts[i][1], z]); return full; };
  const pos = [], col = [];
  const push = (a, c) => { pos.push(...a); const cc = new THREE.Color(c); col.push(cc.r, cc.g, cc.b); };
  const tri = (a, b, c) => { const y = (a[1] + b[1] + c[1]) / 3, cl = colorAt(y); push(a, cl); push(b, cl); push(c, cl); push(a, cl); push(c, cl); push(b, cl); };   // both windings
  let prev = ring(0);
  // the transom (flat stern) and the hull skin
  for (let i = 1; i < prev.length / 2; i++) { const a = prev[i - 1], b = prev[i], c = prev[prev.length - i], d = prev[prev.length - 1 - i]; tri(a, b, d); tri(a, d, c); }
  for (let s = 1; s <= stations; s++) { const cur = ring(s / stations); for (let i = 1; i < cur.length; i++) { const a = prev[i - 1], b = prev[i], c = cur[i - 1], d = cur[i]; tri(a, b, d); tri(a, d, c); } prev = cur; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals();
  return { g, half, sheer };
}
const seg = (a, b, r, color, s = 4) => { const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = dir.length(); dir.normalize();
  const g = new THREE.CylinderGeometry(r, r, len, s); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return P(g, color); };
function redEnsign(w, h) {   // red field, the 1707 Union in the canton (St George's cross on St Andrew's saltire, blue ground)
  const cw = w * 0.5, ch = h * 0.5, out = [P(BOX(0.02, h, w), '#b3261e', 0, 0, 0)];
  const cx = w / 2 - cw / 2, cy = h / 2 - ch / 2;
  out.push(P(BOX(0.03, ch, cw), '#1f3a7a', 0, cy, cx));
  for (const s of [-1, 1]) out.push(P(BOX(0.035, ch * 0.18, Math.hypot(cw, ch)), '#f4f0e6', 0, cy, cx, Math.atan2(ch, cw) * s, 0, 0));
  out.push(P(BOX(0.04, ch * 0.28, cw), '#f4f0e6', 0, cy, cx), P(BOX(0.04, ch, cw * 0.18), '#f4f0e6', 0, cy, cx));
  out.push(P(BOX(0.045, ch * 0.16, cw), '#c8202a', 0, cy, cx), P(BOX(0.045, ch, cw * 0.1), '#c8202a', 0, cy, cx));
  return out;
}
// kind: 'ship' (three masts, square-rigged), 'brig' (two masts), 'warship' (three masts, a gun deck, a longer hull)
export function ship1770Geo(kind = 'ship', { hull = '#2a221c', strake = '#b8903a', upper = '#4a3424' } = {}) {
  const war = kind === 'warship', brig = kind === 'brig';
  const L = war ? 30 : brig ? 17 : 22, B = war ? 8.4 : brig ? 5.2 : 6.2, D = war ? 3.2 : 2.3;
  const sk = { deck: war ? 2.6 : 1.8, rise: 0.45, qd: 0.16, qdH: war ? 0.9 : 0.6 };
  const colorAt = y => y < -0.05 ? TAR : war ? (y > sk.deck * 0.52 && y < sk.deck * 0.78 ? strake : hull) : (y > sk.deck * 0.6 && y < sk.deck * 0.72 ? strake : y > sk.deck * 0.72 ? upper : hull);
  const { g, half, sheer } = loftHull(L, B, D, sk, colorAt);
  const parts = [g];
  // deck planking (a slightly inset plane following the sheer, in strips)
  for (let s = 0; s < 12; s++) { const t0 = 0.04 + s * 0.078, t1 = t0 + 0.078, tm = (t0 + t1) / 2, w = half(tm) * 1.7, y = sheer(tm) - 0.18; parts.push(P(BOX(w, 0.06, (t1 - t0) * L), '#9a7a52', 0, y, -L / 2 + tm * L)); }
  parts.push(P(BOX(half(0.05) * 1.75, 0.3, 0.12), '#3a2a1e', 0, sheer(0.02) - 0.1, -L / 2 + 0.06));   // taffrail
  for (let i = 0; i < 4; i++) parts.push(P(BOX(0.05, 0.42, 0.5), '#e8d79a', 0, sheer(0) - 0.55, -L / 2 - 0.02, 0, 0, 0, 1, 1, 1).translate((i - 1.5) * 0.85, 0, 0));   // stern windows
  parts.push(P(BOX(0.25, D * 1.4, 1.0), TAR, 0, -D * 0.25, -L / 2 - 0.3));   // rudder
  if (war) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const t = 0.14 + i * 0.062; parts.push(P(BOX(0.06, 0.5, 0.62), '#141210', s * half(t) * 0.995, sk.deck * 0.65, -L / 2 + t * L)); }   // gunports
  // bowsprit and jib-boom
  const bz = L / 2 - 0.3, by = sheer(1) - 0.2; parts.push(seg([0, by, bz], [0, by + 3.2, bz + 8.5], 0.18, SPAR, 6), seg([0, by + 2.7, bz + 7], [0, by + 4.2, bz + 12], 0.09, SPAR, 5));
  // masts: [t along the hull, height above deck]
  const masts = brig ? [[0.7, 15], [0.4, 16.5]] : war ? [[0.76, 22], [0.5, 25], [0.22, 18]] : [[0.76, 16], [0.5, 18], [0.22, 13]];
  const tops = [];
  masts.forEach(([t, H], mi) => {
    const z = -L / 2 + t * L, y0 = sheer(t) - 0.2, lower = H * 0.55;
    parts.push(P(CYL(0.26, 0.32, lower, 8), SPAR, 0, y0 + lower / 2, z), P(CYL(0.16, 0.2, H * 0.32, 6), SPAR, 0, y0 + lower + H * 0.16, z), P(CYL(0.08, 0.11, H * 0.16, 5), SPAR, 0, y0 + lower + H * 0.4, z));
    parts.push(P(BOX(1.6, 0.14, 1.3), SPAR, 0, y0 + lower, z));   // the top (platform)
    const mizzen = !brig && mi === 2, gaff = (brig && mi === 1) || mizzen;
    const yards = mizzen ? [[0.62, 0.9]] : [[0.42, 1.0], [0.68, 0.78], [0.86, 0.54]];
    for (const [f, w] of yards) { const yy = y0 + H * f, half = B * 0.95 * w; parts.push(P(CYL(0.1, 0.1, half * 2, 5), SPAR, 0, yy, z, 0, 0, Math.PI / 2), P(CYL(0.2, 0.2, half * 1.8, 6), SAIL, 0, yy - 0.18, z + 0.05, 0, 0, Math.PI / 2)); }   // yards with sails furled on them
    if (gaff) { parts.push(seg([0, y0 + 1.4, z], [0, y0 + 1.1, z - L * 0.24], 0.1, SPAR, 5), seg([0, y0 + H * 0.5, z], [0, y0 + H * 0.58, z - L * 0.2], 0.08, SPAR, 5), seg([0, y0 + 1.25, z - 0.3], [0, y0 + 1.15, z - L * 0.22], 0.2, SAIL, 6)); }   // boom, gaff and furled spanker
    // shrouds (three a side) from the top to the ship's side, and ratlines are implied
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) parts.push(seg([s * 0.6, y0 + lower, z], [s * half(t) * 1.02, sheer(t) - 0.1, z - 0.9 + k * 0.9], 0.035, ROPE, 3));
    tops.push([0, y0 + H * 0.95, z]);
  });
  // stays: fore-topmast to the bowsprit, and between the masts
  parts.push(seg(tops[0], [0, by + 3.0, bz + 8.0], 0.035, ROPE, 3)); for (let i = 1; i < tops.length; i++) parts.push(seg(tops[i], [0, tops[i - 1][1] - 4, tops[i - 1][2]], 0.03, ROPE, 3));
  // the Red Ensign on the ensign staff at the stern; a long pennant at the main top for the warship
  parts.push(seg([0, sheer(0) - 0.1, -L / 2 - 0.1], [0, sheer(0) + 3.2, -L / 2 - 0.9], 0.05, SPAR, 4));
  for (const f of redEnsign(war ? 2.6 : 2.0, war ? 1.4 : 1.1)) parts.push(f.translate(0, sheer(0) + 2.3, -L / 2 - 0.9 - (war ? 1.35 : 1.05)));
  if (war) parts.push(P(BOX(0.02, 0.22, 4.5), '#c8202a', 0, tops[1][1] + 0.6, tops[1][2] - 2.3));
  if (!war) parts.push(P(BOX(0.6, 0.6, 1.0), '#6a4a2a', 0, sheer(0.62) - 0.05, -L / 2 + 0.62 * L), P(BOX(1.4, 0.1, 1.4), '#5a3e24', 0, sheer(0.4) - 0.1, -L / 2 + 0.4 * L));   // hatch and cargo hatch
  const out = M(parts); out.userData.ship = { kind, L, B }; return out;
}
// a ship's boat or a navy barge (oars shipped), length about 7 m; bow +z
export function longboatGeo(col = '#5a4030') {
  const { g, sheer } = loftHull(7, 2.0, 0.55, { deck: 0.55, rise: 0.2, qd: 0, qdH: 0 }, y => (y < -0.02 ? TAR : col), 10);
  const parts = [g]; for (let i = 0; i < 5; i++) parts.push(P(BOX(1.7, 0.06, 0.24), '#8a6a44', 0, 0.32, -2.4 + i * 1.2));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) parts.push(seg([s * 0.9, 0.6, -1.8 + i * 1.2], [s * 0.6, 0.62, -1.8 + i * 1.2 + 2.6], 0.035, '#b89a6a', 3));   // oars shipped along the gunwale
  return M(parts);
}
export const bollardGeo = () => M([P(CYL(0.13, 0.15, 0.55, 7), '#3a2e24', 0, 0.27, 0), P(CYL(0.17, 0.17, 0.07, 7), '#2a221c', 0, 0.56, 0)]);
export const hogsheadGeo = () => M([P(CYL(0.4, 0.4, 1.0, 10), '#7a5634', 0, 0.5, 0), P(CYL(0.46, 0.46, 0.4, 10), '#8a6038', 0, 0.5, 0), ...[0.12, 0.88].map(y => P(CYL(0.43, 0.43, 0.05, 10), '#3a2a1a', 0, y, 0))]);
export const baleGeo = () => M([P(BOX(0.95, 0.6, 0.62), '#b8a07a', 0, 0.3, 0), ...[-0.25, 0.25].map(x => P(BOX(0.04, 0.64, 0.66), '#6a5236', x, 0.3, 0))]);
export const ropeCoilGeo = () => M([0, 1, 2].map(i => P(new THREE.TorusGeometry(0.3 - i * 0.03, 0.05, 4, 12), '#a08a62', 0, 0.05 + i * 0.09, 0, Math.PI / 2)));
export const handcartGeo = () => M([P(BOX(1.1, 0.08, 0.7), '#7a5a3a', 0, 0.45, 0), P(BOX(1.1, 0.25, 0.04), '#6a4a2e', 0, 0.58, 0.33), P(BOX(1.1, 0.25, 0.04), '#6a4a2e', 0, 0.58, -0.33),
  ...[-1, 1].map(s => P(CYL(0.3, 0.3, 0.06, 10), '#4a3624', 0.1, 0.3, s * 0.4, Math.PI / 2)), ...[-1, 1].map(s => P(BOX(0.9, 0.05, 0.05), '#6a4a2e', -0.9, 0.48, s * 0.28))]);
