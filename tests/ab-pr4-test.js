#!/usr/bin/env node
/**
 * AB-PR4 Verification Suite (zero-browser, pure Node)
 * Covers all 5 AB-MG10 r2 follow-ups + MiniGameKit alignment hooks:
 *   1. Bunker Hill touch intro capitalizes sentence-starting "tap" -> "Tap"
 *   2. Bunker Hill touch hint: "Do not mash the key." -> "Do not mash the button."
 *   3. Adobe & Homespun touch hints: "press just before it gets there." -> "tap just before it gets there."
 *   4. Adobe end-state cleanup: onEnd() hides MIX/PACK/LIFT immediately on cheatLose/timeout/win
 *   5. MiniGameKit harness alignment: lifecycle pause/resume, dt<=0.05, suspendHostWorld/restoreHostWorld,
 *      rising-edge SFX gating + separate mute key, deterministic QA hooks, capped single-event reward emission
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

console.log('=== American Beginnings RPG · AB-PR4 Test ===');

const indexSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/index.js'), 'utf8');
const adobeSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/adobe.js'), 'utf8');
const bunkerSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/bunker.js'), 'utf8');
const homespunSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/homespun.js'), 'utf8');
const sfxSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/sfx.js'), 'utf8');
const feelSrc = fs.readFileSync(path.join(ROOT, 'shared/game-kit/feel.js'), 'utf8');

// Extract touchText + isTouchUI from index.js
const ttStart = indexSrc.indexOf('const isTouchUI = () =>');
const ttEnd = indexSrc.indexOf('function hint()', ttStart);
assert(ttStart >= 0 && ttEnd > ttStart, 'touchText helper not found');
const touchHelperCode = indexSrc.slice(ttStart, ttEnd);

function makeTouchText(touch) {
  const ctx = { A: { L: { touch } } };
  vm.createContext(ctx);
  vm.runInContext(touchHelperCode, ctx);
  return ctx.touchText;
}

const ttTouch = makeTouchText(true);
const ttDesk = makeTouchText(false);

function extractField(src, field) {
  const m = src.match(new RegExp(`^\\s+${field}:\\s*'((?:\\\\'|[^'])*)'`, 'm'));
  assert(m, `missing field ${field}`);
  return m[1].replace(/\\'/g, "'");
}

// 1. Bunker Hill touch intro capitalization
check('bunker.js how: sentence-starting "tap" after period is capitalized on touch', () => {
  const raw = extractField(bunkerSrc, 'how');
  const out = ttTouch(raw);
  assert(out.includes('. Tap the button when it is in the'), `expected capitalized ". Tap the button", got: "${out}"`);
  assert(!/\. tap\b/.test(out), `lowercase ". tap" leaked: "${out}"`);
  assert.strictEqual(ttDesk(raw), raw, 'desktop bunker how string must stay unchanged');
});

// 2. Bunker Hill touch hint parity
check('bunker.js hint: "Do not mash the key." -> "Do not mash the button." on touch', () => {
  const raw = extractField(bunkerSrc, 'hint');
  const out = ttTouch(raw);
  assert(out.includes('Do not mash the button.'), `expected "Do not mash the button.", got: "${out}"`);
  assert(!/mash the key/i.test(out), `keyboard phrasing leaked: "${out}"`);
  assert.strictEqual(ttDesk(raw), raw, 'desktop bunker hint must stay unchanged');
});

// 3. Adobe & Homespun touch hints
check('adobe.js hint: "press just before it gets there." -> "tap just before it gets there." on touch', () => {
  const raw = extractField(adobeSrc, 'hint');
  const out = ttTouch(raw);
  assert(out.includes('tap just before it gets there.'), `expected touch phrasing in adobe hint: "${out}"`);
  assert(!/press just before it gets there/i.test(out), `desktop phrasing leaked in adobe hint: "${out}"`);
  assert.strictEqual(ttDesk(raw), raw, 'desktop adobe hint must stay unchanged');
});

check('homespun.js hint: "press just before it gets there." -> "tap just before it gets there." on touch', () => {
  const raw = extractField(homespunSrc, 'hint');
  const out = ttTouch(raw);
  assert(out.includes('tap just before it gets there.'), `expected touch phrasing in homespun hint: "${out}"`);
  assert(!/press just before it gets there/i.test(out), `desktop phrasing leaked in homespun hint: "${out}"`);
  assert.strictEqual(ttDesk(raw), raw, 'desktop homespun hint must stay unchanged');
});

// 4. Adobe end-state cleanup
check('adobe.js + index.js: onEnd() hides MIX/PACK/LIFT immediately on win/lose/cheatLose/timeout', () => {
  assert(/const endImmediate = \(\) => \{ ended = true; hideCues\(\); \};/.test(adobeSrc), 'missing endImmediate');
  assert(/onEnd:\s*endImmediate/.test(adobeSrc), 'missing onEnd hook in adobe.js');
  assert(/idle\(\)\s*\{\s*if \(ended \|\| pend\) hideCues\(\);\s*\}/.test(adobeSrc), 'missing idle cue guard in adobe.js');
  assert(/mixVisible:\s*cueSign\.mix\.visible/.test(adobeSrc), 'missing mixVisible in peek/getDebugState');
  assert(/forceWin\(\)/.test(adobeSrc), 'missing forceWin() in adobe.js');
  const winBlock = indexSrc.slice(indexSrc.indexOf('function win('), indexSrc.indexOf('function fail('));
  const failBlock = indexSrc.slice(indexSrc.indexOf('function fail('), indexSrc.indexOf('function again('));
  assert(/S\.game && S\.game\.onEnd && S\.game\.onEnd\(\)/.test(winBlock), 'win() must call S.game.onEnd()');
  assert(/S\.game && S\.game\.onEnd && S\.game\.onEnd\(\)/.test(failBlock), 'fail() must call S.game.onEnd()');
});

// 5. MiniGameKit harness alignment
check('index.js: pause/resume wired to pagehide/pageshow/visibilitychange with dt<=0.05 & fixedAcc reset', () => {
  assert(/const MAX_DT = 0\.05;/.test(indexSrc), 'MAX_DT = 0.05 missing');
  assert(/const cdt = Math\.min\(Math\.max\(0, Number\(dt\) \|\| 0\), MAX_DT\);/.test(indexSrc), 'dt clamp missing');
  assert(/window\.addEventListener\('pagehide', onPageHide\)/.test(indexSrc), 'pagehide listener missing');
  assert(/window\.addEventListener\('pageshow', onPageShow\)/.test(indexSrc), 'pageshow listener missing');
  assert(/document\.addEventListener\('visibilitychange', onVisibilityChange\)/.test(indexSrc), 'visibilitychange listener missing');
  assert(/window\.removeEventListener\('pagehide', onPageHide\)/.test(indexSrc), 'pagehide cleanup missing');
  assert(/window\.removeEventListener\('pageshow', onPageShow\)/.test(indexSrc), 'pageshow cleanup missing');
  assert(/document\.removeEventListener\('visibilitychange', onVisibilityChange\)/.test(indexSrc), 'visibilitychange cleanup missing');
  assert(/function pause\(\)[\s\S]*?S\.fixedAcc = 0/.test(indexSrc), 'pause() must reset fixedAcc');
  assert(/function unpause\(\)[\s\S]*?S\.fixedAcc = 0/.test(indexSrc), 'unpause() must reset fixedAcc');
});

check('index.js: suspendHostWorld() / restoreHostWorld() snapshot & restore full host state', () => {
  for (const key of ['fog:', 'bg:', 'clearColor:', 'clearAlpha:', 'exposure:', 'shadow:', 'camPos:', 'camQuat:', 'camFov:', 'focus:']) {
    assert(indexSrc.includes(key), `suspendHostWorld snapshot missing ${key}`);
  }
  assert(/isolate\(keep = \[\], drop = \[\]\)\s*\{\s*suspendHostWorld\(keep, drop\);\s*\}/.test(indexSrc), 'isolate() must delegate to suspendHostWorld()');
  assert(/function teardown\(\)[\s\S]*?restoreHostWorld\(\)/.test(indexSrc), 'teardown() must call restoreHostWorld()');
});

check('feel.js constants stay within MiniGameKit feel spec (buffer, coyote, hitstop, shake)', () => {
  const get = (name) => {
    const m = feelSrc.match(new RegExp(`export const ${name} = ([^;]+);`));
    assert(m, `missing ${name}`);
    return Function(`return (${m[1]})`)();
  };
  const buf = get('BUFFER_S');
  const coy = get('COYOTE_S');
  const hs = get('HITSTOP_S');
  const sh = get('SHAKE_S');
  assert(buf >= 0.08 && buf <= 0.15, `BUFFER_S out of 80-150ms: ${buf}`);
  assert(coy >= 0.10 && coy <= 0.20, `COYOTE_S out of 100-200ms: ${coy}`);
  assert(hs >= 2 / 60 - 1e-6 && hs <= 6 / 60 + 1e-6, `HITSTOP_S out of 2-6 frames: ${hs}`);
  assert(sh >= 0.05 && sh <= 0.15, `SHAKE_S out of 50-150ms: ${sh}`);
});

check('sfx.js: separate mute key, gesture-gated unlock, rising-edge playEdge() gating', () => {
  assert(/export const MG_MUTE_KEY = 'ab_mg_mute';/.test(sfxSrc), 'separate mute key missing');
  assert(!/new\s+(?:window\.)?(?:AudioContext|webkitAudioContext)\b/.test(sfxSrc), 'must not allocate second AudioContext');
  // Execute makeSfx in VM sandbox
  const played = [];
  const store = {};
  const sandbox = {
    window: { ABAudio: { muted: false, ready: true, setMuted(v) { this.muted = v; }, unlock() {}, play(n) { played.push(n); } } },
    document: { hidden: false },
    navigator: { userActivation: { hasBeenActive: false, isActive: false } },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
  };
  const code = sfxSrc.replace(/^export\s+/gm, '') + '\nthis.makeSfx = makeSfx;';
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  const s = sandbox.makeSfx();
  // Gesture gate blocks unlock before activation
  assert.strictEqual(s.unlock(), false, 'unlock must stay silent before user gesture');
  sandbox.navigator.userActivation.hasBeenActive = true;
  assert.strictEqual(s.unlock(), true, 'unlock succeeds after user gesture');
  // Rising-edge gating
  assert.strictEqual(s.playEdge('hit', false, 'hit'), false);
  assert.strictEqual(s.playEdge('hit', true, 'hit'), true);
  assert.strictEqual(s.playEdge('hit', true, 'hit'), false, 'held active edge must not spam');
  assert.strictEqual(s.playEdge('hit', false, 'hit'), false);
  assert.strictEqual(s.playEdge('hit', true, 'hit'), true, 're-rising edge fires once');
  assert.deepStrictEqual(played, ['hit', 'hit']);
  // Separate mute key
  s.setMute(true);
  assert.strictEqual(store.ab_mg_mute, '1');
});

check('index.js: capped single-event reward emission & deterministic QA hooks on __mg', () => {
  assert(/if \(!S\.rewardEmitted\)\s*\{\s*S\.rewardEmitted = true;/.test(indexSrc), 'single-event reward guard missing');
  for (const h of ['getDebugState:', 'forceTimeout:', 'forceWin:', 'step:', 'resume,', 'suspendHostWorld,', 'restoreHostWorld,', 'cheatWin:', 'cheatLose:']) {
    assert(indexSrc.includes(h), `window.__mg missing hook ${h}`);
  }
  assert(/rewardCap:\s*PAY\.first/.test(indexSrc), 'rewardCap missing in getDebugState');
});

// 6. Guardrails
check('guardrail: zero WebGPU APIs in all PR4 modified files', () => {
  for (const rel of ['world/minigames/index.js', 'world/minigames/adobe.js', 'world/minigames/sfx.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert(!WEBGPU_RE.test(src), `${rel} references WebGPU`);
  }
});

check('guardrail: zero silent empty catch blocks in modified files', () => {
  for (const rel of ['world/minigames/adobe.js', 'world/minigames/sfx.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert(!EMPTY_CATCH_RE.test(src), `${rel} has empty catch block`);
  }
});

check('guardrail: content/s9.js SHA-256 matches locked checksum verbatim', () => {
  const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'content/s9.js'))).digest('hex');
  assert.strictEqual(sha, LOCKED_S9_SHA, `content/s9.js hash mismatch: ${sha}`);
});

console.log(`\nResult: ${passed} passed, 0 failed`);
