#!/usr/bin/env node
/**
 * Neon Night optional toboggan skin — zero-browser Node pre-check.
 * Proves neon-off stays on the historical path, locks stay untouched, and
 * the CA neon-fx copy keeps its API.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const BASE = '6486771d4333c3aa65f27603437b1195d868723b';
const CA_NEON_SHA = '9def5d648ae0fc4de8e2b4cf07932fbcf083abf5';
const LOCKED_S9 = '0400848b0814cc11171a80c7ef131f0b2cebb39c6f81cfee7595937dcbe8cdad';

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
function gitShow(rel) {
  const r = spawnSync('git', ['show', BASE + ':' + rel], { cwd: ROOT, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('git show ' + rel + ' failed: ' + (r.stderr || r.stdout));
  return r.stdout;
}

let fails = 0;
function check(name, fn) {
  try { fn(); console.log('  ok -', name); }
  catch (err) { fails++; console.error('  FAIL -', name, err && err.message ? err.message : err); }
}

console.log('=== neon-night Node pre-check ===');

check('content/s9.js SHA stays locked', () => {
  const hex = sha256(fs.readFileSync(path.join(ROOT, 'content/s9.js')));
  assert.strictEqual(hex, LOCKED_S9);
  assert.ok(hex.startsWith('0400848b') && hex.endsWith('cdad'));
});

check('VIDEO_CDN_BASE stays untouched', () => {
  const app = read('app.js');
  assert.ok(app.includes('const VIDEO_CDN_BASE = "https://pub-3ba7eb9b28d848aebd2cf99c1963b993.r2.dev/assets/video/";'));
  assert.strictEqual(read('app.js'), gitShow('app.js'));
});

check('shared/game-kit stays untouched', () => {
  const kitDir = path.join(ROOT, 'shared/game-kit');
  for (const name of fs.readdirSync(kitDir)) {
    const rel = 'shared/game-kit/' + name;
    if (fs.statSync(path.join(ROOT, rel)).isDirectory()) continue;
    assert.strictEqual(read(rel), gitShow(rel), rel + ' changed');
  }
});

check('pack toboggan model and history comment stay as on main', () => {
  assert.strictEqual(read('world/minigames/ride.js'), gitShow('world/minigames/ride.js'));
  const ride = read('world/minigames/ride.js');
  assert.ok(ride.includes('History for the toboggan: the word comes from an Algonquian language'));
  assert.ok(ride.includes('export function makeToboggan'));
});

check('Winter Mission history text stays as on main', () => {
  const now = read('world/minigames/letter.js');
  const base = gitShow('world/minigames/letter.js');
  for (const key of ['intro:', 'how:', 'tryit:', 'hint:', 'fact:', 'recap:']) {
    const grab = (src) => {
      const i = src.indexOf(key);
      assert.ok(i >= 0, 'missing ' + key);
      return src.slice(i, src.indexOf('\n', i));
    };
    assert.strictEqual(grab(now), grab(base), key + ' changed');
  }
  assert.ok(now.includes('Toboggan: an Algonquian word. Northeastern peoples hauled loads over snow on them.'));
  assert.ok(now.includes('The French commander, <b>Legardeur de Saint-Pierre</b>, received him politely and <b>refused</b> to leave.'));
});

check('neon-fx.js is the CA module with a source-SHA header and FrontSide trail', () => {
  const src = read('world/minigames/neon-fx.js');
  assert.ok(src.includes(CA_NEON_SHA), 'missing CA source SHA');
  assert.ok(src.includes('export function createNeonFx'));
  assert.ok(src.includes('export function createNeonTheme'));
  assert.ok(src.includes('export function makeNeonTrackTexture'));
  assert.ok(src.includes('side: s.side != null ? s.side : THREE.FrontSide'));
  assert.ok(src.includes('dummy.quaternion.copy(cam.quaternion)'));
  assert.ok(!src.includes('rotateY(Math.PI)'));
  assert.ok(src.includes('trailMat = fakeBloomMaterial({ color: 0x5cffff, opacity: 1, side: THREE.FrontSide })'));
  const body = src.slice(src.indexOf('/**\n * neon-fx.js'));
  assert.ok(body.startsWith('/**\n * neon-fx.js — portable neon ride look'));
});

check('neon off never starts the night-ride skin (pixel-identical path)', () => {
  const letter = read('world/minigames/letter.js');
  assert.ok(letter.includes('if (neonNightOn()) { neon = startLetterNeon(ctx, { SL0, SL1, STUMPS, packedRun, stumpMeshes, snow, slopeLab });'));
  const starts = [...letter.matchAll(/startLetterNeon\(/g)];
  assert.strictEqual(starts.length, 1, 'startLetterNeon must be called once, behind the flag');
  assert.ok(!/startLetterNeon\(/.test(letter.replace(/if \(neonNightOn\(\)\) \{ neon = startLetterNeon/, '')));
  const neon = read('world/minigames/letter-neon.js');
  assert.ok(neon.includes("localStorage.getItem(NEON_KEY) === '1'"));
  assert.ok(neon.includes("americanBeginningsRPG_letterNeonNight"));
  assert.ok(!neon.includes('americanBeginningsRPG_v1'), 'must not write the save schema');
});

check('neon look uses CA module, no second speed-streak mesh, FrontSide holos', () => {
  const neon = read('world/minigames/letter-neon.js');
  assert.ok(neon.includes('createNeonFx'));
  assert.ok(neon.includes('streaks: false'));
  assert.ok(neon.includes('makeNeonTrackTexture'));
  assert.ok(neon.includes('fx.burst'));
  assert.ok(neon.includes('letter-neon-chute'));
  assert.ok(neon.includes('side: THREE.FrontSide'));
  assert.ok(!neon.includes('makeSpeedLines'));
  assert.ok(neon.includes('shininess: 64'));
  const fx = read('world/minigames/neon-fx.js');
  assert.ok(fx.includes('side: THREE.FrontSide'));
});

check('toggle is kid-size and lives on the Winter Mission intro card', () => {
  const css = read('world/minigames/mg.css');
  const neonRule = (css.match(/#mg-card \.mg-neon\{[^}]+\}/) || [])[0] || '';
  assert.ok(/min-height:\s*48px/.test(neonRule), 'toggle min-height');
  assert.ok(/min-width:\s*48px/.test(neonRule), 'toggle min-width');
  const idx = read('world/minigames/index.js');
  assert.ok(idx.includes('if (m.neonNight) attachNeonNightToggle();'));
  const letter = read('world/minigames/letter.js');
  assert.ok(letter.includes('neonNight: true'));
});

check('save schema files stay untouched', () => {
  assert.strictEqual(read('app.js'), gitShow('app.js'));
});

if (fails) {
  console.error('NEON NIGHT PRECHECK FAILED (' + fails + ')');
  process.exit(1);
}
console.log('NEON NIGHT PRECHECK PASSED');
