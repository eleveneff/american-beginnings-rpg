// world/minigames/ride.js — Kit v1.1 (ABRPG v4.0): shared "ride feel" pieces for sleds, canoes, boats and carts, cut down from the
// three-vehicle-ride-feel lessons so they stay cheap on iPad: a body-roll spring (damped, k~40, c~8), a pooled speed-line streak mesh
// (one InstancedMesh, hidden below ~60% speed), a snow/water spray helper over kit.puff, and a toboggan model.
// History for the toboggan: the word comes from an Algonquian language (Mi'kmaq and Abenaki forms) by way of Canadian French; peoples
// of the Northeast (Mi'kmaq, Innu, Cree, Ojibwe, Algonquin and others) hauled loads over snow on flat, curled-front sleds.
import { THREE, P, BOX, CYL, lerp, clamp } from './lib.js';

// damped spring for body roll / pitch: const r = makeSpring(); r.step(dt, target) -> value
export function makeSpring(k = 40, c = 8) { const s = { x: 0, v: 0, step(dt, target) { const h = Math.min(dt, 0.033); s.v += ((target - s.x) * k - s.v * c) * h; s.x += s.v * h; return s.x; } }; return s; }

// a pack toboggan: thin birch-coloured boards lashed side by side, a curled front, side rails, a pulling rope and a bundle of goods.
// Origin is the middle of the sled's underside; the front points to +z (the direction of travel in a mini-game arena).
export function makeToboggan(kit, { cargo = true } = {}) {
  const g = [], wood = '#c9a46a', dark = '#8a6238';
  for (let i = 0; i < 4; i++) g.push(P(BOX(0.2, 0.04, 2.0), i % 2 ? wood : '#d4b07a', -0.3 + i * 0.2, 0.05, 0));
  for (const s of [-1, 1]) g.push(P(BOX(0.04, 0.12, 1.9), dark, s * 0.42, 0.13, -0.02));
  g.push(P(BOX(0.9, 0.05, 0.05), dark, 0, 0.1, -0.5), P(BOX(0.9, 0.05, 0.05), dark, 0, 0.1, 0.4));
  // curled front: a quarter-round of boards (a torus arc) rising off the snow
  const curl = new THREE.TorusGeometry(0.34, 0.04, 5, 8, Math.PI * 0.55); curl.rotateY(Math.PI / 2);
  g.push(P(curl, wood, 0, 0.36, 1.02, 0, 0, 0, 1, 1, 2.0 * 0.5 + 0.5));
  g.push(P(BOX(0.84, 0.05, 0.18), wood, 0, 0.06, 0.98));
  if (cargo) g.push(P(BOX(0.6, 0.3, 0.8), '#5a3a22', 0, 0.3, -0.25), P(BOX(0.64, 0.04, 0.06), '#c8b088', 0, 0.46, -0.25), P(BOX(0.04, 0.3, 0.84), '#c8b088', 0, 0.3, -0.25));
  const hull = kit.mesh(g, { cast: true }); const grp = new THREE.Group(); grp.add(hull);
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 4, 10), kit.mat({ color: '#6b4a2a' })); rope.rotation.x = Math.PI / 2.4; rope.position.set(0, 0.52, 1.3); grp.add(rope);
  grp.userData.hull = hull; return grp;
}

// speed streaks: n thin boxes in a lane around the player that stream past (z decreases relative to the player). update(px, py, pz, k, t)
export function makeSpeedLines(kit, root, { n = 36, spread = 5, reach = 14 } = {}) {
  const geo = new THREE.BoxGeometry(0.025, 0.025, 1.4), mat = kit.basic({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
  const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.userData.noMerge = true; root.add(m);
  const seed = []; for (let i = 0; i < n; i++) { const a = (i * 0.618034) % 1; seed.push({ x: (a - 0.5) * 2 * spread, y: 0.25 + ((i * 7) % 11) / 11 * 2.2, ph: ((i * 0.381966) % 1) * reach }); }
  const o = new THREE.Object3D();
  return { mesh: m, update(px, py, pz, k, t) {
    const on = k > 0.6; mat.opacity = on ? Math.min(0.5, (k - 0.6) * 1.6) : 0; m.visible = on; if (!on) return;
    for (let i = 0; i < n; i++) { const s = seed[i]; const dz = ((s.ph - t * (6 + 10 * k)) % reach + reach) % reach;
      o.position.set(px + s.x, py + s.y, pz - 2 + dz); o.scale.set(1, 1, 0.6 + k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.instanceMatrix.needsUpdate = true; } };
}

// snow / water spray off the back of a runner or hull: call every frame; it emits a small burst every `gap` seconds
export function makeSpray(kit, { color = '#ffffff', gap = 0.07, n = 2 } = {}) {
  let tt = 0; const v = new THREE.Vector3();
  return { step(dt, x, y, z, speed) { tt += dt; if (tt < gap || speed < 1) return; tt = 0; v.set(x, y, z); kit.puff(v, color, n, { spread: 0.35, up: 0.8, life: 0.5, size: 0.28, grav: 2.5 }); } };
}
