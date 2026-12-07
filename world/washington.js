// world/washington.js — v3.10.1 ONE shared George Washington builder (original stylized 3D, no external mesh).
// Matches the shared design sheet (gw-hero.jpg / gw-template-sheet.jpg, same look as Captain Adventure): warm smile,
// white powdered hair with side curls and a black-ribbon queue, black tricorn with gold trim and a red-and-gold cockade,
// navy coat with buff facings and gold buttons, buff waistcoat and breeches, ruffled cravat, tall black boots.
// Proportions: about 7 heads tall (1.84 m, Washington was ~6 ft 2 in), head height 0.27 m, i.e. in line with the v3.10 people
// (their head is ~1/6.6 of height) and well short of chibi. Built as ONE merged, vertex-coloured geometry:
//   buildWashington({ detail: 'world' | 'hero' }) -> THREE.BufferGeometry (userData.gw = { height, headH, tris })
//   createWashington({ detail }) -> THREE.Mesh (Lambert, vertex colours, casts and receives shadows)
// Facing +z, character's left is +x, feet at y = 0. Hat included in the geometry (top ~ 1.96 m).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

export const GW_HEIGHT = 1.84, GW_HEAD_H = 0.313, GW_TOP = 1.92;
const CBASE = {
  skin: '#f2c2aa', skinDk: '#d49a80', blush: '#e8a894', lip: '#a8483c', brow: '#5a3a28',
  eyeW: '#fbf8f2', iris: '#5a3420', pupil: '#120c0a',
  hair: '#faf9f5', hairLo: '#ece9e1', hairSh: '#d3cfc6',
  navy: '#1e2f48', navyDk: '#162238', buff: '#d4b07a', facing: '#d7b888', buffDk: '#c49a62', buffLn: '#e0c490',
  gold: '#d2a44a', goldDk: '#b8861c', cravat: '#fbf8ef', lace: '#efe9dc',
  black: '#1c1a1b', hat: '#232021', boot: '#33261f', bootCuff: '#6e4728', sole: '#120e0c',
  red: '#b92424', redDk: '#8e1a1a'
};
// Variants share the build, boots, tricorn and the same face language (warm smile, a slightly long nose) so he stays one character.
// 'shared' is the design sheet, historically right for July 1775 (blue-and-buff, powdered hair). 'virginia1754' is the same
// builder with a young flag: a 22-year-old at Great Meadows, unpowdered reddish-brown hair in a queue, and the 1754 Virginia
// Regiment red coat (Washington to Dinwiddie, March 1754; NPS Fort Necessity living-history guidelines). See accuracy-log.md.
export const GW_VARIANTS = {
  shared: {},
  virginia1754: { young: true, navy: '#a82b2a', navyDk: '#8c2020', buff: '#a82b2a', facing: '#c8433e', buffDk: '#8c2020', buffLn: '#b8403c', gold: '#7e7a74', goldDk: '#5c5854', hair: '#b45a36', hairLo: '#8c432a', hairSh: '#6a301c', brow: '#6a3824' }
};
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

export function buildWashington({ detail = 'world', variant = 'shared' } = {}) {
  const raw = GW_VARIANTS[variant] || {};
  const young = !!raw.young;
  const C = { ...CBASE };
  for (const k of Object.keys(raw)) if (k !== 'young') C[k] = raw[k];
  const withCockade = variant === 'shared';
  const HI = detail === 'hero', K = HI ? 2 : 1;
  const parts = [];
  const prep = (g, hex) => {
    g = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), [r, gg, b] = lin(hex);
    for (let i = 0; i < n; i++) { col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
  };
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const add = (geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const g = prep(geo.clone(), hex);
    g.applyMatrix4(M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz))); parts.push(g); return g;
  };
  const sph = (r, w = 8, h = 6, ...rest) => new THREE.SphereGeometry(r, Math.max(6, Math.round(w * (HI ? 1.5 : 1))), Math.max(5, Math.round(h * (HI ? 1.5 : 1))), ...rest);
  const cyl = (rt, rb, h, s = 8, open = false, ts, tl) => new THREE.CylinderGeometry(rt, rb, h, s * K, 1, open, ts, tl);
  const ball = (hex, r, x, y, z, sx = 1, sy = 1, sz = 1, w = 8, h = 6) => add(sph(r, w, h), hex, x, y, z, 0, 0, 0, sx, sy, sz);
  // a tapered tube from point a to point b (the limb helper)
  const tube = (a, b, r1, r2, hex, s = 8) => {
    const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = dir.length(); dir.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const g = prep(new THREE.CylinderGeometry(r2, r1, len, s * K, 1, false), hex);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(1, 1, 1))); parts.push(g);
  };
  const lathe = (pts, seg, phiStart = 0, phiLen = Math.PI * 2) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg * K, phiStart, phiLen);

  // ---------------- boots, breeches (volume in the thighs; weight on the left, right foot slightly forward)
  for (const s of [-1, 1]) {
    const planted = s < 0, x = s * (planted ? 0.088 : 0.11), fz = planted ? -0.012 : 0.05, kz = planted ? 0.0 : 0.03;
    tube([x, 0.045, fz], [x, 0.36, fz + (planted ? 0 : 0.012)], 0.062, 0.07, C.boot, 10);
    add(cyl(0.092, 0.076, 0.065, 10), C.bootCuff, x, 0.385, fz + 0.014);
    ball(C.boot, 0.062, x, 0.055, fz + 0.075, 1.08, 0.72, 2.2, 8, 6);
    add(cyl(0.042, 0.05, 0.048, 8), C.boot, x, 0.04, fz - 0.018);
    ball(C.sole, 0.05, x, 0.008, fz + 0.05, 1.15, 0.18, 2.3, 8, 6);                      // sole, not a box
    tube([s * 0.09, 0.93, 0.01], [x, planted ? 0.42 : 0.44, kz], 0.108, 0.078, C.buff, 10); // fuller breeches
    ball(C.buff, 0.08, x, planted ? 0.43 : 0.45, kz + 0.01, 1.05, 0.6, 1.05, 8, 6);
    add(cyl(0.012, 0.012, 0.014, 8), C.gold, x, planted ? 0.43 : 0.45, kz + 0.08, Math.PI / 2);
  }
  // inner body: fuller chest and waistcoat, plus a rounded breeches seat
  add(lathe([[0.001, 0.76], [0.165, 0.78], [0.175, 0.93], [0.178, 1.05], [0.20, 1.22], [0.215, 1.36], [0.145, 1.44], [0.001, 1.45]], 14), C.buff, 0, 0, 0, 0, 0, 0, 1, 1, 0.84);
  for (let i = 0; i < 6; i++) ball(C.gold, 0.013, 0, 1.37 - i * 0.07, 0.14, 1, 1, 0.6, 6, 4);
  for (const s of [-1, 1]) add(cyl(0.04, 0.04, 0.012, 8), C.buffDk, s * 0.06, 1.02, 0.13, Math.PI / 2);
  // ---------------- coat: fuller chest, rounded shoulders implied by the shell, flared skirts ----------------
  const GAP_U = 0.16 * Math.PI, GAP_S = 0.32 * Math.PI, ZC = 0.86;
  const profU = [[0.215, 0.98], [0.225, 1.18], [0.235, 1.34], [0.175, 1.43], [0.07, 1.47]];
  const profS = [[0.315, 0.47], [0.275, 0.64], [0.235, 0.84], [0.215, 1.02]];
  const shell = (prof, gap) => { add(lathe(prof, 14, gap, Math.PI * 2 - 2 * gap), C.navy, 0, 0, 0, 0, 0, 0, 1, 1, ZC);
    add(lathe(prof.map(p => [p[0] * 0.965, p[1]]).reverse(), 14, gap, Math.PI * 2 - 2 * gap), C.buffDk, 0, 0, 0, 0, 0, 0, 1, 1, ZC); };
  shell(profU, GAP_U); shell(profS, GAP_S);
  const rAt = (prof, y) => { for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1]; if (y >= a[1] && y <= b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return prof[prof.length - 1][0]; };
  const faceBand = (prof, gap, ys) => { const W = 0.18, bandP = prof.map(p => [p[0] * 1.012, p[1]]);
    add(lathe(bandP, 2, gap, W), C.facing, 0, 0, 0, 0, 0, 0, 1, 1, ZC); add(lathe(bandP, 2, Math.PI * 2 - gap - W, W), C.facing, 0, 0, 0, 0, 0, 0, 1, 1, ZC);
    for (const s of [-1, 1]) for (const y of ys) { const r = rAt(prof, y) * 1.02, a = gap + W * 0.5;
      ball(C.gold, 0.0135, s * Math.sin(a) * r, y, Math.cos(a) * r * ZC + 0.004, 1, 1, 0.65, 6, 4); } };
  faceBand(profU, GAP_U, [1.12, 1.28]); faceBand(profS, GAP_S, [0.58, 0.78]);
  add(lathe([[0.307, 0.47], [0.320, 0.47], [0.321, 0.505], [0.309, 0.505]], 14, GAP_S, Math.PI * 2 - 2 * GAP_S), C.buffLn, 0, 0, 0, 0, 0, 0, 1, 1, ZC); // hem piping
  // back: centre vent, two gold buttons, pocket line
  add(new THREE.BoxGeometry(0.014, 0.4, 0.012), C.navyDk, 0, 0.78, -0.162, 0.07);
  for (const s of [-1, 1]) ball(C.gold, 0.0145, s * 0.03, 1.0, -0.128, 1, 1, 0.65, 6, 4);
  // collar (standing buff collar, open at the front) and the cravat
  add(cyl(0.078, 0.086, 0.055, 12, true, 0.3 * Math.PI, 1.4 * Math.PI), C.facing, 0, 1.465, -0.004);
  add(cyl(0.06, 0.07, 0.08, 10), C.cravat, 0, 1.49, 0.01);                                    // fuller neckcloth
  { for (let i = 0; i < 4; i++) { const y = 1.45 - i * 0.038, z = 0.128 + i * 0.004, w = 0.055 - i * 0.004;
      ball(C.cravat, 0.04, 0, y, z, w / 0.04, 0.7, 0.55, 8, 5);
      ball(C.lace, 0.028, 0, y - 0.012, z + 0.008, 1.15, 0.7, 0.5, 6, 4); } }               // stacked jabot, not a zig-zag
  // ---------------- rounded shoulders, tapered arms, a slight natural bend (right a little more relaxed)
  for (const s of [-1, 1]) {
    const sh = [s * 0.27, 1.39, 0.02];
    const el = s > 0 ? [s * 0.37, 1.13, 0.07] : [s * 0.34, 1.08, 0.02];
    const wr = s > 0 ? [s * 0.31, 0.89, 0.11] : [s * 0.30, 0.84, 0.04];
    ball(C.navy, 0.06, sh[0], sh[1] - 0.006, sh[2], 1.08, 1, 1.05, 8, 6);                 // rounder shoulder
    tube(sh, el, 0.058, 0.05, C.navy, 10); ball(C.navy, 0.05, el[0], el[1], el[2], 1, 1, 1, 8, 6);
    tube(el, wr, 0.05, 0.042, C.navy, 10);
    const cy = [wr[0], wr[1] + 0.005, wr[2]], dir = new THREE.Vector3(wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), eul = new THREE.Euler().setFromQuaternion(q);
    add(cyl(0.06, 0.055, 0.08, 8), C.facing, cy[0], cy[1] + 0.01, cy[2], eul.x, eul.y, eul.z);
    for (let i = 0; i < 3; i++) { const a = -0.5 + i * 0.5; ball(C.gold, 0.011, cy[0] + s * 0.055 * Math.cos(a), cy[1] + 0.01, cy[2] + 0.05 * Math.sin(a) * 0.8, 1, 1, 0.7, 6, 4); }
    add(cyl(0.062, 0.05, 0.03, 8), C.lace, wr[0], wr[1] - 0.048, wr[2], eul.x, eul.y, eul.z);
    const hd = [wr[0] + s * 0.008, wr[1] - 0.108, wr[2] + 0.01];
    ball(C.skin, 0.032, hd[0], hd[1], hd[2], 0.9, 1.15, 0.7, 8, 6);
    add(new THREE.CapsuleGeometry(0.01, 0.028, 1, 5), C.skin, hd[0] - s * 0.028, hd[1] + 0.016, hd[2] + 0.016, 0.3, 0, s * 0.5);
    for (let f = 0; f < 4; f++) { const fx = hd[0] + s * (f - 1.5) * 0.012, fy = hd[1] - 0.048, fz = hd[2] + 0.004;
      add(new THREE.CapsuleGeometry(0.008, 0.032, 1, 4), C.skin, fx, fy, fz, 0.12, 0, 0); }
  }
  // ---------------- head ----------------
  const HY = 1.64, headStart = parts.length;
  add(cyl(young ? 0.048 : 0.052, young ? 0.054 : 0.058, 0.09, 8), C.skin, 0, 1.505, 0);
  // one smooth head ellipsoid (no overlapping chin/cheek/blush balls — those made blotchy shading)
  const hx = young ? 0.112 : 0.118, hy = young ? 0.136 : 0.142, hz = young ? 0.116 : 0.122, hcy = HY - 0.025, hcz = 0.014;
  const onFace = (x, y, extra = 0.002) => {
    const t = 1 - (x / hx) * (x / hx) - ((y - hcy) / hy) * ((y - hcy) / hy);
    return new THREE.Vector3(x, y, hcz + hz * Math.sqrt(Math.max(0.08, t)) + extra);
  };
  { const g0 = sph(1, 24, 18); g0.scale(hx, hy, hz); g0.translate(0, hcy, hcz); g0.computeVertexNormals();
    const g = g0.index ? g0.toNonIndexed() : g0;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3);
    const [sr, sg, sb] = lin(C.skin), [br, bg, bb] = lin('#eab5a4');
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const dx = Math.abs(x) - 0.055, dy = y - (HY - 0.028);
      const w = Math.exp(-(dx * dx) / 0.0022 - (dy * dy) / 0.0014) * Math.max(0, Math.min(1, (z - 0.05) / 0.08)) * 0.22;
      col[i * 3] = sr + (br - sr) * w; col[i * 3 + 1] = sg + (bg - sg) * w; col[i * 3 + 2] = sb + (bb - sb) * w;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); parts.push(g); }
  for (const s of [-1, 1]) {
    ball(C.skin, 1, s * (young ? 0.108 : 0.114), HY - 0.01, -0.006, 0.016, 0.034, 0.022, 8, 6);
    const ex = s * 0.038, ey = HY + 0.014, ez = onFace(ex, ey, -0.006).z;
    ball(C.eyeW, 1, ex, ey, ez, 0.034, 0.032, 0.016, 10, 8);
    ball(C.iris, 1, ex + s * 0.002, ey + 0.001, ez + 0.012, 0.019, 0.020, 0.008, 8, 6);
    ball(C.pupil, 1, ex + s * 0.002, ey + 0.001, ez + 0.017, 0.009, 0.010, 0.005, 6, 4);
    ball('#ffffff', 1, ex + s * 0.007, ey + 0.007, ez + 0.021, 0.006, 0.006, 0.0035, 6, 5);
    add(new THREE.CapsuleGeometry(0.0028, 0.024, 2, 6), C.skin, ex, ey - 0.018, ez + 0.012, 0.18, 0, Math.PI / 2 + s * 0.15);
    add(new THREE.CapsuleGeometry(0.0044, 0.034, 2, 8), C.brow, s * 0.050, HY + 0.054, onFace(s * 0.050, HY + 0.054, 0.001).z, 0.12, 0, Math.PI / 2 - s * 0.28);
  }
  { const b = onFace(0, HY - 0.010, 0.006); ball(C.skin, 1, 0, b.y, b.z, 0.016, 0.032, 0.022, 8, 6); }
  { const t = onFace(0, HY - 0.034, 0.010); ball(C.skin, 1, 0, t.y, t.z, 0.015, 0.014, 0.016, 8, 6); }
  { const hw = 0.42 * hx; // ~42% of face width
    const smile = new THREE.CatmullRomCurve3([onFace(-hw, HY - 0.050), onFace(-hw * 0.55, HY - 0.064), onFace(0, HY - 0.072), onFace(hw * 0.55, HY - 0.064), onFace(hw, HY - 0.050)]);
    add(new THREE.TubeGeometry(smile, 20, 0.006, 8 * K, false), '#8a3530');
  }
  // ---------------- hair: temple locks visible from the front, below the brim; curls behind the ear; queue behind the neck
  { const g = young ? 0.58 : 0.52;
    add(new THREE.SphereGeometry(1, 12 * K, 7 * K, Math.PI / 2 + g, Math.PI * 2 - 2 * g, 0, Math.PI * 0.72), C.hair, 0, HY + 0.01, -0.024, 0, 0, 0, young ? 0.116 : 0.122, 0.138, young ? 0.116 : 0.122); }
  for (const s of [-1, 1]) {
    const tR = young ? 0.026 : 0.024, tL = young ? 0.045 : 0.04;
    add(new THREE.CapsuleGeometry(tR, tL, 2, 6 * K), C.hair, s * 0.102, HY + 0.032, 0.018, 0.55, 0, s * 0.35); // temple lock, below the brim, beside the head not on the cheek
    add(new THREE.CapsuleGeometry(young ? 0.02 : 0.024, young ? 0.034 : 0.044, 2, 6 * K), C.hair, s * 0.1, HY + 0.01, -0.05, 0.2, 0, s * 0.12); // behind the ear
    add(new THREE.CapsuleGeometry(young ? 0.018 : 0.022, young ? 0.028 : 0.036, 2, 6 * K), C.hairLo, s * 0.098, HY - 0.022, -0.06, 0.35, 0, s * 0.18);
  }
  add(new THREE.SphereGeometry(1, 8 * K, 6 * K), C.hairLo, 0, HY - 0.05, -0.125, 0, 0, 0, 0.065, 0.085, 0.048);           // nape, narrow so it does not blob in 3/4
  tube([0, HY - 0.07, -0.145], [0, 1.50, -0.17], 0.028, 0.024, C.hair, 7);
  tube([0, 1.50, -0.17], [0, 1.36, -0.185], 0.024, 0.02, C.hair, 7);
  tube([0, 1.36, -0.185], [0, 1.24, -0.19], 0.02, 0.014, C.hair, 6); ball(C.hair, 0.014, 0, 1.24, -0.19, 1, 1, 1, 6, 4);
  { const by = 1.51, bz = -0.175;                                                   // black ribbon at the nape, behind the neck
    ball(C.black, 0.022, 0, by, bz, 1, 1, 0.9, 6, 5);
    for (const s of [-1, 1]) { add(new THREE.ConeGeometry(0.04, 0.08, 6 * K), C.black, s * 0.05, by + 0.002, bz - 0.004, 0, 0, -s * Math.PI / 2, 1, 1, 0.35);
      add(new THREE.BoxGeometry(0.018, 0.1, 0.007), C.black, s * 0.016, by - 0.07, bz - 0.012, 0.08, 0, s * 0.18); } }
  // ---------------- black tricorn: crown, three upturned flaps, gold trim, red-and-gold cockade ----------------
  { const hatParts = parts.length, BASE = 0.0, LIFT = 0.14, R0 = 0.108, R1 = 0.236, N = 22 * K;
    const lift = ph => Math.pow((1 + Math.cos(3 * ph - Math.PI)) / 2, 0.75) * LIFT;      // flaps at front-left, front-right and back; the point is at the front
    const ex = ph => 1.0, ez = ph => 0.94;
    const P = (r, ph, dy) => { const u = (r - R0) / (R1 - R0); return [Math.sin(ph) * r * ex(ph), BASE + lift(ph) * Math.pow(u, 1.6) + dy, Math.cos(ph) * r * ez(ph)]; };
    const surface = (rs, dyTop, flip) => {                                                    // a ring-grid surface through radii rs
      const pos = [], idx = [];
      for (let j = 0; j < rs.length; j++) for (let i = 0; i <= N; i++) pos.push(...P(rs[j], (i / N) * Math.PI * 2, dyTop));
      for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    const orient = (g, up) => { const n = g.attributes.normal; let m = 0; for (let i = 0; i < n.count; i++) m += n.getY(i); if ((m > 0) !== up) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.index.needsUpdate = true; g.computeVertexNormals(); } return g; };
    const rads = [R0, R0 + (R1 - R0) * 0.4, R0 + (R1 - R0) * 0.8, R1 - 0.012], goldR = [R1 - 0.012, R1];
    const hp = [];
    const push = (g, hex) => hp.push(prep(g, hex));
    push(orient(surface(rads, 0.012, false), true), C.hat); push(orient(surface(rads.concat([R1]), -0.004, true), false), C.hat);   // top and underside
    { const pts = []; for (let i = 0; i < 28; i++) pts.push(new THREE.Vector3(...P(R1 - 0.002, (i / 28) * Math.PI * 2, 0.004)));
      push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5), 24 * (HI ? 3 : 1), 0.005, HI ? 6 : 4, true), C.gold); }   // gold-laced edge, follows the folds
    push(new THREE.LatheGeometry([[0.001, 0.0], [R0 + 0.012, 0.0], [R0 + 0.006, 0.06], [R0 - 0.004, 0.128], [0.001, 0.131]].map(p => new THREE.Vector2(p[0], p[1])), 20 * K), C.hat);  // crown
    push(new THREE.TorusGeometry(R0 + 0.006, 0.0045, 4, 20 * K).rotateX(Math.PI / 2).translate(0, 0.04, 0), C.gold);                                                              // thin gold hat band
    // cockade on the left flap (front-left), facing outward
    if (withCockade) { const ph = Math.PI / 3, r = 0.19, cx = Math.sin(ph) * r, cz = Math.cos(ph) * r, cy = BASE + lift(ph) * Math.pow((r - R0) / (R1 - R0), 1.6) + 0.04;
      const n = new THREE.Vector3(Math.sin(ph) * 0.85, 0.5, Math.cos(ph) * 0.85).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      const put = (g, hex, off = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(cx, cy, cz).addScaledVector(n, off), q, new THREE.Vector3(1, 1, 1))); hp.push(prep(g, hex)); };
      put(new THREE.CylinderGeometry(0.052, 0.054, 0.016, 14 * K), C.redDk, 0); put(new THREE.CylinderGeometry(0.047, 0.047, 0.014, 14 * K), C.red, 0.01);
      put(new THREE.TorusGeometry(0.03, 0.0035, 4, 12 * K).rotateX(Math.PI / 2), C.redDk, 0.019);
      put(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 10 * K), C.gold, 0.02); put(new THREE.SphereGeometry(0.011, 6 * K, 4 * K), C.goldDk, 0.03);
    }
    const hatG = hp; const m = new THREE.Matrix4().compose(new THREE.Vector3(0, 1.678, -0.008), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.18, 0, 0)), new THREE.Vector3(1, 1, 1));
    for (const g of hatG) { g.applyMatrix4(m); parts.push(g); }
  }
  { const HS = 0.95, hm = new THREE.Matrix4().makeTranslation(0, 1.5, 0).multiply(new THREE.Matrix4().makeScale(HS, HS, HS)).multiply(new THREE.Matrix4().makeTranslation(0, -1.5, 0));   // head, hair and hat: one scale about the neck (v3.12: 1.16 -> 0.95, about 7.3 heads like the re-proportioned crowd)
    for (let i = headStart; i < parts.length; i++) parts[i].applyMatrix4(hm); }
  const partTris = parts.map(g => g.attributes.position.count / 3);
  const geo = mergeGeometries(parts, false);
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  const tris = geo.attributes.position.count / 3;
  geo.userData.gw = { height: GW_HEIGHT, headH: GW_HEAD_H, top: GW_TOP, tris, detail, variant, partTris };
  geo.userData.npcRole = 'washington';
  return geo;
}

let _mat = null;
export function washingtonMaterial() { return _mat || (_mat = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xffffff })); }
export function createWashington({ detail = 'world', variant = 'shared' } = {}) {
  const m = new THREE.Mesh(buildWashington({ detail, variant }), washingtonMaterial());
  m.name = 'george-washington'; m.castShadow = true; m.receiveShadow = true; m.userData.noMerge = true; m.userData.gw = true; m.frustumCulled = false;
  return m;
}
