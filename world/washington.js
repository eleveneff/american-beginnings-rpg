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
  virginia1754: { young: true, navy: '#a82b2a', navyDk: '#8c2020', buff: '#a82b2a', facing: '#c8433e', buffDk: '#8c2020', buffLn: '#b8403c', gold: '#d9dde3', goldDk: '#aeb4bd', hair: '#b45a36', hairLo: '#8c432a', hairSh: '#6a301c', brow: '#6a3824' }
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
  const sph = (r, w = 8, h = 6, ...rest) => new THREE.SphereGeometry(r, Math.max(5, Math.round(w * (HI ? 1.7 : 0.85))), Math.max(3, Math.round(h * (HI ? 1.7 : 0.8))), ...rest);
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

  // ---------------- boots, breeches ----------------
  for (const s of [-1, 1]) {
    const x = s * 0.088;
    tube([x, 0.04, 0], [x, 0.47, 0.005], 0.066, 0.072, C.boot, 10);                     // tall black boot shaft
    add(cyl(0.093, 0.078, 0.08, 10), C.bootCuff, x, 0.5, 0.008);                       // brown turned-over cuff
    ball(C.boot, 0.068, x, 0.056, 0.062, 1, 0.78, 2.0, 9, 6);                              // foot with a rounded toe
    add(new THREE.BoxGeometry(0.07, 0.04, 0.05), C.boot, x, 0.032, -0.035);              // heel block
    add(new THREE.BoxGeometry(0.1, 0.012, 0.25), C.sole, x, 0.008, 0.045);               // sole
    tube([s * 0.083, 0.93, 0], [x, 0.54, 0.012], 0.092, 0.073, C.buff, 9);               // breeches thigh to knee
    ball(C.buffDk, 0.076, x, 0.545, 0.012, 1, 0.55, 1, 8, 5);                            // knee band
    add(cyl(0.012, 0.012, 0.014, 6), C.gold, x + s * 0.0, 0.545, 0.074, Math.PI / 2);    // knee button
  }
  // inner body: waistcoat + breeches seat, under the open coat
  add(lathe([[0.001, 0.76], [0.15, 0.78], [0.16, 0.93], [0.162, 1.0], [0.175, 1.2], [0.188, 1.36], [0.13, 1.43], [0.001, 1.44]], 14), C.buff, 0, 0, 0, 0, 0, 0, 1, 1, 0.76);
  // waistcoat details (centre front): gold buttons, pocket flaps
  for (let i = 0; i < 6; i++) ball(C.gold, 0.0125, 0, 1.37 - i * 0.07, 0.126 + (i > 3 ? -0.002 : 0), 1, 1, 0.6, 6, 4);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.075, 0.03, 0.012), C.buffDk, s * 0.065, 1.02, 0.114, 0, 0, s * -0.12);
  // ---------------- coat: open at the front, buff lining, edge facings ----------------
  const GAP = 0.19 * Math.PI;
  const prof = [[0.255, 0.55], [0.23, 0.68], [0.19, 0.88], [0.172, 1.0], [0.19, 1.2], [0.207, 1.34], [0.16, 1.43], [0.066, 1.47]];
  add(lathe(prof, 16, GAP, Math.PI * 2 - 2 * GAP), C.navy, 0, 0, 0, 0, 0, 0, 1, 1, 0.76);                                   // coat shell
  add(lathe(prof.map(p => [p[0] * 0.965, p[1]]).reverse(), 16, GAP, Math.PI * 2 - 2 * GAP), C.buffDk, 0, 0, 0, 0, 0, 0, 1, 1, 0.76); // lining (reverse winding)
  const rAt = y => { for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1]; if (y >= a[1] && y <= b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return prof[prof.length - 1][0]; };
  const ys = [0.58, 0.72, 0.8, 0.88, 0.96, 1.04, 1.12, 1.2, 1.28, 1.36];
  { const W = 0.2, bandP = prof.map(p => [p[0] * 1.012, p[1]]);
    add(lathe(bandP, 2, GAP, W), C.facing, 0, 0, 0, 0, 0, 0, 1, 1, 0.76); add(lathe(bandP, 2, Math.PI * 2 - GAP - W, W), C.facing, 0, 0, 0, 0, 0, 0, 1, 1, 0.76); // buff facings run collar to hem
    for (const s of [-1, 1]) for (let i = 0; i < ys.length; i += 2) { const y = ys[i + 1] || ys[i], r = rAt(y) * 1.02, a = GAP + W * 0.5;
      ball(C.gold, 0.0145, s * Math.sin(a) * r, y, Math.cos(a) * r * 0.76 + 0.004, 1, 1, 0.65, 6, 4); } }
  add(lathe([[0.246, 0.55], [0.256, 0.55], [0.257, 0.585], [0.248, 0.585]], 16, GAP, Math.PI * 2 - 2 * GAP), C.buffLn, 0, 0, 0, 0, 0, 0, 1, 1, 0.76); // hem piping
  // back: centre vent, two gold buttons, pocket line
  add(new THREE.BoxGeometry(0.014, 0.4, 0.012), C.navyDk, 0, 0.78, -0.162, 0.07);
  for (const s of [-1, 1]) ball(C.gold, 0.0145, s * 0.03, 1.0, -0.128, 1, 1, 0.65, 6, 4);
  // collar (standing buff collar, open at the front) and the cravat
  add(cyl(0.078, 0.086, 0.055, 12, true, 0.3 * Math.PI, 1.4 * Math.PI), C.facing, 0, 1.465, -0.004);
  add(cyl(0.056, 0.062, 0.07, 10), C.cravat, 0, 1.485, 0.004);                               // neckcloth
  { const zz = [0.118, 0.124, 0.128, 0.13, 0.131], yy = [1.43, 1.395, 1.36, 1.325, 1.29];  // ruffled jabot, zig-zag frills
    for (let i = 0; i < 5; i++) { const w = 0.05 - i * 0.004; ball(C.cravat, 0.034, (i % 2 ? 1 : -1) * 0.012, yy[i], zz[i], w / 0.034, 0.62, 0.45, 8, 5); ball(C.lace, 0.022, (i % 2 ? -1 : 1) * 0.026, yy[i] - 0.012, zz[i] + 0.004, 1, 0.8, 0.5, 6, 4); } }
  // ---------------- arms ----------------
  for (const s of [-1, 1]) {
    const sh = [s * 0.222, 1.385, 0], el = [s * 0.262, 1.12, 0.0], wr = [s * 0.248, 0.885, 0.06];
    ball(C.navy, 0.056, sh[0], sh[1] - 0.004, sh[2], 1, 1.0, 1, 9, 6);
    tube(sh, el, 0.058, 0.052, C.navy, 9); ball(C.navy, 0.052, el[0], el[1], el[2], 1, 1, 1, 8, 5);
    tube(el, wr, 0.052, 0.044, C.navy, 9);
    // buff cuff with gold buttons, white lace ruffle below
    const cy = [wr[0], wr[1] + 0.005, wr[2]], dir = new THREE.Vector3(wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), eul = new THREE.Euler().setFromQuaternion(q);
    add(cyl(0.062, 0.058, 0.085, 10), C.facing, cy[0], cy[1] + 0.01, cy[2], eul.x, eul.y, eul.z);
    for (let i = 0; i < 3; i++) { const a = -0.5 + i * 0.5; ball(C.gold, 0.0125, cy[0] + s * 0.06 * Math.cos(a), cy[1] + 0.012 + (i - 1) * 0.0, cy[2] + 0.06 * Math.sin(a) * 0.8 - 0.0, 1, 1, 0.7, 6, 4); }
    add(cyl(0.066, 0.055, 0.035, 10), C.lace, wr[0], wr[1] - 0.05, wr[2], eul.x, eul.y, eul.z);
    const hd = [wr[0] + s * 0.004, wr[1] - 0.115, wr[2] + 0.012];
    ball(C.skin, 0.04, hd[0], hd[1] - 0.008, hd[2], 0.85, 1.45, 0.62, 8, 6);                  // hand
    add(new THREE.CapsuleGeometry(0.012, 0.03, 2, 5), C.skin, hd[0] - s * 0.03, hd[1] + 0.025, hd[2] + 0.018, 0.2, 0, s * 0.35);   // thumb
    add(new THREE.CapsuleGeometry(0.014, 0.04, 2, 6), C.skin, hd[0], hd[1] - 0.05, hd[2] + 0.004, 0.08, 0, 0);                     // fingers (one soft block)
  }
  // ---------------- head ----------------
  const HY = 1.64, headStart = parts.length;
  add(cyl(young ? 0.046 : 0.05, young ? 0.052 : 0.056, 0.09, 8), C.skin, 0, 1.505, 0);     // neck (slimmer when young)
  ball(C.skin, 1, 0, HY, 0.005, young ? 0.102 : 0.108, 0.13, young ? 0.11 : 0.115, 13, 9);  // cranium
  ball(C.skin, 1, 0, HY - (young ? 0.058 : 0.07), 0.02, young ? 0.068 : 0.082, young ? 0.058 : 0.07, young ? 0.078 : 0.088, 10, 6); // jaw (slimmer, no mature jowls when young)
  ball(C.skin, 1, 0, HY - (young ? 0.09 : 0.098), 0.058, young ? 0.024 : 0.03, 0.022, 0.026, 8, 6); // chin point
  for (const s of [-1, 1]) {
    ball(C.skin, 1, s * (young ? 0.106 : 0.112), HY - 0.015, 0.0, 0.016, 0.034, 0.022, 7, 5); // ears
    ball(C.blush, 1, s * 0.066, HY - 0.035, 0.086, young ? 0.014 : 0.018, young ? 0.013 : 0.016, 0.011, 7, 5); // cheeks
    // eyes: white, brown iris, black pupil, highlight, lid line and brow
    const ex = s * 0.045, ey = HY + 0.018;
    ball(C.eyeW, 1, ex, ey, 0.098, young ? 0.032 : 0.03, young ? 0.035 : 0.033, 0.016, 8, 6);
    ball(C.iris, 1, ex + s * 0.002, ey - 0.001, 0.111, young ? 0.019 : 0.0175, young ? 0.021 : 0.0195, 0.008, 8, 6);
    ball(C.pupil, 1, ex + s * 0.002, ey - 0.001, 0.1155, 0.0095, 0.011, 0.005, 6, 4);
    ball('#ffffff', 1, ex + s * 0.007, ey + 0.007, 0.119, 0.0045, 0.0045, 0.003, 4, 3);
    add(new THREE.CapsuleGeometry(0.0045, 0.04, 2, 5), C.skinDk, ex, ey + 0.026, 0.106, 0, 0, Math.PI / 2 + s * 0.12);
    add(new THREE.CapsuleGeometry(0.0048, 0.036, 2, 6), C.brow, s * 0.058, HY + 0.058, 0.108, 0.12, 0, Math.PI / 2 - s * 0.28); // thin, separate, friendly; no V crease
  }
  ball('#ebc4b0', 1, 0, HY - 0.012, 0.122, 0.02, 0.042, 0.034, 8, 6);                          // nose: slightly cooler than the cheeks so the tip does not go orange
  ball('#ebc4b0', 1, 0, HY - 0.038, 0.144, 0.022, 0.02, 0.024, 8, 6);
  for (const s of [-1, 1]) ball(C.skinDk, 1, s * 0.012, HY - 0.052, 0.152, 0.007, 0.005, 0.006, 4, 3); // nostrils
  add(new THREE.TorusGeometry(0.042, 0.0065, 5 * K, 16 * K, Math.PI * 0.8), C.lip, 0, HY - 0.052, 0.108, 0, 0, Math.PI + Math.PI * 0.1, 1, 0.9, 0.7); // warm smile
  // ---------------- hair: powdered white rolls on the shared sheet; unpowdered reddish-brown, tighter sides when young ----------------
  { const g = young ? 0.62 : 0.55;
    add(new THREE.SphereGeometry(1, 12 * K, 7 * K, Math.PI / 2 + g, Math.PI * 2 - 2 * g, 0, Math.PI * 0.7), C.hair, 0, HY + 0.012, -0.012, 0, 0, 0, young ? 0.118 : 0.123, 0.14, young ? 0.122 : 0.13); }
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(young ? 0.024 : 0.03, young ? 0.055 : 0.07, 2, 6 * K), C.hair, s * (young ? 0.118 : 0.125), HY + (young ? 0.028 : 0.045), 0.004, Math.PI / 2, 0, young ? 0.15 : 0);
    add(new THREE.CapsuleGeometry(young ? 0.022 : 0.029, young ? 0.048 : 0.062, 2, 6 * K), C.hairLo, s * (young ? 0.114 : 0.121), HY + (young ? -0.006 : 0.003), -0.002, Math.PI / 2, 0, young ? 0.2 : 0);
    ball(C.hairSh, 1, s * (young ? 0.106 : 0.112), HY + 0.02, 0.05, 0.017, 0.014, 0.02, 6, 4);
  }
  add(new THREE.SphereGeometry(1, 10 * K, 7 * K), C.hairLo, 0, HY - 0.03, -0.115, 0, 0, 0, 0.095, 0.1, 0.06);            // nape of the hair
  tube([0, HY - 0.045, -0.125], [0, 1.50, -0.18], 0.048, 0.042, C.hair, 8); tube([0, 1.50, -0.18], [0, 1.39, -0.2], 0.042, 0.038, C.hair, 8);
  tube([0, 1.39, -0.2], [0, 1.27, -0.2], 0.038, 0.02, C.hair, 7); ball(C.hair, 0.02, 0, 1.27, -0.2, 1, 1, 1, 6, 4);
  { const by = 1.535, bz = -0.19;                                                   // black ribbon bow
    ball(C.black, 0.026, 0, by, bz, 1, 1, 0.9, 7, 5);
    for (const s of [-1, 1]) { add(new THREE.ConeGeometry(0.05, 0.1, 6 * K), C.black, s * 0.062, by + 0.002, bz - 0.004, 0, 0, -s * Math.PI / 2, 1, 1, 0.4);
      add(new THREE.BoxGeometry(0.022, 0.12, 0.008), C.black, s * 0.02, by - 0.085, bz - 0.014, 0.08, 0, s * 0.18); } }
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
      push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5), 24 * (HI ? 3 : 1), 0.0065, HI ? 6 : 4, true), C.gold); }   // gold-laced edge, follows the folds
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
  { const HS = 1.16, hm = new THREE.Matrix4().makeTranslation(0, 1.5, 0).multiply(new THREE.Matrix4().makeScale(HS, HS, HS)).multiply(new THREE.Matrix4().makeTranslation(0, -1.5, 0));   // head, hair and hat: one scale about the neck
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
