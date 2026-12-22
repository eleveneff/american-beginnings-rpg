// world/npcs.js — v3.10 instanced people for every level.
// Vendored CC0 Quaternius bind-pose meshes (assets/people/), recolored with period palettes.
// At most 4 InstancedMeshes / draw calls per level, at most 36 people. Procedural capsule
// templates remain as a fallback if the kit fails to load.
// Animate only within 25 m (a cheap limb swing in the shader, plus a bob on the instance matrix). A person
// within 0.6 m of the lens shrinks out of the way, same idea as the tree fade.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { loadPeopleKit, kitKey, geometryFromTemplate } from './people-kit.js';
import { buildWashington, washingtonMaterial, GW_VARIANTS, GW_HEIGHT } from './washington.js';   // v3.10.1: one shared George Washington (own mesh, not instanced)
import { buildFigure, FIGURE_IDS, FIGURE_HEIGHT } from './figures.js';   // v3.12: Franklin, Samuel Adams, Revere, John Smith, Pocahontas

export const MAX_PEOPLE = 36, MAX_DRAWS = 4, ANIM_R = 25, NEAR_FADE = 0.6;
// Dense later levels stay under the 120% triangle gate (sky/terrain already used most of the old v3.4.2 headroom).
const LEVEL_CAP = { s1: 36, s2: 36, s3: 36, s4: 36, s5: 36, s6: 36, s7: 36, s8: 36, s9: 36 };

const SLOT = { skin: 0.02, eye: 0.12, iris: 0.18, hair: 0.28, cloth: 0.50, trim: 0.68, dark: 0.86, white: 0.96 };
function colored(geo, slot) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  const n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = slot; a[i * 3 + 1] = 0; a[i * 3 + 2] = 0; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
function part(geo, slot, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  const g = colored(geo.clone(), slot); g.applyMatrix4(m); return g;
}
const merge = list => mergeGeometries(list.filter(Boolean), false);
// Keep each template near 500 triangles so 60 instanced people stay inside the iPad budget
// (220k tris, and 120% of the refreshed post-v3.5.1 baseline). Faces stay readable; fingers are a hero-only luxury.
const cap = (r, h, s = 5) => new THREE.CapsuleGeometry(r, h, 1, s);
const sph = (r, w = 6, h = 4, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest);
const cyl = (rt, rb, h, s = 6) => new THREE.CylinderGeometry(rt, rb, h, s);
const lathe = (pts, seg = 6) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);

function faceParts(hy = 1.38, hz = 0.09, spread = 0.042, head = 1) {
  const out = [];
  for (const s of [-1, 1]) {
    out.push(part(sph(0.018 * head, 5, 4), SLOT.eye, s * spread, hy, hz + 0.012, 0, 0, 0, 1, 1.15, 0.7));
    out.push(part(sph(0.011 * head, 5, 4), SLOT.iris, s * spread, hy, hz + 0.022));
  }
  out.push(part(sph(0.014 * head, 4, 3), SLOT.skin, 0, hy - 0.025, hz + 0.02, 0, 0, 0, 0.85, 1, 0.8));
  return out;
}
function limbSet(sleeve, leg, shoe, armY = 1.02, handY = 0.74, spread = 0.27) {
  const g = [];
  for (const s of [-1, 1]) {
    g.push(part(cap(0.046, 0.42), sleeve, s * 0.2, armY, 0, 0, 0, s * 0.1));
    g.push(part(cap(0.05, 0.4), leg, s * 0.075, 0.4, 0));
    g.push(part(sph(0.052, 5, 4), shoe, s * 0.075, 0.14, 0.03, 0, 0, 0, 0.9, 0.65, 1.3));
    g.push(part(sph(0.032, 5, 4), SLOT.skin, s * spread, handY, 0.02));
  }
  return g;
}
function headSet(hy, hairPhi = 0.55) {
  return [
    part(cyl(0.04, 0.045, 0.08), SLOT.skin, 0, hy - 0.1, 0),
    part(sph(0.12, 6, 5), SLOT.skin, 0, hy, 0.006, 0, 0, 0, 1, 1.05, 1),
    part(sph(0.124, 6, 4, 0, Math.PI * 2, 0, Math.PI * hairPhi), SLOT.hair, 0, hy + 0.02, -0.01, -0.18),
    ...faceParts(hy)
  ];
}

function womanGeo() {
  return merge([
    part(lathe([[0.24, 0.12], [0.20, 0.4], [0.15, 0.7], [0.14, 0.95]]), SLOT.cloth),
    part(cyl(0.14, 0.15, 0.28), SLOT.cloth, 0, 1.08, 0),
    part(cyl(0.15, 0.15, 0.03), SLOT.dark, 0, 0.96, 0),
    ...headSet(1.38),
    ...limbSet(SLOT.cloth, SLOT.dark, SLOT.dark)
  ]);
}
function manGeo() {
  return merge([
    part(cyl(0.16, 0.18, 0.62), SLOT.cloth, 0, 0.95, 0),
    part(cyl(0.17, 0.17, 0.04), SLOT.dark, 0, 0.66, 0),
    ...headSet(1.40, 0.5),
    ...limbSet(SLOT.cloth, SLOT.trim, SLOT.dark, 1.04, 0.74, 0.28)
  ]);
}
function childGeo() {
  const g = [
    part(lathe([[0.15, 0.1], [0.13, 0.35], [0.11, 0.62]]), SLOT.cloth),
    part(cyl(0.11, 0.12, 0.24), SLOT.cloth, 0, 0.82, 0),
    part(cyl(0.035, 0.04, 0.07), SLOT.skin, 0, 0.98, 0),
    part(sph(0.11, 6, 5), SLOT.skin, 0, 1.08, 0.006, 0, 0, 0, 1, 1.08, 1),
    part(sph(0.114, 6, 4, 0, Math.PI * 2, 0, Math.PI * 0.58), SLOT.hair, 0, 1.1, -0.01, -0.2),
    ...faceParts(1.08, 0.09, 0.038, 0.9)
  ];
  for (const s of [-1, 1]) {
    g.push(part(cap(0.036, 0.26), SLOT.cloth, s * 0.15, 0.78, 0, 0, 0, s * 0.12));
    g.push(part(cap(0.038, 0.26), SLOT.dark, s * 0.06, 0.32, 0));
    g.push(part(sph(0.04, 5, 4), SLOT.dark, s * 0.06, 0.12, 0.02, 0, 0, 0, 0.9, 0.65, 1.25));
    g.push(part(sph(0.026, 5, 4), SLOT.skin, s * 0.20, 0.60, 0.02));
  }
  return merge(g);
}
function hunterGeo() {
  return merge([
    part(cyl(0.15, 0.19, 0.7), SLOT.cloth, 0, 0.9, 0),
    part(cyl(0.18, 0.18, 0.04), SLOT.dark, 0, 0.58, 0),
    ...headSet(1.38, 0.55),
    ...limbSet(SLOT.cloth, SLOT.trim, SLOT.dark),
    part(cyl(0.012, 0.014, 1.3, 4), SLOT.dark, 0.26, 0.85, -0.02, 0.12, 0, 0),
    part(new THREE.OctahedronGeometry(0.03, 0), SLOT.trim, 0.30, 1.50, -0.04, 0, 0, 0, 0.5, 1.5, 0.2)
  ]);
}
function militiaGeo() {
  return merge([
    part(cyl(0.16, 0.2, 0.72), SLOT.cloth, 0, 0.92, 0),
    part(cyl(0.19, 0.19, 0.05), SLOT.trim, 0, 0.62, 0), // sash
    ...headSet(1.40, 0.5),
    part(cyl(0.11, 0.13, 0.1), SLOT.dark, 0, 1.52, -0.01, -0.1),
    part(cyl(0.16, 0.16, 0.03), SLOT.dark, 0, 1.46, 0, -0.1),
    ...limbSet(SLOT.cloth, SLOT.dark, SLOT.dark, 1.04, 0.74, 0.28),
    part(cyl(0.012, 0.016, 1.15, 4), SLOT.dark, 0.27, 1.0, -0.04, 0.15, 0, 0)
  ]);
}
function soldierGeo() {
  return merge([
    part(cyl(0.16, 0.2, 0.62), SLOT.cloth, 0, 0.98, 0),
    part(new THREE.BoxGeometry(0.28, 0.04, 0.04), SLOT.white, 0, 0.92, 0.12, 0, 0, 0.7),
    ...headSet(1.42, 0.45),
    part(cyl(0.16, 0.16, 0.05, 3), SLOT.dark, 0, 1.56, 0, 0.15, 0, 0.2), // cocked hat
    ...limbSet(SLOT.cloth, SLOT.white, SLOT.dark, 1.08, 0.76, 0.29),
    part(new THREE.BoxGeometry(0.09, 0.07, 0.09), SLOT.trim, 0.25, 0.84, 0.02),
    part(new THREE.BoxGeometry(0.09, 0.07, 0.09), SLOT.trim, -0.25, 0.84, 0.02),
    part(cyl(0.012, 0.016, 1.15, 4), SLOT.dark, 0.28, 1.05, -0.04, 0.15, 0, 0)
  ]);
}

const TEMPLATES = { woman: womanGeo, man: manGeo, child: childGeo, hunter: hunterGeo, militia: militiaGeo, soldier: soldierGeo };

// palette: { skin, hair, cloth, trim, dark, white }
const P = (skin, hair, cloth, trim, dark, white = '#f2eee2') => ({ skin, hair, cloth, trim, dark, white });
const PALS = {
  // L1 Beringia: hide clothing, fur trim. No cloth, no Plains imagery.
  'l1-hide': P('#c48a62', '#2a1a12', '#8a5a36', '#6a4030', '#5a3a24'),
  'l1-hide-w': P('#d4a07a', '#2a1a12', '#9a6a44', '#7a4a32', '#5a3a24'),
  'l1-hide-c': P('#c49870', '#2c1810', '#8a6240', '#6a4830', '#5a3a24'),
  // L2 Native Nations, by region (deerskin, cedar bark, cotton manta — no war bonnets, no ceremonial masks).
  'l2-ew': P('#c48a62', '#1e1410', '#8a623c', '#5a3a28', '#4a2e1c'),
  'l2-ew-w': P('#d0a07a', '#1e1410', '#7a4a32', '#c8b898', '#4a2e1c'),
  'l2-sw': P('#c49268', '#1c120c', '#c4a078', '#a85232', '#5a3a28'),
  'l2-sw-w': P('#d2a888', '#1c120c', '#e8d4b8', '#a85232', '#5a3a28'),
  'l2-nw': P('#c48a62', '#1a120c', '#6a4a32', '#c8a060', '#3a2a1c'),
  'l2-plains': P('#c4926a', '#1e1410', '#9a6a40', '#5a3a24', '#4a2e1c'),
  'l2-mound': P('#c49870', '#1e1410', '#7a5a3a', '#c4a060', '#4a2e1c'),
  // L3 1492: Palos sailors and Lucayan / Taíno (cotton wrap and shirt; modest, no Plains headdress).
  'l3-sailor': P('#e2b48c', '#3a2418', '#4a3a2a', '#a83828', '#2a221c'),
  'l3-town-w': P('#e8c4a0', '#4a2c18', '#6a3a3a', '#f2eee2', '#3a2a1c'),
  'l3-taino': P('#c48a5a', '#1a120c', '#e8d8b8', '#5a3a24', '#4a2e1c'),
  'l3-taino-w': P('#c89868', '#1a120c', '#efe4cc', '#c4a06a', '#4a2e1c'),
  // L4 empires: Spanish, French, Dutch civilians.
  'l4-es': P('#e2b890', '#3a2418', '#5a2a22', '#c9a227', '#2a221c'),
  'l4-es-w': P('#e8c4a4', '#3a2418', '#7a3a32', '#f2eee2', '#2a221c'),
  'l4-fr': P('#e0b890', '#2a1c14', '#3a4a3a', '#c8b888', '#2a221c'),
  'l4-nl': P('#e2b48c', '#2a1c14', '#2a3a5a', '#c9a227', '#2a221c'),
  // L5 Jamestown / Plymouth: English colonists (capotain without a buckle) and Wampanoag / Powhatan neighbours in deerskin.
  'l5-col': P('#e4c09a', '#3a2418', '#4a3a2a', '#f2eee2', '#2a221c'),
  'l5-col-w': P('#e8c8a8', '#3a2418', '#5a3a32', '#f2eee2', '#2a221c'),
  'l5-wamp': P('#c48a62', '#1e1410', '#8a623c', '#5a3a28', '#4a2e1c'),
  // L6 Thirteen Colonies: townspeople. Diverse streets, same dignity of dress; no ragged caricature.
  'l6-coat': P('#e2b890', '#2a1c14', '#3a3a4a', '#2a2622', '#2a221c'),
  'l6-coat2': P('#e4c09a', '#3a2418', '#5a2a2a', '#2a2622', '#2a221c'),
  'l6-coat3': P('#c49268', '#1e1410', '#4a3a2a', '#2a2622', '#2a221c'),
  'l6-gown': P('#e8c8a8', '#3a2418', '#6a3a3a', '#f2eee2', '#2a221c'),
  'l6-gown2': P('#e2b890', '#2a1c14', '#3a4a6a', '#f2eee2', '#2a221c'),
  'l6-gown3': P('#c89870', '#1a120c', '#7a6a4a', '#f2eee2', '#2a221c'),
  // L7 French and Indian War.
  'l7-militia': P('#e0b890', '#2a1c14', '#c8b888', '#c0302a', '#3a2a1a'),
  'l7-marine': P('#e0b890', '#2a1c14', '#d8d4c8', '#2a3f8a', '#2a221c'),
  'l7-french': P('#e0b890', '#2a1c14', '#e2ded2', '#b8302a', '#2a221c'),
  'l7-redcoat': P('#e0b890', '#2a1c14', '#b22222', '#d8b84a', '#1e1c1a', '#e8e2d2'),
  'l7-farm': P('#e2b48c', '#3a2418', '#5a4a3a', '#3a3026', '#2a221c'),
  'l7-farm-w': P('#e8c4a0', '#3a2418', '#6a4a3a', '#f2eee2', '#2a221c'),
  'l7-ohio': P('#c48a62', '#1e1410', '#e8e0d0', '#6a4a2e', '#4a2e1c'),
  // L8 Boston 1774.
  'l8-town': P('#e2b890', '#2a1c14', '#4a3a2a', '#2a2622', '#2a221c'),
  'l8-town2': P('#e4c09a', '#3a2418', '#2a3a5a', '#2a2622', '#2a221c'),
  'l8-town3': P('#c49268', '#1e1410', '#5a2a2a', '#2a2622', '#2a221c'),
  'l8-gown': P('#e8c8a8', '#3a2418', '#6a3a3a', '#f2eee2', '#2a221c'),
  'l8-gown2': P('#e2b890', '#2a1c14', '#3a4a6a', '#f2eee2', '#2a221c'),
  'l8-redcoat': P('#e0b890', '#2a1c14', '#b22222', '#e8d27a', '#1e1c1a', '#e8e2d2'),
  // L9 1775–76.
  'l9-militia': P('#e0b890', '#2a1c14', '#c8b888', '#8a6a44', '#3a2a1a'),
  'l9-militia2': P('#e2b48c', '#2a1c14', '#8a6a44', '#4a3a2a', '#3a2a1a'),
  'l9-militia3': P('#e0b890', '#2a1c14', '#4a3a2a', '#c8b888', '#3a2a1a'),
  'l9-redcoat': P('#e0b890', '#2a1c14', '#b22222', '#e8d27a', '#1e1c1a', '#e8e2d2'),
  'l9-officer': P('#e0b890', '#2a1c14', '#2a4a7a', '#c9a227', '#1e1c1a', '#e8e2d2'),
  'l9-gown': P('#e8c8a8', '#3a2418', '#6a3a3a', '#f2eee2', '#2a221c'),
  'l9-coat': P('#e2b890', '#2a1c14', '#3a3a4a', '#2a2622', '#2a221c')
};

function hexCol(h) { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }

// New people for Levels 1–6 (and a few civilians on 7–9). Positions are beside landmarks, not on rings or in doors.
// face is [x, z] they look toward. role + pal must exist.
function around(cx, cz, items) { return items.map(it => ({ ...it, x: cx + it.x, z: cz + it.z, face: it.face ? [cx + it.face[0], cz + it.face[1]] : [cx, cz] })); }

const PLACEMENTS = {
  s1: [
    ...around(0, 3, [ // camp
      { role: 'hunter', pal: 'l1-hide', x: -3.6, z: 0.4, face: [0, 2] },
      { role: 'woman', pal: 'l1-hide-w', x: 3.2, z: 1.2, face: [0, 2] },
      { role: 'child', pal: 'l1-hide-c', x: 2.4, z: 2.4, face: [0, 2] },
      { role: 'hunter', pal: 'l1-hide', x: -2.2, z: 4.6, face: [0, 3] }
    ]),
    ...around(-15, 85, [ // toolmakers' hearth
      { role: 'hunter', pal: 'l1-hide', x: -2.8, z: 1.2, face: [0, 0] },
      { role: 'hunter', pal: 'l1-hide', x: 2.6, z: -1.0, face: [0, 0] },
      { role: 'woman', pal: 'l1-hide-w', x: 1.6, z: 2.4, face: [0, 0] }
    ]),
    ...around(14, 58, [
      { role: 'hunter', pal: 'l1-hide', x: -2.5, z: 2.0, face: [0, 0] },
      { role: 'child', pal: 'l1-hide-c', x: 2.2, z: 1.2, face: [0, 0] }
    ])
  ],
  s2: [
    ...around(0, 0, [
      { role: 'hunter', pal: 'l2-ew', x: -4.2, z: 2.2, face: [0, 0] },
      { role: 'woman', pal: 'l2-ew-w', x: 3.8, z: 1.6, face: [0, 0] },
      { role: 'child', pal: 'l2-ew-w', x: 3.0, z: 3.0, face: [0, 0] }
    ]),
    ...around(38, 57, [ // Northwest Coast
      { role: 'hunter', pal: 'l2-nw', x: -3.2, z: 1.4, face: [0, 0] },
      { role: 'woman', pal: 'l2-nw', x: 2.8, z: 2.0, face: [0, 0] },
      { role: 'child', pal: 'l2-nw', x: 2.0, z: 3.2, face: [0, 0] }
    ]),
    ...around(52, -1, [ // Plains (pre-horse, hide clothing)
      { role: 'hunter', pal: 'l2-plains', x: -3.4, z: 1.6, face: [0, 0] },
      { role: 'woman', pal: 'l2-plains', x: 3.0, z: 1.2, face: [0, 0] },
      { role: 'child', pal: 'l2-plains', x: 2.2, z: 2.6, face: [0, 0] }
    ]),
    ...around(37, -42, [ // Pueblo
      { role: 'man', pal: 'l2-sw', x: -3.0, z: 2.0, face: [0, 0] },
      { role: 'woman', pal: 'l2-sw-w', x: 3.2, z: 1.4, face: [0, 0] },
      { role: 'child', pal: 'l2-sw-w', x: 2.2, z: 2.8, face: [0, 0] }
    ]),
    ...around(-36, 44, [ // Eastern Woodlands longhouse
      { role: 'hunter', pal: 'l2-ew', x: -4.0, z: 1.8, face: [0, 0] },
      { role: 'woman', pal: 'l2-ew-w', x: 3.6, z: 1.2, face: [0, 0] },
      { role: 'woman', pal: 'l2-ew-w', x: 4.2, z: 3.0, face: [0, 0] },
      { role: 'child', pal: 'l2-ew', x: 2.6, z: 2.4, face: [0, 0] }
    ]),
    ...around(-41, -40, [
      { role: 'man', pal: 'l2-mound', x: -3.2, z: 1.6, face: [0, 0] },
      { role: 'woman', pal: 'l2-mound', x: 3.0, z: 2.0, face: [0, 0] },
      { role: 'child', pal: 'l2-mound', x: 2.2, z: 3.2, face: [0, 0] }
    ]),
    ...around(-58, -12, [
      { role: 'hunter', pal: 'l2-ew', x: -2.8, z: 1.4, face: [0, 0] },
      { role: 'man', pal: 'l2-sw', x: 2.6, z: 1.8, face: [0, 0] },
      { role: 'woman', pal: 'l2-nw', x: 0.4, z: 3.0, face: [0, 0] }
    ])
  ],
  s3: [
    ...around(-38, 52, [ // Palos square
      { role: 'man', pal: 'l3-sailor', x: -3.4, z: 2.0, face: [0, 0] },
      { role: 'man', pal: 'l3-sailor', x: 3.2, z: 1.4, face: [0, 0] },
      { role: 'woman', pal: 'l3-town-w', x: 2.2, z: 3.2, face: [0, 0] },
      { role: 'child', pal: 'l3-town-w', x: 1.2, z: 3.8, face: [0, 0] }
    ]),
    ...around(-34, 30, [ // pier
      { role: 'man', pal: 'l3-sailor', x: -2.8, z: 1.6, face: [0, -4] },
      { role: 'man', pal: 'l3-sailor', x: 2.6, z: 2.0, face: [0, -4] }
    ]),
    ...around(-53, 36, [
      { role: 'man', pal: 'l3-sailor', x: -2.2, z: 1.2, face: [0, 0] },
      { role: 'woman', pal: 'l3-town-w', x: 2.4, z: 1.6, face: [0, 0] }
    ]),
    ...around(58, 9, [ // Guanahaní
      { role: 'hunter', pal: 'l3-taino', x: -3.0, z: 1.4, face: [0, 0] },
      { role: 'woman', pal: 'l3-taino-w', x: 2.8, z: 1.8, face: [0, 0] },
      { role: 'child', pal: 'l3-taino-w', x: 2.0, z: 3.0, face: [0, 0] },
      { role: 'hunter', pal: 'l3-taino', x: 3.4, z: -1.2, face: [0, 0] }
    ]),
    ...around(56, -43, [
      { role: 'woman', pal: 'l3-taino-w', x: -2.6, z: 1.6, face: [0, 0] },
      { role: 'hunter', pal: 'l3-taino', x: 2.8, z: 1.2, face: [0, 0] },
      { role: 'child', pal: 'l3-taino', x: 1.8, z: 2.6, face: [0, 0] }
    ])
  ],
  s4: [
    ...around(-56, -48, [ // St. Augustine
      { role: 'man', pal: 'l4-es', x: -3.2, z: 1.8, face: [0, 0] },
      { role: 'woman', pal: 'l4-es-w', x: 3.0, z: 1.4, face: [0, 0] },
      { role: 'child', pal: 'l4-es-w', x: 2.2, z: 2.8, face: [0, 0] },
      { role: 'man', pal: 'l4-es', x: 4.0, z: -1.2, face: [0, 0] }
    ]),
    ...around(60, -20, [ // Santa Fe
      { role: 'man', pal: 'l4-es', x: -2.8, z: 1.6, face: [0, 0] },
      { role: 'woman', pal: 'l4-es-w', x: 2.6, z: 1.2, face: [0, 0] }
    ]),
    ...around(-12, 57.5, [ // Quebec
      { role: 'man', pal: 'l4-fr', x: -3.0, z: 1.4, face: [0, 0] },
      { role: 'woman', pal: 'l4-fr', x: 2.8, z: 1.8, face: [0, 0] },
      { role: 'child', pal: 'l4-fr', x: 2.0, z: 3.0, face: [0, 0] }
    ]),
    ...around(-58, 16, [ // New Amsterdam market
      { role: 'man', pal: 'l4-nl', x: -2.8, z: 1.6, face: [0, 0] },
      { role: 'man', pal: 'l4-nl', x: 3.0, z: 1.2, face: [0, 0] },
      { role: 'woman', pal: 'l4-nl', x: 2.2, z: 3.0, face: [0, 0] },
      { role: 'child', pal: 'l4-nl', x: 1.2, z: 3.6, face: [0, 0] }
    ])
  ],
  s5: [
    ...around(-22, -24, [ // James Fort — stand outside the palisade
      { role: 'man', pal: 'l5-col', x: -8.5, z: 2.0, face: [0, 0] },
      { role: 'man', pal: 'l5-col', x: 8.2, z: 1.6, face: [0, 0] },
      { role: 'woman', pal: 'l5-col-w', x: 7.4, z: 3.4, face: [0, 0] }
    ]),
    ...around(14, -21, [ // tobacco fields / Powhatan town
      { role: 'hunter', pal: 'l5-wamp', x: -3.2, z: 1.8, face: [0, 0] },
      { role: 'woman', pal: 'l5-wamp', x: 2.8, z: 1.4, face: [0, 0] },
      { role: 'child', pal: 'l5-wamp', x: 2.0, z: 2.8, face: [0, 0] }
    ]),
    ...around(-19, 40, [ // Plymouth
      { role: 'man', pal: 'l5-col', x: -3.4, z: 1.8, face: [0, 0] },
      { role: 'woman', pal: 'l5-col-w', x: 3.0, z: 1.4, face: [0, 0] },
      { role: 'child', pal: 'l5-col-w', x: 2.2, z: 2.8, face: [0, 0] },
      { role: 'man', pal: 'l5-col', x: 4.2, z: -1.0, face: [0, 0] }
    ]),
    ...around(27, 30, [ // Wampanoag homesite
      { role: 'hunter', pal: 'l5-wamp', x: -2.8, z: 1.6, face: [0, 0] },
      { role: 'woman', pal: 'l5-wamp', x: 2.6, z: 1.2, face: [0, 0] },
      { role: 'child', pal: 'l5-wamp', x: 1.8, z: 2.6, face: [0, 0] }
    ]),
    // v3.12 key figures (world/figures.js), each beside the ring where the lesson meets them
    { role: 'johnsmith', x: -28.8, z: -25.9, face: [-26.8, -27.5] },     // Captain John Smith inside James Fort, 1607-09
    { role: 'pocahontas', x: 22.2, z: -17.0, face: [20, -17] }           // Pocahontas at the Powhatan town, about 1613
  ],
  s6: [
    ...around(-42, -54, [ // Charles Town
      { role: 'man', pal: 'l6-coat', x: -3.4, z: 2.0, face: [0, 0] },
      { role: 'man', pal: 'l6-coat3', x: 3.2, z: 1.4, face: [0, 0] },
      { role: 'woman', pal: 'l6-gown', x: 2.4, z: 3.2, face: [0, 0] },
      { role: 'woman', pal: 'l6-gown3', x: -2.6, z: 3.4, face: [0, 0] },
      { role: 'child', pal: 'l6-gown', x: 1.4, z: 3.8, face: [0, 0] }
    ]),
    ...around(-14, -30, [ // Williamsburg
      { role: 'man', pal: 'l6-coat2', x: -3.0, z: 1.8, face: [0, 0] },
      { role: 'woman', pal: 'l6-gown2', x: 2.8, z: 1.4, face: [0, 0] },
      { role: 'child', pal: 'l6-gown2', x: 2.0, z: 2.8, face: [0, 0] }
    ]),
    ...around(-28, 8, [ // Philadelphia
      { role: 'man', pal: 'l6-coat', x: -3.2, z: 1.6, face: [0, 0] },
      { role: 'man', pal: 'l6-coat2', x: 3.0, z: 2.0, face: [0, 0] },
      { role: 'woman', pal: 'l6-gown', x: 2.2, z: 3.4, face: [0, 0] },
      { role: 'child', pal: 'l6-coat', x: 1.2, z: 3.8, face: [0, 0] }
    ]),
    ...around(14, 26, [
      { role: 'man', pal: 'l6-coat', x: -2.8, z: 1.4, face: [0, 0] },
      { role: 'woman', pal: 'l6-gown2', x: 2.6, z: 1.8, face: [0, 0] },
      { role: 'child', pal: 'l6-gown', x: 1.8, z: 3.0, face: [0, 0] }
    ]),
    ...around(-42, 44, [ // Boston 1740s
      { role: 'man', pal: 'l6-coat2', x: -3.0, z: 1.6, face: [0, 0] },
      { role: 'woman', pal: 'l6-gown', x: 2.8, z: 1.2, face: [0, 0] },
      { role: 'child', pal: 'l6-gown', x: 2.0, z: 2.6, face: [0, 0] }
    ]),
    { role: 'franklin', x: -17.5, z: 6.0, face: [-19.5, 4.5] }            // v3.12: Benjamin Franklin by his ring in Philadelphia, 1740s
  ],
  s7: [ // a few farm folk at the start farm, besides the existing troop lines
    ...around(-14, -58, [
      { role: 'man', pal: 'l7-farm', x: 5.4, z: 2.2, face: [0, 0] },
      { role: 'woman', pal: 'l7-farm-w', x: 6.2, z: 3.6, face: [0, 0] },
      { role: 'child', pal: 'l7-farm-w', x: 5.0, z: 4.0, face: [0, 0] }
    ]),
    ...around(-34, -34, [
      { role: 'hunter', pal: 'l7-ohio', x: -4.2, z: 2.0, face: [0, 0] },
      { role: 'man', pal: 'l7-farm', x: 3.6, z: 1.6, face: [0, 0] }
    ])
  ],
  s8: [
    ...around(-6, -58, [ // Liberty Tree civilians in addition to existing town lines
      { role: 'child', pal: 'l8-gown', x: 4.4, z: 3.2, face: [0, 0] }
    ]),
    ...around(2, 36, [
      { role: 'woman', pal: 'l8-gown2', x: 5.0, z: 2.4, face: [0, 0] },
      { role: 'child', pal: 'l8-gown', x: 4.2, z: 3.4, face: [0, 0] }
    ]),
    { role: 'samadams', x: 9.0, z: -16.9, face: [7, -15.5] },             // v3.12: Samuel Adams on King Street, March 1770
    { role: 'revere', x: -4.5, z: -16.9, face: [-2.5, -15.5] }            // v3.12: Paul Revere by his engraving of the Massacre
  ],
  s9: [
    ...around(-6, -58, [ // a few Lexington townspeople off the Green, not in the troop lines
      { role: 'woman', pal: 'l9-gown', x: -11.5, z: -3.0, face: [0, 0] },
      { role: 'man', pal: 'l9-coat', x: -12.2, z: -1.4, face: [0, 0] }
    ]),
    ...around(8, 74, [ // State House yard, keep the path to the hall clear
      { role: 'man', pal: 'l9-coat', x: -8.5, z: 2.0, face: [0, 8] },
      { role: 'woman', pal: 'l9-gown', x: 8.4, z: 2.4, face: [0, 8] },
      { role: 'child', pal: 'l9-gown', x: 7.6, z: 3.6, face: [0, 8] }
    ])
  ]
};

function guessPal(role, sid, i) {
  const tables = {
    s7: { militia: ['l7-militia'], soldier: ['l7-redcoat', 'l7-french', 'l7-marine'], hunter: ['l7-ohio'], man: ['l7-farm'], woman: ['l7-farm-w'], child: ['l7-farm-w'] },
    s8: { soldier: ['l8-redcoat'], man: ['l8-town', 'l8-town2', 'l8-town3'], woman: ['l8-gown', 'l8-gown2'], child: ['l8-gown'], militia: ['l9-militia'] },
    s9: { militia: ['l9-militia', 'l9-militia2', 'l9-militia3'], soldier: ['l9-redcoat'], man: ['l9-coat'], woman: ['l9-gown'], child: ['l9-gown'] }
  };
  const list = (tables[sid] && tables[sid][role]) || ['l6-coat'];
  return list[i % list.length];
}

function makeMat() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.customProgramCacheKey = () => 'abrpg-npc-v312';
  mat.onBeforeCompile = shader => {
    shader.uniforms.uTime = { value: 0 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 instSkin; attribute vec3 instHair; attribute vec3 instCloth; attribute vec3 instTrim; attribute vec3 instDark; attribute vec3 instWhite;
attribute float instPhase; attribute vec2 instWalk;
uniform float uTime;
`)
      .replace('#include <color_vertex>', `
#ifdef USE_COLOR
  float sel = color.r;
  if (sel < 0.08) vColor = instSkin;
  else if (sel < 0.15) vColor = vec3(1.0);
  else if (sel < 0.24) vColor = instDark * 0.35 + vec3(0.12, 0.10, 0.08);
  else if (sel < 0.38) vColor = instHair;
  else if (sel < 0.60) vColor = instCloth;
  else if (sel < 0.78) vColor = instTrim;
  else if (sel < 0.92) vColor = instDark;
  else vColor = instWhite;
#endif
`)
      .replace('#include <begin_vertex>', `
vec3 transformed = vec3(position);
// v3.12: pivots follow the re-proportioned kit (hip ~0.47 H, shoulder ~0.82 H); skirts (color.g = 1) never split at the hip
float walk = instWalk.x, Hh = instWalk.y > 0.4 ? instWalk.y : 1.6;
float ph = instPhase + uTime * (1.8 + 3.4 * walk);
float rigid = 0.0;
#ifdef USE_COLOR
rigid = color.g;
#endif
if (transformed.y < 0.47 * Hh && rigid < 0.5) {
  float side = sign(transformed.x + 0.0001);
  float swing = sin(ph) * side * (0.28 * walk + 0.03);
  float c = cos(swing), s = sin(swing);
  vec3 p = transformed; p.y -= 0.47 * Hh;
  transformed = vec3(p.x, p.z * s + p.y * c + 0.47 * Hh, p.z * c - p.y * s);
} else if (transformed.y > 0.36 * Hh && transformed.y < 0.83 * Hh && abs(transformed.x) > 0.1 * Hh && rigid < 0.5) {
  float side = sign(transformed.x);
  float swing = sin(ph) * -side * (0.18 * walk);
  float c = cos(swing), s = sin(swing);
  vec3 p = transformed; p.y -= 0.81 * Hh;
  transformed = vec3(p.x, p.z * s + p.y * c + 0.81 * Hh, p.z * c - p.y * s);
}
`);
    mat.userData.shader = shader;
  };
  return mat;
}

const STARTS = { s1: [0, -4], s2: [0, -8], s3: [-38, 44], s4: [-56, -56], s5: [-42, -64], s6: [-42, -64], s7: [-4, -61], s8: [-6, -64], s9: [-6, -64] };

function clearSpot(x, z, cols, rings, pads, sid) {
  const st = STARTS[sid]; if (st && Math.hypot(x - st[0], z - st[1]) < 8) return false;
  if (rings) for (const r of rings) { if (r.zone && r.zone !== 'out') continue; if (Math.hypot((r.x || r.def && r.def.x) - x, (r.z || r.def && r.def.z) - z) < 1.8) return false; }
  if (cols) for (const c of cols) {
    if (c.type === 'b' && Math.abs(x - c.x) < c.hx + 0.45 && Math.abs(z - c.z) < c.hz + 0.45) return false;
    if (c.type === 'c' && c.r > 0.4 && Math.hypot(x - c.x, z - c.z) < c.r + 0.4) return false;
  }
  if (pads) for (const p of pads) if (Math.hypot(p.x - x, p.z - z) < 0.7) return false;
  return true;
}


function trimToCap(placed, capN) {
  if (placed.length <= capN) return placed;
  const list = placed.slice();
  // Pass 1: drop non-level extras first across ALL roles (largest extra group first)
  while (list.length > capN) {
    const extraGroups = {};
    list.forEach((p, i) => { if (p.from === 'level') return; const r = p.role || 'man'; (extraGroups[r] || (extraGroups[r] = [])).push(i); });
    let drop = -1, best = -1;
    for (const r of Object.keys(extraGroups)) {
      const idx = extraGroups[r];
      if (idx.length > best) { best = idx.length; drop = idx[idx.length - 1]; }
    }
    if (drop < 0) break;
    list.splice(drop, 1);
  }
  // Pass 2: if still over capN with no extras left, trim the largest level role group (>1)
  while (list.length > capN) {
    const groups = {};
    list.forEach((p, i) => { const r = p.role || 'man'; (groups[r] || (groups[r] = [])).push(i); });
    let drop = -1, best = -1;
    for (const r of Object.keys(groups)) {
      const idx = groups[r];
      if (idx.length <= 1) continue;
      if (idx.length > best) { best = idx.length; drop = idx[idx.length - 1]; }
    }
    if (drop < 0) break;
    list.splice(drop, 1);
  }
  // Hard cap guarantee: never exceed capN (36)
  if (list.length > capN) list.length = capN;
  return list;
}

export async function enhancePeople({ lvl, B, sid, rings, getCam, getFocus, groundH }) {
  const scene = lvl && lvl.scene; if (!scene) return { update() {}, freeze() {}, dispose() {}, count: 0, draws: 0 };
  if (typeof location !== 'undefined' && /(?:^|[?&])nopeople=1(?:&|$)/.test(location.search)) return { update() {}, freeze() {}, dispose() {}, count: 0, draws: 0 };
  const kit = await loadPeopleKit();
  const gh = groundH || (B && B.groundH) || ((x, z) => 0);
  const cols = (lvl.colliders && lvl.colliders.out) || [];
  const ringList = rings || lvl.rings || [];
  const pending = (scene.userData.people || []).map((p, i) => ({ ...p, from: 'level', pal: p.pal || guessPal(p.role || 'man', sid, i) }));
  const extra = (PLACEMENTS[sid] || []).map((p, i) => ({ ...p, from: 'extra', pal: p.pal || guessPal(p.role, sid, i) }));
  const capN = Math.min(MAX_PEOPLE, LEVEL_CAP[sid] || MAX_PEOPLE);
  // Level-registered figures used to skip the start-pad check. Keep them (and extras)
  // off the spawn lane so a later kit or placement cannot crowd W/Z/A/S tests.
  const placed = pending.filter(p => {
    const st = STARTS[sid];
    return !(st && Math.hypot(p.x - st[0], p.z - st[1]) < 8);
  });
  const used = placed.map(p => ({ x: p.x, z: p.z }));
  for (const p of extra) {
    if (!clearSpot(p.x, p.z, cols, ringList, used, sid)) continue;
    const y = gh(p.x, p.z); if (B && B.WATER_Y != null && y < B.WATER_Y + 0.05) continue;
    placed.push(p); used.push({ x: p.x, z: p.z });
  }
  if (placed.length > capN) {
    const trimmed = trimToCap(placed, capN);
    placed.length = 0;
    placed.push(...trimmed);
  }
  for (const p of placed) {
    if (p.from === 'extra') cols.push({ type: 'c', x: p.x, z: p.z, r: 0.3 });
  }

  // v3.10.1: George Washington is one shared hand-built mesh (world/washington.js); he counts toward the 36-person cap
  // and takes one of the 4 people draw calls. Everyone else stays instanced.
  // v3.12: every key figure (Washington and the five new ones) is merged into ONE mesh, so together they take one draw call.
  const KEY = ['washington', ...FIGURE_IDS];
  const gws = placed.filter(p => KEY.includes(p.role));
  const crowd = placed.filter(p => !KEY.includes(p.role));
  // at most 4 body meshes this level (3 instanced kits when Washington is present), keeping the most-used kit (or procedural) keys
  for (const p of crowd) p.kit = kit ? kitKey(p) : (p.role || 'man');
  const counts = {}; for (const p of crowd) { const r = p.kit; counts[r] = (counts[r] || 0) + 1; }
  const allowed = kit ? Object.keys(kit.templates || {}) : Object.keys(TEMPLATES);
  const keep = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).filter(r => allowed.includes(r)).slice(0, MAX_DRAWS - (gws.length ? 1 : 0));
  const fallback = keep[0] || (kit ? 'man' : 'man');
  for (const p of crowd) if (!keep.includes(p.kit)) p.kit = fallback;

  const byRole = {};
  for (const p of crowd) (byRole[p.kit] || (byRole[p.kit] = [])).push(p);

  const mat = makeMat();
  const group = new THREE.Group(); group.name = 'people'; group.userData.noMerge = true; scene.add(group);
  const meshes = [];
  const dummy = new THREE.Object3D();
  const placedOut = [];
  for (const role of Object.keys(byRole)) {
    const list = byRole[role], n = list.length;
    const geo = kit ? (geometryFromTemplate(kit, role) || TEMPLATES[list[0].role === 'child' ? 'child' : (list[0].role === 'woman' ? 'woman' : 'man')]()) : TEMPLATES[role]();
    const meshH = (geo.userData && geo.userData.height) || 1.6;
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.name = 'people-' + role; mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.noMerge = true; mesh.frustumCulled = false;
    const skin = new Float32Array(n * 3), hair = new Float32Array(n * 3), cloth = new Float32Array(n * 3), trim = new Float32Array(n * 3), dark = new Float32Array(n * 3), white = new Float32Array(n * 3);
    const phase = new Float32Array(n), walk = new Float32Array(n * 2), baseY = new Float32Array(n), scaleK = new Float32Array(n).fill(1);
    const rec = [];
    list.forEach((p, i) => {
      const pal = PALS[p.pal] || PALS['l6-coat'];
      skin.set(hexCol(pal.skin), i * 3); hair.set(hexCol(pal.hair), i * 3); cloth.set(hexCol(pal.cloth), i * 3);
      trim.set(hexCol(pal.trim), i * 3); dark.set(hexCol(pal.dark), i * 3); white.set(hexCol(pal.white || '#f2eee2'), i * 3);
      const face = p.face || [p.x, p.z + 1], ry = p.ry != null ? p.ry : Math.atan2(face[0] - p.x, face[1] - p.z);
      const y = gh(p.x, p.z), s = p.s || 1;
      phase[i] = Math.random() * Math.PI * 2;
      walk[i * 2] = 0; walk[i * 2 + 1] = meshH;   // local mesh height (the pivots are in mesh space)
      dummy.position.set(p.x, y, p.z); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      baseY[i] = y; const rec1 = { x: p.x, z: p.z, y, ry, s, h: meshH, pal: p.pal, role: p.role, kit: role };
      rec.push(rec1); placedOut.push(rec1);
    });
    geo.setAttribute('instSkin', new THREE.InstancedBufferAttribute(skin, 3));
    geo.setAttribute('instHair', new THREE.InstancedBufferAttribute(hair, 3));
    geo.setAttribute('instCloth', new THREE.InstancedBufferAttribute(cloth, 3));
    geo.setAttribute('instTrim', new THREE.InstancedBufferAttribute(trim, 3));
    geo.setAttribute('instDark', new THREE.InstancedBufferAttribute(dark, 3));
    geo.setAttribute('instWhite', new THREE.InstancedBufferAttribute(white, 3));
    geo.setAttribute('instPhase', new THREE.InstancedBufferAttribute(phase, 1));
    geo.setAttribute('instWalk', new THREE.InstancedBufferAttribute(walk, 2));
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
    meshes.push({ mesh, n, rec, phase, walk, baseY, scaleK, role });
  }

  // key figures: pre-placed and merged; a per-figure near-lens shrink (uK) and a gentle breath run in the vertex shader
  const gwMeshes = [];
  if (gws.length) {
    const geos = [], recs = [];
    gws.forEach((p, fi) => {
      const g = p.role === 'washington' ? buildWashington({ detail: 'world', variant: GW_VARIANTS[p.pal] ? p.pal : 'shared' }) : buildFigure(p.role);
      const face = p.face || [p.x, p.z + 1], ry = p.ry != null ? p.ry : Math.atan2(face[0] - p.x, face[1] - p.z), y = gh(p.x, p.z), s = p.s || 1;
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(p.x, y, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)));
      const n = g.attributes.position.count, fc = new Float32Array(n * 4); for (let i = 0; i < n; i++) fc.set([p.x, y, p.z, fi], i * 4);
      g.setAttribute('figC', new THREE.BufferAttribute(fc, 4)); geos.push(g);
      const h = p.role === 'washington' ? GW_HEIGHT : FIGURE_HEIGHT[p.role];
      const rec1 = { x: p.x, z: p.z, y, ry, s, h, pal: p.pal, role: p.role, kit: p.role === 'washington' ? 'washington' : 'figure' };
      placedOut.push(rec1); recs.push(rec1);
    });
    const geo = mergeGeometries(geos, false); geo.computeBoundingSphere(); geo.computeBoundingBox();
    const kmat = washingtonMaterial().clone(); const uK = new Array(8).fill(1);
    kmat.customProgramCacheKey = () => 'abrpg-keyfig-v312';
    kmat.onBeforeCompile = sh => { sh.uniforms.uK = { value: uK }; sh.uniforms.uTime = { value: 0 }; kmat.userData.shader = sh;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 figC; uniform float uK[8]; uniform float uTime;')
        .replace('#include <begin_vertex>', 'int fi = int(figC.w + 0.5); float kk = uK[fi]; vec3 transformed = figC.xyz + (position - figC.xyz) * kk; transformed.y = figC.y + (transformed.y - figC.y) * (1.0 + 0.004 * sin(uTime * 1.7 + figC.w));'); };
    const mesh = new THREE.Mesh(geo, kmat); mesh.name = 'people-key'; mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.noMerge = true; mesh.frustumCulled = false;
    group.add(mesh); gwMeshes.push({ mesh, recs, uK });
  }
  const keyRoles = {}; for (const p of gws) keyRoles[p.role] = (keyRoles[p.role] || 0) + 1;
  const out = { count: placed.length, draws: meshes.length + gwMeshes.length, roles: { ...Object.fromEntries(Object.keys(byRole).map(r => [r, byRole[r].length])), ...keyRoles }, parts: { people: placed.length, kit: !!kit }, group, meshes, placed: placedOut, kit: !!kit };
  let t = 0, frozen = null;
  out.freeze = v => { frozen = (v === false || v == null) ? null : (typeof v === 'number' ? v : 10); };
  out.time = () => (frozen != null ? frozen : t);
  out.update = (dt) => {
    if (frozen == null) t += dt || 0;
    const T = out.time();
    if (mat.userData.shader) mat.userData.shader.uniforms.uTime.value = T;
    const cam = getCam && getCam(), f = getFocus && getFocus();
    const cx = cam && cam.position.x, cy = cam && cam.position.y, cz = cam && cam.position.z;
    const fx = f && f.x, fz = f && f.z;
    for (const g of gwMeshes) {   // the same near-lens shrink as the crowd, per figure
      g.recs.forEach((r, i) => { const ax = r.x - cx, ay = r.y + 1.2 - cy, az = r.z - cz, c2 = (cx != null) ? ax * ax + ay * ay + az * az : 9801, nf = NEAR_FADE + 0.4;   // v4.1 (audit #25)
        g.uK[i] = c2 < nf * nf ? Math.max(0.02, Math.min(1, (Math.sqrt(c2) - 0.25) / NEAR_FADE)) : 1; });
      const sh = g.mesh.material.userData.shader; if (sh) sh.uniforms.uTime.value = T;
    }
    const dummy2 = dummy;
    for (const m of meshes) {
      let dirty = false, walkDirty = false;
      for (let i = 0; i < m.n; i++) {
        const r = m.rec[i];
        // v4.1 (Gemini audit #25): squared distances in the per-frame crowd loop; a square root only when she is close enough to fade
        const hx2 = r.x - fx, hz2 = r.z - fz, near = (fx != null) && hx2 * hx2 + hz2 * hz2 < ANIM_R * ANIM_R;
        const ax = r.x - cx, ay = r.y + 1.2 - cy, az = r.z - cz, c2 = (cx != null) ? ax * ax + ay * ay + az * az : 9801, nf = NEAR_FADE + 0.4;
        const wantWalk = near ? 0.55 : 0; // a gentle in-place walk when she is nearby; idle bob otherwise
        if (Math.abs(m.walk[i * 2] - wantWalk) > 0.05) { m.walk[i * 2] += (wantWalk - m.walk[i * 2]) * Math.min(1, (dt || 0.016) * 3); walkDirty = true; }
        let k = 1;
        if (c2 < nf * nf) k = Math.max(0.02, Math.min(1, (Math.sqrt(c2) - 0.25) / NEAR_FADE));
        const bob = (near ? Math.abs(Math.sin(T * 2.6 + m.phase[i])) * 0.03 * Math.max(m.walk[i * 2], 0.25) : 0);
        if (Math.abs(k - m.scaleK[i]) > 0.01 || bob > 0.001 || near) {
          m.scaleK[i] = k;
          dummy2.position.set(r.x, r.y + bob, r.z);
          dummy2.rotation.set(0, r.ry, 0);
          dummy2.scale.setScalar(r.s * k);
          dummy2.updateMatrix();
          m.mesh.setMatrixAt(i, dummy2.matrix);
          dirty = true;
        }
      }
      if (dirty) m.mesh.instanceMatrix.needsUpdate = true;
      if (walkDirty) m.mesh.geometry.attributes.instWalk.needsUpdate = true;
    }
  };
  out.dispose = () => {
    group.removeFromParent();
    for (const m of meshes) { m.mesh.geometry.dispose(); }
    for (const g of gwMeshes) { g.mesh.geometry.dispose(); g.mesh.material.dispose(); }
    mat.dispose();
  };
  return out;
}
