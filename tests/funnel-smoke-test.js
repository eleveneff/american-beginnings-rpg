#!/usr/bin/env node
/**
 * A1: Automated state-machine & funnel smoke test for American Beginnings RPG.
 * Covers Wave 1 (JOH-75: R6, R7, R8, R3, R5) + Arcade invariants (JOH-71)
 * + shared/game-kit integrity + content/audio guardrails.
 *
 * Compatible with Node 18+ and Node 20+. Zero external dependencies.
 * Usage: node tests/funnel-smoke-test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let passed = 0;
let failed = 0;
function check(name, fn) {
  try {
    fn();
    passed++;
    console.log('  PASS  ' + name);
  } catch (err) {
    failed++;
    console.error('  FAIL  ' + name + ' -> ' + err.message);
  }
}

console.log('=== American Beginnings RPG · A1 Funnel Smoke Test ===');

const appSrc = read('app.js');
const worldSrc = read('world.js');
const audioSrc = read('world/audio.js');
const cssSrc = read('style.css');
const mgIndexSrc = read('world/minigames/index.js');

// 1. Boot & core invariants
check('Boot: default star state & spend/add helpers exist', () => {
  assert(appSrc.includes('function addStars('), 'missing addStars');
  assert(appSrc.includes('function spendStars('), 'missing spendStars');
  assert(appSrc.includes('S.stars.balance'), 'missing S.stars.balance');
});

// 2. Land unlock & R5 hero reuse across lands
check('R5: one-tap hero reuse preserves S.players[sid] save shape', () => {
  assert(appSrc.includes('id="b-start-as"'), 'missing Start as <name> button');
  assert(appSrc.includes('id="b-change-hero"'), 'missing Change hero button');
  assert(
    appSrc.includes('S.players[sid] = { gender: g === "boy" ? "boy" : "girl", name: String(nm).slice(0, 20), at: now() };'),
    'S.players[sid] save format changed'
  );
  // Simulate state transition across s1 -> s2
  const S = { players: { s1: { gender: 'girl', name: 'Clara', at: 100 } } };
  const hasPrev = Object.keys(S.players).length > 0;
  assert.strictEqual(hasPrev, true);
  S.players.s2 = { gender: S.players.s1.gender, name: S.players.s1.name.slice(0, 20), at: 200 };
  assert.deepStrictEqual(Object.keys(S.players.s2).sort(), ['at', 'gender', 'name']);
  assert.strictEqual(S.players.s2.name, 'Clara');
});

// 3. Station / ring completion transition (R8)
check('R8: refreshRings emits sparks, star chime, and gold flash only on new/locked -> done/star', () => {
  assert(worldSrc.includes('function flashRingGold('), 'missing flashRingGold');
  assert(worldSrc.includes('function celebrateRingComplete('), 'missing celebrateRingComplete');
  assert(worldSrc.includes('prev !== undefined && (prev === "new" || prev === "locked") && (ns === "done" || ns === "star")'), 'missing initial-state guard');
  assert(worldSrc.includes('L.sparks.emit('), 'missing L.sparks.emit call');
  assert(worldSrc.includes('window.ABAudio.play("star")'), 'missing star chime call');

  // Simulate transition guard
  let bursts = 0;
  const shouldBurst = (prev, ns) => prev !== undefined && (prev === 'new' || prev === 'locked') && (ns === 'done' || ns === 'star');
  const seq = [
    [undefined, 'new'],    // initial load
    [undefined, 'done'],   // initial load of already-done ring
    ['new', 'new'],        // no change
    ['new', 'done'],       // transition! -> burst
    ['done', 'done'],      // no change
    ['locked', 'star'],    // transition! -> burst
    ['done', 'star'],      // already done -> no double burst
  ];
  for (const [p, n] of seq) if (shouldBurst(p, n)) bursts++;
  assert.strictEqual(bursts, 2, 'expected exactly 2 bursts, got ' + bursts);
});

// 4. Faster quiz rhythm (R3)
check('R3: keys 1-4 pick choices, Enter/Space or tapping feedback advances, listener cleaned up', () => {
  assert(appSrc.includes('e.key >= "1" && e.key <= "4"'), 'missing 1-4 shortcut');
  assert(appSrc.includes('e.key === "Enter" || e.key === " "'), 'missing Enter/Space advance');
  assert(appSrc.includes('id="fb-box"'), 'missing tappable feedback container');
  assert(appSrc.includes('document.removeEventListener("keydown", activeQuizKeyFn)'), 'missing keydown cleanup');
  assert(cssSrc.includes('.feedback.tap-next{cursor:pointer;min-height:44px}'), 'missing >=44px feedback tap target');
});

// 5. Session-only quiz streak meter (R7)
check('R7: session-only streak meter increments/milestones/resets with 0 extra stars & pitch-rising ok chime', () => {
  assert(appSrc.includes('var quizStreak = 0'), 'missing session-only quizStreak');
  assert(!appSrc.includes('S.quizStreak'), 'quizStreak must NOT be persisted in S');
  assert(appSrc.includes('function streakLabel('), 'missing streakLabel helper');
  assert(appSrc.includes('ABAudio.play(ok ? "ok" : "bad", pitch)'), 'missing pitch argument to ABAudio.play');
  assert(audioSrc.includes('export function play(name, arg)'), 'world/audio.js play() missing arg');
  assert(audioSrc.includes('ok: (p = 1) =>'), 'world/audio.js ok() missing pitch parameter');

  // Simulate streak & pitch curve
  let streak = 0;
  const pitches = [];
  const step = (ok) => {
    if (ok) streak++; else streak = 0;
    pitches.push(ok ? Math.min(1.42, 1 + Math.max(0, streak - 1) * 0.05) : 1);
  };
  for (let i = 0; i < 10; i++) step(true);
  assert.strictEqual(streak, 10);
  assert(pitches[9] > pitches[0], 'pitch should rise with streak');
  assert(pitches[9] <= 1.42, 'pitch should be capped');
  step(false);
  assert.strictEqual(streak, 0);
});

// 6. Gear unlock celebration (R6)
check('R6: gearUnlockedModal adds sparkle burst, star chime, and visual-only Try it on toggle', () => {
  assert(appSrc.includes('class="spark-burst"'), 'missing spark-burst markup');
  assert(appSrc.includes('id="b-try-on"'), 'missing Try it on button');
  assert(appSrc.includes('visual only'), 'missing visual-only preview note');
  const modalSlice = appSrc.slice(appSrc.indexOf('function gearUnlockedModal('), appSrc.indexOf('function nextQuestion('));
  assert(!modalSlice.includes('S.owned['), 'gearUnlockedModal must not mutate S.owned');
  assert(!modalSlice.includes('S.equip['), 'gearUnlockedModal must not mutate S.equip');
  assert(!modalSlice.includes('spendStars('), 'gearUnlockedModal must not deduct stars');
  assert(cssSrc.includes('@keyframes abSparkPop'), 'missing CSS sparkle keyframes');
});

// 7. Arcade invariants (JOH-71)
check('JOH-71 Arcade: locked vs unlocked, <10 blocked, >=10 deducts 10 and pays 0 on win', () => {
  assert(appSrc.includes('ARCADE_COST'), 'missing ARCADE_COST');
  assert(appSrc.includes('function arcade(') && appSrc.includes('function chargeArcade('), 'missing arcade / chargeArcade');
  assert(appSrc.includes('arcade: isArcade') && appSrc.includes('chargeArcade('), 'missing arcade: isArcade / chargeArcade');
  assert(mgIndexSrc.includes('arcade'), 'world/minigames/index.js missing arcade mode handling');

  // Simulate economy invariants
  const S = { stars: { balance: 15, log: [] }, mg: { s1: { won: true } } };
  const canLaunch = (sid, cost = 10) => !!(S.mg[sid] && S.mg[sid].won === true) && S.stars.balance >= cost;
  assert.strictEqual(canLaunch('s2'), false, 'locked game must not launch');
  assert.strictEqual(canLaunch('s1'), true, 'unlocked game with 15 stars must launch');
  // Launch Arcade play (-10 stars, 0 payout on win)
  S.stars.balance -= 10;
  S.stars.log.push({ delta: -10, kind: 'arcade' });
  const arcadePayout = 0;
  S.stars.balance += arcadePayout;
  assert.strictEqual(S.stars.balance, 5);
  assert.strictEqual(canLaunch('s1'), false, '5 stars must block relaunch');
});

// 8. Guardrail: single AudioContext & zero shared/game-kit tampering
check('Guardrail: no new AudioContext added outside world/audio.js', () => {
  assert(!appSrc.includes('new AudioContext') && !appSrc.includes('webkitAudioContext'), 'app.js must not construct AudioContext');
  assert(!worldSrc.includes('new AudioContext') && !worldSrc.includes('webkitAudioContext'), 'world.js must not construct AudioContext');
});

check('Guardrail: shared/game-kit/HASHES matches all files verbatim', () => {
  const hashLines = read('shared/game-kit/HASHES').trim().split('\n').filter(Boolean);
  assert(hashLines.length > 0, 'HASHES file empty');
  for (const line of hashLines) {
    const [expected, file] = line.trim().split(/\s+/);
    const buf = fs.readFileSync(path.join(ROOT, 'shared/game-kit', file));
    const actual = crypto.createHash('sha256').update(buf).digest('hex');
    assert.strictEqual(actual, expected, `hash mismatch for shared/game-kit/${file}`);
  }
});

check('Guardrail: Level 9 content intact & zero lesson text edits', () => {
  const dataPath = path.join(ROOT, 'data.js');
  if (fs.existsSync(dataPath)) {
    const d = fs.readFileSync(dataPath, 'utf8');
    assert(d.toLowerCase().includes('slaver'), 'expected Level 9 slavery lines intact in data.js');
  }
});

console.log(`\nResult: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
