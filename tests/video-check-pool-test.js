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
assert.ok(appSrc.includes("Math.min(left, v.check.length) * C.stars.videoCheck"), "videoBlock must cap per-sitting star badge to v.check.length");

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

// 3. Execute the REAL openCheck handler extracted from app.js (not a copied stub)
const openCheckMatch = appSrc.match(/  function openCheck\(slot, key\) \{[\s\S]*?\n  \}\n  function on\(/);
assert.ok(openCheckMatch, "Could not locate openCheck in app.js");
const openCheckSrc = openCheckMatch[0].replace(/\n  function on\($/, "");

function makeOpenCheckHarness() {
  const state = { vidQ: {}, videos: {}, stars: { balance: 0, earned: 0, bySource: {} }, starLog: [] };
  const btnMap = { ch: [], next: null, again: null };
  const box = {
    hidden: true,
    _html: "",
    set innerHTML(v) {
      this._html = v;
      const matches = [...v.matchAll(/<button[^>]*data-k="(\d+)"[^>]*>([\s\S]*?)<\/button>/g)];
      btnMap.ch = matches.map(m => ({
        k: m[1],
        text: m[2].replace(/<[^>]+>/g, ""),
        disabled: false,
        classList: { add() {} },
        getAttribute(attr) { return attr === "data-k" ? this.k : null; },
        onclick: null,
      }));
    },
    get innerHTML() { return this._html; },
    querySelector(sel) {
      if (sel === ".vc-fb") return fbEl;
      if (sel === ".vc-next") return nextBtn;
      if (sel === ".vc-again") return againBtn;
      return null;
    },
  };
  const fbEl = {
    _html: "",
    set innerHTML(v) { this._html = v; nextBtn.onclick = null; },
    get innerHTML() { return this._html; },
  };
  const nextBtn = { onclick: null };
  const againBtn = { onclick: null };
  const hintEl = { textContent: "" };
  const slot = {
    querySelector(sel) {
      if (sel === ".vcheck") return box;
      if (sel === ".vcheck-hint") return hintEl;
      return null;
    },
  };
  const ctx = {
    C, S: state,
    vrec(k) { return state.videos[k] || (state.videos[k] = { views: 0, checked: 0, best: 0, right: 0, wrong: 0, stars: 0, lastAt: null }); },
    now: () => "2026-12-23T20:00:00Z",
    save: () => {},
    renderHero: () => {},
    renderHUD: () => {},
    recordTopic: () => {},
    shuffle: (arr) => arr.slice(), // preserve index 0 as correct choice for deterministic test
    md: (s) => String(s || ""),
    $all: (sel) => (sel === ".vc-ch button" ? btnMap.ch : []),
    addStars(n, src, note) {
      state.stars.balance += n;
      state.stars.earned += n;
      state.stars.bySource[src] = (state.stars.bySource[src] || 0) + n;
      state.starLog.push({ n, src, note });
      return n;
    },
    ABAudio: { play: () => {} },
    window: { ABAudio: { play: () => {} } },
  };
  vm.createContext(ctx);
  vm.runInContext(pickMatch[0] + "\n" + openCheckSrc, ctx);
  return {
    state, box, hintEl, nextBtn, againBtn, btnMap,
    openCheck: (key) => ctx.openCheck(slot, key),
    answerCurrent(pickRight) {
      const target = pickRight ? btnMap.ch[0] : btnMap.ch[1];
      assert.ok(target && typeof target.onclick === "function", "missing choice button handler");
      target.onclick();
    },
  };
}

assert.strictEqual(C.stars.videoCheck, 5, "videoCheck reward should be 5 stars");
const oc = makeOpenCheckHarness();
// Run 1: answers both picked base questions right -> +10 stars
oc.openCheck("s1-beringia");
oc.answerCurrent(true);
oc.nextBtn.onclick();
oc.answerCurrent(true);
oc.nextBtn.onclick();
assert.strictEqual(oc.state.stars.balance, 10, "Run 1 should pay +10 stars for 2 distinct questions");
// Run 2: rotates to the 2 pool questions (p1, p2); answer 1 right (+5), 1 wrong (+0)
oc.openCheck("s1-beringia");
oc.answerCurrent(true);
oc.nextBtn.onclick();
oc.answerCurrent(false);
oc.nextBtn.onclick();
assert.strictEqual(oc.state.stars.balance, 15, "Run 2 should pay +5 for 1 right pool question and +0 for wrong");
assert.strictEqual(Object.keys(oc.state.vidQ).length, 3, "Only 3 correctly answered IDs should be stored in S.vidQ");
// Run 3: re-answering already-paid questions pays +0
oc.openCheck("s1-beringia");
oc.answerCurrent(true); // unanswered pool q -> +5
oc.nextBtn.onclick();
oc.answerCurrent(true); // already paid -> +0
oc.nextBtn.onclick();
assert.strictEqual(oc.state.stars.balance, 20, "All 4 distinct IDs should pay exactly 20 stars total");

// Verify no duplicate exact prompts between checkPool and s.questions (Trial pool)
const trialQs = new Set();
for (const s of C.sections) for (const q of s.questions) trialQs.add(String(q.q || "").trim().toLowerCase());
for (const key of videoKeys) {
  for (const c of C.videos[key].checkPool) {
    assert.ok(!trialQs.has(c.q.trim().toLowerCase()), `${c.id} duplicates a Trial question verbatim`);
  }
}

console.log(`PASS: ${videoKeys.length} videos, ${totalPoolQs} checkPool MCQs verified (structure, Trial dedup, qById, unanswered-first & LRU rotation, real openCheck +5⭐ once/ID, no new save fields).`);
