#!/usr/bin/env node
/**
 * AB-PR5 Verification Suite (zero-browser, pure Node)
 * Covers all 8 PR #93 review follow-up items:
 *   1. restoreHostWorld() level-mismatch guard (S.lvl !== A.L.lvl)
 *   2. S.fixedAcc wired to a fixed-step accumulator (FIXED_DT = 1/60)
 *   3. ab_mg_mute synced with window.ABAudio mute state
 *   4. ctx.sfxEdge wired into real rising-edge mini-game events (adobe.js, bunker.js)
 *   5. Hardcoded hostDrawsWhileActive: 0 removed from getDebugState()
 *   6. pageshow / visibilitychange resume contract documented and tested (stays paused)
 *   7. Empty catch on S.game.idle replaced with console.warn('minigame:idle', e) + silent-catch scan
 *   8. Pure-Node level-switch test coverage for restoreHostWorld()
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

console.log('=== American Beginnings RPG · AB-PR5 Test ===');

const indexSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/index.js'), 'utf8');
const sfxSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/sfx.js'), 'utf8');
const adobeSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/adobe.js'), 'utf8');
const bunkerSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/bunker.js'), 'utf8');
const audioSrc = fs.readFileSync(path.join(ROOT, 'world/audio.js'), 'utf8');

// Extract restoreHostWorld() from index.js
const rhwStart = indexSrc.indexOf('function restoreHostWorld()');
const rhwEnd = indexSrc.indexOf('function build()', rhwStart);
assert(rhwStart >= 0 && rhwEnd > rhwStart, 'restoreHostWorld() not found');
const restoreHostWorldSrc = indexSrc.slice(rhwStart, rhwEnd);

function makeSnapRig(sameLevel) {
  const oldLvl = { name: 'old', scene: { fog: 'old-fog', background: 'old-bg' } };
  const newLvl = { name: 'new', scene: { fog: 'new-fog', background: 'new-bg' } };
  const activeLvl = sameLevel ? oldLvl : newLvl;
  let projUpdated = 0;
  let clearCalls = [];
  const cam = {
    position: { val: 'new-pos', copy(v) { this.val = v; } },
    quaternion: { val: 'new-quat', copy(v) { this.val = v; } },
    fov: 55,
    updateProjectionMatrix() { projUpdated++; },
  };
  const rend = {
    toneMappingExposure: 1.4,
    shadowMap: { enabled: false, autoUpdate: false },
    setClearColor(c, a) { clearCalls.push({ c, a }); },
  };
  const hiddenObj = { visible: false, _mgIso: true, layers: { mask: 0 }, _mgLay: 7 };
  const ctx = {
    A: { L: { lvl: activeLvl, cam }, renderer: rend },
    S: {
      lvl: oldLvl,
      hidden: [hiddenObj],
      _sh: { enabled: true, auto: true },
      _hostSnap: {
        fog: 'old-fog',
        bg: 'old-bg',
        clearColor: 'old-clear',
        clearAlpha: 0.75,
        exposure: 1.0,
        shadow: { enabled: true, auto: true },
        camPos: 'old-pos',
        camQuat: 'old-quat',
        camFov: 60,
        focus: null,
      },
    },
  };
  vm.createContext(ctx);
  vm.runInContext(restoreHostWorldSrc, ctx);
  return { ctx, activeLvl, cam, rend, hiddenObj, clearCalls, getProjUpdated: () => projUpdated };
}

// 1 & 8. Level-mismatch guard in restoreHostWorld()
check('restoreHostWorld(): skips fog/bg/clearColor/exposure/camera when S.lvl !== A.L.lvl', () => {
  const rig = makeSnapRig(false);
  const ok = rig.ctx.restoreHostWorld();
  assert.strictEqual(ok, true);
  assert.strictEqual(rig.activeLvl.scene.fog, 'new-fog', 'must not overwrite new level fog');
  assert.strictEqual(rig.activeLvl.scene.background, 'new-bg', 'must not overwrite new level background');
  assert.strictEqual(rig.clearCalls.length, 0, 'must not overwrite clearColor on level mismatch');
  assert.strictEqual(rig.rend.toneMappingExposure, 1.4, 'must not overwrite exposure on level mismatch');
  assert.strictEqual(rig.cam.position.val, 'new-pos', 'must not overwrite cam position on level mismatch');
  assert.strictEqual(rig.cam.quaternion.val, 'new-quat', 'must not overwrite cam quaternion on level mismatch');
  assert.strictEqual(rig.cam.fov, 55, 'must not overwrite cam fov on level mismatch');
  assert.strictEqual(rig.getProjUpdated(), 0, 'must not call updateProjectionMatrix on level mismatch');
  // shadowMap is guarded on same-level match (JOH-123); hidden-object restore still runs safely
  assert.strictEqual(rig.rend.shadowMap.enabled, false, 'shadowMap.enabled must not overwrite on level mismatch');
  assert.strictEqual(rig.rend.shadowMap.autoUpdate, false, 'shadowMap.autoUpdate must not overwrite on level mismatch');
  assert.strictEqual(rig.hiddenObj.visible, true, 'hidden child visibility should still restore');
  assert.strictEqual(rig.hiddenObj.layers.mask, 7, 'hidden child layer mask should still restore');
  assert.strictEqual(rig.ctx.S._hostSnap, null, '_hostSnap must be cleared');
});

check('restoreHostWorld(): restores fog/bg/clearColor/exposure/camera when S.lvl === A.L.lvl', () => {
  const rig = makeSnapRig(true);
  const ok = rig.ctx.restoreHostWorld();
  assert.strictEqual(ok, true);
  assert.strictEqual(rig.activeLvl.scene.fog, 'old-fog', 'same-level fog must restore');
  assert.strictEqual(rig.activeLvl.scene.background, 'old-bg', 'same-level background must restore');
  assert.deepStrictEqual(rig.clearCalls, [{ c: 'old-clear', a: 0.75 }], 'same-level clearColor must restore');
  assert.strictEqual(rig.rend.toneMappingExposure, 1.0, 'same-level exposure must restore');
  assert.strictEqual(rig.cam.position.val, 'old-pos', 'same-level cam position must restore');
  assert.strictEqual(rig.cam.quaternion.val, 'old-quat', 'same-level cam quaternion must restore');
  assert.strictEqual(rig.cam.fov, 60, 'same-level cam fov must restore');
  assert.strictEqual(rig.getProjUpdated(), 1, 'same-level updateProjectionMatrix must run');
  assert.strictEqual(rig.rend.shadowMap.enabled, true, 'shadowMap must restore');
  assert.strictEqual(rig.ctx.S._hostSnap, null, '_hostSnap must be cleared');
});

check('exit(): guards fov0 restore with S.lvl === L.lvl', () => {
  assert(/if \(L\.cam && S\.fov0 != null && (?:S\.lvl === L\.lvl|sameLvl)\)/.test(indexSrc), 'exit() must guard fov0 restore on same level');
});

// 2. Fixed-step accumulator wired to S.fixedAcc
check('index.js: S.fixedAcc wired to FIXED_DT = 1/60 accumulator in step()', () => {
  assert(/const FIXED_DT = 1 \/ 60;/.test(indexSrc), 'FIXED_DT constant missing');
  assert(/S\.fixedAcc = Math\.min\(\(S\.fixedAcc \|\| 0\) \+ gdt, MAX_DT\);/.test(indexSrc), 'accumulator add/clamp missing');
  assert(/while \(S\.fixedAcc >= FIXED_DT - 1e-6\)/.test(indexSrc), 'fixed-step while loop missing');
  assert(/S\.game\.update\(FIXED_DT, inp\);/.test(indexSrc), 'update must receive FIXED_DT');
  assert(/if \(inp\) inp\.act = false;/.test(indexSrc), 'inp.act must clear after first substep');
  assert(/step\(FIXED_DT, FIXED_DT\)/.test(indexSrc), 'forceTimeout should advance by FIXED_DT');
});

// Execute accumulator loop extracted from step() in VM
check('fixed-step accumulator executes 3 ticks for 0.05s, buffers 0.008s, clears act after 1st tick', () => {
  const m = indexSrc.match(/S\.fixedAcc = Math\.min\(\(S\.fixedAcc \|\| 0\) \+ gdt, MAX_DT\);[\s\S]*?catch \(e\) \{[^}]*\}/);
  assert(m, 'accumulator snippet not found');
  const updates = [];
  const ctx = {
    MAX_DT: 0.05,
    FIXED_DT: 1 / 60,
    gdt: 0.05,
    inp: { act: true },
    S: {
      phase: 'play',
      t: 0,
      fixedAcc: 0,
      game: { update(dt, inp) { updates.push({ dt, act: inp.act }); } },
    },
    console,
  };
  vm.createContext(ctx);
  vm.runInContext(m[0], ctx);
  assert.strictEqual(updates.length, 3, '0.05s at 60Hz should run 3 substeps');
  assert.strictEqual(updates[0].act, true, 'first substep receives act=true');
  assert.strictEqual(updates[1].act, false, 'subsequent substeps must not re-fire act');
  assert.strictEqual(updates[2].act, false);
  assert(ctx.S.fixedAcc < 1e-6, `accumulator should drain, got ${ctx.S.fixedAcc}`);
  // Sub-tick accumulation
  updates.length = 0;
  ctx.gdt = 0.008;
  vm.runInContext(m[0], ctx);
  assert.strictEqual(updates.length, 0, '0.008s should buffer without stepping');
  assert(Math.abs(ctx.S.fixedAcc - 0.008) < 1e-9);
  vm.runInContext(m[0], ctx);
  assert.strictEqual(updates.length, 0, '0.016s should buffer without stepping');
  vm.runInContext(m[0], ctx);
  assert.strictEqual(updates.length, 1, '0.024s should trigger 1 substep');
  assert(Math.abs(ctx.S.fixedAcc - (0.024 - 1 / 60)) < 1e-6);
});

// 3. ab_mg_mute synced with window.ABAudio
check('sfx.js + index.js: ab_mg_mute stays synced with window.ABAudio mute state', () => {
  const store = {};
  const sandbox = {
    window: { ABAudio: { muted: true, ready: true, setMuted(v) { this.muted = !!v; }, unlock() {}, play() {} } },
    document: { hidden: false },
    navigator: { userActivation: { hasBeenActive: true, isActive: true } },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
  };
  const code = sfxSrc.replace(/^export\s+/gm, '') + '\nthis.makeSfx = makeSfx;';
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  const s = sandbox.makeSfx();
  assert.strictEqual(s.syncMuteFromBus(), true, 'syncMuteFromBus reflects ABAudio.muted=true');
  assert.strictEqual(store.ab_mg_mute, '1', 'ab_mg_mute updated to 1');
  sandbox.window.ABAudio.muted = false;
  assert.strictEqual(s.syncMuteFromBus(), false, 'syncMuteFromBus reflects ABAudio.muted=false');
  assert.strictEqual(store.ab_mg_mute, '0', 'ab_mg_mute updated to 0');
  s.setMute(true);
  assert.strictEqual(sandbox.window.ABAudio.muted, true, 'setMute updates ABAudio');
  assert.strictEqual(store.ab_mg_mute, '1', 'setMute updates ab_mg_mute');
  assert(/function syncMute\(\)\s*\{\s*if \(window\.ABAudio\)\s*\{\s*if \(sfx && sfx\.syncMuteFromBus\) sfx\.syncMuteFromBus\(\);/.test(indexSrc), 'index.js syncMute() must call sfx.syncMuteFromBus()');
});

// 4. ctx.sfxEdge wired into real mini-game rising-edge events
check('adobe.js & bunker.js: ctx.sfxEdge wired to real rising-edge events with valid audio.js cue', () => {
  assert(/\bcard:\s*\(\)\s*=>/.test(audioSrc), 'world/audio.js must define card SFX');
  assert(/ctx\.sfxEdge\('adobe-zone',\s*nd >= zone\[0\] && nd <= zone\[1\],\s*'card'\)/.test(adobeSrc), 'adobe.js must wire sfxEdge on green-zone entry');
  assert(/ctx\.sfxEdge\('adobe-zone',\s*false,\s*'card'\)/.test(adobeSrc), 'adobe.js must reset sfxEdge on pack/end');
  assert(/ctx\.sfxEdge\('bunker-fire-ready',\s*cueFire\.visible,\s*'card'\)/.test(bunkerSrc), 'bunker.js must wire sfxEdge on FIRE cue');
  assert(/ctx\.sfxEdge\('bunker-fire-ready',\s*false,\s*'card'\)/.test(bunkerSrc), 'bunker.js must reset sfxEdge on pending/end');
});

// 5. Hardcoded hostDrawsWhileActive removed
check('index.js: hardcoded hostDrawsWhileActive: 0 removed from getDebugState()', () => {
  assert(!/hostDrawsWhileActive/.test(indexSrc), 'hardcoded hostDrawsWhileActive must be removed');
});

// 6. pageshow / visibilitychange resume behavior documented and verified
check('index.js: pageshow/visibilitychange resume contract documented and keeps game paused on return', () => {
  assert(/intentionally leaves[\s\S]*?Pause card up/.test(indexSrc), 'resume contract doc comment missing');
  const lcStart = indexSrc.indexOf('function resetAccum()');
  const lcEnd = indexSrc.indexOf('function guardLifecycle(', lcStart);
  assert(lcStart >= 0 && lcEnd > lcStart, 'lifecycle handlers not found');
  const lcCode = indexSrc.slice(lcStart, lcEnd);
  let paused = 0;
  const ctx = {
    S: { phase: 'play', fixedAcc: 0.04 },
    document: { hidden: false },
    pause() { paused++; ctx.S.phase = 'pause'; ctx.S.fixedAcc = 0; },
  };
  vm.createContext(ctx);
  vm.runInContext(lcCode, ctx);
  // pagehide -> pauses and resets accumulator
  ctx.onPageHide();
  assert.strictEqual(ctx.S.phase, 'pause');
  assert.strictEqual(ctx.S.fixedAcc, 0);
  assert.strictEqual(paused, 1);
  // pageshow -> clears stale accumulator, leaves pause card up
  ctx.S.fixedAcc = 0.03;
  ctx.onPageShow();
  assert.strictEqual(ctx.S.fixedAcc, 0);
  assert.strictEqual(ctx.S.phase, 'pause', 'pageshow must leave game paused for player readiness');
  // visibilitychange hidden -> visible cycle
  ctx.S.phase = 'play';
  ctx.S.fixedAcc = 0.04;
  ctx.document.hidden = true;
  ctx.onVisibilityChange();
  assert.strictEqual(ctx.S.phase, 'pause');
  assert.strictEqual(ctx.S.fixedAcc, 0);
  ctx.S.fixedAcc = 0.02;
  ctx.document.hidden = false;
  ctx.onVisibilityChange();
  assert.strictEqual(ctx.S.fixedAcc, 0);
  assert.strictEqual(ctx.S.phase, 'pause', 'visibilitychange visible must leave game paused for player readiness');
});

// 7. Empty catch eliminated & silent-catch scan covers world/minigames/index.js
check('index.js: S.game.idle catch logs console.warn("minigame:idle", e) and zero empty catches', () => {
  assert(/catch \(e\) \{ console\.warn\('minigame:idle', e\); \}/.test(indexSrc), 'idle catch warning missing');
  for (const rel of ['world/minigames/index.js', 'world/minigames/adobe.js', 'world/minigames/bunker.js', 'world/minigames/sfx.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const hits = src.match(EMPTY_CATCH_RE);
    assert(!hits, `${rel} has empty catch block(s): ${hits && hits.join(', ')}`);
  }
});

// Guardrails
check('guardrail: zero WebGPU APIs in all PR5 modified files', () => {
  for (const rel of ['world/minigames/index.js', 'world/minigames/adobe.js', 'world/minigames/bunker.js', 'world/minigames/sfx.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert(!WEBGPU_RE.test(src), `${rel} references WebGPU`);
  }
});

check('guardrail: content/s9.js SHA-256 matches locked checksum verbatim', () => {
  const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'content/s9.js'))).digest('hex');
  assert.strictEqual(sha, LOCKED_S9_SHA, `content/s9.js hash mismatch: ${sha}`);
});

console.log(`\nResult: ${passed} passed, 0 failed`);
