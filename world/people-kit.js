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
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(t.index);
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  geo.userData.height = t.height;
  return geo;
}
