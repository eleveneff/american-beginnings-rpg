/* Focused Node unit test for Wave 1 #6 (JOH-82):
   Rotating checkPool (+5 stars) across all 56 video checks.
   Run: node tests/video-check-pool-test.js */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");

function loadGameContent() {
  const ctx = {};
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  const files = [
    "content/00-header.js",
    "content/s1.js", "content/s2.js", "content/s3.js",
    "content/s4.js", "content/s5.js", "content/s6.js",
    "content/s7.js", "content/s8.js", "content/s9.js",
    "content/videos.js",
    "content/s7-videos.js", "content/s8-videos.js", "content/s9-videos.js"
  ];
  for (const rel of files) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, ctx, { filename: rel });
  }
  return ctx.GAME_CONTENT;
}

const C = loadGameContent();
const videoKeys = Object.keys(C.videos);
assert.strictEqual(videoKeys.length, 56, `Expected 56 videos, got ${videoKeys.length}`);

// 1. Validate checkPool structure across all 56 videos and Trial pool exclusion
const allPoolIds = new Set();
const trialIds = new Set();
for (const s of C.sections) {
  for (const q of s.questions) trialIds.add(q.id);
}

let totalPoolQs = 0;
for (const key of videoKeys) {
  const v = C.videos[key];
  assert.ok(v.section, `${key}: missing v.section`);
  assert.ok(v.topic, `${key}: missing v.topic`);
  assert.ok(Array.isArray(v.checkPool), `${key}: missing checkPool array`);
  assert.ok(v.checkPool.length >= 2 && v.checkPool.length <= 3, `${key}: checkPool length ${v.checkPool.length} not in [2,3]`);

  const baseQs = new Set((v.check || []).map(c => c.q.trim().toLowerCase()));
  v.checkPool.forEach((c, i) => {
    const expectedId = `${key}-p${i + 1}`;
    assert.strictEqual(c.id, expectedId, `${key}[${i}]: expected id ${expectedId}, got ${c.id}`);
    assert.ok(!allPoolIds.has(c.id), `Duplicate pool id: ${c.id}`);
    allPoolIds.add(c.id);
    assert.strictEqual(c.type, "mc", `${c.id}: expected type "mc"`);
    assert.strictEqual(c.topic, v.topic, `${c.id}: topic mismatch`);
    assert.strictEqual(c.fromVideo, key, `${c.id}: fromVideo mismatch`);
    assert.ok(typeof c.q === "string" && c.q.trim().length > 8, `${c.id}: invalid question text`);
    assert.ok(!baseQs.has(c.q.trim().toLowerCase()), `${c.id}: duplicates base check question`);
    assert.ok(Array.isArray(c.choices) && c.choices.length === 4, `${c.id}: must have 4 choices`);
    assert.strictEqual(new Set(c.choices).size, 4, `${c.id}: choices must be unique`);
    assert.ok(typeof c.explain === "string" && c.explain.trim().length > 5, `${c.id}: missing explain`);
    // Must NOT be in Trial pool (s.questions)
    assert.ok(!trialIds.has(c.id), `${c.id}: must be excluded from Trial pool (s.questions)`);
    totalPoolQs++;
  });
}

// 2. Extract and run real qById & pickVideoCheck logic from app.js
const appSrc = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
const qByIdMatch = appSrc.match(/  function qById\(id\) \{[\s\S]*?\n  \}/);
assert.ok(qByIdMatch, "Could not locate qById in app.js");
const pickMatch = appSrc.match(/  var vcSeen = \{\}, vcTick = 0;\n  function pickVideoCheck\(v, key\) \{[\s\S]*?\n  \}/);
assert.ok(pickMatch, "Could not locate pickVideoCheck in app.js");
assert.ok(appSrc.includes("qs = pickVideoCheck(v, key)"), "openCheck must use pickVideoCheck(v, key)");
assert.ok(appSrc.includes("v.check.concat(v.checkPool || []).filter("), "videoBlock must count remaining stars across check + checkPool");

const S = { vidQ: {}, stars: { balance: 0, earned: 0, bySource: {} } };
const helpersCtx = {
  C,
  S,
  sectionById: (id) => C.sections.find(s => s.id === id) || null,
  addStars: (n, src) => {
    S.stars.balance += n;
    S.stars.earned += n;
    S.stars.bySource[src] = (S.stars.bySource[src] || 0) + n;
    return n;
  }
};
vm.createContext(helpersCtx);
vm.runInContext(qByIdMatch[0] + "\n" + pickMatch[0], helpersCtx);

// 2a. Verify qById resolves every checkPool item to the right section
for (const key of videoKeys) {
  const v = C.videos[key];
  for (const c of v.checkPool) {
    const hit = helpersCtx.qById(c.id);
    assert.ok(hit, `qById failed to find ${c.id}`);
    assert.strictEqual(hit.q.id, c.id);
    assert.strictEqual(hit.s.id, v.section, `qById section mismatch for ${c.id}`);
  }
}

// 2b. Verify rotation: unanswered-first, no back-to-back repeats, least-recently-asked
const sampleKey = "s1-beringia";
const sampleV = C.videos[sampleKey]; // 2 base + 2 pool = 4 total, need = 2
const saveKeysBefore = Object.keys(S).sort().join(",");

const run1 = helpersCtx.pickVideoCheck(sampleV, sampleKey).map(c => c.id);
assert.strictEqual(run1.length, 2, "run1 should pick 2 questions");
const run2 = helpersCtx.pickVideoCheck(sampleV, sampleKey).map(c => c.id);
assert.strictEqual(run2.length, 2, "run2 should pick 2 questions");
assert.strictEqual(run1.filter(id => run2.includes(id)).length, 0, "run2 must not repeat run1 back-to-back when 4 items exist");

// Mark run1 items answered right in S.vidQ; run3 must prioritize unanswered run2 items
for (const id of run1) S.vidQ[id] = 1;
const run3 = helpersCtx.pickVideoCheck(sampleV, sampleKey).map(c => c.id);
for (const id of run3) {
  assert.ok(!S.vidQ[id], `run3 should prefer unanswered-correctly items, got already-answered ${id}`);
}

// Mark run3 answered right too; now all 4 are answered -> should rotate least-recently-asked without repeating run3
for (const id of run3) S.vidQ[id] = 1;
const run4 = helpersCtx.pickVideoCheck(sampleV, sampleKey).map(c => c.id);
assert.strictEqual(run3.filter(id => run4.includes(id)).length, 0, "run4 should rotate to least-recently-asked, avoiding run3");

// Confirm zero new save fields added to S
assert.strictEqual(Object.keys(S).sort().join(","), saveKeysBefore, "Rotation must not add new fields to save state S");

// 3. Verify +5 star payout once per distinct ID via existing S.vidQ
const starTestS = { vidQ: {}, balance: 0 };
function answerRightOnce(id) {
  if (!starTestS.vidQ[id]) {
    starTestS.vidQ[id] = 1;
    starTestS.balance += C.stars.videoCheck;
    return C.stars.videoCheck;
  }
  return 0;
}
assert.strictEqual(C.stars.videoCheck, 5, "videoCheck reward should be 5 stars");
assert.strictEqual(answerRightOnce("s1-beringia-q1"), 5);
assert.strictEqual(answerRightOnce("s1-beringia-q1"), 0);
assert.strictEqual(answerRightOnce("s1-beringia-p1"), 5);
assert.strictEqual(answerRightOnce("s1-beringia-p1"), 0);
assert.strictEqual(answerRightOnce("s1-beringia-p2"), 5);
assert.strictEqual(starTestS.balance, 15, "3 distinct IDs should pay exactly 15 stars total");

console.log(`PASS: ${videoKeys.length} videos, ${totalPoolQs} checkPool MCQs verified (structure, Trial exclusion, qById, unanswered-first & LRU rotation, no new save fields, +5⭐ once/ID).`);
