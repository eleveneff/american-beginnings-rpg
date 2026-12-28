// tests/ab-w8-test.js — AB-W8 targeted assertions (Wave 7 Grok review items + Waves 8-9 refinements)
// Runs cleanly on Node >=18 with zero browser/network dependencies.
'use strict';
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); console.log('  PASS ' + name); passed++; }
  catch (e) { console.log('  FAIL ' + name + ': ' + e.message); failed++; }
}

console.log('=== American Beginnings RPG · AB-W8 Test ===');

// 1. Centralized reduced-motion shake/hit-stop guard in world/minigames/index.js
test('makeGuardedFeel() suppresses startShake and startHitStop under reduced motion', () => {
  const idxSrc = read('world/minigames/index.js');
  const feelSrc = read('shared/game-kit/feel.js');
  assert.ok(idxSrc.includes('function makeGuardedFeel()'), 'missing makeGuardedFeel()');
  assert.ok(idxSrc.includes('feel: makeGuardedFeel()'), 'S.feel must use makeGuardedFeel()');
  assert.ok(idxSrc.includes("import { makeKit, rng, reducedMotion } from './lib.js';"), 'index.js must reuse shared reducedMotion()');
  assert.ok(idxSrc.includes('rm: reducedMotion'), 'ctx must expose rm: reducedMotion');

  const feelCode = feelSrc.replace(/export /g, '');
  const fnMatch = idxSrc.match(/function makeGuardedFeel\(\) \{[\s\S]*?\n\}/);
  assert.ok(fnMatch, 'could not extract makeGuardedFeel()');

  let rmOn = false;
  const ctx = {
    performance: { now: () => 1000 },
    Math,
    reducedMotion: () => rmOn
  };
  vm.runInNewContext(feelCode + '\n' + fnMatch[0] + '\nglobalThis._mgf = makeGuardedFeel;', ctx);
  const f1 = ctx._mgf();
  f1.startShake(0.14, 0.09);
  f1.startHitStop(0.05);
  assert.ok(f1.shakeT > 0 && f1.hitStop > 0, 'normal motion must allow shake and hit-stop');

  rmOn = true;
  const f2 = ctx._mgf();
  f2.startShake(0.14, 0.09);
  f2.startHitStop(0.05);
  assert.strictEqual(f2.shakeT, 0, 'reduced motion must suppress startShake');
  assert.strictEqual(f2.hitStop, 0, 'reduced motion must suppress startHitStop');
});

// 2. Cue signs hidden on timeout and every end path in adobe, bunker, palisade
test('adobe.js hides all cue signs on win, bad>=BAD, timeout, and ended update', () => {
  const src = read('world/minigames/adobe.js');
  assert.ok(src.includes('const hideCues = () => { Object.values(cueSign).forEach(s => { s.visible = false; }); };'), 'missing hideCues helper');
  assert.ok(src.includes('if (bad >= BAD) { ended = true; hideCues();'), 'bad >= BAD must call hideCues()');
  assert.ok(src.includes('if (brick >= N) { ended = true; hideCues();'), 'brick >= N win must call hideCues()');
  assert.ok(src.includes('if (ended) { hideCues(); return; }'), 'ended update must call hideCues()');
  assert.ok(src.includes('if (t >= TIME) { ended = true; hideCues();'), 'timeout must call hideCues()');
});

test('bunker.js hides cueFire and cueHold on finishWin, finishLose, and wave pending', () => {
  const src = read('world/minigames/bunker.js');
  assert.ok(/function finishWin\(\) \{\s*hud\.ended = true; cueFire\.visible = cueHold\.visible = false;/.test(src), 'finishWin must hide cues immediately');
  assert.ok(src.includes('function finishLose(why) { hud.ended = true; cueFire.visible = cueHold.visible = false; ctx.lose(why); }'), 'finishLose must hide cues immediately');
  assert.ok(src.includes('if (hud.pending) { cueFire.visible = cueHold.visible = false;'), 'wave pending transition must hide cues');
});

test('palisade.js hides cueDrop/cueGap/arrow/glow on miss>=MISS, timeout, and ended', () => {
  const src = read('world/minigames/palisade.js');
  assert.ok(src.includes('if (miss >= MISS) { ended = true; arrow.visible = glow.visible = cueDrop.visible = cueGap.visible = false;'), 'miss >= MISS must hide cues');
  assert.ok(src.includes('if (done < N && !ended)'), 'update cue block must guard !ended');
  assert.ok(src.includes('if (!ended && t >= TIME) { ended = true; arrow.visible = glow.visible = cueDrop.visible = cueGap.visible = false;'), 'timeout must hide cues');
});

// 3. hornworm.js holds "Pick first!" bobbing still under reducedMotion()
test('hornworm.js uses shared reducedMotion() and holds hurryCue bob still under rm()', () => {
  const src = read('world/minigames/hornworm.js');
  assert.ok(src.includes('reducedMotion') && src.includes("from './lib.js'"), 'hornworm.js must import reducedMotion from lib.js');
  assert.ok(src.includes('const rm = reducedMotion;'), 'hornworm.js must alias shared reducedMotion');
  assert.ok(src.includes('2.55 + (rm() ? 0 : Math.sin(t * 7) * 0.08)'), 'hurryCue must hold still when rm() is true');
});

// 4. Touch-neutral / input-aware labels across letter.js and all 6 cue stations
test('lib.js cueText/isTouch drop key suffixes on touch devices', () => {
  const libSrc = read('world/minigames/lib.js');
  const lines = libSrc.match(/^export const (?:reducedMotion|isTouch|cueText) = .+$/gm);
  assert.ok(lines && lines.length === 3, 'lib.js must export reducedMotion, isTouch, and cueText');
  const code = lines.map(l => l.replace(/^export /, '')).join('\n') + '\nglobalThis._lib = { reducedMotion, isTouch, cueText };';
  const ctx = {};
  vm.runInNewContext(code, ctx);
  assert.strictEqual(ctx._lib.cueText('MIX', { L: { touch: true } }), 'MIX');
  assert.strictEqual(ctx._lib.cueText('MIX', { L: { touch: false } }), 'MIX · E');
  assert.strictEqual(ctx._lib.cueText('FIRE', null), 'FIRE · E');
  assert.strictEqual(ctx._lib.isTouch({ L: { touch: true } }), true);
  assert.strictEqual(ctx._lib.isTouch({ L: { touch: false } }), false);
});

test('all 7 stations use touch-neutral / input-aware cue labels (no hardcoded · E or [E])', () => {
  const stations = [
    ['world/minigames/adobe.js', ['MIX', 'PACK', 'LIFT']],
    ['world/minigames/bucket.js', ['PASS']],
    ['world/minigames/bunker.js', ['FIRE']],
    ['world/minigames/homespun.js', ['DRAW']],
    ['world/minigames/palisade.js', ['DROP']],
    ['world/minigames/pueblo.js', ['SET']]
  ];
  for (const [rel, labels] of stations) {
    const src = read(rel);
    for (const lab of labels) {
      assert.ok(!src.includes("'" + lab + " · E'"), rel + ' must not hardcode ' + lab + ' · E');
      assert.ok(src.includes("cueText('" + lab + "', ctx)"), rel + ' must use cueText(\'' + lab + '\', ctx)');
    }
  }
  const letterSrc = read('world/minigames/letter.js');
  assert.ok(!letterSrc.includes('· Ford [E]'), 'letter.js must not hardcode keyboard-only [E] creek label');
  assert.ok(letterSrc.includes("isTouch(ctx) ? '' : ' [E]'"), 'letter.js must drop [E] on touch devices');
});

// 5. Roadmap refinements: Read Aloud speed toggle, canoe gold chevron & red ring, Camp Badges stamp
test('Read Aloud speed toggle cycles 0.8x / 1.0x / 1.2x with >=44px touch target', () => {
  const appSrc = read('app.js');
  const cssSrc = read('style.css');
  assert.ok(appSrc.includes('var _ttsRates = [0.8, 1.0, 1.2];'), 'missing _ttsRates');
  assert.ok(appSrc.includes('u.rate = _ttsState.rate || 1.0;'), 'utterance must use _ttsState.rate');
  assert.ok(appSrc.includes('id="b-read-rate"'), 'missing #b-read-rate toggle button');
  assert.ok(/\.scroll-read-rate\{[^}]*min-height:44px;min-width:44px/.test(cssSrc), '.scroll-read-rate must have >=44px touch target');
});

test('canoe.js adds rapid red-ring material (0 extra draws) and V-boost gold chevron', () => {
  const src = read('world/minigames/canoe.js');
  assert.ok(src.includes('const rockWarnMat = ownMat('), 'missing shared rockWarnMat');
  assert.ok(src.includes('const geoRock = (s = 1, rapid = false)'), 'geoRock must accept rapid flag');
  assert.ok(src.includes('rapid ? rockWarnMat : foamRingMat'), 'geoRock must swap ring material without extra draw call');
  assert.ok(src.includes('R.add(geoRock(0.95, true)'), 'rapid rocks must use red-ring telegraph');
  assert.ok(src.includes('const vChevMat = ownMat(') && src.includes('const vChevGeo ='), 'geoV must use shared gold chevron material & geometry');
});

test('style.css adds reduced-motion-safe Camp Badges earn-stamp', () => {
  const cssSrc = read('style.css');
  assert.ok(cssSrc.includes('@keyframes cbStamp'), 'missing cbStamp keyframes');
  assert.ok(cssSrc.includes('.cb-card.earned.is-new{animation:cbStamp'), 'missing .cb-card.earned.is-new stamp animation');
  assert.ok(cssSrc.includes('@media (prefers-reduced-motion:reduce){.cb-card.earned,.cb-card.earned.is-new{animation:none}}'), 'cbStamp must disable under prefers-reduced-motion');
});

// 5b. AB-W8.1 Grok JOH-99 review follow-ups
test('#b-read-rate mid-read toggle resumes at current sentence index with transient hint', () => {
  const appSrc = read('app.js');
  const cssSrc = read('style.css');
  assert.ok(appSrc.includes('function startReadAloud(startIdx)'), 'startReadAloud must accept startIdx');
  assert.ok(appSrc.includes('_ttsState.idx = i;'), 'speakAt must track current sentence index in _ttsState.idx');
  assert.ok(appSrc.includes('startReadAloud(curIdx >= 0 ? curIdx : 0)'), '#b-read-rate must resume at current sentence index');
  assert.ok(appSrc.includes('id="b-read-rate-hint"') && appSrc.includes('aria-live="polite"'), 'missing transient aria-live speed hint');
  assert.ok(cssSrc.includes('.scroll-read-rate-hint.is-on'), 'missing .scroll-read-rate-hint CSS');
});

test('mg.css disables #mg-flash animations under prefers-reduced-motion: reduce', () => {
  const mgCss = read('world/minigames/mg.css');
  const rmBlock = mgCss.match(/@media \(prefers-reduced-motion:reduce\)\{[\s\S]*?\n\}/);
  assert.ok(rmBlock, 'missing prefers-reduced-motion block in mg.css');
  assert.ok(rmBlock[0].includes('#mg-flash,#mg-flash.good,#mg-flash.bad{animation:none!important;background:transparent!important}'), 'mg.css must suppress mgflashg/mgflashb under reduced motion');
});

test('start prompt() strings omit Press E / Tap E on touch across all 6 files', () => {
  const files = ['adobe.js', 'bucket.js', 'bunker.js', 'palisade.js', 'pueblo.js', 'letter.js'];
  for (const f of files) {
    const src = read('world/minigames/' + f);
    const lines = src.split('\n').filter(l => l.includes('ctx.prompt(') && /press e|tap e/i.test(l));
    assert.ok(lines.length > 0, f + ' must have desktop E prompt branches');
    for (const l of lines) {
      assert.ok(l.includes('isTouch(ctx)'), f + ' prompt line must gate Press E/Tap E behind isTouch(ctx): ' + l.trim());
    }
  }
});

test('Camp Badges _isNewBadge stamps only newly earned badges without mutating save state', () => {
  const appSrc = read('app.js');
  const m = appSrc.match(/var _seenBadges = \{\};\n  function _isNewBadge[\s\S]*?\}/);
  assert.ok(m, 'missing _seenBadges / _isNewBadge helper');
  const ctx = {};
  vm.runInNewContext(m[0] + '\nglobalThis._nb = _isNewBadge;', ctx);
  assert.strictEqual(ctx._nb('sec:s1', false), false, 'locked badge must not stamp');
  assert.strictEqual(ctx._nb('sec:s1', true), true, 'first view of earned badge must stamp');
  assert.strictEqual(ctx._nb('sec:s1', true), false, 're-render of seen earned badge must not re-stamp');
  assert.strictEqual(ctx._nb('sec:s2', true), true, 'newly earned badge on later view must stamp');
});

test('world/minigames/index.js has a single merged import from ./lib.js', () => {
  const idxSrc = read('world/minigames/index.js');
  const libImports = idxSrc.match(/^import .* from '\.\/lib\.js';$/gm) || [];
  assert.strictEqual(libImports.length, 1, 'expected exactly 1 import from ./lib.js, got ' + libImports.length);
  assert.ok(libImports[0].includes('makeKit') && libImports[0].includes('rng') && libImports[0].includes('reducedMotion'), 'merged import must include makeKit, rng, reducedMotion');
});

test('adobe.js hides MIX/PACK/LIFT cues synchronously on timeout before place()', () => {
  const src = read('world/minigames/adobe.js');
  const timeoutIdx = src.indexOf('if (t >= TIME) { ended = true; hideCues();');
  const placeCallIdx = src.indexOf('place(); hero();');
  assert.ok(timeoutIdx > 0 && placeCallIdx > 0 && timeoutIdx < placeCallIdx, 'adobe.js must check timeout and call hideCues() before place()');
  assert.ok(src.includes('if (ended || pend) { hideCues(); return; }'), 'place() must short-circuit with hideCues() when ended or pend');
});

// 6. Locked file integrity: content/s9.js SHA-256 unchanged
test('content/s9.js SHA-256 matches locked checksum verbatim', () => {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'content', 's9.js'))).digest('hex');
  assert.strictEqual(hash, '0400848b0814cc11171a80c7ef131f0b2cebb39c6f81cfee7595937dcbe8cdad');
});

console.log('\nResult: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
