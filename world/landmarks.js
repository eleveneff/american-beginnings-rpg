// world/landmarks.js — v3.7–v3.8: realistic landmarks for Levels 1–9, in a stylized world.
// Tree-fade (v3.5.0) only shrinks trees on the camera-to-hero line, so a pine beside a pueblo or mound
// still hides it in the shot. This module keeps an open clearing around every planned landmark
// (Princess Prep's lesson), trims instanced trees that landed in one, and lists the landmarks for
// the visibility test and before/after shots. No save data, no control changes, no coin-cap changes.
import * as THREE from 'three';

export const TREE_RE = /^(elms|maples|oaks|pines|birches|palms|laurels|spruces|conifers|trees|cypress|junipers|shrubs|sage|olives|willows)$/;
export const FILLER_RE = /^(houses-brick|houses-wood)$/;   // instanced town-house fill, not the hand-placed landmarks

// Hero landmark and secondary sites for Levels 1–9. r is the open-spot radius (trees, tall scrub and filler town houses stay out).
// view is a suggested approach [x, z] for shots and the visibility test; look is the aim point.
export const CATALOG = {
  s1: [
    { id: 'ice-margin', x: -5, z: 120, r: 16, y: 10, label: 'Ice-sheet margin', hero: true, view: [-25, 102], look: [-20, 124] },
    { id: 'camp-shelters', x: 0, z: 8, r: 10, y: 2.0, label: 'Hide windbreaks', view: [0, -4], look: [0, 9] },
    { id: 'herds', x: 44, z: 40, r: 8, y: 2.4, label: 'Mammoth and bison herds', view: [18, 18], look: [44, 40] },
    { id: 'hearth', x: -15, z: 85, r: 8, y: 2.0, label: "Toolmakers' hearth", view: [-15, 76], look: [-15, 85] }
  ],
  s2: [
    { id: 'plank-houses', x: 41, z: 52, r: 12, y: 3.4, label: 'Northwest cedar plank houses', hero: true, view: [38, 66], look: [41, 52] },
    { id: 'pueblo', x: 44, z: -54, r: 15, y: 5.0, label: 'Pueblo cliff and plaza', hero: true, view: [32, -28], look: [44, -55] },
    { id: 'cahokia-mound', x: -44, z: -54, r: 16, y: 8.0, label: 'Cahokia platform mound', hero: true, view: [-32, -29], look: [-44, -54] },
    { id: 'longhouses', x: -42, z: 48, r: 17, y: 4.0, label: 'Eastern Woodlands longhouses', hero: true, view: [-20, 30], look: [-42, 48] },
    { id: 'plains-camp', x: 56, z: -2, r: 10, y: 2.4, label: 'Plains hide tepees (dog days)', view: [40, -1], look: [56, -2] }
  ],
  s3: [
    { id: 'palos-square', x: -38, z: 58, r: 12, y: 8.0, label: 'Palos and the Church of San Jorge', hero: true, view: [-38, 44], look: [-38, 58] },
    { id: 'palos-quay', x: -36, z: 18, r: 11, y: 4.5, label: 'Palos quay and the 1492 ships', hero: true, view: [-34, 24], look: [-38, 14] },
    { id: 'lucayan', x: 70, z: 12, r: 13, y: 3.2, label: 'Lucayan beach village', hero: true, view: [58, 0], look: [70, 12] }
  ],
  s4: [
    { id: 'st-augustine', x: -56, z: -48, r: 13, y: 3.4, label: 'St. Augustine, 1565 (timber)', hero: true, view: [-56, -58], look: [-60, -48] },
    { id: 'governors-palace', x: 60, z: -14, r: 13, y: 3.8, label: "Palace of the Governors", hero: true, view: [60, -28], look: [60, -14] },
    { id: 'quebec-habitation', x: -12, z: 61.3, r: 11, y: 5.0, label: "Champlain's Habitation, 1608", hero: true, view: [-12, 55.4], look: [-12, 61.3] },
    { id: 'new-amsterdam', x: -58, z: 16, r: 11, y: 4.2, label: 'New Amsterdam', hero: true, view: [-58, 10], look: [-58, 18] }
  ],
  s5: [
    { id: 'james-fort', x: -22, z: -24, r: 15, y: 4.0, label: 'James Fort, 1607', hero: true, view: [-6, -22], look: [-22, -24] },
    { id: 'mayflower', x: -61, z: 22, r: 9, y: 5.0, label: 'Mayflower at Cape Cod Harbor', hero: true, view: [-46, 22], look: [-61, 22] },
    { id: 'plymouth-street', x: -19, z: 40, r: 13, y: 3.2, label: "Plymouth's first street", hero: true, view: [-19, 32], look: [-19, 42] }
  ],
  s6: [
    { id: 'williamsburg-capitol', x: -16, z: -22, r: 14, y: 6.5, label: 'Williamsburg Capitol, about 1705', hero: true, view: [-14, -36], look: [-16, -22] },
    { id: 'charles-town-rice', x: -33, z: -56, r: 14, y: 2.4, label: 'Charles Town rice fields, 1740s', view: [-36, -68], look: [-33, -56] },
    { id: 'philadelphia-street', x: -28, z: 8, r: 14, y: 4.2, label: 'A Philadelphia street, 1740s', hero: true, view: [-28, 4], look: [-28, 14] },
    { id: 'ne-meetinghouse', x: -44, z: 34, r: 12, y: 7.0, label: 'A New England meetinghouse', hero: true, view: [-44, 24], look: [-44, 34] }
  ],
  s7: [
    { id: 'fort-necessity', x: 7, z: -7, r: 14, y: 3.2, label: 'Fort Necessity, 1754', hero: true, view: [7, -20], look: [7, -7] },
    { id: 'wills-creek', x: -35, z: -27, r: 12, y: 3.6, label: 'Wills Creek trading post, 1754', view: [-34, -42], look: [-35, -27] },
    { id: 'albany-street', x: -30, z: 39, r: 14, y: 6.0, label: 'Albany, the Stadt Huys, 1754', view: [-30, 20], look: [-30, 39] },
    { id: 'quebec-heights', x: -16, z: 79, r: 16, y: 8.0, label: 'Quebec heights, 1759', view: [8, 72], look: [-16, 79] }
  ],
  s8: [
    { id: 'old-south', x: 29, z: 16.5, r: 14, y: 10.0, label: 'Old South Meeting House, 1729', hero: true, view: [28, -5], look: [29, 16.5] },
    { id: 'faneuil-hall', x: 1, z: 43.5, r: 13, y: 7.0, label: 'Faneuil Hall, 1742', view: [2, 28], look: [1, 43.5] },
    { id: 'long-wharf', x: -48, z: -34, r: 14, y: 4.5, label: 'Long Wharf, 1768', view: [-24, -44], look: [-48, -34] },
    { id: 'liberty-tree', x: -10.5, z: -56, r: 12, y: 7.0, label: 'The Liberty Tree, 1765', view: [-2, -66], look: [-10.5, -56] }
  ],
  s9: [
    { id: 'buckman-green', x: -6, z: -58, r: 16, y: 4.5, label: 'Buckman Tavern and Lexington Green', view: [-6, -70], look: [-6, -54] },
    { id: 'north-bridge', x: -32, z: -24, r: 14, y: 3.0, label: 'Concord North Bridge', view: [-44, -32], look: [-32, -24] },
    { id: 'breeds-hill', x: 16, z: 8, r: 14, y: 3.2, label: "Breed's Hill redoubt, June 1775", view: [16, -6], look: [16, 8] },
    { id: 'independence-hall', x: 8, z: 98, r: 18, y: 14.0, label: 'Pennsylvania State House, 1776', hero: true, view: [8, 80], look: [8, 98] }
  ]
};

let sid = null, clearings = [];

export function prepare(nextSid) {
  sid = nextSid;
  clearings = (CATALOG[nextSid] || []).map(c => Object.assign({}, c));
  return clearings;
}

export function addClearing(x, z, r, id, extra) { clearings.push(Object.assign({ x, z, r, id }, extra || {})); }

export function inClearing(x, z, pad = 0) {
  for (const c of clearings) if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return c;
  return null;
}

export function list() { return clearings; }
export function currentSid() { return sid; }

function instPos(array, i) { const b = i * 16; return [array[b + 12], array[b + 13], array[b + 14]]; }

// Compact instanced trees/shrubs whose roots sit in a clearing. Reducing .count (not just scaling to 0)
// is what keeps the triangle budget honest. Also drops the matching small circle colliders and camera
// occluders so she does not bump into an invisible trunk.
export function trimVegetation(scene, colliders, camOcc) {
  const removed = [], removedH = []; let dropped = 0, meshes = 0;
  if (!scene || !clearings.length) return { dropped: 0, meshes: 0, removed };
  scene.traverse(o => {
    if (!o.isInstancedMesh || o.userData.ink) return;
    const name = o.name || '';
    const isTree = TREE_RE.test(name), isHouse = FILLER_RE.test(name);
    if (!isTree && !isHouse) return;
    const n = o.count, a = o.instanceMatrix.array, keep = [];
    for (let i = 0; i < n; i++) { const p = instPos(a, i); if (inClearing(p[0], p[2], 0)) { (isHouse ? removedH : removed).push([p[0], p[2]]); dropped++; } else keep.push(i); }
    if (keep.length === n) return;
    meshes++;
    // Pack into a side buffer first. Object3D.updateMatrix() would overwrite a copied matrix
    // with the dummy's own transform and pile the leftover trees at the origin.
    const packed = new Float32Array(keep.length * 16);
    for (let k = 0; k < keep.length; k++) packed.set(a.subarray(keep[k] * 16, keep[k] * 16 + 16), k * 16);
    a.set(packed, 0);
    o.count = keep.length; o.instanceMatrix.needsUpdate = true;
    if (typeof o.computeBoundingSphere === 'function') o.computeBoundingSphere();
  });
  const nearList = (list, x, z, pad) => { for (const p of list) if (Math.hypot(x - p[0], z - p[1]) < pad) return true; return false; };
  const nearRem = (x, z) => nearList(removed, x, z, 0.4);
  const nearHouse = (x, z) => nearList(removedH, x, z, 0.4);
  if ((removed.length || removedH.length) && colliders && Array.isArray(colliders)) {
    for (let i = colliders.length - 1; i >= 0; i--) {
      const c = colliders[i];
      if (c.type === 'c' && ((c.r <= 0.7 && nearRem(c.x, c.z)) || (c.r <= 2.5 && nearHouse(c.x, c.z)))) colliders.splice(i, 1);
    }
  }
  if ((removed.length || removedH.length) && camOcc && Array.isArray(camOcc)) {
    for (let i = camOcc.length - 1; i >= 0; i--) {
      const c = camOcc[i];
      if (c.r != null && c.r <= 2.6 && !c.arc && (nearRem(c.x, c.z) || nearHouse(c.x, c.z))) camOcc.splice(i, 1);
    }
  }
  return { dropped, meshes, removed: removed.length + removedH.length };
}

// A cheap two-level LOD for a landmark group: the detailed mesh up close, a simpler stand-in past `far` metres.
export function simpleLod(detail, standin, far = 42) {
  const lod = new THREE.LOD(); lod.name = (detail && detail.name ? detail.name : 'landmark') + '-lod';
  lod.addLevel(detail, 0); if (standin) lod.addLevel(standin, far); lod.userData.noMerge = true; return lod;
}

export function enhanceLandmarks({ lvl, sid: nextSid, B }) {
  if (nextSid && nextSid !== sid) prepare(nextSid);
  const scene = lvl && lvl.scene; if (!scene) return { update() {}, freeze() {}, list: [], trim: { dropped: 0 } };
  const cols = (lvl.colliders && (lvl.colliders.out || lvl.colliders)) || [];
  const trim = trimVegetation(scene, cols, lvl.camOcc || lvl.cameraOcc || null);
  const out = { sid, list: clearings.slice(), trim, parts: { clearings: clearings.length, trimmed: trim.dropped } };
  out.update = () => {}; out.freeze = () => {};
  lvl.landmarks = out; scene.userData.landmarks = out;
  return out;
}
