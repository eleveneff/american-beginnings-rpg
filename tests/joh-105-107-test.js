#!/usr/bin/env node
/**
 * JOH-105 / JOH-106 / JOH-107 — zero-browser Node checks.
 *   105  body.mg-on hides #w-sprint (restored when mg-on is removed)
 *   106  fail(), exitLevel(), and palette tear MiniGameKit down via abort/exit
 *   107  #snd-ask locks walk input; audio prompt clears held keys on open/close
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const LOCKED_S9_SHA = '0400848b0814cc11171a80c7ef131f0b2cebb39c6f81cfee7595937dcbe8cdad';

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok - ' + name);
}

console.log('=== American Beginnings RPG · JOH-105/106/107 Test ===');

const worldSrc = fs.readFileSync(path.join(ROOT, 'world.js'), 'utf8');
const audioSrc = fs.readFileSync(path.join(ROOT, 'world/audio.js'), 'utf8');
const mgCss = fs.readFileSync(path.join(ROOT, 'world/minigames/mg.css'), 'utf8');
const indexSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/index.js'), 'utf8');
const uiClipSrc = fs.readFileSync(path.join(ROOT, 'tests/ui-clip-test.js'), 'utf8');

function sliceFn(src, startNeedle, endNeedle) {
  const a = src.indexOf(startNeedle);
  const b = src.indexOf(endNeedle, a + startNeedle.length);
  assert(a >= 0 && b > a, 'could not slice ' + startNeedle);
  return src.slice(a, b);
}

check('JOH-105: body.mg-on hides #w-sprint with the other world HUD chrome', () => {
  const hide = mgCss.split('\n').find(l => l.includes('body.mg-on') && l.includes('#w-use'));
  assert(hide, 'mg-on HUD hide rule missing');
  assert(hide.includes('#w-sprint'), 'body.mg-on hide list must include #w-sprint');
  assert(/body\.mg-on #w-sprint/.test(mgCss) || hide.includes('#w-sprint'), '#w-sprint hide selector missing');
});

check('JOH-105: ui-clip-test includes #w-sprint in HUD layout checks', () => {
  assert(/['"]w-sprint['"]/.test(uiClipSrc), 'ui-clip-test.js must include w-sprint');
  assert(uiClipSrc.includes('#w-sprint'), 'ui-clip-test.js must query #w-sprint');
});

check('JOH-105: sprint hide is tied to body.mg-on so leaving a mini-game restores it', () => {
  assert(/document\.body\.classList\.add\('mg-on'\)/.test(indexSrc), 'open path must add mg-on');
  assert(/document\.body\.classList\.remove\('mg-on'\)/.test(indexSrc), 'exit path must remove mg-on');
});

check('JOH-106: MiniGameKit exports abort() that silent-exits without Classic/Arcade return', () => {
  assert(/export function abort\(/.test(indexSrc), 'abort() must be exported');
  const abortSrc = sliceFn(indexSrc, 'export function abort(', 'export function exit(');
  assert(/returnClassic = null/.test(abortSrc), 'abort must clear returnClassic');
  assert(/returnArcade = false/.test(abortSrc), 'abort must clear returnArcade');
  assert(/exit\(true\)/.test(abortSrc), 'abort must silent-exit');
  assert(/export function exit\(silent\)/.test(indexSrc), 'exit must be exported for host teardown');
});

check('JOH-106: fail(), exitLevel(), and palette all call dropMiniGame()', () => {
  const dropSrc = sliceFn(worldSrc, 'function dropMiniGame(', 'function exitLevel(');
  assert(/MGM\.abort/.test(dropSrc), 'dropMiniGame must call MGM.abort');
  const exitSrc = sliceFn(worldSrc, 'function exitLevel(', 'function setPhase(');
  assert(/dropMiniGame\(\)/.test(exitSrc), 'exitLevel must tear MiniGameKit down');
  const failSrc = sliceFn(worldSrc, 'function fail(', 'canvas.addEventListener("webglcontextlost"');
  assert(/dropMiniGame\(\)/.test(failSrc), 'fail must tear MiniGameKit down');
  const palSrc = sliceFn(worldSrc, 'window.addEventListener("palette"', '// ---- enter / exit / panels ----');
  assert(/dropMiniGame\(\)/.test(palSrc), 'palette handler must tear MiniGameKit down');
  assert(/exitLevel\(false\)/.test(palSrc), 'palette still exits the level after teardown');
});

check('JOH-106: dropMiniGame is a no-op when MiniGameKit is idle', () => {
  const dropSrc = sliceFn(worldSrc, 'function dropMiniGame(', 'function exitLevel(');
  assert(/MGM\.active && MGM\.active\(\)/.test(dropSrc), 'dropMiniGame must guard on MGM.active()');
});

check('JOH-107: walk input treats #snd-ask like an open world card', () => {
  assert(/function sndAskOpen\(/.test(worldSrc), 'sndAskOpen helper missing');
  assert(/getElementById\("snd-ask"\)/.test(worldSrc), 'world.js must look up #snd-ask');
  assert(/function walkLocked\(/.test(worldSrc), 'walkLocked helper missing');
  const keySrc = sliceFn(worldSrc, 'window.addEventListener("keydown"', 'window.addEventListener("keyup"');
  assert(/walkLocked\(\)/.test(keySrc), 'keydown must ignore walk keys while #snd-ask is open');
  const stepSrc = sliceFn(worldSrc, 'function step(', '// ---- debug / test hook ----');
  assert(/!walkLocked\(\) && !L\.frozen/.test(stepSrc), 'step() must not apply walk/sprint while #snd-ask is open');
});

check('JOH-107: sound prompt clears held walk input on open and close', () => {
  const showSrc = sliceFn(audioSrc, 'export function showPrompt(', 'export function maybeAsk(');
  assert(/clearWorldHeld\(\)/.test(showSrc), 'showPrompt must clear held input');
  const chooseLine = showSrc.split('\n').find(l => l.includes('const choose'));
  assert(chooseLine && /el\.remove\(\)/.test(chooseLine) && /clearWorldHeld\(\)/.test(chooseLine),
    'dismissing #snd-ask must clear held input');
  assert(/clearHeld: \(\) => clearHeld\(\)/.test(worldSrc), '__world.clearHeld must be exposed for the sound prompt');
});

check('guardrail: content/s9.js SHA-256 matches locked checksum verbatim', () => {
  const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'content/s9.js'))).digest('hex');
  assert.strictEqual(sha, LOCKED_S9_SHA, 'content/s9.js hash mismatch: ' + sha);
});

check('guardrail: VIDEO_CDN_BASE is unchanged', () => {
  const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  assert(appSrc.includes('const VIDEO_CDN_BASE = "https://pub-3ba7eb9b28d848aebd2cf99c1963b993.r2.dev/assets/video/";'),
    'VIDEO_CDN_BASE changed');
});

console.log('\nResult: ' + passed + ' passed, 0 failed');
