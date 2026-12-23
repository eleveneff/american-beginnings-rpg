// world/boston74.js — Section 8 walkable level: "The Road to Revolution" (1763–1775).
// Abigail is a Boston girl of the 1760s–70s. A walk, south to north through the town: the Liberty Tree at Hanover Square
// (1765) → Long Wharf, where British troops landed in October 1768 → King Street and the Old State House (the Boston
// Massacre, March 5, 1770) → the Old South Meeting House (December 16, 1773) → Griffin's Wharf and the three tea ships →
// Faneuil Hall, 1774, as gifts arrive for the closed port → a story jump: the post road to Philadelphia, September 1774 →
// Carpenters' Hall, the First Continental Congress (the Trial).
// Map directions follow the earlier levels: north = +z, WEST = +x, so Boston Harbor is to the EAST (−x). Distances are
// shrunk enormously, and the town is simplified (no street grid).
// Accuracy: the Liberty Tree was a great elm near Hanover Square where the Sons of Liberty posted notices. The Old State
// House (1713) is brick with a stepped tower and a lion and a unicorn on its east gable; the Custom House stood a little
// down King Street. The Old South Meeting House (1729) is brick with a tall white steeple. The tea ships Dartmouth, Eleanor,
// and Beaver lay at Griffin's Wharf. Faneuil Hall had a gilded grasshopper weathervane. Carpenters' Hall (1770–74) is a
// Georgian brick hall in the shape of a cross with a cupola. British flags are the Union flag of 1707 (no St Patrick's
// saltire, added 1801). British regulars wear red coats; Bostonians wear their own wool and linen.
// Nothing here touches the save.
import * as THREE from 'three';
import { jitterInst } from './inst-jitter.js';
import { vc, P, M, rng, CYL, BOX, roofGeo, houseGeo, makeRing, barrelGeo, crateGeo, labelSprite, setRingState, RING_COL, shipGeo } from './voyage.js';
import { ship1770Geo, longboatGeo, bollardGeo, hogsheadGeo, baleGeo, ropeCoilGeo, handcartGeo } from './docks.js';   // v3.12 docks (ABRT-20)
export { labelSprite, setRingState, RING_COL };

export const WATER_Y = -0.4, CAVE_X = 4000;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const STATIONS = {
  libertytree: { x: -6, z: -58, r: 8, label: 'The Liberty Tree, 1765', n: 1, dir: 'start' },
  longwharf: { x: -28, z: -34, r: 9, label: 'Long Wharf, 1768', n: 2, dir: 'north-east, to the harbor' },
  kingstreet: { x: 2, z: -12, r: 10, label: 'King Street, 1770', n: 3, dir: 'north-west, up King Street' },
  oldsouth: { x: 28, z: 8, r: 9, label: 'Old South Meeting House, 1773', n: 4, dir: 'north-west' },
  griffins: { x: -28, z: 22, r: 9, label: "Griffin's Wharf, 1773", n: 5, dir: 'east, to the harbor' },
  faneuil: { x: 2, z: 36, r: 8, label: 'Faneuil Hall, 1774', n: 6, dir: 'north-west, to the market hall' },
  gate: { x: 8, z: 74, r: 9, label: "Carpenters' Hall, Philadelphia, 1774", n: 7, dir: 'the post road to Philadelphia (Trial)' }
};
export const ROADS = [
  [[-6, -62], [-6, -52], [-18, -44], [-28, -34]],
  [[-28, -34], [-14, -24], [2, -12]],
  [[2, -12], [16, -2], [28, 8]],
  [[28, 8], [0, 16], [-28, 22]],
  [[-28, 22], [-12, 30], [2, 36], [6, 41]],
  [[8, 60], [8, 74]]
];
export function distSeg(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = l ? ((px - ax) * dx + (pz - az) * dz) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, pz - az - t * dz); }
export function pathDist(x, z) { let d = 1e9; for (const R of ROADS) for (let i = 1; i < R.length; i++) d = Math.min(d, distSeg(x, z, R[i - 1][0], R[i - 1][1], R[i][0], R[i][1])); return d; }
export const PATH = ROADS[0];
export const BOUNDS = { x0: -70, x1: 70, z0: -72, z1: 92 };
// Boston Harbor to the east (−x); a broad river band (the long road south, shrunk) between Boston and Philadelphia
export const SHORE_X = z => -41 + 2.2 * Math.sin(z * 0.09) + 1.2 * Math.sin(z * 0.23);
export const RIVER_S = 47, RIVER_N = 56;
export const riverZ = () => -9999;
function rawH(x, z) {
  let h = 0.6 + 0.3 * Math.sin(x * 0.08) * Math.cos(z * 0.07);
  h += 2.6 * smooth(30, 55, x) * smooth(-20, 0, z) * smooth(40, 25, z) * smooth(3, 9, pathDist(x, z));   // Beacon Hill, west of town
  let w = smooth(SHORE_X(z) + 1.2, SHORE_X(z) - 2.4, x);                                                // the harbor
  w = Math.max(w, smooth(RIVER_S - 0.6, RIVER_S + 1.4, z) * smooth(RIVER_N + 0.6, RIVER_N - 1.4, z));      // the river band
  return h * (1 - w) + -3.0 * w;
}
const FLAT = {}; for (const k in STATIONS) { const s = STATIONS[k]; FLAT[k] = rawH(s.x, s.z); }
export function groundH(x, z) {
  let h = rawH(x, z);
  for (const k in STATIONS) { const s = STATIONS[k], d = Math.hypot(x - s.x, z - s.z); if (d < s.r + 4) h += (FLAT[k] - h) * smooth(s.r + 4, s.r - 1, d) * (h > -0.5 ? 1 : 0); }
  const pd = pathDist(x, z); if (pd < 3 && h > 0) h -= 0.05 * smooth(3, 1, pd);
  return h;
}
export const shoreZ = () => 9999;
export const STONES = [], FORD_ROWS = 0, FORD_RESPAWN = { x: -6, z: -60, yaw: 0 };
export function onStone() { return null; }
export function walkY(x, z) { return groundH(x, z); }
export function solid(x, z) { return groundH(x, z) < WATER_Y + 0.25; }
// the story jump: the post road from Boston to Philadelphia (the ride rings fade her across; nothing is saved but at.s8)
export const HARBORS = {
  south: { x: 9, z: 43.5, yaw: Math.PI, label: 'Boston, the post road south' },
  north: { x: 8, z: 59.5, yaw: 0, label: 'Philadelphia, Second Street' }
};
export const MATS = [];
export const MAT_HALF = 1.2;
export const RING_AT = {
  l0: [-1.5, -55], tree: [-10.5, -54], l1: [-6, -51.5], lawprotest: [-1.5, -61], l7: [-10.5, -61],
  l2: [-24.4, -30.9], troops: [-31, -27.5], market: [-23.4, -36.1], l8: [-31.8, -37.7],
  l3: [6.5, -9], massacre: [-2.5, -5], samadams: [7, -15.5], engraving: [-2.5, -15.5],
  oldsouth: [24.7, 11.3], teaparty: [32.5, 11.5], meeting: [28, 3.5],
  l4: [-24, 25.5], teaships: [-32, 27.5], tea: [-25, 18],
  l5: [-2.4, 38.6], gifts: [6, 39], edenton: [-2.5, 32.5], 'ride-south': [9, 41],
  'ride-north': [8, 62], l6: [3.5, 77], carpenters: [12.5, 77], geomap: [3, 82.5], timeline: [13, 82.5], trial: [8, 79]
};

// ---------------- props ----------------
function unionFlagGeo(h = 7) {   // the British Union flag of 1707 (crosses of St. George and St. Andrew)
  const g = [P(CYL(0.07, 0.09, h, 6), '#6b4f36', 0, h / 2, 0)], fy = h - 0.6, fx = 1.0;
  g.push(P(BOX(1.9, 1.2, 0.04), '#1f3a7a', fx, fy, 0), P(BOX(2.2, 0.16, 0.05), '#f4f1e6', fx, fy, 0, 0, 0, 0.56), P(BOX(2.2, 0.16, 0.05), '#f4f1e6', fx, fy, 0, 0, 0, -0.56));
  g.push(P(BOX(1.9, 0.32, 0.06), '#f4f1e6', fx, fy, 0), P(BOX(0.36, 1.2, 0.06), '#f4f1e6', fx, fy, 0), P(BOX(1.9, 0.18, 0.07), '#c0302a', fx, fy, 0), P(BOX(0.2, 1.2, 0.07), '#c0302a', fx, fy, 0));
  return M(g);
}
function tagNpc(g, role, pal) { g.userData.npcRole = role; if (pal) g.userData.npcPal = pal; return g; }
function personGeo(coat, hat = '#2a2622', skirt) {   // a Bostonian; with `skirt` a woman or girl in a cap
  if (skirt) return tagNpc(M([P(CYL(0.2, 0.34, 0.7, 7), skirt, 0, 0.35, 0), P(CYL(0.15, 0.2, 0.36, 6), coat, 0, 0.86, 0), P(new THREE.SphereGeometry(0.14, 6, 5), '#e0b890', 0, 1.15, 0), P(new THREE.SphereGeometry(0.15, 6, 4, 0, 6.3, 0, 1.6), '#f2eee2', 0, 1.2, 0)]), 'woman', 'l8-gown');
  return tagNpc(M([P(CYL(0.18, 0.24, 0.9, 6), coat, 0, 0.45, 0), P(new THREE.SphereGeometry(0.15, 6, 5), '#e0b890', 0, 1.05, 0), P(CYL(0.24, 0.24, 0.06, 3), hat, 0, 1.18, 0)]), 'man', 'l8-town');
}
function soldierGeo(coat, cuff, legs = '#e8e2d2') {   // a British regular: red coat, tricorne, musket on the shoulder
  return tagNpc(M([P(CYL(0.08, 0.08, 0.5, 5), legs, -0.09, 0.25, 0), P(CYL(0.08, 0.08, 0.5, 5), legs, 0.09, 0.25, 0), P(CYL(0.17, 0.26, 0.62, 6), coat, 0, 0.72, 0),
    P(BOX(0.1, 0.42, 0.12), coat, -0.25, 0.8, 0), P(BOX(0.1, 0.42, 0.12), coat, 0.25, 0.8, 0), P(BOX(0.12, 0.1, 0.14), cuff, -0.25, 0.6, 0), P(BOX(0.12, 0.1, 0.14), cuff, 0.25, 0.6, 0),
    P(BOX(0.36, 0.05, 0.05), '#f2eee2', 0, 0.8, 0.2, 0, 0, 0.7), P(new THREE.SphereGeometry(0.14, 6, 5), '#e0b890', 0, 1.15, 0), P(CYL(0.012, 0.016, 1.2, 4), '#4a3a2a', 0.27, 1.0, -0.05, 0.12, 0, 0),
    P(CYL(0.24, 0.24, 0.07, 3), '#1e1c1a', 0, 1.27, 0)]), 'soldier', 'l8-redcoat');
}
function brickHouseGeo(w, d, h, rnd, wall = '#9a4a32', roof = '#3a3e48') {   // a Boston brick or clapboard house, with chimneys
  const g = [P(BOX(w, h, d), wall, 0, h / 2, 0, 0, 0, 0, 1, 1, 1, 0.05, rnd)];
  for (const p of roofGeo(w, d, 1.4, roof)) { p.translate(0, h, 0); g.push(p); }
  g.push(P(BOX(0.6, 1.4, 0.6), '#7a3a2a', -w / 2 + 0.5, h + 0.9, 0), P(BOX(0.6, 1.4, 0.6), '#7a3a2a', w / 2 - 0.5, h + 0.9, 0));
  g.push(P(BOX(0.9, 1.7, 0.08), '#2a3a2a', 0, 0.85, d / 2 + 0.02));
  for (const sx of [-1, 1]) for (const fy of [0.45, 0.78]) g.push(P(BOX(0.55, 0.75, 0.06), '#e8e4da', sx * w * 0.3, h * fy, d / 2 + 0.03), P(BOX(0.42, 0.62, 0.07), '#2a3440', sx * w * 0.3, h * fy, d / 2 + 0.04));
  return M(g);
}
function towerHallGeo(w, d, h, rnd, { wall = '#9a4a32', trim = '#efe8d6', tower = 3.2, spire = 4.5, spireCol = '#efe8d6', lion = false } = {}) {   // a brick hall with a tower and spire (Old State House, Old South)
  const g = [P(BOX(w, h, d), wall, 0, h / 2, 0, 0, 0, 0, 1, 1, 1, 0.04, rnd)];
  for (const p of roofGeo(w, d, 2.2, '#3a3e48')) { p.translate(0, h, 0); g.push(p); }
  g.push(P(BOX(w + 0.1, 0.18, d + 0.1), trim, 0, h, 0));
  for (let i = -2; i <= 2; i++) g.push(P(BOX(0.6, 1.0, 0.06), '#e8e4da', i * w / 5.5, h * 0.62, d / 2 + 0.03), P(BOX(0.46, 0.86, 0.07), '#2a3440', i * w / 5.5, h * 0.62, d / 2 + 0.04));
  const tz = -d / 2 - 0.9, ty = h + 2.2;
  g.push(P(BOX(1.9, h + 1.4, 1.9), wall, 0, (h + 1.4) / 2, tz), P(BOX(1.5, tower, 1.5), trim, 0, h + 1.4 + tower / 2, tz), P(BOX(1.1, 1.0, 1.1), trim, 0, h + 1.4 + tower + 0.5, tz));
  g.push(P(new THREE.ConeGeometry(0.6, spire, 8), spireCol, 0, h + 1.4 + tower + 1.0 + spire / 2, tz));
  g.push(P(BOX(1.0, 1.9, 0.08), '#2a3a2a', 0, 0.95, d / 2 + 0.02));
  if (lion) g.push(P(BOX(0.7, 0.8, 0.2), '#c9a227', -1.0, ty, d / 2 + 0.1), P(BOX(0.7, 0.8, 0.2), '#e8e4da', 1.0, ty, d / 2 + 0.1));   // the lion (gold) and the unicorn (silver-white) on the gable
  return M(g);
}
function oldSouthGeo(rnd) {   // Old South Meeting House (1729): a brick hall with a tall white tower and spire on the street (south) front — not the later rebuilt steeple details, and no Gothic points. NPS Boston NHP.
  const brick = '#9a4a32', trim = '#efe8d6', wood = '#efe8d6';
  const w = 6.4, d = 5.0, h = 4.8;
  const g = [P(BOX(w, h, d), brick, 0, h / 2, 0, 0, 0, 0, 1, 1, 1, 0.04, rnd)];
  for (const p of roofGeo(w, d, 2.0, '#3a3e48')) { p.translate(0, h, 0); g.push(p); }
  g.push(P(BOX(w + 0.1, 0.16, d + 0.1), trim, 0, h, 0));
  for (let i = -2; i <= 2; i++) if (i) g.push(P(BOX(0.6, 1.15, 0.06), '#e8e4da', i * w / 6, h * 0.62, d / 2 + 0.03), P(BOX(0.46, 1.0, 0.07), '#2a3440', i * w / 6, h * 0.62, d / 2 + 0.04));
  g.push(P(BOX(1.15, 2.2, 0.08), '#2a3a2a', 0, 1.1, d / 2 + 0.03));
  const tz = d / 2 + 1.0;   // tower on the SOUTH front; brick to the eaves, then a long white belfry so the white stages read below the HUD at the approach
  g.push(P(BOX(2.4, h, 2.4), brick, 0, h / 2, tz, 0, 0, 0, 1, 1, 1, 0.03, rnd));
  g.push(P(BOX(1.15, 2.2, 0.08), '#2a3a2a', 0, 1.1, tz + 1.22));   // door in the tower
  g.push(P(BOX(2.15, 3.4, 2.15), wood, 0, h + 1.7, tz));
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const ox = Math.sin(a) * 1.09, oz = tz + Math.cos(a) * 1.09;
    g.push(P(BOX(a % Math.PI === 0 ? 1.0 : 0.08, 2.0, a % Math.PI === 0 ? 0.08 : 1.0), '#2a3440', ox, h + 1.7, oz));
  }
  g.push(P(BOX(1.5, 1.5, 1.5), wood, 0, h + 3.4 + 0.75, tz));
  g.push(P(new THREE.ConeGeometry(0.88, 5.2, 8), wood, 0, h + 3.4 + 1.5 + 2.6, tz));
  g.push(P(CYL(0.03, 0.03, 0.8, 4), '#c9a227', 0, h + 3.4 + 1.5 + 5.3, tz));
  return M(g);
}
function faneuilGeo(rnd) {   // Faneuil Hall as built in 1742 (before Bulfinch's 1806 enlargement): two storeys, an open ground-floor market arcade, a cupola in the centre of the roof, and Shem Drowne's gilded grasshopper vane. NPS Boston NHP.
  const brick = '#9a4a32', trim = '#efe8d6';
  const g = [P(BOX(7.4, 4.2, 4.4), brick, 0, 2.1, 0, 0, 0, 0, 1, 1, 1, 0.04, rnd)];
  for (const p of roofGeo(7.4, 4.4, 1.7, '#3a3e48')) { p.translate(0, 4.2, 0); g.push(p); }
  g.push(P(BOX(7.5, 0.14, 4.5), trim, 0, 2.2, 0));   // belt between market and hall
  // ground-floor arcade (seven bays) and upper hall windows
  for (let i = -3; i <= 3; i++) {
    g.push(P(BOX(0.7, 1.7, 0.08), '#2a2018', i * 0.95, 0.95, 2.22));
    g.push(P(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 8, 1, false, 0, Math.PI), '#2a2018', i * 0.95, 1.8, 2.22, 0, 0, Math.PI / 2));
    g.push(P(BOX(0.6, 1.0, 0.07), '#e8e4da', i * 0.95, 3.15, 2.23), P(BOX(0.46, 0.86, 0.07), '#2a3440', i * 0.95, 3.15, 2.24));
  }
  g.push(P(BOX(1.2, 2.0, 0.08), '#2a3a2a', 0, 1.0, 2.24));
  // central cupola (Bulfinch later moved it) and a simple gilded grasshopper
  g.push(P(new THREE.CylinderGeometry(0.7, 0.75, 1.5, 8), trim, 0, 6.4, 0));
  g.push(P(new THREE.ConeGeometry(0.78, 0.9, 8), trim, 0, 7.5, 0));
  g.push(P(CYL(0.03, 0.03, 0.7, 4), '#c9a227', 0, 8.1, 0));
  const gy = 8.5;
  g.push(P(BOX(0.55, 0.14, 0.12), '#c9a227', 0.1, gy, 0));             // body
  g.push(P(BOX(0.16, 0.12, 0.1), '#c9a227', 0.42, gy + 0.04, 0));      // head
  g.push(P(BOX(0.22, 0.04, 0.04), '#c9a227', -0.28, gy + 0.1, 0, 0.5, 0, 0));  // tail
  for (const z of [-0.1, 0.1]) g.push(P(BOX(0.04, 0.22, 0.04), '#c9a227', 0.05, gy - 0.14, z, 0.4, 0, 0));
  return M(g);
}
function carpentersHallGeo(rnd) {   // Carpenters' Hall: Georgian brick, a cross-shaped plan, a white cupola
  const g = [P(BOX(6, 4.2, 3.4), '#a5523a', 0, 2.1, 0, 0, 0, 0, 1, 1, 1, 0.04, rnd), P(BOX(3.4, 4.2, 6), '#a5523a', 0, 2.1, 0, 0, 0, 0, 1, 1, 1, 0.04, rnd)];
  for (const p of roofGeo(6, 3.4, 1.8, '#3a3e48')) { p.translate(0, 4.2, 0); g.push(p); }
  for (const p of roofGeo(3.4, 6, 1.8, '#3a3e48')) { p.rotateY(0); p.translate(0, 4.2, 0); g.push(p); }
  g.push(P(CYL(0.6, 0.7, 1.0, 8), '#f2eee2', 0, 6.3, 0), P(new THREE.SphereGeometry(0.62, 8, 5, 0, 6.3, 0, 1.6), '#f2eee2', 0, 6.8, 0), P(CYL(0.03, 0.03, 0.8, 4), '#c9a227', 0, 7.5, 0));
  g.push(P(BOX(1.2, 2.2, 0.08), '#f2eee2', 0, 1.1, 3.02), P(BOX(1.0, 2.0, 0.09), '#2a3a2a', 0, 1.0, 3.03), P(new THREE.ConeGeometry(1.0, 0.6, 3), '#f2eee2', 0, 2.6, 3.02, 0, 0, 0, 1.2, 1, 0.1));
  for (const sx of [-2.3, 2.3]) g.push(P(BOX(0.6, 1.1, 0.06), '#e8e4da', sx, 2.6, 1.73), P(BOX(0.46, 0.96, 0.07), '#2a3440', sx, 2.6, 1.74));
  return M(g);
}
function elmGeo(rnd) {   // the Liberty Tree: a great old elm, vase-shaped
  const g = [P(CYL(0.6, 0.85, 4.2, 8), '#5a4634', 0, 2.1, 0, 0, 0, 0, 1, 1, 1, 0.08, rnd)];
  for (const [a, l] of [[0, 3.4], [2.1, 3.0], [4.2, 3.2]]) g.push(P(CYL(0.22, 0.34, l, 6), '#5a4634', Math.cos(a) * 0.9, 4.9, Math.sin(a) * 0.9, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45));
  for (const [x, y, z, s] of [[0, 7.6, 0, 3.4], [2.0, 6.6, 1.2, 2.4], [-2.0, 6.8, -0.6, 2.5], [0.6, 6.4, -2.0, 2.3], [-0.8, 6.2, 2.0, 2.2]]) g.push(P(new THREE.IcosahedronGeometry(s, 1), '#5f8a3a', x, y, z, 0, 0, 0, 1, 0.75, 1, 0.25, rnd));
  return M(g);
}
function teaChestGeo() { return M([P(BOX(0.7, 0.55, 0.55), '#8a5a32', 0, 0.28, 0), P(BOX(0.72, 0.05, 0.57), '#3a2a1a', 0, 0.56, 0), P(BOX(0.3, 0.2, 0.02), '#e8dcc0', 0, 0.3, 0.29)]); }
// JOH-24 v2: true chamfered/beveled colonial hero props (0 extra draw calls — merged into statics via mergeAO cell:0, 0 PRNG calls)
function cBox(w, h, d, b = 0.025) {   // centered ExtrudeGeometry with real 45° chamfered bevels (exact outer w × h × d)
  const bv = Math.max(0.004, Math.min(b, w * 0.22, h * 0.22, d * 0.22));
  const hw = w / 2 - bv, hh = h / 2 - bv;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh); s.lineTo(hw, -hh); s.lineTo(hw, hh); s.lineTo(-hw, hh); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.002, d - 2 * bv), bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -(d - 2 * bv) / 2);
  return g;
}
function sentryBoxGeo() {   // King Street sentry box: stepped beveled stone plinth, true 3D recessed doorway (-z), cedar walls, cream trim, iron straps, hipped slate roof, brass finial
  const g = [
    P(cBox(1.18, 0.12, 1.18, 0.022), '#9a9488', 0, 0.06, 0),              // chamfered stone plinth base
    P(cBox(1.08, 0.07, 1.08, 0.018), '#b4ac9c', 0, 0.155, 0),             // beveled plinth cap
    P(cBox(0.92, 0.07, 0.92, 0.014), '#8a8276', 0, 0.225, 0),             // recessed stone floor step
    P(cBox(0.60, 0.05, 0.18, 0.010), '#a8a092', 0, 0.21, -0.49),          // projecting front threshold sill
    // True 3D recessed doorway cavity (solid back, left/right jamb walls, top header — no flat dark front panel)
    P(cBox(0.92, 1.82, 0.14, 0.020), '#a6764c', 0, 1.15, 0.39),           // warm cedar back wall
    // Full 5-wall deep shadowed interior doorway lining (#2c2219, tucked behind casings/lintel/sill, 10 tris vs 28 tris)
    P(new THREE.PlaneGeometry(0.54, 1.54), '#2c2219', 0, 1.03, 0.312, 0, Math.PI, 0),
    P(new THREE.PlaneGeometry(0.73, 1.54), '#2c2219', -0.262, 1.03, -0.05, 0, Math.PI / 2, 0),
    P(new THREE.PlaneGeometry(0.73, 1.54), '#2c2219', 0.262, 1.03, -0.05, 0, -Math.PI / 2, 0),
    P(new THREE.PlaneGeometry(0.53, 0.73), '#2c2219', 0, 1.794, -0.05, Math.PI / 2, 0, 0),
    P(new THREE.PlaneGeometry(0.53, 0.73), '#2c2219', 0, 0.266, -0.05, -Math.PI / 2, 0, 0),
    P(cBox(0.19, 1.82, 0.78, 0.020), '#a6764c', -0.365, 1.15, -0.07),     // left cedar jamb wall
    P(cBox(0.19, 1.82, 0.78, 0.020), '#a6764c', 0.365, 1.15, -0.07),      // right cedar jamb wall
    P(cBox(0.58, 0.26, 0.14, 0.018), '#a6764c', 0, 1.93, -0.39),          // front doorway header wall
    // Cream chamfered trim & corner pilasters (front doorway kept open)
    P(cBox(0.98, 0.11, 0.10, 0.014), '#efe8d6', 0, 0.26, 0.44),           // rear baseboard trim
    P(cBox(0.10, 0.11, 0.94, 0.014), '#efe8d6', -0.44, 0.26, 0.01),       // left baseboard trim
    P(cBox(0.10, 0.11, 0.94, 0.014), '#efe8d6', 0.44, 0.26, 0.01),        // right baseboard trim
    P(cBox(0.08, 1.56, 0.09, 0.014), '#efe8d6', -0.29, 1.04, -0.45),      // left doorway casing
    P(cBox(0.08, 1.56, 0.09, 0.014), '#efe8d6', 0.29, 1.04, -0.45),       // right doorway casing
    P(cBox(0.70, 0.10, 0.10, 0.016), '#efe8d6', 0, 1.83, -0.46),          // chamfered doorway lintel
    P(cBox(0.99, 0.12, 0.99, 0.018), '#efe8d6', 0, 2.02, 0),              // beveled eaves frieze trim
    P(cBox(1.08, 0.09, 1.08, 0.020), '#efe8d6', 0, 2.11, 0),              // stepped beveled cornice lip
    P(cBox(1.18, 0.08, 1.18, 0.022), '#424a58', 0, 2.18, 0),              // beveled slate eave skirt
    P(new THREE.ConeGeometry(0.84, 0.56, 4), '#4e5868', 0, 2.50, 0, 0, Math.PI / 4, 0), // hipped slate roof
    P(cBox(0.22, 0.06, 0.22, 0.014), '#3d4452', 0, 2.74, 0),              // beveled roof apex cap
    P(CYL(0.06, 0.11, 0.12, 8), '#c9a227', 0, 2.82, 0),                   // brass finial collar
    P(new THREE.SphereGeometry(0.075, 8, 5), '#e2be44', 0, 2.93, 0),      // gilded brass finial ball
  ];
  for (const sx of [-0.44, 0.44]) for (const sz of [-0.44, 0.44]) g.push(P(cBox(0.10, 1.84, 0.10, 0.016), '#efe8d6', sx, 1.12, sz)); // chamfered corner pilasters
  for (const sx of [-0.47, 0.47]) g.push(P(cBox(0.045, 0.07, 0.24, 0.008), '#3a3a40', sx, 1.38, -0.24), P(cBox(0.045, 0.07, 0.24, 0.008), '#3a3a40', sx, 0.66, -0.24)); // forged iron side straps
  for (const y of [0.60, 1.48]) {
    g.push(P(cBox(0.95, 0.055, 0.07, 0.010), '#825a38', 0, y, 0.445));    // rear timber rail band
    for (const sx of [-0.455, 0.455]) g.push(P(cBox(0.07, 0.055, 0.90, 0.010), '#825a38', sx, y, 0.0)); // side timber rail bands
  }
  return M(g);
}
function postWagonGeo() {   // Faneuil Hall post rider's wagon: warm honey/golden oak chamfered body, cream rail caps, stakes, draw shafts, bench, mail chest & spoked wheels
  const g = [
    P(cBox(1.44, 0.14, 2.36, 0.022), '#a87638', 0, 0.62, 0),              // honey-oak under-chassis frame
    P(cBox(1.64, 0.12, 2.50, 0.022), '#c89450', 0, 0.74, 0),              // stepped golden-oak cargo deck
    P(cBox(1.54, 0.11, 0.17, 0.018), '#7a5228', 0, 0.46, 0.80),           // front axle bolster
    P(cBox(1.54, 0.11, 0.17, 0.018), '#7a5228', 0, 0.46, -0.80),          // rear axle bolster
    P(cBox(1.68, 0.42, 0.10, 0.018), '#efe8d6', 0, 1.00, 1.20),           // cream chamfered rear headboard
    P(cBox(1.68, 0.42, 0.10, 0.018), '#efe8d6', 0, 1.00, -1.20),          // cream chamfered front footboard
    P(cBox(1.46, 0.10, 0.36, 0.018), '#a87638', 0, 1.12, -0.92),          // honey-oak driver's bench
    P(cBox(1.48, 0.06, 0.38, 0.016), '#d9aa62', 0, 1.19, -0.92),          // beveled golden seat cushion
    P(cBox(0.76, 0.48, 0.56, 0.022), '#b87e42', -0.22, 1.04, 0.42),       // warm oak colonial mail chest
    P(cBox(0.81, 0.09, 0.61, 0.022), '#8f5e2e', -0.22, 1.32, 0.42),       // beveled mail chest lid
    P(cBox(0.08, 0.06, 0.61, 0.010), '#c9a227', -0.44, 1.06, 0.42),       // brass chest strap left
    P(cBox(0.08, 0.06, 0.61, 0.010), '#c9a227', 0.00, 1.06, 0.42),        // brass chest strap right
    P(cBox(0.12, 0.09, 0.05, 0.008), '#e2be44', -0.22, 1.22, 0.14),       // brass clasp plate
    P(cBox(0.50, 0.34, 0.44, 0.018), '#cfa062', 0.34, 0.97, 0.12, 0, 0.2, 0),  // golden supply crate
    P(cBox(0.54, 0.06, 0.48, 0.014), '#a87638', 0.34, 1.16, 0.12, 0, 0.2, 0),  // beveled crate lid
  ];
  for (const sx of [-0.78, 0.78]) {
    g.push(
      P(cBox(0.10, 0.46, 2.50, 0.018), '#d4a05c', sx, 1.02, 0),           // warm golden-oak sideboard
      P(cBox(0.14, 0.075, 2.54, 0.016), '#efe8d6', sx, 1.275, 0),         // cream chamfered rail cap
      P(cBox(0.09, 0.09, 1.12, 0.016), '#a87638', sx * 0.58, 0.56, -1.72, 0.08, 0, 0), // chamfered draw shaft
      P(CYL(0.042, 0.042, 0.10, 6), '#3a3430', sx * 0.58, 0.515, -2.26, Math.PI / 2, 0, 0), // iron shaft hitch tip
    );
    for (const sz of [-1.06, -0.35, 0.35, 1.06]) g.push(P(cBox(0.095, 0.58, 0.095, 0.016), '#a87638', sx, 1.08, sz)); // chamfered corner stakes
  }
  for (const [wx, wz] of [[0.86, 0.80], [-0.86, 0.80], [0.86, -0.80], [-0.86, -0.80]]) {
    g.push(
      P(new THREE.TorusGeometry(0.41, 0.055, 5, 12), '#3a3430', wx, 0.46, wz, 0, Math.PI / 2, 0), // iron-rimmed tire
      P(new THREE.TorusGeometry(0.37, 0.036, 5, 12), '#a87638', wx, 0.46, wz, 0, Math.PI / 2, 0), // honey-oak felloe rim
      P(CYL(0.085, 0.085, 0.16, 8), '#7a5228', wx, 0.46, wz, 0, 0, Math.PI / 2),                 // wheel hub
    );
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      g.push(P(CYL(0.024, 0.024, 0.72, 5), '#c89450', wx, 0.46, wz, a, 0, 0));                   // 6 golden-oak spokes
    }
  }
  return M(g);
}
function sheepGeo() { return M([P(new THREE.SphereGeometry(0.42, 7, 5), '#ece6d6', 0, 0.55, 0, 0, 0, 0, 1, 0.85, 1.35), P(new THREE.SphereGeometry(0.16, 6, 4), '#3a3530', 0, 0.68, 0.56), ...[[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.3], [0.2, 0.3]].map(([x, z]) => P(CYL(0.05, 0.05, 0.36, 4), '#3a3530', x, 0.18, z))]); }
function broadsideTex(title, lines) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.save(); x.scale(1, 256 / 320);
  x.fillStyle = '#efe4c8'; x.fillRect(0, 0, 256, 320); x.fillStyle = '#2a2018'; x.textAlign = 'center';
  x.font = 'bold 30px Georgia, serif'; x.fillText(title, 128, 52); x.fillRect(30, 68, 196, 3);
  x.font = '20px Georgia, serif'; lines.forEach((l, i) => x.fillText(l, 128, 112 + i * 34));
  x.restore(); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshLambertMaterial({ map: tex })); m.userData.noMerge = true; return m;
}

// ---------------- build ----------------
export function buildBoston({ mergeAO, rings: ringDefs, matLabels = {} }) {
  const rnd = rng(17651774);
  const scene = new THREE.Scene(); scene.name = 'boston74';
  const SKY_TOP = new THREE.Color('#6a9ccc'), SKY_H = new THREE.Color('#e8e6e0');
  scene.fog = new THREE.Fog(SKY_H, 90, 300);
  { const geo = new THREE.SphereGeometry(500, 24, 12); const n = geo.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color(), LOW = new THREE.Color('#9aa0a0');
    for (let i = 0; i < n; i++) { const y = geo.attributes.position.getY(i) / 500; if (y < 0) c.copy(SKY_H).lerp(LOW, Math.min(1, -y * 6)); else c.copy(SKY_H).lerp(SKY_TOP, Math.pow(y, 0.6)); col.set([c.r, c.g, c.b], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.name = 'sky'; sky.userData.noMerge = true; sky.renderOrder = -10; scene.add(sky); scene.userData.sky = sky; }
  const hemi = new THREE.HemisphereLight('#f2f0ff', '#857a6a', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0dc', 2.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun);
  const lam = new THREE.MeshLambertMaterial({ vertexColors: true });

  const C = k => new THREE.Color(k);
  const GREEN = C('#6f8a48'), OLIVE = C('#8a8a5a'), SAND = C('#c8b898'), PATHC = C('#9a8a78'), COBBLE = C('#8a847a'), SHALLOW = C('#5a8a98'), DEEP = C('#1f4458'), SNOW = C('#f2f2f0');
  const terrColor = (x, z, c) => {
    const h = groundH(x, z);
    if (h < WATER_Y) { c.copy(DEEP).lerp(SHALLOW, smooth(-3.0, -0.8, h)); return c; }
    const f = 0.5 + 0.5 * Math.sin(x * 0.19 + z * 0.13);
    c.copy(GREEN).lerp(OLIVE, 0.3 + 0.3 * f);
    c.multiplyScalar(0.93 + 0.09 * Math.sin(x * 0.23) * Math.cos(z * 0.19));
    c.lerp(SAND, 1 - smooth(0.2, 0.75, h));
    const pd = pathDist(x, z); c.lerp(z < RIVER_S ? COBBLE : PATHC, (1 - smooth(1.2, 2.8, pd)) * 0.75);
    const dk = Math.hypot(x - STATIONS.kingstreet.x, z - STATIONS.kingstreet.z); if (dk < 12) c.lerp(SNOW, 0.75 * smooth(12, 7, dk) * (0.7 + 0.3 * f));   // snow on King Street, March 1770
    return c; };
  const terrNormals = geo => { const p = geo.attributes.position, n = p.count, nrm = new Float32Array(n * 3), e = 0.5, v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { const x = p.getX(i), z = p.getZ(i); v.set(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize(); nrm.set([v.x, v.y, v.z], i * 3); }
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); };
  const terrain = new THREE.Group(); terrain.name = 'terrain'; scene.add(terrain);
  { const terrGeos = [];
    for (let tx = 0; tx < 4; tx++) for (let tz = 0; tz < 4; tz++) { const W = 46, D = 46, geo = new THREE.PlaneGeometry(W, D, 40, 40); geo.rotateX(-Math.PI / 2); geo.translate(-92 + W * (tx + 0.5), 0, -92 + D * (tz + 0.5));
      const p = geo.attributes.position, n = p.count, col = new Float32Array(n * 3), c = new THREE.Color();
      for (let i = 0; i < n; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundH(x, z)); terrColor(x, z, c); col.set([c.r, c.g, c.b], i * 3); }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); terrNormals(geo); terrGeos.push(geo); }
    const mGeo = M(terrGeos); terrGeos.forEach(g => g.dispose()); mGeo.computeBoundingSphere();
    const t = new THREE.Mesh(mGeo, lam); t.receiveShadow = true; t.name = 'terrain-tile'; t.userData.noMerge = true; terrain.add(t); }
  { const g = new THREE.PlaneGeometry(1000, 1000); g.rotateX(-Math.PI / 2); const f = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#1f4458' })); f.position.y = -3.05; f.userData.noMerge = true; f.name = 'river-bed'; scene.add(f); }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000, 1, 1), new THREE.MeshLambertMaterial({ color: '#3a7088', transparent: true, opacity: 0.82, depthWrite: false }));
  water.geometry.rotateX(-Math.PI / 2); water.position.y = WATER_Y; water.userData.noMerge = true; water.renderOrder = 2; water.name = 'water'; scene.add(water);

  const statics = new THREE.Group(); statics.name = 'statics'; scene.add(statics);
  const add = (geo, x, z, ry = 0, s = 1, cast = true, y = null) => { const m = new THREE.Mesh(geo, lam); m.position.set(x, y == null ? groundH(x, z) : y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = cast; m.receiveShadow = true; statics.add(m); return m; };
  const colliders = { out: [], cave: [] };
  const circ = (x, z, r) => { const c = { type: 'c', x, z, r }; colliders.out.push(c); return c; };
  const box = (x0, x1, z0, z1, tag) => { const b = { type: 'b', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, tag }; colliders.out.push(b); return b; };
  const camOcc = [];
  const occBox = (x0, x1, z0, z1, y1) => camOcc.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y0: -5, y1 });
  const occC = (x, z, r, y1, y0 = -5) => camOcc.push({ x, z, r, y0, y1 });
  const labels = [], gy = (x, z) => groundH(x, z);
  const building = (geo, x, z, ry, w, d, h) => { add(geo, x, z, ry); const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2; box(x - hx, x + hx, z - hz, z + hz); occBox(x - hx, x + hx, z - hz, z + hz, gy(x, z) + h + 1); };
  const figure = (geo, x, z, face, s = 1) => {   // v3.5.2: register a person for instancing (world/npcs.js)
    const people = scene.userData.people || (scene.userData.people = []);
    people.push({ role: (geo && geo.userData && geo.userData.npcRole) || 'man', pal: geo && geo.userData && geo.userData.npcPal, x, z, face, s });
    circ(x, z, 0.3);
  };
  const line = (geoFn, x0, z0, x1, z1, n, face) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; figure(geoFn(i), x, z, face); } };
  const poster = (title, lines, x, z, ry, y = 1.7) => { const m = broadsideTex(title, lines); m.position.set(x, gy(x, z) + y, z); m.rotation.y = ry; m.name = 'broadside'; scene.add(m); return m; };
  const REDCOAT = () => soldierGeo('#b22222', '#e8d27a');   // 29th Regiment of Foot (yellow facings)
  const TOWN = i => personGeo(['#4a3a2a', '#2a3a5a', '#5a2a2a', '#3a4a3a', '#6a5a44'][i % 5], '#2a2622', i % 3 === 1 ? ['#6a3a3a', '#3a4a6a', '#7a6a4a'][i % 3] : null);
  // v3.12: dress a wharf (it runs west from the shore at sx, half-width hw, length len): bollards along both edges, cargo
  // stacked at the landward end and along the south edge, rope coils by the bollards, a handcart. None of it is on land paths.
  const bollardSpots = [];
  const wharfCargo = (sx, cz, hw, len, kind) => {
    const r2 = rng(kind === 'long' ? 1768 : 1773);
    for (let x = sx - 1.2; x > sx - len; x -= 2.6) for (const s of [-1, 1]) bollardSpots.push([x, cz + s * (hw - 0.22)]);
    const long = kind === 'long', x0 = long ? sx - 15.2 : sx - 2.2, n = long ? 2 : 5;   // Long Wharf: past its warehouses
    for (let i = 0; i < n; i++) { const x = x0 - i * 2.4 - r2() * 0.4, z = long ? cz + (i % 2 ? 0.6 : -0.6) : cz - hw + 0.75; const k = (i + (long ? 1 : 0)) % 3;
      add(k === 0 ? hogsheadGeo() : k === 1 ? baleGeo() : crateGeo('#8a6a48'), x, z, r2() * 0.6, 0.9, true, 0.17);
      if (k === 1) add(baleGeo(), x + 0.1, z, r2() * 0.4, 0.85, true, 0.17 + 0.55); }
    for (let i = 0; i < 3; i++) add(ropeCoilGeo(), (long ? sx - 3.6 : sx - 2.4) - i * (long ? 4.2 : 5.2), long ? cz - hw + 0.4 : cz + hw - 0.55, 0, 1, true, 0.17);
    add(handcartGeo(), long ? sx - 18.6 : sx - 1.5 - len * 0.55, long ? cz : cz + 0.2, 0.2, 0.9, true, 0.17);
  };
  const wharf = (x0, x1, z0, z1) => { add(M([P(BOX(x1 - x0, 0.25, z1 - z0), '#7a6448', 0, 0, 0), ...Array.from({ length: Math.round((x1 - x0) / 2) }, (_, i) => P(CYL(0.15, 0.15, 3, 5), '#5a4632', -(x1 - x0) / 2 + 1 + i * 2, -1.4, (z1 - z0) / 2))]), (x0 + x1) / 2, (z0 + z1) / 2, 0, 1, true, 0.05); };

  // ===== 1 · The Liberty Tree, 1765: the great elm at Hanover Square, broadsides nailed to the trunk, houses around
  { const { x: cx, z: cz } = STATIONS.libertytree, tx = cx - 4.5, tz = cz + 2;
    add(elmGeo(rnd), tx, tz); circ(tx, tz, 1.0); occC(tx, tz, 3.2, gy(tx, tz) + 9, gy(tx, tz) + 4);
    poster('LIBERTY,', ['PROPERTY,', 'and', 'NO STAMPS.'], tx + 0.92, tz, Math.PI / 2, 1.8);
    poster('STAMP', ['ACT', 'REPEALED', '1766'], tx - 0.92, tz, -Math.PI / 2, 2.2);
    add(M([P(CYL(0.08, 0.1, 6, 6), '#6b4f36', 0, 3, 0), P(BOX(0.5, 0.3, 0.06), '#e8d9a8', 0.3, 5.7, 0)]), tx + 2.6, tz - 2.6);   // a flagstaff on the tree (the Sons raised a flag here when they met)
    for (const [hx, hz, ry, wall] of [[cx + 9, cz + 1, -Math.PI / 2, '#9a4a32'], [cx + 9, cz - 6, -Math.PI / 2, '#b8a888'], [cx - 13, cz + 6, Math.PI / 2, '#8a8478'], [cx + 3, cz + 10, Math.PI, '#9a4a32']]) building(brickHouseGeo(4, 3.4, 3.4, rnd, wall), hx, hz, ry, 4, 3.4, 5.4);
    line(TOWN, cx - 1, cz + 4, cx + 2, cz + 5.5, 3, [tx, tz]);
    labels.push([STATIONS.libertytree, '1 · The Liberty Tree, 1765', 'Hanover Square · the Stamp Act']);
  }
  // ===== 2 · Long Wharf, October 1768: warehouses and shops along the wharf, troop ships, redcoats coming ashore
  { const { x: cx, z: cz } = STATIONS.longwharf, sx = SHORE_X(cz);
    wharf(sx - 20, sx + 1.5, cz - 1.6, cz + 1.6);
    for (let i = 0; i < 4; i++) add(M([P(BOX(2.6, 2.2, 2.2), i % 2 ? '#9a4a32' : '#8a7a62', 0, 1.1, 0), ...roofGeo(2.6, 2.2, 0.9, '#3a3e48').map(p => p.translate(0, 2.2, 0))]), sx - 3 - i * 3.6, cz + 0.5, Math.PI / 2, 1, true, 0.15);   // warehouses on the wharf
    // v3.12: a troop transport (a three-masted merchant ship) moored along the north side, a Royal Navy warship off the wharf
    add(ship1770Geo('ship'), sx - 12, cz + 4.2, -Math.PI / 2, 0.6, true, WATER_Y); occBox(sx - 19, sx - 5, cz + 2.4, cz + 6, WATER_Y + 4.5);
    add(ship1770Geo('warship', { hull: '#1e1a18', strake: '#c09a40' }), sx - 13, cz - 9.5, -Math.PI / 2 + 0.06, 0.55, true, WATER_Y); occBox(sx - 22, sx - 4, cz - 12, cz - 7, WATER_Y + 5);
    add(longboatGeo('#6a4a30'), sx - 4.5, cz - 2.9, -Math.PI / 2 + 0.15, 0.8, true, WATER_Y - 0.05);   // a ship's boat bringing troops ashore
    wharfCargo(sx, cz, 1.6, 15.5, 'long');
    add(unionFlagGeo(6), cx - 6, cz + 3.5);
    add(M([P(CYL(0.08, 0.11, 11.5, 6), '#5a3d24', 0, 5.75, 0), P(BOX(2.0, 0.7, 0.06), '#b82424', 1.0, 11.0, 0)]), sx - 1.5, cz + 2.4);
    line(() => REDCOAT(), cx - 8, cz - 2.5, cx - 3, cz - 2.5, 5, [cx + 10, cz]);
    building(brickHouseGeo(5, 3.6, 3.2, rnd, '#8a7a62'), cx + 6, cz + 6, Math.PI, 5, 3.6, 5.2);
    building(brickHouseGeo(4, 3.4, 3.2, rnd, '#9a4a32'), cx + 7.5, cz - 4, -Math.PI / 2, 4, 3.4, 5.2);
    add(barrelGeo(), cx - 3.5, cz + 3.8); add(barrelGeo(), cx - 2.8, cz + 4.4); add(crateGeo('#8a6a48'), cx - 4.2, cz + 4.6, 0.3); box(cx - 4.9, cx - 2.2, cz + 3.2, cz + 5.2);
    add(M([P(CYL(0.12, 0.14, 4.2, 6), '#6b4f36', 0, 2.1, 0), P(BOX(0.12, 0.12, 3.2), '#6b4f36', 0, 3.8, 1.4, 0.7, 0, 0), P(CYL(0.03, 0.03, 2.0, 4), '#3a3a3a', 0, 2.4, 2.4)]), sx - 10, cz + 0.2, 0);   // a timber hoist on the wharf
    labels.push([STATIONS.longwharf, '2 · Long Wharf, 1768', 'redcoats land · homespun and boycotts']);
  }
  // ===== 3 · King Street, March 5, 1770: the Old State House at the head of the street, the Custom House, the sentry box, snow
  { const { x: cx, z: cz } = STATIONS.kingstreet;
    building(towerHallGeo(6, 4, 4.2, rnd, { lion: true, tower: 2.6, spire: 2.2 }), cx + 2, cz + 9, Math.PI, 6, 6.2, 11);   // the Old State House (tower behind, lion and unicorn facing the street)
    building(brickHouseGeo(5.5, 3.6, 3.8, rnd, '#8a5a42'), cx - 8, cz + 2, Math.PI / 2, 5.5, 3.6, 5.8);   // the Custom House
    add(sentryBoxGeo(), cx - 5.6, cz + 4.6); box(cx - 6.19, cx - 5.01, cz + 4.01, cz + 5.19);   // the sentry box (JOH-24 v2 chamfered + recessed doorway; collider widened to ±0.59 m)
    // v3.5.3: Private White stands in front of the box (not inside it); the other regulars form up along the street, clear of the collider
    figure(REDCOAT(), cx - 5.6, cz + 3.4, [cx + 6, cz + 3]);
    line(() => REDCOAT(), cx - 6.0, cz + 0.5, cx - 6.15, cz + 2.7, 5, [cx + 6, cz + 3]);
    for (const [hx, hz, ry] of [[cx + 11, cz - 2, -Math.PI / 2], [cx + 11, cz - 9, -Math.PI / 2], [cx - 9, cz - 8, Math.PI / 2]]) building(brickHouseGeo(4, 3.4, 3.4, rnd, rnd() > 0.5 ? '#9a4a32' : '#b8a888'), hx, hz, ry, 4, 3.4, 5.4);
    add(M([P(BOX(1.4, 0.06, 1.0), '#f2f2f0', 0, 0.03, 0)]), cx - 1.5, cz + 3.6, 0.4, 1, false);   // a snow drift
    add(M([P(CYL(0.07, 0.09, 12.5, 6), '#5a3d24', 0, 6.25, 0), P(BOX(1.8, 0.65, 0.06), '#c99a27', 0.9, 12.0, 0)]), cx + 7.2, cz + 9.2);
    labels.push([STATIONS.kingstreet, '3 · King Street, March 5, 1770', 'the Old State House · the Boston Massacre']);
  }
  // ===== 4 · The Old South Meeting House, December 16, 1773: brick, with its tall white steeple; a crowd at the doors
  { const { x: cx, z: cz } = STATIONS.oldsouth;
    building(oldSouthGeo(rnd), cx + 1, cz + 8.5, Math.PI, 6.4, 7.2, 18);
    line(TOWN, cx - 4, cz + 4.4, cx + 5, cz + 4.4, 7, [cx + 1, cz + 8]);
    for (const [hx, hz, ry] of [[cx + 10, cz + 2, -Math.PI / 2], [cx - 9, cz + 5, Math.PI / 2]]) building(brickHouseGeo(4, 3.4, 3.4, rnd, '#b8a888'), hx, hz, ry, 4, 3.4, 5.4);
    poster('TEA!', ['A meeting at', 'the Old South,', 'Dec. 16, 1773'], cx - 4.4, cz + 6, 0.2, 1.6);
    labels.push([STATIONS.oldsouth, '4 · The Old South Meeting House', 'December 16, 1773']);
  }
  // ===== 5 · Griffin's Wharf: the Dartmouth, Eleanor, and Beaver; tea chests on the deck, the dock, and in the water
  { const { x: cx, z: cz } = STATIONS.griffins, sx = SHORE_X(cz);
    wharf(sx - 14, sx + 1.5, cz - 1.4, cz + 1.4);
    // v3.12: the Dartmouth and the Eleanor (ships) tied up on either side of the wharf, the Beaver (a brig) beyond them
    const ships = [['ship', sx - 7.5, cz + 3.6, 'Dartmouth'], ['ship', sx - 7.5, cz - 3.6, 'Eleanor'], ['brig', sx - 17.5, cz + 3.4, 'Beaver']];
    for (const [k, x, z, n] of ships) { add(ship1770Geo(k, { upper: n === 'Eleanor' ? '#3a3a40' : '#4a3424' }), x, z, -Math.PI / 2, 0.55, true, WATER_Y); occBox(x - 6.5, x + 6.5, z - 2, z + 2, WATER_Y + 4); const sp = labelSprite(n, 4); sp.position.set(x, 8.2, z); sp.name = 'ship-label'; scene.add(sp); }
    wharfCargo(sx, cz, 1.4, 12.5, 'griffin');
    { const tcg = teaChestGeo(), fList = []; for (let i = 0; i < 9; i++) fList.push([sx - 3 - rnd() * 14, WATER_Y - 0.25, cz + (rnd() - 0.5) * 9, rnd() * 3]);
      for (let i = 0; i < 4; i++) { const tx = cx - 4.5 + (i % 2) * 0.8, tz = cz + 2.8 + Math.floor(i / 2) * 0.62; fList.push([tx, gy(tx, tz), tz, 0.1]); }
      const tcm = new THREE.InstancedMesh(tcg, lam, fList.length), o = new THREE.Object3D(); fList.forEach(([x, y, z, ry], idx) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(1); o.updateMatrix(); tcm.setMatrixAt(idx, o.matrix); }); tcm.receiveShadow = true; tcm.userData.noMerge = true; tcm.name = 'tea-chests'; scene.add(tcm); }
    box(cx - 5, cx - 3.3, cz + 2.4, cz + 4.1);
    add(M([P(CYL(0.08, 0.11, 12.0, 6), '#5a3d24', 0, 6.0, 0), P(BOX(2.2, 0.08, 0.08), '#5a3d24', 0, 10.2, 0), P(BOX(1.8, 0.65, 0.06), '#2a5a8a', 0.9, 11.4, 0)]), sx - 1.5, cz - 2.4);
    line(i => personGeo(['#5a4a3a', '#3a3a4a', '#6a4a2a'][i % 3], '#3a3026'), cx - 6, cz - 3, cx - 3, cz - 4.5, 3, [sx - 6, cz]);   // protesters (simplified; the disguises were rough blankets and soot)
    labels.push([STATIONS.griffins, "5 · Griffin's Wharf, 1773", 'the Boston Tea Party']);
  }
  // ===== 6 · Faneuil Hall, 1774: the market hall with its grasshopper vane; sheep and rice barrels sent for the closed port
  { const { x: cx, z: cz } = STATIONS.faneuil;
    building(faneuilGeo(rnd), cx - 1, cz + 7.5, Math.PI, 7.4, 4.4, 9.2);
    { const sg = sheepGeo(), sm = new THREE.InstancedMesh(sg, lam, 5), o = new THREE.Object3D(); for (let i = 0; i < 5; i++) { const sx2 = cx + 6 + (i % 3) * 1.2, sz2 = cz - 4 + Math.floor(i / 3) * 1.4; o.position.set(sx2, gy(sx2, sz2), sz2); o.rotation.set(0, rnd() * 6.28, 0); o.scale.setScalar(1); o.updateMatrix(); sm.setMatrixAt(i, o.matrix); } sm.castShadow = true; sm.receiveShadow = true; sm.userData.noMerge = true; sm.name = 'sheep'; scene.add(sm); }
    add(M([P(CYL(0.07, 0.09, 12.0, 6), '#5a3d24', 0, 6.0, 0), P(BOX(1.8, 0.65, 0.06), '#c99a27', 0.9, 11.5, 0)]), cx + 4.8, cz + 7.5);
    box(cx + 5.2, cx + 9.4, cz - 4.8, cz - 1.8);
    for (let i = 0; i < 3; i++) add(barrelGeo(), cx - 7 + i * 0.8, cz - 3); box(cx - 7.6, cx - 4.8, cz - 3.6, cz - 2.4);   // rice from South Carolina
    add(postWagonGeo(), cx + 11, cz + 6.5, 0.1); box(cx + 9.95, cx + 12.05, cz + 4.14, cz + 7.86);   // the post rider's wagon (JOH-24 v2 honey-oak chamfered; tight collider covers shaft hitch tips & wheels)
    line(TOWN, cx - 3, cz + 3.6, cx + 2, cz + 3.6, 4, [cx, cz]);
    // a British warship closing the harbor (the Boston Port Act, June 1, 1774)
    add(shipGeo('nao', 'square', { flag: 'britain', furled: true }), SHORE_X(cz) - 14, cz, -Math.PI / 2, 0.8, true, WATER_Y - 0.15); occBox(SHORE_X(cz) - 21, SHORE_X(cz) - 7, cz - 3, cz + 3, WATER_Y + 5);
    labels.push([STATIONS.faneuil, '6 · Faneuil Hall, 1774', 'the port is closed · the colonies help']);
  }
  // ===== 7 · Philadelphia, September 1774: Carpenters' Hall in its courtyard off Chestnut Street; delegates arriving
  { const { x: cx, z: cz } = STATIONS.gate;
    building(carpentersHallGeo(rnd), cx, cz + 13, Math.PI, 6, 6, 7.8);
    for (const [hx, hz, ry] of [[cx + 11, cz + 4, -Math.PI / 2], [cx - 11, cz + 4, Math.PI / 2], [cx + 11, cz + 13, -Math.PI / 2], [cx - 11, cz + 13, Math.PI / 2]]) building(brickHouseGeo(4.4, 3.6, 3.8, rnd, '#a5523a'), hx, hz, ry, 4.4, 3.6, 5.8);
    line(i => personGeo(['#2a2a3a', '#4a3a2a', '#5a2a2a', '#3a4a5a'][i % 4]), cx - 4, cz + 7, cx + 4, cz + 7, 5, [cx, cz + 13]);
    add(M([P(BOX(0.12, 1.0, 14), '#2a2a2a', 0, 0.5, 0)]), cx - 7, cz - 2, 0, 1, false); add(M([P(BOX(0.12, 1.0, 14), '#2a2a2a', 0, 0.5, 0)]), cx + 7, cz - 2, 0, 1, false);   // iron railings of the court
    box(cx - 7.2, cx - 6.8, cz - 9, cz + 5); box(cx + 6.8, cx + 7.2, cz - 9, cz + 5);
    labels.push([STATIONS.gate, "7 · Carpenters' Hall, 1774", 'the First Continental Congress · the Trial']);
  }

  // ===== scatter: elms and maples along the streets and on the hill, a few rocks, grass tufts
  const near = (x, z, pad) => { for (const k in STATIONS) { const s = STATIONS[k]; if (Math.hypot(x - s.x, z - s.z) < s.r + pad) return true; } return false; };
  const blocked = (x, z, pad) => { for (const c of colliders.out) { if (c.type === 'c' && Math.hypot(x - c.x, z - c.z) < c.r + pad) return true; if (c.type === 'b' && Math.abs(x - c.x) < c.hx + pad && Math.abs(z - c.z) < c.hz + pad) return true; } return false; };
  const spots = (count, ok, minPath = 3, pad = 1.5) => { const out = []; let guard = 0; while (out.length < count && guard++ < count * 80) {
      const x = -92 + rnd() * 184, z = -92 + rnd() * 184, h = groundH(x, z);
      if (h < 0.15 || pathDist(x, z) < minPath || near(x, z, 2) || blocked(x, z, pad) || !ok(x, z, h)) continue; out.push([x, z]); } return out; };
  const inst = (geo, list, cast, name) => { const m = new THREE.InstancedMesh(geo, lam, list.length), o = new THREE.Object3D(); list.forEach(([x, z, s], i) => { o.position.set(x, groundH(x, z) - 0.05, z); o.rotation.set(0, rnd() * 6.28, 0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); jitterInst(m); m.castShadow = cast; m.receiveShadow = true; m.userData.noMerge = true; m.name = name; scene.add(m); return m; };
  // Keep scatter houses and trees off the start-pad lane (south of the Liberty Tree
  // at -6,-64). A house at ~6 m used to leave less than 4 m of walkable clearance,
  // so the input test's open-spot search had to step east toward the brick house.
  const START_PAD = [-6, -64], START_CLEAR = 10;
  const offStart = (x, z) => Math.hypot(x - START_PAD[0], z - START_PAD[1]) >= START_CLEAR;
  // town houses fill the blocks between stations (Boston was a crowded port of about 16,000 people)
  const houses = spots(46, (x, z) => z < RIVER_S - 3 && x > SHORE_X(z) + 4 && offStart(x, z), 4.5, 2.6);
  const hA = brickHouseGeo(3.6, 3.2, 3.2, rnd, '#9a4a32'), hB = houseGeo(3.4, 3.0, 2.8, '#b8a888', '#4a4a50', rnd);
  inst(hA, houses.filter((_, i) => i % 2).map(([x, z]) => [x, z, 1]), true, 'houses-brick'); inst(hB, houses.filter((_, i) => !(i % 2)).map(([x, z]) => [x, z, 1]), true, 'houses-wood');
  for (const [x, z] of houses) { circ(x, z, 2.3); occC(x, z, 2.4, groundH(x, z) + 5.2); }
  const sc = () => 0.8 + rnd() * 0.45;
  const elms = spots(40, (x, z) => offStart(x, z)).map(([x, z]) => [x, z, sc()]);
  const maples = spots(30, (x, z) => offStart(x, z) && (z > RIVER_N || x > 20)).map(([x, z]) => [x, z, sc()]);
  const elmS = M([P(CYL(0.2, 0.28, 2.4, 6), '#5a4634', 0, 1.2, 0), P(new THREE.IcosahedronGeometry(1.8, 1), '#6a8a3a', 0, 3.4, 0, 0, 0, 0, 1.2, 0.8, 1.2, 0.25, rnd)]);
  const mapleGeo = M([P(CYL(0.18, 0.26, 2.0, 6), '#5a4634', 0, 1.0, 0), P(new THREE.IcosahedronGeometry(1.6, 1), '#8a9a3a', 0, 3.0, 0, 0, 0, 0, 1.1, 0.9, 1.1, 0.3, rnd)]);
  inst(elmS, elms, true, 'elms'); inst(mapleGeo, maples, true, 'maples');
  for (const L of [elms, maples]) for (const [x, z, s] of L) { circ(x, z, 0.28 * s + 0.12); occC(x, z, 1.6 * s, groundH(x, z) + 4.5 * s, groundH(x, z) + 1.8 * s); }
  const tuftGeo = vc(new THREE.ConeGeometry(0.12, 0.5, 4), '#8a9a50', 0.2, rnd), rockGeo = vc(new THREE.DodecahedronGeometry(0.6, 0), '#8a8076', 0.2, rnd);
  inst(tuftGeo, spots(260, (x, z, h) => h < 8, 1.8, 0.3).map(([x, z]) => [x, z, 0.8 + rnd() * 0.6]), false, 'tufts');
  inst(rockGeo, spots(24, (x, z) => offStart(x, z), 2.2, 0.6).map(([x, z]) => [x, z, 0.4 + rnd() * 0.6]), true, 'rocks');
  { const g = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, R = 190 + rnd() * 40, x = Math.cos(a) * R, z = Math.sin(a) * R; const h = 8 + rnd() * 10;   // far hills
      const cone = vc(new THREE.ConeGeometry(h * 3, h, 7, 2), '#7a8a7a', 0.1, rnd); cone.translate(x, h / 2 - 3, z); g.push(cone); }
    const far = new THREE.Mesh(M(g), new THREE.MeshLambertMaterial({ vertexColors: true, fog: true })); far.userData.noMerge = true; far.name = 'far'; scene.add(far); }
  for (const [t, x, z] of [['Boston Harbor', -52, -8], ['The post road south (story jump)', 24, 51.5]]) { const sp = labelSprite(t, 6); sp.position.set(x, 3.2, z); sp.name = 'river-label'; scene.add(sp); }
  const regionLabels = labels.map(([s, t, sub]) => { const sp = labelSprite(t, 9, sub); sp.position.set(s.x, Math.max(0, groundH(s.x, s.z)) + 9.5, s.z); sp.name = 'region-label'; scene.add(sp); return { s, sp }; });

  const rings = ringDefs.map(d => makeRing(scene, d, walkY(d.x, d.z)));
  mergeAO.buildAO();
  if (bollardSpots.length) { const bg = bollardGeo(), bm = new THREE.InstancedMesh(bg, lam, bollardSpots.length), o = new THREE.Object3D(); bollardSpots.forEach(([x, z], idx) => { o.position.set(x, 0.17, z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); bm.setMatrixAt(idx, o.matrix); }); bm.castShadow = true; bm.receiveShadow = true; bm.userData.noMerge = true; bm.name = 'wharf-bollards'; scene.add(bm); }
  mergeAO.mergeStatic(statics, { cell: 0 });

  let t = 0;
  function update(dt, hero) {
    t += dt;
    for (const r of rings) { r.beam.material.opacity = (r.state === 'locked' ? 0.22 : r.state === 'new' ? 0.5 : 0.35) + 0.12 * Math.sin(t * 2.4 + r.def.x); r.icon.position.y = 2.9 + 0.12 * Math.sin(t * 1.8 + r.def.z); }
    water.position.y = WATER_Y + Math.sin(t * 1.1) * 0.03;
    if (hero) for (const L of regionLabels) { const d = Math.hypot(hero.x - L.s.x, hero.z - L.s.z); L.sp.visible = d > L.s.r + 6; }
  }
  return { scene, sun, hemi, rings, colliders, camOcc, update, setGateOpen() {}, tracks: [], herds: {}, flames: [], water, fogColor: SKY_H, sky: scene.userData.sky, mats: [], dropBundle() {}, clearBundles() {}, regionLabels };
}
