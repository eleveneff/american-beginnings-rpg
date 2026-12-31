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
const ROOT = path.resolve(__dirname, '..');
const CA_NEON_SHA = '9def5d648ae0fc4de8e2b4cf07932fbcf083abf5';
const LOCKED_S9 = '0400848b0814cc11171a80c7ef131f0b2cebb39c6f81cfee7595937dcbe8cdad';
const LOCKED_APP = '6d7324b7852cec957d145b9688f187febcb7b3cc8b7f29a7013d2330063bfc46';
const LOCKED_RIDE = '895f4c8b30666488c734d0b4c944998dd75dccbb30da7641ed81e9dc41176c5a';
const LOCKED_KIT = {
  'shared/game-kit/clutter.js': '222e65c798db8aab67106edcef48cf2ea9e33d4073e2fbc628aa99149b665b92',
  'shared/game-kit/feel.js': '15584cd03715ae6047cc7cca838070be3629a8d827e6a08284e894a37a243c38',
  'shared/game-kit/HASHES': 'c2ccaeec15ccd7e4a3c33cf5c3eb6bdca30d169a83136967d696c5a518b509be',
  'shared/game-kit/inst-jitter.js': '9ec46d9f74c7f398a3ae294196eca87be916a2b760b74cbedd3cbea1bcb57991',
  'shared/game-kit/ride.js': 'a5a16842a94aafd0c5a8ef1a966aefb36a785b6e9285631be11d27e7d1db041e',
  'shared/game-kit/VERSION': 'd915cc95d6ca8f47ae297713ed46d4e5c5d99ddd29fc3c61e263bdf305f2b5b0'
};

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
function shaFile(rel) { return sha256(fs.readFileSync(path.join(ROOT, rel))); }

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
  assert.strictEqual(shaFile('app.js'), LOCKED_APP);
});

check('shared/game-kit stays untouched', () => {
  for (const [rel, hex] of Object.entries(LOCKED_KIT)) {
    assert.strictEqual(shaFile(rel), hex, rel + ' changed');
  }
});

check('pack toboggan model and history comment stay as on main', () => {
  assert.strictEqual(shaFile('world/minigames/ride.js'), LOCKED_RIDE);
  const ride = read('world/minigames/ride.js');
  assert.ok(ride.includes('History for the toboggan: the word comes from an Algonquian language'));
  assert.ok(ride.includes('export function makeToboggan'));
});

check('Winter Mission history text stays as on main', () => {
  const now = read('world/minigames/letter.js');
  assert.ok(now.includes("intro: 'In late <b>1753</b>, Virginia’s governor sent 21-year-old <b>George Washington</b> through the winter woods to <b>Fort Le Boeuf</b> with a letter telling the French to leave. The guide <b>Christopher Gist</b> went with him. You walk that same icy road.'"));
  assert.ok(now.includes('Ford <b>3 creeks</b> and deliver it.'));
  assert.ok(now.includes('The French commander, <b>Legardeur de Saint-Pierre</b>, received him politely and <b>refused</b> to leave.'));
  assert.ok(now.includes('Toboggan: an Algonquian word. Northeastern peoples hauled loads over snow on them.'));
  assert.ok(now.includes("rude: 'A rude message helps no one. Washington delivered it firmly and courteously.'"));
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
  assert.strictEqual(shaFile('app.js'), LOCKED_APP);
});

if (fails) {
  console.error('NEON NIGHT PRECHECK FAILED (' + fails + ')');
  process.exit(1);
}
console.log('NEON NIGHT PRECHECK PASSED');
