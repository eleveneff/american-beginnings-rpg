#!/usr/bin/env node
// W2-5 R15: Mini-game bestTime & masterWon tracking (0 extra star payouts, backward compatible).
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

function runTests() {
  const appSrc = read("app.js");
  const mgIdxSrc = read("world/minigames/index.js");

  const startMarker = "miniGame: function (sid, id, title, opts) {";
  const endMarker = "trial: function (sid)";
  const i0 = appSrc.indexOf(startMarker);
  const i1 = appSrc.indexOf(endMarker, i0);
  assert.ok(i0 > 0 && i1 > i0, "located miniGame & miniGameRec in app.js");
  const snippet = "({" + appSrc.slice(i0, i1).trim().replace(/,$/, "") + "})";

  let starsEarned = 0;
  let saveCalls = 0;
  let renderCalls = 0;
  const S = {
    acts: {
      "mg-s1-legacy": { best: 3, bestStars: 10, plays: 2, firstAt: "2026-01-01", lastAt: "2026-01-02", earned: 12, practiceDay: "", practiceCount: 0, history: [] },
    },
  };
  const ctx = vm.createContext({
    S,
    C: { stars: { practice: 2, practicePerDay: 3 } },
    Math,
    Number,
    Object,
    Array,
    Date,
    now: () => "2026-12-24T15:00:00Z",
    today: () => "2026-12-24",
    addStars: (n) => { starsEarned += n; return n; },
    clearArcadeCharge: () => {},
    save: () => { saveCalls++; },
    renderHero: () => { renderCalls++; },
  });
  const api = vm.runInContext(snippet, ctx);

  // 1. Legacy save compatibility
  const leg = api.miniGameRec("s1", "legacy");
  assert.strictEqual(leg.won, true);
  assert.strictEqual(leg.bestTime, 0);
  assert.strictEqual(leg.masterWon, false);

  // 2. First win with timeSec
  const r1 = api.miniGame("s2", "salmon", "Salmon Dip-Net", { timeSec: 42.34 });
  assert.strictEqual(r1.first, true);
  assert.strictEqual(r1.stars, 10);
  assert.strictEqual(r1.bestTime, 42.3);
  assert.strictEqual(r1.newBestTime, true);
  assert.strictEqual(r1.masterWon, false);
  assert.strictEqual(r1.newMaster, false);

  // 3. Slower repeat win preserves bestTime
  const r2 = api.miniGame("s2", "salmon", "Salmon Dip-Net", { timeSec: 55.1 });
  assert.strictEqual(r2.first, false);
  assert.strictEqual(r2.stars, 2);
  assert.strictEqual(r2.bestTime, 42.3);
  assert.strictEqual(r2.newBestTime, false);

  // 4. Faster Master win updates bestTime & masterWon with no bonus stars
  const r3 = api.miniGame("s2", "salmon", "Salmon Dip-Net", { timeSec: 31.06, master: true });
  assert.strictEqual(r3.stars, 2, "Master must not pay extra stars");
  assert.strictEqual(r3.bestTime, 31.1);
  assert.strictEqual(r3.newBestTime, true);
  assert.strictEqual(r3.masterWon, true);
  assert.strictEqual(r3.newMaster, true);

  // 5. Arcade win updates bestTime with 0 stars and no practice quota charge
  const beforeCount = S.acts["mg-s2-salmon"].practiceCount;
  const r4 = api.miniGame("s2", "salmon", "Salmon Dip-Net", { arcade: true, timeSec: 25.0, master: true });
  assert.strictEqual(r4.stars, 0);
  assert.strictEqual(r4.bestTime, 25);
  assert.strictEqual(r4.newBestTime, true);
  assert.strictEqual(r4.newMaster, false, "already mastered");
  assert.strictEqual(S.acts["mg-s2-salmon"].practiceCount, beforeCount);

  assert.strictEqual(starsEarned, 14, "exact total stars: 10 + 2 + 2 + 0");
  assert.strictEqual(saveCalls, 4);
  assert.strictEqual(renderCalls, 4);

  // 6. UI wiring checks
  assert.match(appSrc, /rec\.bestTime > 0[\s\S]{0,60}⏱/, "Arcade card displays bestTime");
  assert.match(appSrc, /rec\.masterWon[\s\S]{0,40}🏅/, "Arcade card displays masterWon");
  assert.match(mgIdxSrc, /timeSec:\s*winTime,\s*master:\s*S\.tier === 'master'/, "win() passes timeSec & master");
  assert.match(mgIdxSrc, /Master medal earned!/, "win card shows Master medal earned");
  assert.match(mgIdxSrc, /Master medal/, "intro card shows Master medal");

  console.log("PASS w2-5-best-time-master-test: 6/6 checks passed");
}

runTests();
