#!/usr/bin/env node
/**
 * Fast Node check: overlapping walk-world prompt / trigger rings on s1–s9.
 *
 * world.js findNear() uses a 1.6 m prompt radius. makeRing() draws a disc with
 * outer radius 1.45 m. Two rings whose visual discs overlap (centers closer than
 * 2.90 m) steal each other's Use prompt. Duplicate ids or duplicate / non-finite
 * coordinates are also rejected.
 *
 * Current main's closest pair is about 3.04 m (s3 exchange / sail-hisp), so the
 * 2.90 m visual-overlap gate has zero false positives on main.
 *
 * Usage: node tests/ring-overlap-check.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const PROMPT_R = 1.6;          // world.js findNear()
const RING_OUTER = 1.45;       // makeRing RingGeometry outer radius
const VISUAL_OVERLAP = RING_OUTER * 2; // 2.90 m
const DUP_EPS = 0.05;

const LEVEL_FILE = {
  s2: '../world/nations.js',
  s3: '../world/voyage.js',
  s4: '../world/empires.js',
  s5: '../world/colonies.js',
  s6: '../world/thirteen.js',
  s7: '../world/frontier.js',
  s8: '../world/boston74.js',
  s9: '../world/independence.js',
};

function stubDom() {
  const noop = new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop),
    apply: () => noop,
    set: () => true,
  });
  if (!globalThis.document) {
    globalThis.document = {
      createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => noop }),
      createElementNS: () => ({}),
    };
  }
  if (!globalThis.window) globalThis.window = globalThis;
}

function sliceFn(src, startMarker, endMarker) {
  const i = src.indexOf(startMarker);
  assert(i >= 0, 'missing ' + startMarker);
  const j = src.indexOf(endMarker, i + startMarker.length);
  assert(j > i, 'missing end marker after ' + startMarker);
  return src.slice(i, j);
}

function keysFromRingDefs(block, sid) {
  const ret = block.indexOf('return [');
  const body = ret >= 0 ? block.slice(ret) : block;
  const keys = [];
  const add = (k) => { if (k && !keys.includes(k)) keys.push(k); };
  for (const m of body.matchAll(/\bL\d\("([^"]+)"/g)) add(m[1]);
  for (const m of body.matchAll(/\bA\d\("([^"]+)"/g)) add(m[1]);
  for (const m of body.matchAll(/\bat\("([^"]+)"/g)) add(m[1]);
  if (sid === 's8' || sid === 's9') {
    for (const m of body.matchAll(/\binfo\("[^"]+",\s*"([^"]+)"/g)) add(m[1]);
  } else {
    for (const m of body.matchAll(/\binfo\("([^"]+)"/g)) add(m[1]);
  }
  for (const m of body.matchAll(/\bsail\("([^"]+)"/g)) add('sail-' + m[1]);
  for (const m of body.matchAll(/\bcanoe\("([^"]+)"/g)) add('canoe-' + m[1]);
  for (const m of body.matchAll(/\bship\("([^"]+)"/g)) add('ship-' + m[1]);
  for (const m of body.matchAll(/\bboat\("([^"]+)"/g)) add('boat-' + m[1]);
  for (const m of body.matchAll(/\bride\("([^"]+)"/g)) add('ride-' + m[1]);
  return keys;
}

function parseS1Rings(worldSrc, B) {
  const block = sliceFn(worldSrc, 'function ringDefs(B)', 'const sec =');
  const rings = [];
  for (const m of block.matchAll(/lessonRing\("([^"]+)",\s*\d+,\s*([^,]+),\s*([^,]+)/g)) {
    rings.push({ id: m[1], x: Number(m[2]), z: Number(m[3]), zone: 'out' });
  }
  if (block.includes('s1-timeline')) {
    rings.push({ id: 's1-timeline', x: -1.6, z: B.riverZ(-5) - 6.9, zone: 'out' });
  }
  for (const m of block.matchAll(/actRing\("([^"]+)",\s*"[^"]+",\s*"[^"]+",\s*"[^"]+",\s*(-?[\d.]+),\s*(-?[\d.]+)/g)) {
    rings.push({ id: m[1], x: Number(m[2]), z: Number(m[3]), zone: 'out' });
  }
  for (const m of block.matchAll(/id: "([^"]+)"/g)) {
    if (rings.some((r) => r.id === m[1])) continue;
    const slice = block.slice(m.index, m.index + 220);
    const zone = /zone:\s*"cave"/.test(slice) ? 'cave' : 'out';
    const xm = slice.match(/x:\s*([^,]+)/);
    const zm = slice.match(/z:\s*([^,]+)/);
    if (!xm || !zm) continue;
    let x = xm[1].trim(), z = zm[1].trim();
    if (x.includes('CAVE_X')) x = B.CAVE_X;
    else x = Number(x);
    z = Number(z);
    rings.push({ id: m[1], x: Number(x), z, zone });
  }
  return rings;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

async function collectLevel(sid, worldSrc, mg) {
  const rings = [];
  if (sid === 's1') {
    const B = await import('../world/beringia.js');
    rings.push(...parseS1Rings(worldSrc, B));
  } else {
    const B = await import(LEVEL_FILE[sid]);
    assert(B.RING_AT && typeof B.RING_AT === 'object', sid + ' missing RING_AT');
    const fn = sid === 's2' ? 'function ringDefsS2' : 'function ringDefsS' + sid.slice(1);
    const next = sid === 's9' ? 'const S9_ALL' : 'const missingS' + sid.slice(1);
    const altNext = sid === 's2' ? 'const missingS2' : next;
    let block;
    try { block = sliceFn(worldSrc, fn, altNext); }
    catch (e) { block = sliceFn(worldSrc, fn, 'function helpCard'); }
    const keys = keysFromRingDefs(block, sid);
    assert(keys.length >= 8, sid + ' parsed too few RING_AT keys: ' + keys.join(','));
    for (const key of keys) {
      const at = B.RING_AT[key];
      assert(at && at.length >= 2, sid + ' RING_AT missing key "' + key + '" used by ringDefs');
      rings.push({ id: key, x: at[0], z: at[1], zone: 'out' });
    }
  }
  for (const g of mg.REG[sid] || []) {
    rings.push({ id: 'mg-' + sid + '-' + g.id, x: g.ring[0], z: g.ring[1], zone: 'out', mg: true });
  }
  return rings;
}

function checkLevel(sid, rings) {
  const problems = [];
  const ids = new Set();
  for (const r of rings) {
    if (!r.id) problems.push(sid + ': ring missing id');
    if (ids.has(r.id)) problems.push(sid + ': duplicate ring id ' + r.id);
    ids.add(r.id);
    if (!Number.isFinite(r.x) || !Number.isFinite(r.z)) {
      problems.push(sid + ': impossible coords for ' + r.id + ' (' + r.x + ', ' + r.z + ')');
    }
  }
  const zones = { out: rings.filter((r) => r.zone !== 'cave'), cave: rings.filter((r) => r.zone === 'cave') };
  let closest = { d: Infinity, a: null, b: null };
  for (const zone of Object.keys(zones)) {
    const list = zones[zone];
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (!Number.isFinite(a.x) || !Number.isFinite(b.x)) continue;
        const d = dist(a, b);
        if (d < closest.d) closest = { d, a: a.id, b: b.id };
        if (d < DUP_EPS) problems.push(sid + ' ' + zone + ': duplicate trigger coords ' + a.id + ' / ' + b.id + ' d=' + d.toFixed(3));
        else if (d < VISUAL_OVERLAP) {
          problems.push(sid + ' ' + zone + ': overlapping rings ' + a.id + ' / ' + b.id +
            ' d=' + d.toFixed(3) + ' m (visual discs ' + RING_OUTER + '+' + RING_OUTER +
            '=' + VISUAL_OVERLAP.toFixed(2) + ' m; prompt radius ' + PROMPT_R + ' m)');
        }
      }
    }
  }
  return { problems, closest, count: rings.length };
}

async function run() {
  stubDom();
  await import('./three-hook.mjs');
  const worldSrc = fs.readFileSync(path.join(ROOT, 'world.js'), 'utf8');
  assert(worldSrc.includes('bd = 1.6'), 'findNear prompt radius is no longer 1.6; update ring-overlap-check');
  const mg = await import('../world/minigames/index.js');

  console.log('=== ring / prompt radius overlap check ===');
  console.log('  prompt radius ' + PROMPT_R + ' m (findNear); visual outer ' + RING_OUTER + ' m; fail if centers < ' + VISUAL_OVERLAP.toFixed(2) + ' m');

  const allProblems = [];
  let passed = 0;
  for (const sid of ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9']) {
    const rings = await collectLevel(sid, worldSrc, mg);
    const { problems, closest, count } = checkLevel(sid, rings);
    if (problems.length) allProblems.push(...problems);
    else {
      passed++;
      console.log('  ok - ' + sid + ': ' + count + ' rings, closest ' + closest.a + ' / ' + closest.b + ' = ' + closest.d.toFixed(3) + ' m');
    }
  }

  // Fixture: two rings 2.0 m apart must fail the visual-overlap gate.
  const fixture = checkLevel('fixture', [
    { id: 'a', x: 0, z: 0, zone: 'out' },
    { id: 'b', x: 2.0, z: 0, zone: 'out' },
  ]);
  assert(fixture.problems.some((p) => /overlapping rings/.test(p)), 'fixture overlap was not caught');
  passed++;
  console.log('  ok - fixture overlapping rings 2.0 m apart are flagged');

  const dup = checkLevel('fixture-dup', [
    { id: 'a', x: 1, z: 1, zone: 'out' },
    { id: 'b', x: 1.01, z: 1.01, zone: 'out' },
  ]);
  assert(dup.problems.some((p) => /duplicate trigger coords/.test(p)), 'fixture duplicate coords were not caught');
  passed++;
  console.log('  ok - fixture duplicate trigger coords are flagged');

  if (allProblems.length) {
    for (const p of allProblems) console.error('  FAIL  ' + p);
    throw new Error(allProblems.length + ' ring overlap problem(s)');
  }
  console.log('PASSED ' + passed);
}

if (require.main === module) {
  run().then(() => process.exit(0)).catch((err) => {
    console.error('FAIL  ' + (err && err.stack || err));
    process.exit(1);
  });
}

module.exports = { run, VISUAL_OVERLAP, PROMPT_R };
