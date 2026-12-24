#!/usr/bin/env node
// tests/arcade-test.js — Targeted unit & invariant assertions for JOH-71 (Mini-Game Arcade) R2
// Run: node tests/arcade-test.js
//
// Host Playwright screenshot note (iPad A16 landscape 1180x820, dpr 2):
// Seed won mini-games with `bestStars: 10` (NOT only `plays: 1` or `best: 3`) because
// unlock status reads `ABRPG.miniGameRec(sid, id)?.won` (`r.bestStars > 0`):
//   const save = {
//     ...existingSave,
//     stars: { balance: 25, earned: 25, spent: 0, bySource: { minigame: 25 } },
//     acts: {
//       'mg-s1-atlatl': { best: 3, bestStars: 10, plays: 2, practiceDay: '', practiceCount: 0, earned: 12, history: [] },
//       'mg-s5-palisade': { best: 3, bestStars: 10, plays: 1, practiceDay: '', practiceCount: 0, earned: 10, history: [] },
//     }
//   };
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failed++;
    console.error(`FAIL: ${name}\n  ${err.message}`);
  }
}

// ---------- Load source files ----------
const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const worldSrc = fs.readFileSync(path.join(ROOT, 'world.js'), 'utf8');
const mgIdxSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/index.js'), 'utf8');
const styleSrc = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
const worldCssSrc = fs.readFileSync(path.join(ROOT, 'world/world.css'), 'utf8');

// ---------- 1. Registry & all 18 mini-games ----------
const regMatch = mgIdxSrc.match(/export const REG = (\{[\s\S]*?\n\});/);
const liveMatch = mgIdxSrc.match(/export const LIVE = (\[[^\]]+\]);/);
check('REG block present in world/minigames/index.js', () => assert.ok(regMatch));
check('LIVE block present in world/minigames/index.js', () => assert.ok(liveMatch));

const REG = vm.runInNewContext('(' + regMatch[1] + ')');
const LIVE = vm.runInNewContext(liveMatch[1]);
const allGames = LIVE.flatMap(sid => (REG[sid] || []).map(g => ({ sid, id: g.id, title: g.title, icon: g.icon, station: g.station })));

check('LIVE has 9 sections s1–s9', () => {
  assert.deepStrictEqual(Array.from(LIVE), ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9']);
});
check('Total registered mini-games is 18', () => {
  assert.strictEqual(allGames.length, 18);
});
for (const sid of LIVE) {
  check(`${sid} has 2 registered mini-games`, () => {
    assert.strictEqual(REG[sid].length, 2);
  });
}

// ---------- 2. Simulated economy & miniGameRec ----------
const DAY = '2026-12-23';
const C_STARS = { practice: 2, practicePerDay: 3, gear: 10, badge: 10 };
const ARCADE_COST = 10;
const STAR_HELP = 'Earn stars with first-time right Trial answers (+2), activities, scroll and video questions, map and timeline games, every 5 correct answers (+10), and badges (+10).';

function makeEco(initialBalance) {
  const S = {
    stars: { balance: initialBalance, earned: initialBalance, spent: 0, bySource: {} },
    starLog: [],
    acts: {},
  };
  let saved = 0;
  const now = () => '2026-12-23T18:00:00Z';
  const today = () => DAY;
  const save = () => { saved++; };
  const addStars = (n, src, note) => {
    n = Math.max(0, Math.floor(n || 0)); if (!n) return 0;
    S.stars.balance += n; S.stars.earned += n; S.stars.bySource[src] = (S.stars.bySource[src] || 0) + n;
    S.starLog.push({ at: now(), n, src, note }); return n;
  };
  const spendStars = (n) => {
    if (!(n > 0) || S.stars.balance < n) return false;
    S.stars.balance -= n; S.stars.spent += n; return true;
  };
  const chargeArcade = (sid, id, title) => {
    if (!spendStars(ARCADE_COST)) return false;
    const key = 'mg-' + sid + '-' + id;
    S.starLog.push({ at: now(), n: -ARCADE_COST, src: 'arcade', note: key + (title ? ' · ' + title : '') });
    save(); return true;
  };
  const refundArcade = (sid, id, title, reason) => {
    S.stars.balance += ARCADE_COST;
    S.stars.spent = Math.max(0, (S.stars.spent || 0) - ARCADE_COST);
    const key = 'mg-' + sid + '-' + id;
    S.starLog.push({ at: now(), n: ARCADE_COST, src: 'arcade', note: 'refund ' + key + (title ? ' · ' + title : '') + (reason ? ' (' + reason + ')' : '') });
    save(); return true;
  };
  const miniGame = (sid, id, title, opts) => {
    const isArcade = !!(opts && opts.arcade);
    const key = 'mg-' + sid + '-' + id;
    let n = 0, first = false;
    const r = S.acts[key] || (S.acts[key] = { best: 0, bestStars: 0, plays: 0, firstAt: now(), lastAt: null, earned: 0, practiceDay: '', practiceCount: 0, history: [] });
    if (!isArcade) {
      if (!r.bestStars) { n = addStars(10, 'minigame', key); r.bestStars = 10; first = true; }
      else { if (r.practiceDay !== today()) { r.practiceDay = today(); r.practiceCount = 0; } if (r.practiceCount < C_STARS.practicePerDay) { r.practiceCount++; n = addStars(C_STARS.practice, 'mgpractice', key); } }
    }
    r.best = 3; r.plays++; r.lastAt = now(); r.earned += n;
    const hist = { at: now(), mistakes: 0, rating: 3, stars: n };
    if (isArcade) hist.arcade = true;
    r.history.push(hist);
    save();
    return { stars: n, first, plays: r.plays, arcade: isArcade };
  };
  const miniGameRec = (sid, id) => {
    const r = S.acts['mg-' + sid + '-' + id];
    const left = C_STARS.practicePerDay - (r && r.practiceDay === today() ? r.practiceCount : 0);
    return r ? { won: r.bestStars > 0, plays: r.plays, best: r.best || 0, bestStars: r.bestStars || 0, practiceLeft: Math.max(0, left) } : { won: false, plays: 0, best: 0, bestStars: 0, practiceLeft: C_STARS.practicePerDay };
  };
  return { S, chargeArcade, refundArcade, miniGame, miniGameRec, saved: () => saved };
}

check('Unplayed mini-game is locked with best=0', () => {
  const eco = makeEco(20);
  const rec = eco.miniGameRec('s1', 'atlatl');
  assert.strictEqual(rec.won, false);
  assert.strictEqual(rec.best, 0);
  assert.strictEqual(rec.bestStars, 0);
  assert.strictEqual(rec.practiceLeft, 3);
});

check('First in-world win pays +10, unlocks Arcade, records best=3', () => {
  const eco = makeEco(0);
  const res = eco.miniGame('s1', 'atlatl', 'Atlatl Dart Throw');
  assert.strictEqual(res.first, true);
  assert.strictEqual(res.stars, 10);
  assert.strictEqual(eco.S.stars.balance, 10);
  const rec = eco.miniGameRec('s1', 'atlatl');
  assert.strictEqual(rec.won, true);
  assert.strictEqual(rec.best, 3);
  assert.strictEqual(rec.bestStars, 10);
});

check('Arcade launch blocked when balance < 10', () => {
  const eco = makeEco(9);
  assert.strictEqual(eco.chargeArcade('s1', 'atlatl', 'Atlatl Dart Throw'), false);
  assert.strictEqual(eco.S.stars.balance, 9);
  assert.strictEqual(eco.S.starLog.length, 0);
});

check('Arcade launch succeeds at balance === 10 and logs -10', () => {
  const eco = makeEco(10);
  assert.strictEqual(eco.chargeArcade('s1', 'atlatl', 'Atlatl Dart Throw'), true);
  assert.strictEqual(eco.S.stars.balance, 0);
  assert.strictEqual(eco.S.stars.spent, 10);
  assert.strictEqual(eco.S.starLog[0].n, -10);
  assert.strictEqual(eco.S.starLog[0].src, 'arcade');
});

check('Arcade refund restores balance, decrements spent, logs +10', () => {
  const eco = makeEco(15);
  eco.chargeArcade('s1', 'atlatl', 'Atlatl Dart Throw');
  eco.refundArcade('s1', 'atlatl', 'Atlatl Dart Throw', 'load-error');
  assert.strictEqual(eco.S.stars.balance, 15);
  assert.strictEqual(eco.S.stars.spent, 0);
  assert.strictEqual(eco.S.starLog.length, 2);
  assert.strictEqual(eco.S.starLog[1].n, 15 - 5);
  assert.ok(eco.S.starLog[1].note.includes('refund'));
  assert.ok(eco.S.starLog[1].note.includes('load-error'));
});

check('Arcade win pays 0 stars and preserves daily practice quota', () => {
  const eco = makeEco(20);
  eco.miniGame('s1', 'atlatl', 'Atlatl Dart Throw'); // +10 first win -> 30
  assert.strictEqual(eco.S.stars.balance, 30);
  assert.strictEqual(eco.chargeArcade('s1', 'atlatl', 'Atlatl Dart Throw'), true); // -> 20
  const arcRes = eco.miniGame('s1', 'atlatl', 'Atlatl Dart Throw', { arcade: true });
  assert.strictEqual(arcRes.arcade, true);
  assert.strictEqual(arcRes.stars, 0);
  assert.strictEqual(eco.S.stars.balance, 20);
  assert.strictEqual(eco.miniGameRec('s1', 'atlatl').practiceLeft, 3);
});

check('In-world practice ring pays +2 up to 3/day then 0', () => {
  const eco = makeEco(0);
  eco.miniGame('s1', 'atlatl', 'Atlatl Dart Throw'); // +10
  assert.strictEqual(eco.miniGame('s1', 'atlatl', 'Atlatl Dart Throw').stars, 2);
  assert.strictEqual(eco.miniGame('s1', 'atlatl', 'Atlatl Dart Throw').stars, 2);
  assert.strictEqual(eco.miniGame('s1', 'atlatl', 'Atlatl Dart Throw').stars, 2);
  assert.strictEqual(eco.miniGame('s1', 'atlatl', 'Atlatl Dart Throw').stars, 0);
  assert.strictEqual(eco.miniGameRec('s1', 'atlatl').practiceLeft, 0);
});

// ---------- 3. Source invariants for JOH-71 R2 ----------
check('app.js defines and exports refundArcade', () => {
  assert.ok(appSrc.includes('function refundArcade(sid, id, title, reason)'));
  assert.ok(appSrc.includes('refundArcade: refundArcade'));
});
check('app.js refunds when playArcadeGame returns false or is unavailable', () => {
  assert.ok(appSrc.includes('if (launched === false)'));
  assert.ok(appSrc.includes('refundArcade(sid, id, title, "launch-failed")'));
  assert.ok(appSrc.includes('refundArcade(sid, id, title, "3d-unavailable")'));
});
check('app.js displays STAR_HELP in Arcade header when balance < ARCADE_COST', () => {
  assert.ok(appSrc.includes("class=\"arc-help\""));
  assert.ok(appSrc.includes("STAR_HELP"));
});
check('app.js displays best record on unlocked Arcade cards', () => {
  assert.ok(appSrc.includes("class=\"arc-best\""));
  assert.ok(appSrc.includes('Best: '));
});
check('app.js miniGameRec exposes best and bestStars', () => {
  assert.ok(appSrc.includes('best: r.best || 0, bestStars: r.bestStars || 0'));
});
check('app.js keeps #b-arcade button on Classic Map home', () => {
  assert.ok(appSrc.includes('id="b-arcade"'));
});
check('world.js exposes #w-arcade button inside #w-tools', () => {
  assert.ok(worldSrc.includes('id="w-arcade"'));
});
check('world.js persists saved pos in persistSavedWorldPos()', () => {
  assert.ok(worldSrc.includes('function persistSavedWorldPos(prev)'));
  assert.ok(worldSrc.includes('W.at[prev.sid] = { x: rx, z: rz, yaw: ry }'));
});
check('world.js enterLevel accepts opts with restorePos and openArcade', () => {
  assert.ok(worldSrc.includes('async function enterLevel(sid = L.sid, opts)'));
  assert.ok(worldSrc.includes('opts && opts.restorePos && opts.restorePos.pos'));
  assert.ok(worldSrc.includes('opts && opts.openArcade'));
});
check('world.js launchPendingMg refunds if MGM unavailable or launch times out', () => {
  assert.ok(worldSrc.includes('"mg-unavailable"'));
  assert.ok(worldSrc.includes('"launch-timeout"'));
});
check('world/minigames/index.js refunds on import failure when arcade is true', () => {
  assert.ok(mgIdxSrc.includes("window.ABRPG.refundArcade(sid, g.id, g.title, 'load-error')"));
});
check('style.css defines .arcade-card, .arc-best, .arc-help, min-height >= 44px', () => {
  assert.ok(styleSrc.includes('.arcade-grid'));
  assert.ok(styleSrc.includes('.arcade-card .arc-best'));
  assert.ok(styleSrc.includes('.arcade-head .arc-help'));
  assert.ok(styleSrc.includes('.arcade-head .btn{min-height:44px}'));
});
check('world/world.css aligns #w-tools chips >= 48px with nowrap', () => {
  assert.ok(worldCssSrc.includes('align-items:flex-end'));
  assert.ok(worldCssSrc.includes('min-height:48px'));
  assert.ok(worldCssSrc.includes('white-space:nowrap'));
});

// ---------- 4. Simulated cross-land backToArcade() (3D World & Classic Map) ----------
function makeWorldSim(initialMode, initialSid, initialPos, initialYaw, initialZone) {
  const W = { mode: initialMode, seenIntro: true, at: {}, x: null, z: null, yaw: 0, zone: 'out' };
  const L = {
    sid: initialSid,
    phase: initialMode === 'walk' ? 'active' : 'off',
    built: true,
    pos: {
      x: initialPos.x, y: initialPos.y, z: initialPos.z,
      set(x, y, z) { this.x = x; this.y = y; this.z = z; },
    },
    yaw: initialYaw,
    zone: initialZone || 'out',
  };
  let arcadePrev = null;
  let lastArcadeOpts = null;
  let lastEnter = null;
  const persistSavedWorldPos = (prev) => {
    if (!prev || !prev.sid || !prev.pos) return;
    const rx = Math.round(prev.pos.x * 100) / 100;
    const rz = Math.round(prev.pos.z * 100) / 100;
    const ry = Math.round((prev.yaw || 0) * 1000) / 1000;
    if (prev.sid !== 's1') W.at[prev.sid] = { x: rx, z: rz, yaw: ry };
    else { W.zone = prev.zone || 'out'; W.x = rx; W.z = rz; W.yaw = ry; }
  };
  const enterLevel = (sid, opts) => {
    lastEnter = { sid, opts };
    L.sid = sid;
    if (opts && opts.restorePos && opts.restorePos.pos) {
      L.pos.set(opts.restorePos.pos.x, opts.restorePos.pos.y, opts.restorePos.pos.z);
      L.yaw = opts.restorePos.yaw;
      if (opts.restorePos.zone) L.zone = opts.restorePos.zone;
    }
    L.phase = opts && opts.openArcade ? 'panel' : 'active';
  };
  const launchArcadeCrossLand = (targetSid) => {
    arcadePrev = {
      mode: W.mode,
      sid: L.sid,
      pos: { x: L.pos.x, y: L.pos.y, z: L.pos.z },
      yaw: L.yaw,
      zone: L.zone,
    };
    persistSavedWorldPos(arcadePrev);
    W.mode = 'walk';
    // Simulate enterLevel(targetSid) moving player to target land & arena position
    L.sid = targetSid;
    L.pos.set(99, 0, -99);
    L.yaw = 3.1;
    L.zone = 'out';
    L.phase = 'active';
  };
  const backToArcade = () => {
    const prev = arcadePrev; arcadePrev = null;
    const wasClassic = prev && prev.mode === 'classic';
    const crossLand = !!(prev && prev.sid && prev.sid !== L.sid);
    if (prev && prev.pos) persistSavedWorldPos(prev);
    if (wasClassic) {
      W.mode = 'classic';
      L.phase = 'off';
      if (crossLand) L.sid = prev.sid;
      if (prev && prev.pos) { L.pos.set(prev.pos.x, prev.pos.y, prev.pos.z); L.yaw = prev.yaw; L.zone = prev.zone; }
      lastArcadeOpts = { fromWorld: false };
    } else if (crossLand) {
      enterLevel(prev.sid, { restorePos: prev, openArcade: true });
      L.phase = 'panel';
      lastArcadeOpts = { fromWorld: true };
    } else {
      if (prev && prev.pos) { L.pos.set(prev.pos.x, prev.pos.y, prev.pos.z); L.yaw = prev.yaw; L.zone = prev.zone; }
      L.phase = 'panel';
      lastArcadeOpts = { fromWorld: true };
    }
  };
  const resumeOrEnter = () => { if (L.phase === 'panel') L.phase = 'active'; };
  return { W, L, launchArcadeCrossLand, backToArcade, resumeOrEnter, lastArcadeOpts: () => lastArcadeOpts, lastEnter: () => lastEnter };
}

check('3D World cross-land return (s1 -> s5 -> backToArcade) restores s1 & L.pos & W.x,z', () => {
  const sim = makeWorldSim('walk', 's1', { x: 12.34, y: 0.5, z: -23.45 }, 1.23, 'out');
  sim.launchArcadeCrossLand('s5');
  assert.strictEqual(sim.L.sid, 's5');
  sim.backToArcade();
  assert.strictEqual(sim.L.sid, 's1');
  assert.strictEqual(sim.L.pos.x, 12.34);
  assert.strictEqual(sim.L.pos.z, -23.45);
  assert.strictEqual(sim.L.yaw, 1.23);
  assert.strictEqual(sim.W.x, 12.34);
  assert.strictEqual(sim.W.z, -23.45);
  assert.strictEqual(sim.L.phase, 'panel');
  assert.deepStrictEqual(sim.lastArcadeOpts(), { fromWorld: true });
  assert.strictEqual(sim.lastEnter().sid, 's1');
  sim.resumeOrEnter();
  assert.strictEqual(sim.L.phase, 'active');
  assert.strictEqual(sim.L.sid, 's1');
});

check('3D World cross-land return (s4 -> s9 -> backToArcade) restores s4 & W.at.s4', () => {
  const sim = makeWorldSim('walk', 's4', { x: 40.25, y: 0, z: -18.75 }, -0.5, 'out');
  sim.launchArcadeCrossLand('s9');
  sim.backToArcade();
  assert.strictEqual(sim.L.sid, 's4');
  assert.strictEqual(sim.W.at.s4.x, 40.25);
  assert.strictEqual(sim.W.at.s4.z, -18.75);
  assert.strictEqual(sim.W.at.s4.yaw, -0.5);
  assert.strictEqual(sim.L.pos.x, 40.25);
  assert.strictEqual(sim.L.pos.z, -18.75);
});

check('Classic Map cross-land return (s2 -> s8 -> backToArcade) restores s2, classic mode, W.at.s2', () => {
  const sim = makeWorldSim('classic', 's2', { x: 18.5, y: 0, z: 29.25 }, 0.75, 'out');
  sim.launchArcadeCrossLand('s8');
  assert.strictEqual(sim.W.mode, 'walk');
  assert.strictEqual(sim.L.sid, 's8');
  sim.backToArcade();
  assert.strictEqual(sim.W.mode, 'classic');
  assert.strictEqual(sim.L.phase, 'off');
  assert.strictEqual(sim.L.sid, 's2');
  assert.strictEqual(sim.W.at.s2.x, 18.5);
  assert.strictEqual(sim.W.at.s2.z, 29.25);
  assert.strictEqual(sim.L.pos.x, 18.5);
  assert.strictEqual(sim.L.pos.z, 29.25);
  assert.deepStrictEqual(sim.lastArcadeOpts(), { fromWorld: false });
});

check('Classic Map cross-land return from s1 restores W.x,z,zone', () => {
  const sim = makeWorldSim('classic', 's1', { x: -5.5, y: 0, z: 18.25 }, 2.1, 'cave');
  sim.launchArcadeCrossLand('s6');
  sim.backToArcade();
  assert.strictEqual(sim.W.mode, 'classic');
  assert.strictEqual(sim.L.sid, 's1');
  assert.strictEqual(sim.W.x, -5.5);
  assert.strictEqual(sim.W.z, 18.25);
  assert.strictEqual(sim.W.zone, 'cave');
  assert.strictEqual(sim.L.zone, 'cave');
});

check('Same-land 3D World return restores exact pos and keeps panel phase', () => {
  const sim = makeWorldSim('walk', 's3', { x: -31, y: 0, z: 26 }, 0.4, 'out');
  sim.launchArcadeCrossLand('s3');
  sim.backToArcade();
  assert.strictEqual(sim.L.sid, 's3');
  assert.strictEqual(sim.L.pos.x, -31);
  assert.strictEqual(sim.L.pos.z, 26);
  assert.strictEqual(sim.L.phase, 'panel');
  assert.deepStrictEqual(sim.lastArcadeOpts(), { fromWorld: true });
});


check('app.js STAR_HELP explains earning stars via Trial/activities/badges', () => {
  assert.ok(appSrc.includes('var STAR_HELP = "Earn stars with first-time right Trial answers (+2)'));
});
check('app.js Arcade header includes Play Again (0 payout note)', () => {
  assert.ok(appSrc.includes('0 ⭐'));
});
check('world/minigames/index.js preserves Play Again & Back to Arcade buttons', () => {
  assert.ok(mgIdxSrc.includes('Play Again (⭐ '));
  assert.ok(mgIdxSrc.includes('Back to Arcade'));
});


// ---------- 5. JOH-71 R3 real-logic VM tests (extracted directly from app.js & world.js) ----------
function extractBetween(text, startMarker, endMarker) {
  const i = text.indexOf(startMarker);
  assert.ok(i >= 0, `Start marker not found: ${startMarker}`);
  const j = text.indexOf(endMarker, i);
  assert.ok(j > i, `End marker not found: ${endMarker}`);
  return text.slice(i, j);
}

// 5a. Real app.js chargeArcade / clearArcadeCharge / refundArcade
const appEcoSlice = extractBetween(appSrc, '  var ARCADE_COST = 10;', '  function questionStar(q)');
const spendSlice = extractBetween(appSrc, '  function spendStars(n)', '  var ARCADE_COST = 10;');

function loadRealAppEconomy(initialBalance) {
  const S = {
    stars: { balance: initialBalance, earned: initialBalance, spent: 0, bySource: {} },
    starLog: [],
  };
  let saves = 0, renders = 0;
  const ctx = vm.createContext({
    S,
    now: () => '2026-12-23T19:00:00Z',
    save: () => { saves++; },
    renderHero: () => { renders++; },
  });
  vm.runInContext(spendSlice + '\n' + appEcoSlice, ctx);
  return {
    S,
    saves: () => saves,
    renders: () => renders,
    chargeArcade: ctx.chargeArcade,
    clearArcadeCharge: ctx.clearArcadeCharge,
    refundArcade: ctx.refundArcade,
  };
}

check('R3 real app.js: stray refundArcade() with no active charge returns false & mints 0 stars', () => {
  const eco = loadRealAppEconomy(15);
  assert.strictEqual(eco.refundArcade('s1', 'atlatl', 'Atlatl', 'stray'), false);
  assert.strictEqual(eco.S.stars.balance, 15);
  assert.strictEqual(eco.S.stars.spent, 0);
  assert.strictEqual(eco.S.starLog.length, 0);
  assert.strictEqual(eco.saves(), 0);
});

check('R3 real app.js: refundArcade() rejects mismatched game key & keeps active charge', () => {
  const eco = loadRealAppEconomy(20);
  assert.strictEqual(eco.chargeArcade('s1', 'atlatl', 'Atlatl'), true);
  assert.strictEqual(eco.S.stars.balance, 10);
  assert.strictEqual(eco.refundArcade('s5', 'palisade', 'Palisade', 'wrong-key'), false);
  assert.strictEqual(eco.S.stars.balance, 10);
  assert.strictEqual(eco.refundArcade('s1', 'atlatl', 'Atlatl', 'load-error'), true);
  assert.strictEqual(eco.S.stars.balance, 20);
});

check('R3 real app.js: duplicate refundArcade() cannot mint extra stars', () => {
  const eco = loadRealAppEconomy(25);
  assert.strictEqual(eco.chargeArcade('s4', 'pueblo', 'Pueblo'), true);
  assert.strictEqual(eco.S.stars.balance, 15);
  assert.strictEqual(eco.S.stars.spent, 10);
  assert.strictEqual(eco.refundArcade('s4', 'pueblo', 'Pueblo', 'mg-unavailable'), true);
  assert.strictEqual(eco.S.stars.balance, 25);
  assert.strictEqual(eco.S.stars.spent, 0);
  // Second call MUST be ignored
  assert.strictEqual(eco.refundArcade('s4', 'pueblo', 'Pueblo', 'launch-timeout'), false);
  assert.strictEqual(eco.S.stars.balance, 25);
  assert.strictEqual(eco.S.stars.spent, 0);
  assert.strictEqual(eco.S.starLog.length, 2);
});

check('R3 real app.js: clearArcadeCharge() prevents subsequent stray refundArcade()', () => {
  const eco = loadRealAppEconomy(30);
  assert.strictEqual(eco.chargeArcade('s2', 'cahokia', 'Cahokia'), true);
  assert.strictEqual(eco.clearArcadeCharge('s2', 'cahokia'), true);
  assert.strictEqual(eco.clearArcadeCharge('s2', 'cahokia'), false);
  assert.strictEqual(eco.refundArcade('s2', 'cahokia', 'Cahokia', 'late-error'), false);
  assert.strictEqual(eco.S.stars.balance, 20);
  assert.strictEqual(eco.S.stars.spent, 10);
});

// 5b. Real world.js persistSavedWorldPos / playArcadeGame / backToArcade / resumeOrEnter
const worldArcadeSlice = extractBetween(worldSrc, 'function persistSavedWorldPos(prev)', 'function backToClassicScreens(sid)');
const worldRoeSlice = extractBetween(worldSrc, 'function resumeOrEnter()', 'function openPanel(fn)');

function loadRealWorldArcade(opts) {
  const W = Object.assign({ mode: 'classic', seenIntro: true, at: {}, x: 42.5, z: -17.25, yaw: 1.5, zone: 'cave' }, opts.W || {});
  const L = Object.assign({
    sid: 's1',
    phase: 'off',
    built: false,
    pos: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
    yaw: 0,
    zone: 'out',
  }, opts.L || {});
  const calls = { saveW: 0, syncChips: 0, arcade: [], enterLevel: [], resume: 0, toast: [], scroll: 0 };
  const buttons = { 'w-back': { disabled: false }, 'w-arcade': { disabled: false } };
  const ctx = vm.createContext({
    W, L,
    failed: false,
    MGM: opts.MGM || { open: () => {} },
    MG_LIVE: ['s1', 's5'],
    MG_REG: { s1: [{ id: 'atlatl' }], s5: [{ id: 'palisade' }] },
    arcadePrev: null,
    arcadeRestoring: false,
    arcadeRestoreSeq: 0,
    pendingMg: null,
    _enterSeq: 0,
    mode: () => W.mode,
    saveW: () => { calls.saveW++; },
    syncChips: () => {
      calls.syncChips++;
      buttons['w-back'].disabled = vm.runInContext('arcadeRestoring', ctx);
      buttons['w-arcade'].disabled = vm.runInContext('arcadeRestoring', ctx);
    },
    closeCard: () => {},
    setPhase: (p) => { L.phase = p; },
    resume: () => { calls.resume++; L.phase = 'active'; },
    toast: (m) => { calls.toast.push(m); },
    setTimeout: () => 0,
    enterLevel: (sid, eOpts) => {
      calls.enterLevel.push({ sid, eOpts });
      if (opts.enterLevelImpl) return opts.enterLevelImpl(sid, eOpts, L);
      L.sid = sid; L.built = true; L.phase = (eOpts && eOpts.openArcade) ? 'panel' : 'active';
      return Promise.resolve();
    },
    window: {
      scrollTo: () => { calls.scroll++; },
      ABRPG: {
        arcade: (aOpts) => { calls.arcade.push(aOpts); },
        enterSection: () => {},
        refundArcade: () => {},
        hideToast: () => { calls.hideToast = (calls.hideToast || 0) + 1; },
      },
      __world: { teleport: () => {} },
    },
  });
  vm.runInContext(worldArcadeSlice + '\n' + worldRoeSlice, ctx);
  return {
    W, L, calls, buttons,
    persistSavedWorldPos: ctx.persistSavedWorldPos,
    playArcadeGame: ctx.playArcadeGame,
    backToArcade: ctx.backToArcade,
    resumeOrEnter: ctx.resumeOrEnter,
    isRestoring: () => vm.runInContext('arcadeRestoring', ctx),
    getPrev: () => vm.runInContext('arcadePrev', ctx),
  };
}

check('R3 real world.js: !L.built reload on Classic Map preserves saved Beringia coords', () => {
  const w = loadRealWorldArcade({
    W: { mode: 'classic', x: 42.5, z: -17.25, yaw: 1.5, zone: 'cave' },
    L: { sid: 's1', phase: 'off', built: false, pos: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, yaw: 0, zone: 'out' },
  });
  // Direct guard test
  w.persistSavedWorldPos({ sid: 's1', pos: { x: 0, y: 0, z: 0 }, yaw: 0, zone: 'out' });
  assert.strictEqual(w.W.x, 42.5);
  assert.strictEqual(w.W.z, -17.25);
  assert.strictEqual(w.W.zone, 'cave');
  // Launch Arcade from unloaded Classic Map
  assert.strictEqual(w.playArcadeGame('s5', 'palisade'), true);
  assert.strictEqual(w.getPrev().pos, null);
  assert.strictEqual(w.W.x, 42.5);
  assert.strictEqual(w.W.z, -17.25);
  assert.strictEqual(w.W.zone, 'cave');
  // Simulate target land s5 finishing build, then returning to Arcade
  w.L.sid = 's5'; w.L.built = true; w.L.phase = 'active';
  w.backToArcade();
  assert.strictEqual(w.W.mode, 'classic');
  assert.strictEqual(w.W.x, 42.5);
  assert.strictEqual(w.W.z, -17.25);
  assert.strictEqual(w.W.zone, 'cave');
  assert.strictEqual(w.W.yaw, 1.5);
});

check('R3 real world.js: source guards present in world.js, app.js, index.js', () => {
  assert.ok(worldSrc.includes('if (!L.built || !prev || !prev.sid || !prev.pos) return;'));
  assert.ok(worldSrc.includes('async function backToArcade()'));
  assert.ok(worldSrc.includes('isArcadeRestoring: () => arcadeRestoring'));
  assert.ok(worldSrc.includes('if (arcadeRestoring) return;'));
  assert.ok(worldSrc.includes('back.disabled = arcadeRestoring;'));
  assert.ok(appSrc.includes('var pendingArcadeCharge = null;'));
  assert.ok(appSrc.includes('clearArcadeCharge: clearArcadeCharge'));
  assert.ok(appSrc.includes('window.ABWorld.isArcadeRestoring'));
  assert.ok(mgIdxSrc.includes('window.ABRPG.clearArcadeCharge(sid, g.id)'));
  assert.ok(mgIdxSrc.includes('export function open(sid, id, opts)'));
  assert.ok(mgIdxSrc.includes('async function openEntry(sid, g, opts)'));
  assert.ok(mgIdxSrc.includes('window.ABRPG.clearArcadeCharge(S.sid, S.g.id)'));
  assert.ok(worldSrc.includes('mb.disabled = arcadeRestoring;'));
  assert.ok(worldSrc.includes('if (arcadeRestoring) { e.preventDefault(); e.stopPropagation();'));
});

check('R2 real exports: world/minigames/index.js exports MGM.open & required API + app.js exports hideToast', () => {
  const exportedFns = new Set([...mgIdxSrc.matchAll(/^export\s+(?:async\s+)?(?:function|const)\s+([A-Za-z0-9_$]+)/gm)].map(m => m[1]));
  for (const name of ['REG', 'LIVE', 'attach', 'active', 'needs3d', 'allGames', 'ringDefs', 'step', 'action', 'open']) {
    assert.ok(exportedFns.has(name), 'world/minigames/index.js missing export: ' + name);
  }
  // Confirm window.ABRPG exposes hideToast and world.js invokes it on restore completion (not a dangling name)
  const bridge = appSrc.slice(appSrc.indexOf('window.ABRPG = {'), appSrc.indexOf('touchSection:'));
  assert.ok(/\bhideToast\s*:\s*hideToast\b/.test(bridge), 'window.ABRPG must export hideToast');
  assert.ok(appSrc.includes('function hideToast() { clearTimeout(toastT);'), 'hideToast must clear toast timer');
  // Execute hideToast behavior directly against a mock #toast classList
  const vm = require('vm');
  const cls = new Set();
  const toastEl = { classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c) } };
  let cleared = null;
  const ctx = vm.createContext({ toastT: 99, clearTimeout: id => { cleared = id; }, document: { getElementById: id => id === 'toast' ? toastEl : null } });
  const fnSrc = appSrc.match(/function hideToast\(\) \{[^}]+\}/)[0];
  vm.runInContext(fnSrc, ctx);
  ctx.hideToast();
  assert.strictEqual(cleared, 99, 'hideToast must cancel active toast timer');
  assert.strictEqual(cls.has('hidden'), true, 'hideToast must add class hidden to #toast');
});

async function runAsyncChecks() {
  try {
    let resolveEnter;
    const enterPromise = new Promise(r => { resolveEnter = r; });
    const w = loadRealWorldArcade({
      W: { mode: 'walk', x: 10, z: 20, yaw: 0.5, zone: 'out' },
      L: { sid: 's1', phase: 'active', built: true, pos: { x: 10, y: 0, z: 20, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, yaw: 0.5, zone: 'out' },
      enterLevelImpl: (sid, eOpts, L) => enterPromise.then(() => {
        L.sid = sid; L.built = true; L.phase = 'panel';
      }),
    });
    assert.strictEqual(w.playArcadeGame('s5', 'palisade'), true);
    w.L.sid = 's5'; w.L.built = true; w.L.phase = 'active';
    const retPromise = w.backToArcade();
    // While enterLevel(prev.sid) is pending:
    assert.strictEqual(w.isRestoring(), true);
    assert.strictEqual(w.buttons['w-back'].disabled, true);
    assert.strictEqual(w.buttons['w-arcade'].disabled, true);
    assert.strictEqual(w.calls.arcade.length, 0);
    assert.strictEqual(w.calls.hideToast || 0, 0, 'hideToast must not fire before restore completes');
    // Mid-restore taps must be blocked
    assert.strictEqual(w.playArcadeGame('s1', 'atlatl'), false);
    w.resumeOrEnter();
    assert.strictEqual(w.calls.resume, 0);
    await w.backToArcade();
    assert.strictEqual(w.calls.enterLevel.filter(c => c.eOpts && c.eOpts.openArcade).length, 1);
    // Resolve enterLevel
    resolveEnter();
    await retPromise;
    assert.strictEqual(w.isRestoring(), false);
    assert.strictEqual(w.buttons['w-back'].disabled, false);
    assert.strictEqual(w.buttons['w-arcade'].disabled, false);
    assert.strictEqual(w.L.sid, 's1');
    assert.strictEqual(w.L.phase, 'panel');
    assert.strictEqual(w.calls.arcade.length, 1);
    assert.strictEqual(w.calls.arcade[0].fromWorld, true);
    assert.strictEqual(w.calls.hideToast, 1, 'hideToast must fire exactly once when restore completes');
    passed++;
  } catch (err) {
    failed++;
    console.error(`FAIL: R3 real world.js: async backToArcade() locks until enterLevel resolves\n  ${err.message}`);
  }
  console.log(`arcade-test: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

runAsyncChecks();

