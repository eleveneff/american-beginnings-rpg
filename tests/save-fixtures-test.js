#!/usr/bin/env node
/**
 * W2-1 A3: Save-migration safety & schema-v5 fixture test for American Beginnings RPG.
 *
 * Dual mode (plain Node + puppeteer-core, NOT Playwright):
 *   1. Plain Node (default, zero external dependencies):
 *        node tests/save-fixtures-test.js
 *      Loads the real content/*.js scripts from index.html, extracts the REAL
 *      blankSave() + migrate() from app.js and migrateW() from world.js, and
 *      verifies v1-v5 saves, missing starLog, corrupt sub-fields, string/invalid
 *      versions, idempotency, and corrupt/edge-case americanBeginningsRPG_world JSON.
 *
 *   2. Live browser (puppeteer-core, iPad landscape 1180x820 DPR 1.0):
 *        python3 tests/serve.py 8765 &
 *        NODE_PATH=<dir with puppeteer-core> BASE=http://localhost:8765/ \
 *          node tests/save-fixtures-test.js --browser
 *      Seeds each fixture into localStorage, reloads, verifies progress preserved,
 *      schema stays v5, starLog is an array, and 0 console/page/WebGL errors.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const SAVE_KEY = 'americanBeginningsRPG_v1';
const WKEY = 'americanBeginningsRPG_world';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const plain = (x) => JSON.parse(JSON.stringify(x));

function sliceBetween(src, start, end) {
  const i = src.indexOf(start);
  assert(i >= 0, 'Start marker not found: ' + start);
  const j = src.indexOf(end, i);
  assert(j > i, 'End marker not found: ' + end);
  return src.slice(i, j);
}

// ---------------------------------------------------------------------------
// Load real game content + real migrate() / migrateW() in isolated VM contexts
// ---------------------------------------------------------------------------
const indexHtml = read('index.html');
const appSrc = read('app.js');
const worldSrc = read('world.js');

function loadRealAppMigrate() {
  const contentScripts = [];
  const re = /<script\s+src="(content\/[^"]+\.js)"\s*><\/script>/g;
  let m;
  while ((m = re.exec(indexHtml)) !== null) contentScripts.push(m[1]);
  assert(contentScripts.length >= 10, 'Expected content scripts in index.html');

  const ctx = vm.createContext({
    console,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    RegExp,
    isFinite,
    isNaN,
    window: {},
    globalThis: {},
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;
  ctx.now = () => '2026-12-24T12:00:00.000Z';

  for (const rel of contentScripts) {
    vm.runInContext(read(rel), ctx, { filename: rel });
  }
  const C = ctx.GAME_CONTENT;
  assert(C && Array.isArray(C.sections) && C.sections.length >= 9, 'GAME_CONTENT.sections missing');
  ctx.C = C;

  // Real helpers & item registry from app.js
  vm.runInContext(
    sliceBetween(appSrc, '  function sectionById(id)', '  function topicTitle(s, topic)'),
    ctx,
    { filename: 'app.js#helpers' }
  );
  vm.runInContext(
    sliceBetween(appSrc, '  var SLOTS = [', '  function marketById(id)'),
    ctx,
    { filename: 'app.js#items' }
  );
  // Real blankSave() + migrate() from app.js
  vm.runInContext(
    sliceBetween(appSrc, '  function blankSave()', '  var _saveWarned = false;'),
    ctx,
    { filename: 'app.js#migrate' }
  );

  return {
    C,
    ITEMS: ctx.ITEMS,
    DYE_SECT: ctx.DYE_SECT,
    blankSave: () => plain(ctx.blankSave()),
    migrate: (d) => plain(ctx.migrate(JSON.parse(JSON.stringify(d)))),
    migrateRaw: (d) => plain(ctx.migrate(d)),
    qById: (id) => ctx.qById(id),
  };
}

function loadRealWorldMigrate() {
  const ctx = vm.createContext({
    Math,
    Number,
    Array,
    Object,
    Set,
    JSON,
    isFinite,
    wrapA: (a) => {
      let x = a;
      while (x > Math.PI) x -= 2 * Math.PI;
      while (x < -Math.PI) x += 2 * Math.PI;
      return x;
    },
  });
  const mwSrc = sliceBetween(worldSrc, 'function migrateW(w)', 'let _saveWWarned = false;');
  vm.runInContext(mwSrc, ctx, { filename: 'world.js#migrateW' });
  const loadWorldFromRaw = (raw) => {
    let w = null;
    try { w = JSON.parse(raw || 'null'); } catch (e) { w = null; }
    return ctx.migrateW(w);
  };
  return {
    migrateW: (w) => plain(ctx.migrateW(w)),
    loadWorldFromRaw: (raw) => plain(loadWorldFromRaw(raw)),
  };
}

// ---------------------------------------------------------------------------
// Fixture builders (shared between plain Node and puppeteer-core browser modes)
// ---------------------------------------------------------------------------
function buildFixtures(C, ITEMS, DYE_SECT) {
  const s1 = C.sections.find((s) => s.id === 's1');
  const s2 = C.sections.find((s) => s.id === 's2');
  assert(s1 && s2, 's1 and s2 sections required');
  const s1Gear0 = s1.gear[0];
  const s1Gear1 = s1.gear[1];
  const s1MissedQ = s1.questions[0].id;
  const s1PaidQ = s1.questions[1].id;
  const s1VidMissedQ = Object.values(C.videos || {})
    .flatMap((v) => (v && v.section === 's1' && Array.isArray(v.checkPool) ? v.checkPool : []))[0];
  const s1VidQid = s1VidMissedQ ? s1VidMissedQ.id : s1.questions[2].id;
  const s1Dye = DYE_SECT.s1;
  const s2Dye = DYE_SECT.s2;
  const validItemKey = s1Gear0.key;

  return {
    meta: { s1Gear0, s1Gear1, s1MissedQ, s1PaidQ, s1VidQid, s1Dye, s2Dye, validItemKey },
    v1: {
      version: 1,
      created: '2026-09-01T10:00:00.000Z',
      players: { s1: { gender: 'girl', name: 'Clara', at: '2026-09-01T10:00:00.000Z' } },
      sections: {
        s1: {
          attempts: 1,
          history: [{ pct: 83, at: '2026-09-02T10:00:00.000Z' }],
          bestPct: 83,
          completed: true,
          correctCount: 42,
          gearEarned: 2,
          topics: {},
          missed: { [s1MissedQ]: 2 },
        },
      },
      final: { attempts: 0, bestPct: 0, passed: false, passedAt: null, history: [] },
      gear: [
        { section: 's1', name: s1Gear0.name },
        { section: 's1', name: s1Gear1.oldNames && s1Gear1.oldNames[0] ? s1Gear1.oldNames[0] : s1Gear1.name },
      ],
      badges: [{ section: 's1', name: s1.badge.name, at: '2026-09-02T10:00:00.000Z' }],
      totalCorrect: 42,
      totalAnswered: 48,
      // Deliberately omit stars, starLog, owned, equip, srcQ, skills, reviewQ
    },
    v2: {
      version: 2,
      players: { s1: { gender: 'girl', name: 'Maya', at: '2026-10-01T10:00:00.000Z' } },
      sections: {
        s1: { attempts: 1, history: [{ pct: 96 }], bestPct: 96, completed: true, correctCount: 24, gearEarned: 4, topics: {}, missed: {} },
      },
      badges: [{ section: 's1', name: s1.badge.name }],
      stars: { balance: 85, earned: 110, spent: 25, bySource: { question: 44, badge: 30 } },
      owned: [validItemKey],
      equip: { [s1Gear0.slot]: validItemKey },
      totalCorrect: 24,
      totalAnswered: 25,
      // Deliberately omit starLog, srcQ, skills, reviewQ
    },
    v3: {
      version: 3,
      players: {
        s1: { gender: 'girl', name: 'Zoe', at: '2026-10-10T10:00:00.000Z' },
        s2: { gender: 'girl', name: 'Zoe', at: '2026-10-11T10:00:00.000Z' },
      },
      sections: {
        s1: { attempts: 1, history: [{ pct: 96 }], bestPct: 96, completed: true, passMark: 95, correctCount: 24, gearEarned: 4, topics: {}, missed: {} },
        s2: { attempts: 1, history: [{ pct: 90 }], bestPct: 90, completed: false, correctCount: 18, gearEarned: 3, topics: {}, missed: { [s1MissedQ]: 1 } },
      },
      badges: [{ section: 's1', name: s1.badge.name }],
      stars: { balance: 60, earned: 120, spent: 60, bySource: { question: 60 } },
      srcQ: { src1: { plays: 1, right: 3, total: 3 } },
      skills: { 's1-geo': { right: 5, total: 5 } },
      owned: [validItemKey, s2Dye].filter(Boolean),
      equip: s2Dye ? { dye: s2Dye } : {},
      // Deliberately omit starLog, reviewQ
    },
    v4: {
      version: 4,
      players: { s1: { gender: 'girl', name: 'Nora', at: '2026-11-01T10:00:00.000Z' } },
      sections: {
        s1: {
          attempts: 2,
          history: [{ pct: 88 }, { pct: 96 }],
          bestPct: 96,
          completed: true,
          passMark: 95,
          correctCount: 24,
          gearEarned: 4,
          topics: {},
          missed: {
            [s1MissedQ]: 2, // NOT yet answered right -> MUST seed reviewQ
            [s1PaidQ]: 1,   // in qStar -> MUST NOT seed reviewQ
            [s1VidQid]: 1,  // in vidQ -> MUST NOT seed reviewQ
          },
        },
        s2: {
          attempts: 1,
          history: [{ pct: 84 }],
          bestPct: 84,
          completed: true, // missing passMark -> legacy 80
          correctCount: 20,
          gearEarned: 3,
          topics: {},
          missed: {},
        },
      },
      badges: [{ section: 's1', name: s1.badge.name }],
      stars: { balance: 40, earned: 90, spent: 50, bySource: { arcade: -10 } },
      qStar: { [s1PaidQ]: 2 },
      vidQ: { [s1VidQid]: 5 },
      acts: {
        'mg-s1-atlatl': { won: true, best: 120, plays: 2, bestTime: 18.4, masterWon: true },
      },
      owned: [validItemKey],
      equip: { [s1Gear0.slot]: validItemKey },
      starLog: [{ at: '2026-11-01T10:00:00.000Z', n: 10, src: 'minigame', note: 'atlatl' }],
      // Deliberately omit reviewQ
    },
    v5: {
      version: 5,
      players: { s1: { gender: 'girl', name: 'Ava', at: '2026-12-01T10:00:00.000Z' } },
      sections: {
        s1: { attempts: 1, history: [{ pct: 100 }], bestPct: 100, completed: true, passMark: 95, correctCount: 24, gearEarned: 4, topics: {}, missed: { [s1MissedQ]: 1 } },
      },
      badges: [{ section: 's1', name: s1.badge.name }],
      stars: { balance: 120, earned: 150, spent: 30, bySource: { question: 48 } },
      starLog: [{ at: '2026-12-01T10:00:00.000Z', n: 5, src: 'videoCheck', note: 's1' }],
      acts: {
        'mg-s1-atlatl': { won: true, best: 150, plays: 3, bestTime: 15.2, masterWon: true },
      },
      reviewQ: {}, // Already cleared in v5 -> must NOT re-seed from missed
      owned: [validItemKey],
      equip: { [s1Gear0.slot]: validItemKey },
    },
    missingStarLog: {
      version: 5,
      players: { s1: { gender: 'girl', name: 'Lia', at: '2026-12-10T10:00:00.000Z' } },
      sections: {
        s1: { attempts: 1, history: [{ pct: 96 }], bestPct: 96, completed: true, passMark: 95, correctCount: 24, gearEarned: 4, topics: {}, missed: {} },
      },
      stars: { balance: NaN, earned: 50, spent: -3, bySource: null },
      final: 'corrupt',
      owned: [validItemKey, '__nonexistent_item__'],
      equip: { [s1Gear0.slot]: validItemKey, head: '__unowned_item__' },
      // starLog intentionally omitted
    },
    corruptWorldRaw: '{"ver": 1, "mode": "walk", BROKEN_JSON',
    worldEdge: {
      ver: '1.0',
      mode: 'walk',
      zone: 'out',
      x: 99999,       // out of bounds -> null
      z: -12,
      yaw: 7.5,       // wrapped into [-PI, PI]
      seenIntro: true,
      season: { tracks: ['t1', 't1', 'bad', 't3'] },
      read: {
        s1: [7, 0, 0, -1, 99, 2.5, 3],
        s2: [6, 1, 7],
        s5: [9, 0, 10],
        s9: [8, 0, 9],
      },
      seen: { sign: true, cave: true, __proto__: true, bogusKey: true },
      at: {
        s2: { x: 10, z: -5, yaw: 1.0 },
        s3: { x: 500, z: 0, yaw: 0 }, // out of bounds -> dropped
        s9: { x: 12, z: 100, yaw: 0.5 },
      },
      // W2-6 R9 collectibles must survive migrate + reload round-trip
      collectibles: { s1: ['c2', 'c1', 'c1', '', 42], s4: ['c4-canoe', 'c4-portage'], badSec: ['x'] },
    },
  };
}

// ---------------------------------------------------------------------------
// Mode 1: Plain Node unit tests
// ---------------------------------------------------------------------------
function runNodeSuite() {
  console.log('=== American Beginnings RPG · W2-1 A3 Save Fixtures (Plain Node) ===');
  const app = loadRealAppMigrate();
  const world = loadRealWorldMigrate();
  const F = buildFixtures(app.C, app.ITEMS, app.DYE_SECT);
  const { s1Gear0, s1Gear1, s1MissedQ, s1PaidQ, s1VidQid, s1Dye, s2Dye, validItemKey } = F.meta;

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

  check('Schema contract: SAVE_KEY, WKEY, and blankSave().version === 5', () => {
    assert(appSrc.includes('var SAVE_KEY = "' + SAVE_KEY + '"'), 'SAVE_KEY changed');
    assert(worldSrc.includes('const WKEY = "' + WKEY + '"'), 'WKEY changed');
    const b = app.blankSave();
    assert.strictEqual(b.version, 5, 'blankSave().version must stay 5');
    assert(Array.isArray(b.starLog), 'blankSave().starLog must be array');
    assert(b.reviewQ && typeof b.reviewQ === 'object' && !Array.isArray(b.reviewQ), 'reviewQ must be object');
  });

  check('v1 save: upgrades to v5, converts gear names, credits retro stars once, sets legacy 80% passMark & badge dye', () => {
    const out = app.migrate(F.v1);
    assert.strictEqual(out.version, 5);
    assert.strictEqual(out.migratedFrom, 1);
    assert.strictEqual(out.players.s1.name, 'Clara');
    assert.strictEqual(out.sections.s1.completed, true);
    assert.strictEqual(out.sections.s1.passMark, 80, 'completed v1 section missing passMark gets legacy 80');
    assert(out.owned.includes(s1Gear0.key), 'legacy gear name converted to key');
    assert(out.owned.includes(s1Gear1.key), 'legacy gear oldName/name converted to key');
    if (s1Gear0.slot !== 'pack') assert.strictEqual(out.equip[s1Gear0.slot], s1Gear0.key);
    assert.strictEqual(out.stars.balance, 72, '42 correct + 30 badge = 72 retro stars');
    assert.strictEqual(out.stars.earned, 72);
    assert.strictEqual(out.stars.bySource.carried, 72);
    assert(Array.isArray(out.starLog) && out.starLog.length === 1 && out.starLog[0].src === 'carried');
    if (s1Dye) {
      assert(out.owned.includes(s1Dye), 'v1 badge dye granted');
      assert.strictEqual(out.equip.dye, s1Dye, 'v1 badge dye worn');
    }
    assert(out.reviewQ[s1MissedQ] && out.reviewQ[s1MissedQ].n === 2, 'unresolved v1 miss seeded into reviewQ');
    // Idempotency: migrating a second time MUST NOT double-credit retro stars
    const out2 = app.migrate(out);
    assert.strictEqual(out2.version, 5);
    assert.strictEqual(out2.stars.balance, 72, 'second migrate() must not double-credit');
    assert.strictEqual(out2.starLog.length, 1, 'second migrate() must not duplicate carried starLog entry');
  });

  check('v2 save: upgrades to v5, preserves progress/stars, initializes missing fields, grants badge dye, no retro credit', () => {
    const out = app.migrate(F.v2);
    assert.strictEqual(out.version, 5);
    assert.strictEqual(out.migratedFrom, undefined, 'v2 must not trigger v1 retro credit');
    assert.strictEqual(out.players.s1.name, 'Maya');
    assert.strictEqual(out.stars.balance, 85);
    assert.strictEqual(out.stars.earned, 110);
    assert.strictEqual(out.stars.spent, 25);
    assert(Array.isArray(out.starLog) && out.starLog.length === 0, 'missing starLog initialized to []');
    assert.deepStrictEqual(out.srcQ, {});
    assert.deepStrictEqual(out.skills, {});
    assert.deepStrictEqual(out.reviewQ, {});
    assert.strictEqual(out.sections.s1.passMark, 80);
    if (s1Dye) assert(out.owned.includes(s1Dye), 'v2 badge dye granted');
  });

  check('v3 save: upgrades to v5, keeps srcQ/skills/equip.dye, initializes starLog, seeds reviewQ', () => {
    const out = app.migrate(F.v3);
    assert.strictEqual(out.version, 5);
    assert.deepStrictEqual(out.srcQ, { src1: { plays: 1, right: 3, total: 3 } });
    assert.deepStrictEqual(out.skills, { 's1-geo': { right: 5, total: 5 } });
    assert.strictEqual(out.sections.s1.passMark, 95, 'existing passMark preserved');
    assert(Array.isArray(out.starLog) && out.starLog.length === 0);
    if (s1Dye && s2Dye) {
      assert(out.owned.includes(s1Dye), 'v3 badge dye added');
      assert.strictEqual(out.equip.dye, s2Dye, 'existing equip.dye must not be overwritten');
    }
    assert(out.reviewQ[s1MissedQ] && out.reviewQ[s1MissedQ].n === 1);
  });

  check('v4 save: upgrades to v5, seeds ONLY unresolved misses into reviewQ, preserves acts/mg metadata & no retroactive dye', () => {
    const out = app.migrate(F.v4);
    assert.strictEqual(out.version, 5);
    assert(out.reviewQ[s1MissedQ], 'unanswered miss must seed reviewQ');
    assert(!out.reviewQ[s1PaidQ], 'qStar-paid miss must NOT seed reviewQ');
    assert(!out.reviewQ[s1VidQid], 'vidQ-paid miss must NOT seed reviewQ');
    if (s1Dye) assert(!out.owned.includes(s1Dye), 'v4 must NOT retroactively grant badge dyes');
    assert.strictEqual(out.sections.s1.passMark, 95);
    assert.strictEqual(out.sections.s2.passMark, 80);
    assert.deepStrictEqual(out.acts['mg-s1-atlatl'], F.v4.acts['mg-s1-atlatl'], 'W2-5 R15-style optional act fields preserved');
    assert.strictEqual(out.starLog.length, 1);
  });

  check('v5 save: preserves all progress, keeps reviewQ unseeded, keeps optional W2-5 act fields', () => {
    const out = app.migrate(F.v5);
    assert.strictEqual(out.version, 5);
    assert.strictEqual(out.players.s1.name, 'Ava');
    assert.strictEqual(out.stars.balance, 120);
    assert.deepStrictEqual(out.reviewQ, {}, 'v5 must NOT re-seed reviewQ from missed');
    assert.deepStrictEqual(out.acts['mg-s1-atlatl'], F.v5.acts['mg-s1-atlatl']);
    assert.strictEqual(out.starLog.length, 1);
  });

  check('v5 string versions: "5", " 5 ", "5.0", " 5.0 ", "5.5", "5." keep progress; invalid strings reset cleanly', () => {
    for (const v of ['5', ' 5 ', '5.0', ' 5.0 ', '5.5', '5.']) {
      const sample = Object.assign({}, JSON.parse(JSON.stringify(F.v5)), { version: v });
      const out = app.migrate(sample);
      assert.strictEqual(out.players.s1.name, 'Ava', `version ${JSON.stringify(v)} must keep progress`);
      assert(out.version >= 5, `version ${JSON.stringify(v)} must normalize >= 5`);
    }
    for (const bad of ['0x5', '1e1', '+5', '-5', '0b101', '0o5', '.5', '5abc', '', '   ', 'abc', '5 0', 0, -1, NaN, Infinity, null, undefined]) {
      const sample = Object.assign({}, JSON.parse(JSON.stringify(F.v5)), { version: bad });
      const out = app.migrateRaw(sample);
      assert.strictEqual(out.version, 5);
      assert.deepStrictEqual(out.players, {}, `invalid version ${JSON.stringify(bad)} must reset to blankSave`);
    }
  });

  check('Missing starLog & corrupt sub-fields recover safely without wiping valid progress', () => {
    const out = app.migrateRaw(JSON.parse(JSON.stringify(F.missingStarLog)));
    assert.strictEqual(out.version, 5);
    assert.strictEqual(out.players.s1.name, 'Lia');
    assert.strictEqual(out.sections.s1.completed, true);
    assert(Array.isArray(out.starLog) && out.starLog.length === 0, 'missing starLog repaired to []');
    assert.strictEqual(out.stars.balance, 0, 'NaN balance repaired to 0');
    assert.strictEqual(out.stars.earned, 50, 'valid stars.earned preserved');
    assert(out.stars.bySource && typeof out.stars.bySource === 'object');
    assert(out.final && typeof out.final === 'object' && Array.isArray(out.final.history));
    assert(out.owned.includes(validItemKey), 'valid owned item kept');
    assert(!out.owned.includes('__nonexistent_item__'), 'bogus owned item pruned');
    assert.strictEqual(out.equip[s1Gear0.slot], validItemKey, 'valid equip kept');
    assert.strictEqual(out.equip.head, undefined, 'unowned equip pruned');
  });

  check('Corrupt progress root values (null, [], string, number) return blank v5 save', () => {
    for (const bad of [null, undefined, [], 'not-json', 42, false]) {
      const out = app.migrateRaw(bad);
      assert.strictEqual(out.version, 5);
      assert(Array.isArray(out.starLog));
      assert.deepStrictEqual(out.sections, {});
    }
  });

  check('Corrupt world JSON strings fall back cleanly to valid ver:1 world state', () => {
    for (const raw of [F.corruptWorldRaw, '', 'null', '[]', '123', '"str"']) {
      const w = world.loadWorldFromRaw(raw);
      assert.strictEqual(w.ver, 1);
      assert.strictEqual(w.mode, null);
      assert.strictEqual(w.zone, 'out');
      for (const sid of ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9']) {
        assert(Array.isArray(w.read[sid]) && w.read[sid].length === 0, `read.${sid} must be empty array`);
      }
      assert.deepStrictEqual(w.seen, {});
      assert.deepStrictEqual(w.at, {});
    }
  });

  check('World migrateW() sanitizes bounds, read arrays, seen whitelist, decimal/invalid ver, and tolerates future keys', () => {
    const w = world.migrateW(F.worldEdge);
    assert.strictEqual(w.ver, 1);
    assert.strictEqual(w.mode, 'walk');
    assert.strictEqual(w.x, null, 'out-of-bounds x dropped');
    assert.strictEqual(w.z, null, 'x out-of-bounds clears paired z');
    assert(Math.abs(w.yaw) <= Math.PI, 'yaw wrapped into [-PI, PI]');
    assert.deepStrictEqual(w.season.tracks, ['t1', 't3']);
    assert.deepStrictEqual(w.read.s1, [0, 3, 7]);
    assert.deepStrictEqual(w.read.s2, [1, 6]);
    assert.deepStrictEqual(w.read.s5, [0, 9]);
    assert.deepStrictEqual(w.read.s9, [0, 8]);
    assert.strictEqual(w.seen.sign, true);
    assert.strictEqual(w.seen.bogusKey, undefined, 'unknown seen key dropped');
    assert.deepStrictEqual(w.at.s2, { x: 10, z: -5, yaw: 1.0 });
    assert.strictEqual(w.at.s3, undefined, 'out-of-bounds at.s3 dropped');
    assert.deepStrictEqual(w.at.s9, { x: 12, z: 100, yaw: 0.5 });
    assert.deepStrictEqual(w.collectibles, { s1: ['c1', 'c2'], s4: ['c4-canoe', 'c4-portage'] }, 'collectibles s1/s4 sanitized & preserved');
    const reloadedW = world.migrateW(JSON.parse(JSON.stringify(w)));
    assert.deepStrictEqual(reloadedW.collectibles, { s1: ['c1', 'c2'], s4: ['c4-canoe', 'c4-portage'] }, 'collectibles survive JSON reload + re-migrate');

    for (const badVer of ['0x1', '1e1', '+1', 'abc', 0, -2, 1.5]) {
      const w2 = world.migrateW({ ver: badVer, read: { s1: [2] } });
      assert.strictEqual(w2.ver, 1, `bad world ver ${JSON.stringify(badVer)} resets to 1`);
      assert.deepStrictEqual(w2.read.s1, [2], 'valid read progress preserved even with bad ver');
    }
  });

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  return failed;
}

// ---------------------------------------------------------------------------
// Mode 2: Live browser verification via puppeteer-core (NOT Playwright)
// ---------------------------------------------------------------------------
async function runBrowserSuite() {
  const puppeteer = require('puppeteer-core');
  const BASE = process.env.BASE || 'http://localhost:8765/';
  const app = loadRealAppMigrate();
  const F = buildFixtures(app.C, app.ITEMS, app.DYE_SECT);

  console.log('=== American Beginnings RPG · W2-1 A3 Save Fixtures (puppeteer-core) ===');
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });

  let passed = 0;
  let failed = 0;
  const page = await browser.newPage();
  await page.setViewport({ width: 1180, height: 820, deviceScaleFactor: 1.0 });
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/favicon|assets\/video\//.test(m.text() + ((m.location() || {}).url || ''))) {
      errs.push('console.error: ' + m.text());
    }
  });

  const cases = [
    { name: 'v1', save: F.v1, world: null, expectName: 'Clara', expectBal: 72 },
    { name: 'v2', save: F.v2, world: null, expectName: 'Maya', expectBal: 85 },
    { name: 'v3', save: F.v3, world: null, expectName: 'Zoe', expectBal: 60 },
    { name: 'v4', save: F.v4, world: null, expectName: 'Nora', expectBal: 40 },
    { name: 'v5', save: F.v5, world: null, expectName: 'Ava', expectBal: 120 },
    { name: 'missing-starLog', save: F.missingStarLog, world: null, expectName: 'Lia', expectBal: 0 },
    { name: 'corrupt-world-json', save: F.v5, world: F.corruptWorldRaw, expectName: 'Ava', expectBal: 120 },
  ];

  try {
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    for (const tc of cases) {
      try {
        await page.evaluate((sk, wk, s, w) => {
          localStorage.clear();
          localStorage.setItem(sk, JSON.stringify(s));
          if (w !== null) localStorage.setItem(wk, w);
          localStorage.setItem('americanBeginningsRPG_sound', JSON.stringify({ asked: true, on: false, vol: 0.8 }));
        }, SAVE_KEY, WKEY, tc.save, tc.world);
        await page.goto(BASE + (BASE.includes('?') ? '&' : '?') + 'cb=' + Date.now(), { waitUntil: 'domcontentloaded' });
        await new Promise((r) => setTimeout(r, 800));
        const res = await page.evaluate((sk, wk) => {
          const st = window.ABRPG && window.ABRPG.state ? window.ABRPG.state() : null;
          let ws = null;
          try { ws = JSON.parse(localStorage.getItem(wk) || 'null'); } catch (e) { ws = { __parseErr: true }; }
          return { st, ws, hasWorld: !!window.__world };
        }, SAVE_KEY, WKEY);
        assert(res.st, 'ABRPG.state() missing');
        assert.strictEqual(res.st.version, 5, 'schema must stay v5');
        assert.strictEqual(res.st.players.s1.name, tc.expectName, 'player name preserved');
        assert.strictEqual(res.st.stars.balance, tc.expectBal, 'star balance preserved/migrated');
        assert(Array.isArray(res.st.starLog), 'starLog must be array');
        if (tc.name === 'corrupt-world-json') {
          assert(res.hasWorld, 'world module still booted after corrupt world JSON');
        }
        passed++;
        console.log('  PASS  browser fixture: ' + tc.name);
      } catch (err) {
        failed++;
        console.error('  FAIL  browser fixture: ' + tc.name + ' -> ' + err.message);
      }
    }
    if (errs.length) {
      failed++;
      console.error('  FAIL  console/page errors: ' + errs.join(' | '));
    } else {
      passed++;
      console.log('  PASS  0 console/page errors');
    }
  } finally {
    await browser.close();
  }
  console.log(`\nBrowser Result: ${passed} passed, ${failed} failed`);
  return failed;
}

(async () => {
  const wantBrowser = process.argv.includes('--browser');
  let failures = runNodeSuite();
  if (wantBrowser) {
    console.log('');
    failures += await runBrowserSuite();
  }
  process.exit(failures ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
