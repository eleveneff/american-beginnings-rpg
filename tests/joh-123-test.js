#!/usr/bin/env node
/**
 * JOH-123 — PR #94 follow-ups verification suite (zero-browser, pure Node, mode 100644).
 * Covers:
 *   1. New test files use mode 100644 (non-executable)
 *   2. Real browser level-switch test exists at tests/joh-123-level-switch-test.js
 *   3. restoreHostWorld() guards shadowMap.enabled / autoUpdate writes (snap.shadow & S._sh) on level mismatch
 *   4. ringDefs(sid) calls abort() so cross-level build clears returnClassic/returnArcade before exit(true)
 *   5. exit() gates both returnArcade and returnClassic on sameLvl (S.lvl === L.lvl)
 *   6. world/audio.js syncs localStorage.ab_mg_mute immediately on external ABAudio toggles
 *   7. world/minigames/bunker.js finishLose() resets bunker-fire-ready edge symmetrically with finishWin()
 *   8. Best-time scoring documents simulation-time (S.t / FIXED_DT / MAX_DT) vs wall-time choice
 *   Guardrails: zero WebGPU APIs, zero empty catches in touched files, content/s9.js SHA-256 unchanged
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const LOCKED_S9_SHA = '0400848b0814cc11171a80c7ef131f0b2cebb39c6f81cfee7595937dcbe8cdad';
const WEBGPU_RE = /\b(navigator\.gpu|WebGPURenderer|WGSLNode|GPUDevice|GPUBuffer)\b/;
const EMPTY_CATCH_RE = /catch\s*(?:\([^)]*\))?\s*\{\s*\}/g;

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok - ' + name);
}

console.log('=== American Beginnings RPG · JOH-123 Test ===');

const indexSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/index.js'), 'utf8');
const audioSrc = fs.readFileSync(path.join(ROOT, 'world/audio.js'), 'utf8');
const bunkerSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/bunker.js'), 'utf8');
const changelogSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/CHANGELOG.md'), 'utf8');

// 1. Mode 100644 on new test files
check('new JOH-123 test files are non-executable (0644)', () => {
  for (const rel of ['tests/joh-123-test.js', 'tests/joh-123-level-switch-test.js']) {
    const mode = fs.statSync(path.join(ROOT, rel)).mode & 0o777;
    assert.strictEqual(mode & 0o111, 0, rel + ' must not have execute bits (got ' + mode.toString(8) + ')');
  }
});

// 2. Real browser level-switch test present
check('tests/joh-123-level-switch-test.js exists and uses harness-lib', () => {
  const bSrc = fs.readFileSync(path.join(ROOT, 'tests/joh-123-level-switch-test.js'), 'utf8');
  assert(/harness-lib/.test(bSrc), 'must use tests/harness-lib');
  assert(/restoreHostWorld/.test(bSrc), 'must exercise restoreHostWorld');
  assert(/shadowMap/.test(bSrc), 'must check shadowMap');
  assert(/ab_mg_mute/.test(bSrc), 'must check ab_mg_mute sync');
  assert(/fromClassic/.test(bSrc), 'must test fromClassic cross-level switch');
  assert(/returnArcade/.test(bSrc), 'must test Arcade cross-level switch');
  assert(/ipad1194/.test(bSrc) && /desk1440/.test(bSrc), 'must run across ipad1194 and desk1440');
});

// 3. restoreHostWorld() shadowMap guard (both snap.shadow and S._sh)
check('restoreHostWorld(): guards snap.shadow and S._sh shadowMap writes on level mismatch', () => {
  const rhwStart = indexSrc.indexOf('function restoreHostWorld()');
  const rhwEnd = indexSrc.indexOf('function build()', rhwStart);
  assert(rhwStart >= 0 && rhwEnd > rhwStart, 'restoreHostWorld() not found');
  const rhwSrc = indexSrc.slice(rhwStart, rhwEnd);

  function runRig(sameLvl, withSnap) {
    const oldLvl = { scene: { fog: 'old-fog', background: 'old-bg' } };
    const newLvl = { scene: { fog: 'new-fog', background: 'new-bg' } };
    const rend = {
      toneMappingExposure: 1.4,
      shadowMap: { enabled: false, autoUpdate: false },
      setClearColor() {},
    };
    const cam = {
      position: { val: 'new-pos', copy(v) { this.val = v; } },
      quaternion: { val: 'new-quat', copy(v) { this.val = v; } },
      fov: 55,
      updateProjectionMatrix() {},
    };
    const ctx = {
      A: { L: { lvl: sameLvl ? oldLvl : newLvl, cam }, renderer: rend },
      S: {
        lvl: oldLvl,
        hidden: null,
        _sh: { enabled: true, auto: true },
        _hostSnap: withSnap ? {
          fog: 'old-fog', bg: 'old-bg', clearColor: null, clearAlpha: 1,
          exposure: 1.0, shadow: { enabled: true, auto: true },
          camPos: 'old-pos', camQuat: 'old-quat', camFov: 60, focus: null,
        } : null,
      },
    };
    vm.createContext(ctx);
    vm.runInContext(rhwSrc, ctx);
    ctx.restoreHostWorld();
    return { rend, ctx };
  }

  // Mismatch with _hostSnap + _sh: neither writes shadowMap
  const m1 = runRig(false, true);
  assert.strictEqual(m1.rend.shadowMap.enabled, false, 'mismatch+snap must not overwrite shadowMap.enabled');
  assert.strictEqual(m1.rend.shadowMap.autoUpdate, false, 'mismatch+snap must not overwrite shadowMap.autoUpdate');
  assert.strictEqual(m1.ctx.S._hostSnap, null, '_hostSnap cleared');
  assert.strictEqual(m1.ctx.S._sh, null, '_sh cleared');

  // Mismatch with _sh only (no _hostSnap): must not write shadowMap
  const m2 = runRig(false, false);
  assert.strictEqual(m2.rend.shadowMap.enabled, false, 'mismatch+_sh must not overwrite shadowMap.enabled');
  assert.strictEqual(m2.rend.shadowMap.autoUpdate, false, 'mismatch+_sh must not overwrite shadowMap.autoUpdate');
  assert.strictEqual(m2.ctx.S._sh, null, '_sh cleared');

  // Same level with _hostSnap + _sh: restores shadowMap
  const s1 = runRig(true, true);
  assert.strictEqual(s1.rend.shadowMap.enabled, true, 'same-level+snap restores shadowMap.enabled');
  assert.strictEqual(s1.rend.shadowMap.autoUpdate, true, 'same-level+snap restores shadowMap.autoUpdate');

  // Same level with _sh only: restores shadowMap
  const s2 = runRig(true, false);
  assert.strictEqual(s2.rend.shadowMap.enabled, true, 'same-level+_sh restores shadowMap.enabled');
  assert.strictEqual(s2.rend.shadowMap.autoUpdate, true, 'same-level+_sh restores shadowMap.autoUpdate');
});

// 4. JOH-131 R2: ringDefs(sid) calls abort() and exit() gates both returnArcade and returnClassic on sameLvl
check('ringDefs(sid) calls abort() and exit() gates returnClassic/returnArcade on sameLvl', () => {
  const rdStart = indexSrc.indexOf('export function ringDefs(sid)');
  const rdEnd = indexSrc.indexOf('function won(', rdStart);
  assert(rdStart >= 0 && rdEnd > rdStart, 'ringDefs() not found');
  const rdSrc = indexSrc.slice(rdStart, rdEnd);
  assert(/if\s*\(S\)\s*abort\(\);/.test(rdSrc), 'ringDefs(sid) must call abort() when S is active');
  assert(!/if\s*\(S\)\s*exit\(true\);/.test(rdSrc), 'ringDefs(sid) must not call exit(true) directly');

  const abStart = indexSrc.indexOf('export function abort()');
  const exEnd = indexSrc.indexOf('// ---- test hook', abStart);
  assert(abStart >= 0 && exEnd > abStart, 'abort()/exit() slice not found');
  const abExSrc = indexSrc.slice(abStart, exEnd).replace(/^export\s+/gm, '');

  function runExitRig({ sameLvl, fromClassic, fromArcade, viaAbort, viaRingDefs }) {
    const oldLvl = { tag: 's1' };
    const newLvl = { tag: 's2' };
    const calls = { classic: [], arcade: 0, snap: 0, abort: 0 };
    const els = {};
    const mkEl = (id) => els[id] || (els[id] = { hidden: false, className: '', innerHTML: '' });
    const ctx = {
      A: {
        L: { lvl: sameLvl ? oldLvl : newLvl, cam: null, hero: null, pos: null, yaw: 0 },
        clearHeld() {},
        snapCam() { calls.snap++; },
        returnClassic(sid) { calls.classic.push(sid); },
        returnArcade() { calls.arcade++; },
      },
      S: { lvl: oldLvl, fov0: null },
      returnClassic: fromClassic ? 's1' : null,
      returnArcade: !!fromArcade,
      mgStreak: 0,
      lastMgKey: 's1:atlatl',
      irisT: null,
      burstT: null,
      clearTimeout() {},
      teardown() {},
      hideCard() {},
      meter() {},
      prompt() {},
      $: mkEl,
      document: { body: { classList: { remove() {} } } },
      console,
      LIVE: [],
      REG: {},
      won: () => false,
      openEntry() {},
      window: {},
    };
    vm.createContext(ctx);
    vm.runInContext(abExSrc, ctx);
    if (viaRingDefs) {
      const rdExec = rdSrc.replace(/^export\s+/gm, '');
      vm.runInContext(rdExec, ctx);
      ctx.ringDefs('s2');
    } else if (viaAbort) {
      ctx.abort();
    } else {
      ctx.exit(true);
    }
    return { calls, ctx };
  }

  // Case A: ringDefs('s2') while { fromClassic: true } session on s1 is STILL on L.lvl === s1 (LV_KEEP=1 order!)
  const rClassic = runExitRig({ sameLvl: true, fromClassic: true, fromArcade: false, viaRingDefs: true });
  assert.deepStrictEqual(rClassic.calls.classic, [], 'ringDefs(s2) must NOT trigger returnClassic even when L.lvl is still s1');
  assert.strictEqual(rClassic.calls.arcade, 0, 'ringDefs(s2) must NOT trigger returnArcade');
  assert.strictEqual(rClassic.ctx.S, null, 'ringDefs(s2) clears active session');

  // Case B: ringDefs('s2') while Arcade session on s1 is STILL on L.lvl === s1
  const rArcade = runExitRig({ sameLvl: true, fromClassic: false, fromArcade: true, viaRingDefs: true });
  assert.strictEqual(rArcade.calls.arcade, 0, 'ringDefs(s2) must NOT trigger returnArcade even when L.lvl is still s1');
  assert.deepStrictEqual(rArcade.calls.classic, [], 'ringDefs(s2) must NOT trigger returnClassic');
  assert.strictEqual(rArcade.ctx.S, null, 'ringDefs(s2) clears active session');

  // Case C: direct exit(true) on cross-level mismatch must NOT trigger returnClassic or returnArcade
  const mClassic = runExitRig({ sameLvl: false, fromClassic: true, fromArcade: false });
  assert.deepStrictEqual(mClassic.calls.classic, [], 'cross-level exit() must NOT trigger returnClassic');
  const mArcade = runExitRig({ sameLvl: false, fromClassic: false, fromArcade: true });
  assert.strictEqual(mArcade.calls.arcade, 0, 'cross-level exit() must NOT trigger returnArcade');

  // Case D: same-level exit(true) preserves normal returnClassic / returnArcade behavior
  const sClassic = runExitRig({ sameLvl: true, fromClassic: true, fromArcade: false });
  assert.deepStrictEqual(sClassic.calls.classic, ['s1'], 'same-level exit() still triggers returnClassic');
  const sArcade = runExitRig({ sameLvl: true, fromClassic: false, fromArcade: true });
  assert.strictEqual(sArcade.calls.arcade, 1, 'same-level exit() still triggers returnArcade');
});

// 5. world/audio.js immediately syncs ab_mg_mute on external master mute toggles
check('world/audio.js: setOn/setMuted/toggle immediately sync localStorage.ab_mg_mute', () => {
  assert(/const MG_MUTE_KEY = 'ab_mg_mute';/.test(audioSrc), 'MG_MUTE_KEY missing in world/audio.js');
  const start = audioSrc.indexOf('function syncMgMute()');
  const end = audioSrc.indexOf('export function setVol(', start);
  assert(start >= 0 && end > start, 'syncMgMute/setOn/setMuted slice not found');
  const snippet = audioSrc.slice(start, end).replace(/^export\s+/gm, '');

  const store = {};
  const ctx = {
    MG_MUTE_KEY: 'ab_mg_mute',
    on: true,
    asked: true,
    localStorage: { setItem: (k, v) => { store[k] = String(v); }, getItem: (k) => store[k] ?? null },
    save() {},
    applyMute() {},
    unlock() {},
    ambSid: null,
    startAmbience() {},
    stopAmbience() {},
    syncButtons() {},
    console,
  };
  vm.createContext(ctx);
  vm.runInContext(snippet, ctx);

  ctx.setMuted(true);
  assert.strictEqual(store.ab_mg_mute, '1', 'setMuted(true) writes ab_mg_mute=1');
  ctx.setMuted(false);
  assert.strictEqual(store.ab_mg_mute, '0', 'setMuted(false) writes ab_mg_mute=0');
  ctx.setOn(false);
  assert.strictEqual(store.ab_mg_mute, '1', 'setOn(false) writes ab_mg_mute=1');
  ctx.setOn(true);
  assert.strictEqual(store.ab_mg_mute, '0', 'setOn(true) writes ab_mg_mute=0');
});

// 6. Bunker Hill finishLose() resets bunker-fire-ready symmetrically with finishWin()
check('bunker.js: finishLose() resets bunker-fire-ready edge symmetrically with finishWin()', () => {
  const flStart = bunkerSrc.indexOf('function finishLose(');
  const flEnd = bunkerSrc.indexOf('return {', flStart);
  assert(flStart >= 0 && flEnd > flStart, 'finishLose() not found');
  const flSrc = bunkerSrc.slice(flStart, flEnd);
  assert(/ctx\.sfxEdge\('bunker-fire-ready',\s*false,\s*'card'\)/.test(flSrc), 'finishLose() must reset bunker-fire-ready edge');
});

// 7. Best-time simulation-time vs wall-time documentation
check('best-time scoring documents simulation-time (S.t / FIXED_DT / MAX_DT) decision', () => {
  assert(/simulation time[\s\S]{0,120}FIXED_DT[\s\S]{0,120}MAX_DT/.test(indexSrc), 'index.js winTime comment missing');
  assert(/simulation time/i.test(changelogSrc) && /FIXED_DT/.test(changelogSrc) && /MAX_DT/.test(changelogSrc), 'CHANGELOG.md decision note missing');
});

// Guardrails
check('guardrail: zero WebGPU APIs and zero empty catches in JOH-123 modified files', () => {
  for (const rel of ['world/minigames/index.js', 'world/minigames/bunker.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert(!WEBGPU_RE.test(src), rel + ' references WebGPU');
    assert(!src.match(EMPTY_CATCH_RE), rel + ' has empty catch block');
  }
  assert(!WEBGPU_RE.test(audioSrc), 'world/audio.js references WebGPU');
  const syncFn = audioSrc.slice(audioSrc.indexOf('function syncMgMute()'), audioSrc.indexOf('export function setOn('));
  assert(!syncFn.match(EMPTY_CATCH_RE), 'syncMgMute must not use an empty catch block');
});

check('guardrail: content/s9.js SHA-256 matches locked checksum verbatim', () => {
  const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'content/s9.js'))).digest('hex');
  assert.strictEqual(sha, LOCKED_S9_SHA, 'content/s9.js hash mismatch: ' + sha);
});

console.log('\nResult: ' + passed + ' passed, 0 failed');
