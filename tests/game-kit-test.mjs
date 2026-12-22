// v4.1 game-kit sync test (plain node, no build): node tests/game-kit-test.mjs (registers ./three-hook.mjs automatically)
// Checks the vendored shared/game-kit copy against its HASHES, then runs the game-kit minigame checks through this game's own
// world/minigames/feel.js and ride.js (so the re-exports are what the games really import), and the kit version.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import './three-hook.mjs';
const THREE = await import('three');
const F = await import('../world/minigames/feel.js');
const R = await import('../world/minigames/ride.js');
const { KIT_VERSION, makeKit, tuftGeo, rockGeo, vc, P, M } = await import('../world/minigames/lib.js');
const { jitterInst } = await import('../world/inst-jitter.js');
const GK = await import('../shared/game-kit/clutter.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('  ok - ' + m); };
const dir = new URL('../shared/game-kit/', import.meta.url);
const want = readFileSync(new URL('HASHES', dir), 'utf8').trim().split('\n').map(l => l.split(/\s+/));
for (const [h, f] of want) ok(createHash('sha256').update(readFileSync(new URL(f, dir))).digest('hex') === h, 'vendored shared/game-kit/' + f + ' matches HASHES (read-only copy of eleveneff/game-kit)');
ok(readFileSync(new URL('VERSION', dir), 'utf8').trim() === '0.3.0' && KIT_VERSION === 1.2, 'game-kit 0.3.0 vendored; mini-game KIT_VERSION 1.2');
ok(typeof R.makeToboggan === 'function', 'ride.js keeps the game-specific toboggan locally');
// feel
const p = F.chasePose({ x: 2, y: 0.1, speed: 5, top: 10, behind: 7, height: 3, minY: 4 });
ok(p.y === 4 && p.z === -7 && Math.abs(p.k - 0.5) < 1e-9, 'chasePose: minY floors the camera height, k = speed/top');
ok(F.chasePose({ speed: 20, top: 10 }).k === 1 && F.chasePose({}).y === 3.3, 'chasePose: k clamps at 1; defaults unchanged (no minY = old pose)');
ok(F.turnRoll(1, 1) === -0.07 && F.turnRoll(-5, 2) === 0.07 && F.turnRoll(0.5, 0) === 0, 'turnRoll: max ~4 degrees, clamped steer and speed');
ok(F.rubber(30, 1, 10) === 0 && F.rubber(5, 5, 10) === 0 && F.rubber(40, 5, 10) === 0.28 && F.rubber(-40, 5, 10) === -0.28, 'rubber: off at the start and in the dead zone, capped at 0.28');
const calls = []; const ctx = { cam: (...a) => calls.push(a), setFov: f => calls.push(['fov', f]), roll: r => calls.push(['roll', r]) };
F.chaseCam(ctx, { speed: 10, top: 10, roll: 0.03 }); ok(calls.length === 3 && calls[2][1] === 0.03, 'chaseCam: applies pose, fov and roll');
const fl = F.makeFeel(); fl.startHitStop(0.05); ok(fl.tick(0.016) === 0, 'makeFeel: hit-stop freezes dt');
// ride
const s = R.makeSpring(); let v = 0; for (let i = 0; i < 200; i++) v = s.step(1 / 60, 1); ok(Math.abs(v - 1) < 0.01, 'makeSpring settles on its target (k 40, c 8)');
let mx = 0; for (let t = 0; t < 60; t += 0.05) mx = Math.max(mx, Math.abs(R.swellRoll(t))); ok(mx <= 0.022 * 1.4 + 1e-9 && mx > 0.015, 'swellRoll stays within +-1.4 amp');
const root = new THREE.Group(), puffs = []; const kit = { basic: o => new THREE.MeshBasicMaterial(o), puff: (...a) => puffs.push(a) };
const rp = R.makeRipples(kit, root, { n: 4, life: 1 }); ok(root.children.length === 1 && rp.mesh.count === 4, 'makeRipples: one InstancedMesh for the whole pool');
for (let i = 0; i < 6; i++) rp.spawn(i, 0, 0, 2); rp.step(0.5); const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(); rp.mesh.getMatrixAt(0, m4); pos.setFromMatrixPosition(m4);
ok(pos.y === 0 && pos.x === 4, 'makeRipples: the oldest ring is reused when the pool is full');
rp.step(1.0); rp.step(0.1); rp.mesh.getMatrixAt(0, m4); pos.setFromMatrixPosition(m4); ok(pos.y === -100, 'makeRipples: spent rings park at y=-100 (never scaled to 0)');
const sl = R.makeSpeedLines(kit, root, { n: 8 }); sl.update(0, 0, 0, 0.5, 1); ok(!sl.mesh.visible, 'makeSpeedLines: hidden below 60% speed'); sl.update(0, 0, 0, 1, 1); ok(sl.mesh.visible && sl.mesh.material.opacity > 0, 'makeSpeedLines: shown at top speed');
const sp = R.makeSpray(kit, { gap: 0.05 }); sp.step(0.02, 0, 0, 0, 5); sp.step(0.04, 0, 0, 0, 5); sp.step(0.1, 0, 0, 0, 0.5); ok(puffs.length === 1, 'makeSpray: one burst per gap, none when slow');
// clutter + inst-jitter through this game's own lib.js / world/inst-jitter.js shims
ok(vc === GK.vc && P === GK.P && M === GK.M && tuftGeo === GK.tuftGeo && rockGeo === GK.rockGeo, 'lib.js re-exports vc, P, M, tuftGeo, rockGeo from the vendored game-kit (one copy)');
{ const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : noop, apply: () => noop, set: () => true });   // canvas stub for makeKit's puff texture
  globalThis.document = globalThis.document || { createElement: () => ({ width: 0, height: 0, getContext: () => noop }) };
  const root = new THREE.Group(); let sd = 3; const kit = makeKit({ root, rnd: () => (sd = (sd * 16807) % 2147483647) / 2147483647 });
  const m = kit.clutter(root, { geo: tuftGeo(), n: 16, box: [-4, 4, -4, 4], ok: (x) => x < 0 }); const m4 = new THREE.Matrix4(), v = new THREE.Vector3(); let good = true, placed = 0;
  for (let i = 0; i < 16; i++) { m.getMatrixAt(i, m4); v.setFromMatrixPosition(m4); if (v.y !== -100) { placed++; good = good && v.x < 0; } }
  ok(m.isInstancedMesh && m.material.vertexColors && placed > 8 && good, 'kit.clutter wraps game-kit scatter with the arena Lambert and ctx.rnd'); }
{ const im = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 30); jitterInst(im); const c = new THREE.Color(); im.getColorAt(5, c);
  ok(Math.abs(c.r - 1) <= 0.06 + 1e-6 && im.instanceColor, 'world/inst-jitter.js shim gives the game-kit jitterInst'); }
console.log('PASSED ' + n);
