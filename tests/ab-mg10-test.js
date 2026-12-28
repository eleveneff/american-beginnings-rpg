#!/usr/bin/env node
/**
 * AB-MG10 Verification Suite (zero-browser, pure Node)
 * Covers all 6 open JOH-99 review items:
 *   1. Touch intro cards & "▶ Play E" badge across all mini-games (desktop hints preserved)
 *   2. letter.js actLabel uses touch-neutral key instead of unconditional 'A/S'
 *   3. No unused cueText imports in atlatl/heights/hornworm/postrider/quadrant/stalk
 *   4. Camp Badges seeds _seenBadges from saved badges & milestones on load()
 *   5. 844×390 landscape pager tools row clears top HUD cleanly
 *   6. adobe.js deterministic timeout fast-forward test hook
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

const SIX_CUE_FILES = [
  'atlatl',
  'heights',
  'hornworm',
  'postrider',
  'quadrant',
  'stalk',
];

const ALL_GAMES = [
  'adobe',
  'atlatl',
  'bucket',
  'bunker',
  'canoe',
  'heights',
  'homespun',
  'hornworm',
  'letter',
  'midnight',
  'palisade',
  'postrider',
  'pueblo',
  'quadrant',
  'salmon',
  'stalk',
  'teaparty',
  'tradewinds',
];

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok - ' + name);
}

console.log('=== American Beginnings RPG · AB-MG10 Test ===');

const indexSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/index.js'), 'utf8');

// Extract touchText + isTouchUI from index.js and evaluate under both touch=true and touch=false
const ttStart = indexSrc.indexOf('const isTouchUI = () =>');
const ttEnd = indexSrc.indexOf('function hint()', ttStart);
assert(ttStart >= 0 && ttEnd > ttStart, 'touchText helper not found in world/minigames/index.js');
const touchHelperCode = indexSrc.slice(ttStart, ttEnd);

function makeTouchText(touch) {
  const ctx = { A: { L: { touch } } };
  vm.createContext(ctx);
  vm.runInContext(touchHelperCode, ctx);
  return ctx.touchText;
}

const ttTouch = makeTouchText(true);
const ttDesk = makeTouchText(false);

// Item 1: Touch intro cards & "▶ Play E" badge across all mini-games
check('index.js: touchText strips "▶ Play <kbd>E</kbd>" on touch and keeps it on desktop', () => {
  assert.strictEqual(ttTouch('▶ Play <kbd>E</kbd>'), '▶ Play');
  assert.strictEqual(ttDesk('▶ Play <kbd>E</kbd>'), '▶ Play <kbd>E</kbd>');
  assert.strictEqual(ttTouch('▶ Resume <kbd>E</kbd>'), '▶ Resume');
  assert.strictEqual(ttTouch('Not now <kbd>Esc</kbd>'), 'Not now');
});

check('index.js: intro/play/hint/pause/win/fail/gate pass labels through touchText', () => {
  assert(/touchText\('▶ Play <kbd>E<\/kbd>'\)/.test(indexSrc), 'Play button not wrapped in touchText');
  assert(/touchText\(m\.how\)/.test(indexSrc), 'm.how not wrapped in touchText');
  assert(/touchText\(S\.mod\.tryit\)/.test(indexSrc), 'S.mod.tryit not wrapped in touchText');
  assert(/touchText\(S\.mod\.hint/.test(indexSrc), 'S.mod.hint not wrapped in touchText');
  assert(/isTouchUI\(\) \? 'Your game is waiting\. Tap Resume to continue, or Quit to leave\.'/.test(indexSrc), 'pause card missing touch copy');
  assert(/touchText\('▶ Resume <kbd>E<\/kbd>'\)/.test(indexSrc), 'Resume button not wrapped in touchText');
  assert(/touchText\('🔁 Try again <kbd>E<\/kbd>'\)/.test(indexSrc), 'Try again button not wrapped in touchText');
  assert(/touchText\('▶ Keep exploring <kbd>E<\/kbd>'\)/.test(indexSrc), 'Keep exploring button not wrapped in touchText');
  assert(/isTouchUI\(\) \? 'Tap an answer\.' : 'Tap an answer \(or press 1–'/.test(indexSrc), 'gate() missing touch-neutral message');
});

check('all 18 mini-game how/tryit/hint strings are clean under touchText(touch=true)', () => {
  const forbidden = /(?:press\s+E|tap\s+E\s+fast|\bA\s*\/\s*S\b|\bW\s*Z\s*A\s*S\b|Hold\s+W\s*\(▲\)|<kbd>(?:E|W|A|S|Z|Space|Esc)<\/kbd>)/i;
  for (const name of ALL_GAMES) {
    const src = fs.readFileSync(path.join(ROOT, `world/minigames/${name}.js`), 'utf8');
    for (const field of ['how', 'tryit', 'hint']) {
      const m = src.match(new RegExp(`^\\s+${field}:\\s*'((?:\\\\'|[^'])*)'`, 'm'));
      if (!m) continue;
      const raw = m[1].replace(/\\'/g, "'");
      const out = ttTouch(raw);
      assert(!forbidden.test(out), `${name}.js ${field} leaked keyboard wording on touch: "${out}"`);
      // Desktop keeps exact original string
      assert.strictEqual(ttDesk(raw), raw, `${name}.js ${field} altered on desktop`);
    }
  }
});

check('tradewinds.js, midnight.js, salmon.js start prompts & actLabels are touch-aware', () => {
  const tw = fs.readFileSync(path.join(ROOT, 'world/minigames/tradewinds.js'), 'utf8');
  assert(/import\s*\{[^}]*\bisTouch\b[^}]*\}\s*from\s*'\.\/lib\.js'/.test(tw));
  assert(/isTouch\(ctx\)\s*\?\s*'Steer with ◀ ▶'\s*:\s*'Steer with A \/ S'/.test(tw));
  assert(/isTouch\(ctx\)\s*\?\s*'◀ ▶'\s*:\s*'A\/S'/.test(tw));
  assert(/isTouch\(ctx\)\s*\?\s*'Use ◀ ▶ to steer into the gusts\.'/.test(tw));

  const mn = fs.readFileSync(path.join(ROOT, 'world/minigames/midnight.js'), 'utf8');
  assert(/import\s*\{[^}]*\bisTouch\b[^}]*\}\s*from\s*'\.\/lib\.js'/.test(mn));
  assert(/ctx\.prompt\(isTouch\(ctx\)/.test(mn));

  const sm = fs.readFileSync(path.join(ROOT, 'world/minigames/salmon.js'), 'utf8');
  assert(/import\s*\{[^}]*\bisTouch\b[^}]*\}\s*from\s*'\.\/lib\.js'/.test(sm));
  assert(/ctx\.prompt\(isTouch\(ctx\)/.test(sm));
});

// Item 2: letter.js actLabel uses touch-neutral key instead of unconditional 'A/S'
check('letter.js: all 4 actLabel calls use touch-neutral key on touch', () => {
  const letterSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/letter.js'), 'utf8');
  const calls = [...letterSrc.matchAll(/ctx\.actLabel\([^;]+/g)].map((m) => m[0]);
  assert(calls.length >= 6, `expected >=6 actLabel calls in letter.js, got ${calls.length}`);
  const asCalls = calls.filter((c) => /'A\/S'/.test(c));
  assert.strictEqual(asCalls.length, 4, `expected 4 A/S actLabel calls in letter.js, got ${asCalls.length}`);
  for (const c of asCalls) {
    assert(/isTouch\(ctx\)\s*\?\s*'◀ ▶'\s*:\s*'A\/S'/.test(c), `unconditional A/S in letter.js: ${c}`);
  }
});

// Item 3: No unused cueText imports & none of the 6 non-action world signs append ' · E' on desktop
for (const name of SIX_CUE_FILES) {
  check(`${name}.js: removes unused cueText import and leaves world signs free of ' · E'`, () => {
    const src = fs.readFileSync(path.join(ROOT, `world/minigames/${name}.js`), 'utf8');
    assert(!/\bcueText\b/.test(src), `${name}.js should not import or wrap non-action signs with cueText`);
    assert(!/kit\.label\(\s*cueText\(/.test(src), `${name}.js must not wrap kit.label(...) with cueText(...)`);
  });
}

// Item 4: Camp Badges seeds _seenBadges from saved badges & milestones on load()
check('app.js: load() calls _seedSeenBadges() and first campBadges() does not re-stamp already-earned items', () => {
  const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  assert(/function load\(\)\s*\{[\s\S]*?S = migrate\(S\);\s*_seedSeenBadges\(\);/.test(appSrc), 'load() must call _seedSeenBadges()');
  // Execute the extracted badge seeding logic against a pre-earned save
  const msStart = appSrc.indexOf('var _seenBadges = {};');
  const msEnd = appSrc.indexOf('function campBadges()', msStart);
  assert(msStart >= 0 && msEnd > msStart, 'badge helpers not found in app.js');
  const sandbox = {
    S: {
      badges: [{ section: 's1', name: 'B1', at: 1 }],
      totalCorrect: 12,
      acts: { 'mg-adobe': { bestStars: 10, masterWon: false } },
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(appSrc.slice(msStart, msEnd), sandbox);
  sandbox._seedSeenBadges();
  // First-open check: already-earned section badge and milestones must NOT be marked new
  assert.strictEqual(sandbox._isNewBadge('sec:s1', true), false, 'sec:s1 should not re-stamp on first open');
  assert.strictEqual(sandbox._isNewBadge('ms:Quick Spark', true), false, 'Quick Spark should not re-stamp on first open');
  assert.strictEqual(sandbox._isNewBadge('ms:Trailblazer', true), false, 'Trailblazer should not re-stamp on first open');
  // Newly earned mid-session MUST stamp once, then clear
  assert.strictEqual(sandbox._isNewBadge('sec:s2', true), true, 'newly earned sec:s2 should stamp');
  assert.strictEqual(sandbox._isNewBadge('sec:s2', true), false, 'sec:s2 should only stamp once');
  assert.strictEqual(sandbox._isNewBadge('ms:Rising Scholar', true), true, 'newly earned milestone should stamp');
  assert.strictEqual(sandbox._isNewBadge('ms:Rising Scholar', true), false, 'milestone should only stamp once');
});

// Item 5: 844×390 landscape pager tools row clears top HUD
check('style.css: landscape max-height:500px keeps pager tools row clear of top HUD', () => {
  const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  const m = css.match(/@media\s*\(max-height:500px\)\s*and\s*\(orientation:landscape\)\s*\{([\s\S]*?)\n\}/);
  assert(m, 'missing landscape max-height:500px block in style.css');
  const block = m[1];
  assert(/\.scroll-pager\.is-sticky\{[^}]*position:static/.test(block), 'sticky pager must become static in landscape');
  assert(/\.scroll-pager-tools\{[^}]*flex-wrap:nowrap/.test(block), 'pager tools must stay on a single row in landscape');
  assert(/\.scroll-read-toggle,\.scroll-full-toggle,\.scroll-read-rate\{[^}]*min-height:44px/.test(block), 'pager tool buttons must keep >=44px touch target');
  assert(/scroll-margin-top:/.test(block), 'landscape pager must reserve top clearance for sticky #topbar');
});

// Item 6: adobe.js minimal deterministic timeout fast-forward/test hook
check('adobe.js: exposes deterministic forceTimeout()/setTime()/peek() hook for timeout verification', () => {
  const adobeSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/adobe.js'), 'utf8');
  assert(/forceTimeout\(\)\s*\{\s*t = TIME;\s*\}/.test(adobeSrc), 'missing forceTimeout() hook in adobe.js');
  assert(/setTime\(sec\)/.test(adobeSrc), 'missing setTime(sec) hook in adobe.js');
  assert(/peek\(\)\s*\{\s*return\s*\{[^}]*cuesVisible/.test(adobeSrc), 'missing peek() hook in adobe.js');
  // Confirm timeout branch hides cues, sets ended=true, and calls ctx.lose
  assert(/if \(t >= TIME\)\s*\{\s*ended = true;\s*hideCues\(\);\s*st\(\);\s*return ctx\.lose\(/.test(adobeSrc), 'timeout end branch missing hideCues/ctx.lose');
});

// Guardrails: zero WebGPU, zero empty silent catches on all modified JS files, locked content/s9.js
const TOUCHED_JS = [
  'app.js',
  'world/minigames/adobe.js',
  'world/minigames/atlatl.js',
  'world/minigames/heights.js',
  'world/minigames/hornworm.js',
  'world/minigames/index.js',
  'world/minigames/letter.js',
  'world/minigames/midnight.js',
  'world/minigames/postrider.js',
  'world/minigames/quadrant.js',
  'world/minigames/salmon.js',
  'world/minigames/stalk.js',
  'world/minigames/tradewinds.js',
];
check('guardrail: zero WebGPU APIs across all modified JS files', () => {
  for (const rel of TOUCHED_JS) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert(!WEBGPU_RE.test(src), `${rel} references WebGPU API`);
  }
});
check('guardrail: no newly introduced silent empty catch blocks in adobe/letter/tradewinds/midnight/salmon', () => {
  for (const rel of ['world/minigames/adobe.js', 'world/minigames/letter.js', 'world/minigames/tradewinds.js', 'world/minigames/midnight.js', 'world/minigames/salmon.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const m = src.match(EMPTY_CATCH_RE);
    assert(!m, `${rel} has empty catch block(s): ${m && m.length}`);
  }
});
check('guardrail: content/s9.js SHA-256 matches locked checksum verbatim', () => {
  const buf = fs.readFileSync(path.join(ROOT, 'content/s9.js'));
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  assert.strictEqual(sha, LOCKED_S9_SHA, `content/s9.js hash mismatch: ${sha}`);
});

console.log(`\nResult: ${passed} passed, 0 failed`);
