// world/figures.js — v3.12 key historical figures, built the same way as the shared Washington (world/washington.js):
// original stylized 3D from smooth primitives, ONE merged vertex-coloured geometry each, facing +z, feet at y = 0,
// realistic proportions (about 7.3 heads for adults). Every costume detail is sourced in accuracy-log.md (v3.12):
//   franklin   — Philadelphia, 1740s, after Robert Feke's portrait (c. 1746, Harvard Art Museums): a light wig, a dark coat,
//                a ruffled shirt; here holding a printed almanac (Poor Richard's, 1732–1758).
//   samadams   — Boston, 1770, after Copley's portrait (c. 1772, MFA Boston): a plain reddish-brown wool suit with no braid,
//                a single linen ruffle at the wrist, greying hair; holding the town's "Instructions" petition.
//   revere     — Boston, 1768–70, after Copley's portrait (1768, MFA Boston): no wig and no coat, a plain white linen shirt open
//                at the neck, an unbuttoned blue-green waistcoat with gold buttons; holding a silver teapot.
//   johnsmith  — James Fort, 1607–09, after Simon de Passe's engraving (1616, NPG London / NGA): full beard and moustache,
//                mid-length wavy brown hair, a high lace ruff, a buttoned Jacobean doublet, breeches gathered at the knee,
//                a sword at his side; no hat (none in the portrait) and no conquistador helmet.
//   pocahontas — about 1613, a Powhatan young woman (NPS Historic Jamestowne): a one-shouldered fringed deerskin dress to the
//                knee, a single braid with bangs, shell beads; modest and respectful, no invented headdress.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';

export const FIGURE_IDS = ['franklin', 'samadams', 'revere', 'johnsmith', 'pocahontas'];
export const FIGURE_HEIGHT = { franklin: 1.75, samadams: 1.7, revere: 1.72, johnsmith: 1.62, pocahontas: 1.56 };
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

const SPEC = {
  franklin: { kind: 'gent', skin: '#f0c4a8', hair: '#e4ddd0', hairLo: '#cfc8ba', style: 'wig', coat: '#3a2a22', coatDk: '#2a1e18', waist: '#5a4632', breech: '#3a2a22',
    stock: '#f8f4ea', button: '#c8a45a', coatOn: true, ruffle: true, hold: 'book', brow: '#8a7a68', iris: '#5a4a32', age: 40 },
  samadams: { kind: 'gent', skin: '#eebfa2', hair: '#c9c4bb', hairLo: '#aaa59c', style: 'tied', coat: '#7a2e22', coatDk: '#5e2219', waist: '#7a2e22', breech: '#7a2e22',
    stock: '#f6f2e6', button: '#6a2a20', coatOn: true, ruffle: true, hold: 'paper', brow: '#7a7268', iris: '#4a3a2a', age: 48 },
  revere: { kind: 'gent', skin: '#efc2a4', hair: '#3a2618', hairLo: '#2a1a10', style: 'tied', coat: null, waist: '#3f6f66', waistDk: '#2f5550', breech: '#2e2a26',
    stock: '#f6f2e8', shirt: '#f4f0e6', button: '#d8b04a', coatOn: false, open: true, hold: 'teapot', brow: '#2a1a10', iris: '#3a2a1a', age: 33 },
  johnsmith: { kind: 'jacobean', skin: '#e8b898', hair: '#6a4426', hairLo: '#4e3018', doublet: '#8a6a46', doubletDk: '#6a4e32', breech: '#5a4632', boot: '#4a3020',
    ruff: '#f4efe2', button: '#c8a45a', brow: '#4e3018', iris: '#4a3420', age: 27 },
  pocahontas: { kind: 'powhatan', skin: '#b07a54', hair: '#1c1410', hairLo: '#120c08', hide: '#c49a6a', hideDk: '#a07a4e', bead: '#f2eee4', copper: '#c8743a',
    brow: '#1c1410', iris: '#2a1a10', age: 17, female: true }
};

export function buildFigure(id, { detail = 'world' } = {}) {
  const S = SPEC[id]; if (!S) throw new Error('unknown figure ' + id);
  const H = FIGURE_HEIGHT[id], HI = detail === 'hero', K = HI ? 2 : 1, parts = [];
  const prep = (g, hex) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), [r, gg, b] = lin(hex); for (let i = 0; i < n; i++) { col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3();
  const add = (geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const g = prep(geo.clone(), hex); g.applyMatrix4(M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), SC.set(sx, sy, sz))); parts.push(g); return g; };
  const sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, Math.max(6, Math.round(w * (HI ? 1.5 : 1))), Math.max(5, Math.round(h * (HI ? 1.5 : 1))));
  const cyl = (rt, rb, h, s = 8, open = false, ts, tl) => new THREE.CylinderGeometry(rt, rb, h, s * K, 1, open, ts, tl);
  const ball = (hex, r, x, y, z, sx = 1, sy = 1, sz = 1, w = 8, h = 6) => add(sph(r, w, h), hex, x, y, z, 0, 0, 0, sx, sy, sz);
  const tube = (a, b, r1, r2, hex, s = 8) => { const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = dir.length(); dir.normalize();
    const g = prep(new THREE.CylinderGeometry(r2, r1, len, s * K, 1, false), hex); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); parts.push(g); };
  const lathe = (pts, seg, phiStart = 0, phiLen = Math.PI * 2) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg * K, phiStart, phiLen);
  const F = !!S.female, W = F ? 0.88 : 1;     // a narrower frame for her

  // ---------------- legs and feet ----------------
  for (const s of [-1, 1]) {
    const x = s * 0.085 * W, fz = s < 0 ? -0.005 : 0.03;
    if (S.kind === 'gent') {
      ball('#1e1a18', 0.05, x, 0.035, fz + 0.05, 0.9, 0.55, 2.0);                                   // black leather shoe
      add(new THREE.BoxGeometry(0.05, 0.012, 0.032), S.button === '#6a2a20' ? '#b8b4ac' : '#cfcac0', x, 0.06, fz + 0.075, -0.3);   // buckle
      add(lathe([[0.001, 0.05], [0.036, 0.05], [0.04, 0.12], [0.054, 0.3], [0.048, 0.46], [0.001, 0.47]], 10), S.stock, x, 0, fz);   // stockings
      tube([s * 0.075, 0.9, 0.0], [x, 0.47, fz], 0.09, 0.058, S.breech, 10); ball(S.breech, 0.06, x, 0.49, fz, 1, 0.55, 1);  // knee breeches
      add(cyl(0.06, 0.06, 0.03, 8), S.breech, x, 0.485, fz); ball(S.button, 0.008, x + s * 0.055, 0.49, fz + 0.02);
    } else if (S.kind === 'jacobean') {
      ball('#2a1c14', 0.05, x, 0.035, fz + 0.05, 0.9, 0.55, 2.0);
      add(lathe([[0.001, 0.05], [0.046, 0.05], [0.05, 0.25], [0.06, 0.48], [0.072, 0.52], [0.001, 0.53]], 10), S.boot, x, 0, fz);   // riding boots, turned-down tops
      add(cyl(0.078, 0.07, 0.05, 10, true), shade(S.boot, 0.15), x, 0.52, fz);
      tube([s * 0.075, 0.92, 0.0], [x, 0.56, fz], 0.1, 0.07, S.breech, 10); ball(S.breech, 0.098, x, 0.74, fz, 1, 1.5, 1);   // full breeches gathered at the knee
      add(new THREE.TorusGeometry(0.066, 0.01, 4, 10), S.ruff, x, 0.57, fz, Math.PI / 2);   // garter
    } else {
      ball(S.hideDk, 0.046, x, 0.03, fz + 0.045, 0.85, 0.55, 1.9);                                   // soft deerskin moccasin
      add(lathe([[0.001, 0.04], [0.032, 0.05], [0.04, 0.2], [0.044, 0.36], [0.05, 0.5], [0.001, 0.52]], 10), S.skin, x, 0, fz);
      tube([s * 0.07, 0.86, 0.0], [x, 0.5, fz], 0.075, 0.052, S.skin, 10);
    }
  }
  // ---------------- torso ----------------
  const ZC = 0.84;
  if (S.kind === 'gent') {
    const wl = S.coatOn ? 0.74 : 0.78;
    add(lathe([[0.001, wl], [0.165, wl + 0.01], [0.168, 0.92], [0.172, 1.06], [0.19, 1.24], [0.2, 1.36], [0.14, 1.45], [0.001, 1.46]], 14), S.waist, 0, 0, 0, 0, 0, 0, 1, 1, ZC);
    for (let i = 0; i < 7; i++) if (!S.open || i > 3) ball(S.button, 0.011, 0, 1.33 - i * 0.075, 0.142 - (i > 4 ? 0.006 : 0), 1, 1, 0.6, 6, 4);
    if (S.open) { add(new THREE.BoxGeometry(0.1, 0.24, 0.02), S.shirt, 0, 1.3, 0.13, -0.08); add(new THREE.ConeGeometry(0.035, 0.08, 3), S.skin, 0, 1.415, 0.125, Math.PI, 0, 0, 1, 1, 0.3); }
    if (S.coatOn) {
      const GAP_U = 0.2 * Math.PI, GAP_S = 0.34 * Math.PI;
      const profU = [[0.205, 0.97], [0.21, 1.18], [0.222, 1.34], [0.165, 1.44], [0.07, 1.47]], profS = [[0.29, 0.5], [0.255, 0.66], [0.222, 0.84], [0.205, 0.99]];
      for (const [pr, gap] of [[profU, GAP_U], [profS, GAP_S]]) { add(lathe(pr, 14, gap, Math.PI * 2 - 2 * gap), S.coat, 0, 0, 0, 0, 0, 0, 1, 1, ZC); add(lathe(pr.map(p => [p[0] * 0.965, p[1]]).reverse(), 14, gap, Math.PI * 2 - 2 * gap), S.coatDk, 0, 0, 0, 0, 0, 0, 1, 1, ZC); }
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const y = 1.32 - i * 0.075, a = GAP_U + 0.03, r = 0.215; ball(S.button, 0.0115, s * Math.sin(a) * r, y, Math.cos(a) * r * ZC + 0.006, 1, 1, 0.6, 6, 4); }
      for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.11, 0.012, 0.05), S.coatDk, s * 0.17, 0.86, 0.13, 0, s * 0.45, 0);   // pocket flaps
      add(new THREE.BoxGeometry(0.014, 0.38, 0.012), S.coatDk, 0, 0.72, -0.19, 0.07);                                      // back vent
    }
    add(cyl(0.05, 0.054, 0.08, 10), S.open ? S.skin : S.stock, 0, 1.49, 0.0);                                             // the stock (neckcloth)
    if (S.ruffle) { ball(S.stock, 0.03, 0, 1.4, 0.13, 1.2, 1.4, 0.5, 6, 4); ball(S.stock, 0.024, 0, 1.35, 0.135, 1.1, 1.2, 0.5, 6, 4); }
  } else if (S.kind === 'jacobean') {
    add(lathe([[0.001, 0.86], [0.17, 0.88], [0.175, 0.98], [0.185, 1.12], [0.2, 1.3], [0.205, 1.38], [0.14, 1.45], [0.001, 1.46]], 14), S.doublet, 0, 0, 0, 0, 0, 0, 1, 1, ZC);
    add(new THREE.ConeGeometry(0.06, 0.12, 4), S.doublet, 0, 0.88, 0.13, Math.PI, Math.PI / 4, 0, 1, 1, 0.4);              // peascod point at the waist
    for (let i = 0; i < 10; i++) ball(S.button, 0.009, 0, 1.4 - i * 0.055, 0.157 - Math.max(0, i - 6) * 0.004, 1, 1, 0.6, 6, 4);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; add(new THREE.BoxGeometry(0.08, 0.1, 0.012), S.doubletDk, Math.sin(a) * 0.168, 0.84, Math.cos(a) * 0.168 * ZC, 0.1, a, 0); }   // skirt tabs
    add(new THREE.TorusGeometry(0.2, 0.012, 4, 20), '#5a3a22', 0, 0.9, 0, Math.PI / 2, 0, 0, 1, 0.84, 1);                // sword belt
    tube([0.2, 1.42, 0.06], [-0.17, 0.9, 0.12], 0.014, 0.014, '#5a3a22', 4);                                             // baldric over the right shoulder
    // sword at the left hip: scabbard angled back, a swept hilt and pommel
    tube([0.2, 0.9, 0.02], [0.27, 0.3, -0.28], 0.016, 0.012, '#2a1e16', 6); add(new THREE.TorusGeometry(0.035, 0.006, 4, 10), '#b8b0a0', 0.19, 0.95, 0.06, 0, 0.5, 0);
    tube([0.19, 0.93, 0.06], [0.17, 1.03, 0.1], 0.01, 0.01, '#4a3020', 5); ball('#b8b0a0', 0.016, 0.168, 1.04, 0.105);
    // the high lace ruff of the 1616 portrait: a ring of small pleats around the neck
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ball(S.ruff, 0.028, Math.sin(a) * 0.075, 1.475, Math.cos(a) * 0.075 + 0.005, 1, 0.7, 1, 6, 4); }
    add(cyl(0.048, 0.052, 0.07, 10), S.skin, 0, 1.49, 0);
  } else {
    // one-shouldered deerskin dress, belted, fringed at the knee, over her left shoulder
    add(lathe([[0.001, 0.46], [0.2, 0.47], [0.185, 0.62], [0.16, 0.86], [0.152, 0.95], [0.16, 1.1], [0.165, 1.2], [0.12, 1.25], [0.001, 1.26]], 14), S.hide, 0, 0, 0, 0, 0, 0, 1, 1, 0.82);
    tube([0.09, 1.22, 0.1], [0.14, 1.41, 0.0], 0.03, 0.028, S.hide, 6); tube([0.14, 1.41, 0.0], [0.08, 1.22, -0.11], 0.028, 0.03, S.hide, 6);
    add(new THREE.TorusGeometry(0.155, 0.012, 4, 20), S.hideDk, 0, 0.9, 0, Math.PI / 2, 0, 0, 1, 0.82, 1);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; add(new THREE.ConeGeometry(0.014, 0.08, 3), S.hideDk, Math.sin(a) * 0.2, 0.43, Math.cos(a) * 0.2 * 0.82, Math.PI); }
    for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225; ball(S.bead, 0.012, Math.sin(a) * 0.085, 1.38 - Math.cos(a) * 0.05, Math.cos(a) * 0.075 + 0.03, 1, 1, 1, 5, 4); }   // shell beads
    ball(S.copper, 0.018, 0, 1.32, 0.11, 1, 1.2, 0.4, 6, 4);
    add(cyl(0.042, 0.046, 0.08, 10), S.skin, 0, 1.46, 0);
  }
  // ---------------- arms and hands ----------------
  const sleeve = S.kind === 'gent' ? (S.coatOn ? S.coat : S.shirt) : S.kind === 'jacobean' ? S.doublet : S.skin;
  for (const s of [-1, 1]) {
    const sh = [s * 0.225 * W, 1.39 * (F ? 0.97 : 1), 0.0], el = [s * 0.27 * W, 1.12 * (F ? 0.97 : 1), s > 0 ? 0.04 : 0.0], wr = [s * 0.255 * W, 0.88 * (F ? 0.97 : 1), s > 0 ? 0.14 : 0.05];
    if (S.hold && s > 0) { el[2] = 0.08; wr[0] = s * 0.2; wr[1] = 1.02; wr[2] = 0.22; }
    ball(sleeve, 0.058 * W, sh[0], sh[1], sh[2], 1.05, 1, 1.05);
    if (S.kind === 'jacobean') add(new THREE.TorusGeometry(0.05, 0.022, 5, 10), S.doubletDk, sh[0], sh[1] - 0.02, sh[2], 0, 0, Math.PI / 2 + s * 0.3);   // shoulder wing
    tube(sh, el, 0.054 * W, 0.046 * W, S.kind === 'gent' && S.open ? S.shirt : sleeve, 10); ball(sleeve, 0.046 * W, el[0], el[1], el[2]);
    tube(el, wr, 0.046 * W, 0.038 * W, sleeve, 10);
    if (S.kind === 'gent' && S.coatOn) { const d = new THREE.Vector3(wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), e = new THREE.Euler().setFromQuaternion(q);
      add(cyl(0.058, 0.052, 0.09, 8), S.coatDk, wr[0] - d.x * 0.05, wr[1] - d.y * 0.05, wr[2] - d.z * 0.05, e.x, e.y, e.z);
      if (S.ruffle) add(cyl(0.05, 0.04, 0.03, 8), S.stock, wr[0] + d.x * 0.01, wr[1] + d.y * 0.01, wr[2] + d.z * 0.01, e.x, e.y, e.z); }
    if (S.kind === 'jacobean') add(cyl(0.05, 0.044, 0.03, 8), S.ruff, wr[0], wr[1], wr[2]);
    const hd = [wr[0], wr[1] - 0.075, wr[2] + 0.005];
    ball(S.skin, 0.03 * W, hd[0], hd[1], hd[2], 0.85, 1.15, 0.65);
    add(new THREE.CapsuleGeometry(0.009, 0.026, 1, 5), S.skin, hd[0] - s * 0.024, hd[1] + 0.012, hd[2] + 0.014, 0.3, 0, s * 0.5);
  }
  // held objects (in the right hand, at chest height)
  { const hx = 0.2, hy = 0.94, hz = 0.27;
    if (S.hold === 'book') { add(new THREE.BoxGeometry(0.11, 0.15, 0.025), '#6a3a22', hx - 0.02, hy + 0.02, hz, 0.2, -0.3, 0); add(new THREE.BoxGeometry(0.1, 0.14, 0.02), '#efe6cc', hx - 0.018, hy + 0.02, hz + 0.004, 0.2, -0.3, 0); }
    if (S.hold === 'paper') add(new THREE.BoxGeometry(0.15, 0.2, 0.004), '#efe6cc', hx - 0.03, hy + 0.05, hz, 0.35, -0.4, 0.08);
    if (S.hold === 'teapot') { ball('#d8dcdf', 0.06, hx - 0.03, hy + 0.04, hz + 0.02, 1, 0.9, 1, 12, 8); add(cyl(0.03, 0.04, 0.02, 10), '#c4c8cc', hx - 0.03, hy + 0.1, hz + 0.02);
      tube([hx + 0.02, hy + 0.03, hz + 0.02], [hx + 0.1, hy + 0.09, hz + 0.02], 0.012, 0.006, '#c8ccd0', 6); add(new THREE.TorusGeometry(0.035, 0.007, 4, 10), '#3a2a1e', hx - 0.09, hy + 0.04, hz + 0.02, 0, 0, Math.PI / 2); }
  }
  // ---------------- head (about 1/7.3 of the height) ----------------
  const HY = 1.635, hx = F ? 0.078 : 0.084, hy = F ? 0.1 : 0.106, hz = F ? 0.084 : 0.09, hcy = HY - 0.01, hcz = 0.012, f = hx / 0.118;
  const onFace = (x, y, extra = 0.002) => { const t = 1 - (x / hx) * (x / hx) - ((y - hcy) / hy) * ((y - hcy) / hy); return new THREE.Vector3(x, y, hcz + hz * Math.sqrt(Math.max(0.08, t)) + extra); };
  { const g = sph(1, 22, 16); g.scale(hx, hy, hz); g.translate(0, hcy, hcz); parts.push(prep(g, S.skin)); }
  for (const s of [-1, 1]) {
    ball(S.skin, 1, s * hx * 0.97, HY - 0.008, -0.004, 0.012, 0.026, 0.017);                                              // ear
    const ex = s * 0.031, ey = HY + 0.01, ez = onFace(ex, ey, -0.005).z;
    ball('#fbf8f2', 1, ex, ey, ez, 0.024 * f / 0.72, 0.022 * f / 0.72, 0.011, 10, 8);
    ball(S.iris, 1, ex + s * 0.001, ey, ez + 0.008, 0.013, 0.014, 0.006, 8, 6);
    ball('#120c0a', 1, ex + s * 0.001, ey, ez + 0.012, 0.0065, 0.007, 0.004, 6, 4);
    ball('#ffffff', 1, ex + s * 0.005, ey + 0.005, ez + 0.015, 0.0042, 0.0042, 0.0025, 6, 5);
    add(new THREE.CapsuleGeometry(0.0034, 0.024, 2, 6), S.brow, s * 0.036, HY + 0.04, onFace(s * 0.036, HY + 0.04, 0.001).z, 0.12, 0, Math.PI / 2 - s * 0.2);
  }
  { const b = onFace(0, HY - 0.01, 0.005); ball(S.skin, 1, 0, b.y, b.z, 0.012, 0.024, 0.016); }
  { const hw = 0.4 * hx, sm = new THREE.CatmullRomCurve3([onFace(-hw, HY - 0.042), onFace(-hw * 0.5, HY - 0.052), onFace(0, HY - 0.056), onFace(hw * 0.5, HY - 0.052), onFace(hw, HY - 0.042)]);
    add(new THREE.TubeGeometry(sm, 14, 0.0045, 6 * K, false), F ? '#a04a40' : '#8a3a32'); }
  if (S.age > 38) for (const s of [-1, 1]) add(new THREE.CapsuleGeometry(0.002, 0.016, 1, 4), shade(S.skin, -0.18), s * 0.05, HY - 0.03, onFace(s * 0.05, HY - 0.03, 0.001).z, 0, 0, s * 0.5);   // smile lines
  // hair shell: a skull cap pulled up to a hairline (forehead, over the ears, down to the nape), as on the hero
  const shell = (rk, front, side, back, col) => { const g = sph(1, 22, 16), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), pol = Math.acos(Math.max(-1, Math.min(1, y))), az = Math.atan2(x, z), c = Math.cos(az);
      const lim = (c >= 0 ? side + (front - side) * c * c : side + (back - side) * c * c) * Math.PI / 180; if (pol > lim) { const r = Math.sin(lim); P.setXYZ(i, Math.sin(az) * r, Math.cos(lim), Math.cos(az) * r); } }
    g.computeVertexNormals(); g.scale(hx * rk, hy * rk, hz * rk); g.translate(0, hcy, hcz); parts.push(prep(g, col)); };
  if (S.style === 'wig') {           // 1740s bob wig: full, light, with two rolls over each ear and a bob at the nape
    shell(1.1, 40, 100, 150, S.hair);
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) add(new THREE.CapsuleGeometry(0.022, 0.06, 2, 6 * K), r ? S.hairLo : S.hair, s * (hx + 0.012), HY - 0.005 - r * 0.042, -0.012, Math.PI / 2, 0, 0);
    ball(S.hair, 1, 0, HY - 0.07, -0.07, 0.085, 0.06, 0.05);
  } else if (S.style === 'tied') {   // own hair (or greying), combed back and tied at the nape with a black ribbon
    shell(1.06, 44, 96, 140, S.hair);
    for (const s of [-1, 1]) ball(S.hair, 1, s * (hx - 0.004), HY + 0.0, -0.02, 0.022, 0.04, 0.05);
    tube([0, HY - 0.08, -0.08], [0, HY - 0.2, -0.11], 0.02, 0.014, S.hairLo, 6); ball('#1c1a1b', 0.016, 0, HY - 0.085, -0.085, 1.4, 1, 0.8);
  } else if (S.style === undefined && S.kind === 'jacobean') {
    shell(1.07, 38, 104, 150, S.hair);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) ball(i % 2 ? S.hairLo : S.hair, 0.032, s * (hx - 0.002 - i * 0.012), HY - 0.04 - i * 0.03, -0.03 - i * 0.02, 0.8, 1.1, 1);   // waves to the collar
    ball(S.hair, 1, 0, HY - 0.1, -0.06, 0.08, 0.05, 0.05);
    // full beard and moustache
    { const g = sph(1, 14, 10); g.scale(hx * 0.82, 0.06, 0.05); g.translate(0, HY - 0.075, onFace(0, HY - 0.075, -0.03).z); parts.push(prep(g, S.hair)); }
    for (const s of [-1, 1]) { const m = onFace(s * 0.018, HY - 0.032, 0.004); add(new THREE.CapsuleGeometry(0.007, 0.03, 2, 5), S.hairLo, m.x, m.y, m.z, 0, 0, Math.PI / 2 + s * 0.35); }
  } else if (F) {                     // a Powhatan young woman: bangs and one long braid down the back
    shell(1.06, 50, 100, 148, S.hair);
    { const g = sph(1, 14, 8); g.scale(hx * 0.92, 0.022, 0.03); g.translate(0, HY + 0.07, onFace(0, HY + 0.07, -0.012).z); parts.push(prep(g, S.hair)); }   // bangs
    for (let i = 0; i < 12; i++) { const t = i / 11; ball(i % 2 ? S.hairLo : S.hair, 0.024 * (1 - t * 0.35), (i % 2 ? 0.006 : -0.006), HY - 0.08 - t * 0.62, -0.1 - Math.min(t, 0.3) * 0.25 - (t > 0.3 ? 0.0 : 0), 1, 1.3, 0.9, 6, 5); }
    add(new THREE.TorusGeometry(0.016, 0.006, 4, 8), S.hideDk, 0, HY - 0.72, -0.175, Math.PI / 2);
  }
  // ---------------- merge and scale to the person's height ----------------
  const geo = mergeGeometries(parts, false), k = H / 1.75; geo.scale(k, k, k);
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  geo.userData.fig = { id, height: H, tris: geo.attributes.position.count / 3, headH: 2 * hy * k };
  geo.userData.npcRole = id;
  return geo;
}
function shade(hex, k) { const c = new THREE.Color(hex); return '#' + (k < 0 ? c.lerp(new THREE.Color('#000000'), -k) : c.lerp(new THREE.Color('#ffffff'), k)).getHexString(); }
