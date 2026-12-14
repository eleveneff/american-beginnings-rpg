// world/minigames/ride.js — ride feel for sleds, canoes, boats and carts (kit v1.1 in ABRPG v4.0, v1.2 in v4.1).
// v4.1: the generic pieces (makeSpring, makeSpeedLines, makeSpray, swellRoll, makeRipples) moved to eleveneff/game-kit
// (minigame/ride.js 0.2.0). This game runs the read-only vendored copy in shared/game-kit/ (VERSION + HASHES there), so a page never
// depends on another site at run time. Only the toboggan model, which carries this game's history, stays here.
// History for the toboggan: the word comes from an Algonquian language (Mi'kmaq and Abenaki forms) by way of Canadian French; peoples
// of the Northeast (Mi'kmaq, Innu, Cree, Ojibwe, Algonquin and others) hauled loads over snow on flat, curled-front sleds.
import { THREE, P, BOX, CYL } from './lib.js';
export { makeSpring, makeSpeedLines, makeSpray, swellRoll, makeRipples } from '../../shared/game-kit/ride.js';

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
