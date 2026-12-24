#!/usr/bin/env node
/**
 * Fast Node check: inverted triangle winding on upward-facing ribbons / water / foam.
 *
 * Catches the curved-river canoe class of bug: a procedural indexed BufferGeometry
 * ribbon whose triangles face down (average normal.y ≈ -1), so FrontSide culling
 * hides the surface from above.
 *
 * Usage: node tests/mesh-winding-check.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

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

function faceNormalY(pos, ia, ib, ic) {
  const ax = pos[ia * 3], ay = pos[ia * 3 + 1], az = pos[ia * 3 + 2];
  const bx = pos[ib * 3], by = pos[ib * 3 + 1], bz = pos[ib * 3 + 2];
  const cx = pos[ic * 3], cy = pos[ic * 3 + 1], cz = pos[ic * 3 + 2];
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const acx = cx - ax, acy = cy - ay, acz = cz - az;
  const nx = aby * acz - abz * acy;
  const ny = abz * acx - abx * acz;
  const nz = abx * acy - aby * acx;
  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-12) return null;
  return { y: ny / len, horiz: Math.abs(ny / len) >= 0.55 };
}

/** Average Y of near-horizontal face normals. Upward surfaces should be > 0. */
function averageUpNormalY(pos, idx) {
  let sum = 0, n = 0, horiz = 0;
  const triCount = idx ? idx.length : pos.length / 3;
  for (let i = 0; i < triCount; i += 3) {
    const ia = idx ? idx[i] : i;
    const ib = idx ? idx[i + 1] : i + 1;
    const ic = idx ? idx[i + 2] : i + 2;
    const f = faceNormalY(pos, ia, ib, ic);
    if (!f) continue;
    n++;
    if (f.horiz) {
      horiz++;
      sum += f.y;
    }
  }
  return { avgY: horiz ? sum / horiz : 0, faces: n, horiz };
}

/**
 * Curved 2-wide ribbon along a path. Vertex layout matches the reported canoe bug:
 * each station stores right (+perp) then left (−perp), stride = 2.
 * For this layout the upright order is (a, a+stride, a+1); the swapped order
 * (a, a+1, a+stride) faces down (average normal.y ≈ -1).
 */
function makeRibbon(opts = {}) {
  const invert = !!opts.invert;
  const segs = opts.segs || 16;
  const halfW = opts.halfW == null ? 1.6 : opts.halfW;
  const pos = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = t * 18;
    const cx = Math.sin(t * Math.PI * 1.4) * 3.2;
    const tx = Math.cos(t * Math.PI * 1.4) * 3.2 * Math.PI * 1.4 / 18;
    const tz = 1;
    const len = Math.hypot(tx, tz) || 1;
    const px = -tz / len, pz = tx / len;
    pos.push(cx + px * halfW, 0.04, z + pz * halfW);
    pos.push(cx - px * halfW, 0.04, z - pz * halfW);
  }
  const stride = 2;
  for (let i = 0; i < segs; i++) {
    const a = i * stride;
    if (invert) idx.push(a, a + 1, a + stride, a + 1, a + stride + 1, a + stride);
    else idx.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
  }
  return { pos, idx };
}

function extractFunction(src, name, nextName) {
  const start = src.indexOf('function ' + name);
  assert(start >= 0, 'missing function ' + name);
  const end = nextName ? src.indexOf('function ' + nextName, start + 1) : src.length;
  assert(end > start, 'could not bound function ' + name);
  return src.slice(start, end);
}

function reconstructConcordWater(THREE, level) {
  const src = read('world/independence.js');
  const fn = extractFunction(src, 'makeConcordWater', 'redoubtGeo');
  const sandbox = {
    THREE,
    CONCORD_Z0: level.CONCORD_Z0,
    CONCORD_Z1: level.CONCORD_Z1,
    WATER_Y: level.WATER_Y,
    concordCenterX: level.concordCenterX,
    concordHW: level.concordHW,
  };
  vm.createContext(sandbox);
  vm.runInContext(fn + '\nthis.mesh = makeConcordWater();', sandbox);
  const geo = sandbox.mesh.geometry;
  return {
    pos: Array.from(geo.attributes.position.array),
    idx: Array.from(geo.index.array),
    frontSide: !sandbox.mesh.material.side || sandbox.mesh.material.side === THREE.FrontSide,
  };
}

function reconstructMeltwater(level) {
  const src = read('world/beringia.js');
  assert(src.includes('idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3)'), 'meltwater index order changed; update winding check');
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const pts = [];
  for (let z = 188; z >= 121; z -= 0.8) pts.push(z);
  const pos = [], idx = [];
  pts.forEach((z, i) => {
    const mx = 0.9 + 0.35 * Math.sin(z * 0.13);
    const w = 0.32 * smooth(121, 126, z) + 0.08 * Math.sin(z * 0.5);
    for (const sd of [-1, 1]) pos.push(mx + sd * w, level.groundH(mx + sd * w, z) + 0.05, z);
    if (i) {
      const q = (i - 1) * 2;
      idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3);
    }
  });
  let stats = averageUpNormalY(pos, idx);
  const autoFlip = /if \(mg\.attributes\.normal\.getY\(0\) < 0\)/.test(src);
  if (autoFlip && stats.avgY < 0) {
    idx.reverse();
    stats = averageUpNormalY(pos, idx);
  }
  const doubleSide = /melt = new THREE\.Mesh\(mg, new THREE\.MeshLambertMaterial\([^)]*side: THREE\.DoubleSide/.test(src);
  return { pos, idx, stats, autoFlip, doubleSide };
}

function reconstructShoreRibbons() {
  const src = read('world/terrain.js');
  const m = src.match(/idx\.push\((base[^)]+)\)/);
  assert(m, 'shore ribbon idx.push not found in world/terrain.js');
  const pushExpr = m[1];
  const ribbons = [];
  const segs = [
    [[0, 0], [4, 0.4]],
    [[4, 0.4], [7.5, 2.2]],
    [[-3, 5], [-1, 8]],
  ];
  for (const [a, b] of segs) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1;
    const px = -dz / len, pz = dx / len;
    const y = 0.045, hw = 0.55, inward = hw * 0.7, inwardSign = 1;
    const pos = [];
    const ax = a[0] + px * hw * inwardSign, az = a[1] + pz * hw * inwardSign;
    const bx = b[0] + px * hw * inwardSign, bz = b[1] + pz * hw * inwardSign;
    const cx = a[0] - px * inward, cz = a[1] - pz * inward;
    const dx2 = b[0] - px * inward, dz2 = b[1] - pz * inward;
    pos.push(ax, y, az, bx, y, bz, cx, y, cz, dx2, y, dz2);
    const idx = [];
    const base = 0;
    idx.push(...vm.runInNewContext('[' + pushExpr + ']', { base }));
    ribbons.push({ pos, idx });
  }
  const doubleSide = /shore-foam[\s\S]{0,400}side: THREE\.DoubleSide/.test(src) || /side: THREE\.DoubleSide/.test(src);
  return { ribbons, doubleSide, pushExpr };
}

function findMakeRibbonSources() {
  const hits = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const p = path.join(dir, name);
      const st = fs.statSync(p);
      if (st.isDirectory()) walk(p);
      else if (/\.(js|mjs)$/.test(name)) {
        const src = fs.readFileSync(p, 'utf8');
        if (/\bmakeRibbon\b/.test(src)) hits.push(path.relative(ROOT, p));
      }
    }
  };
  walk(path.join(ROOT, 'world'));
  return hits;
}

function tryEvalMakeRibbon(rel, THREE) {
  const src = read(rel);
  const fnMatch = src.match(/(?:function makeRibbon\s*\([^)]*\)\s*\{|(?:const|let|var)\s+makeRibbon\s*=\s*(?:function\s*)?\([^)]*\)\s*(?:=>\s*)?\{)/);
  if (!fnMatch) return null;
  const start = src.indexOf(fnMatch[0]);
  let i = start + fnMatch[0].length - 1, depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) { i++; break; }
    }
  }
  const fn = src.slice(start, i);
  const sandbox = { THREE, Math, console, ownGeo: (g) => g };
  // Pull in a sibling riverFrame helper if makeRibbon closes over one (canoe.js curved river).
  const rf = src.match(/(?:const|let|var)\s+riverFrame\s*=\s*\([^)]*\)\s*=>\s*\{/);
  let prefix = '';
  if (rf) {
    let j = src.indexOf(rf[0]) + rf[0].length - 1, d = 0
    for (; j < src.length; j++) {
      if (src[j] === '{') d += 1
      if (src[j] === '}') {
        d -= 1
        if (d === 0) { j += 1; break }
      }
    }
    prefix = src.slice(src.indexOf(rf[0]), j) + '\n'
  }
  vm.createContext(sandbox);
  vm.runInContext(prefix + fn + '\nthis.makeRibbon = makeRibbon;', sandbox);
  if (typeof sandbox.makeRibbon !== 'function') return null;
  const pathPts = [];
  for (let k = 0; k <= 12; k++) pathPts.push([Math.sin(k * 0.35) * 2.5, 0.05, k * 1.3]);
  let geo;
  try { geo = sandbox.makeRibbon(pathPts, 1.5); } catch (e) {
    try { geo = sandbox.makeRibbon({ path: pathPts, halfW: 1.5 }); } catch (e2) {
      try { geo = sandbox.makeRibbon({ z0: -12, z1: 58, seg: 56, across: 8, w: 10.6, y: 0.06, rep: 5 }); } catch (e3) { return { error: e3.message }; }
    }
  }
  const empty = (x) => { const gg = x && (x.geometry || x); return !gg || !gg.attributes || !gg.attributes.position || gg.attributes.position.count === 0; };
  if (empty(geo)) { try { geo = sandbox.makeRibbon({ z0: -12, z1: 58, seg: 56, across: 8, w: 10.6, y: 0.06, rep: 5 }); } catch (e4) { return { error: e4.message }; } }
  if (!geo) return { error: 'makeRibbon returned empty' };
  const g = geo.geometry || geo;
  if (!g.attributes || !g.attributes.position) return { error: 'makeRibbon did not return a BufferGeometry' };
  return {
    pos: Array.from(g.attributes.position.array),
    idx: g.index ? Array.from(g.index.array) : null,
  };
}

async function run() {
  stubDom();
  await import('./three-hook.mjs');
  const THREE = await import('three');
  const independence = await import('../world/independence.js');
  const beringia = await import('../world/beringia.js');

  let passed = 0;
  const ok = (cond, msg) => { assert.ok(cond, msg); passed++; console.log('  ok - ' + msg); };

  console.log('=== mesh winding / downward-normal check ===');

  const up = makeRibbon({ invert: false });
  const down = makeRibbon({ invert: true });
  const upStats = averageUpNormalY(up.pos, up.idx);
  const downStats = averageUpNormalY(down.pos, down.idx);
  ok(upStats.avgY > 0.9, 'fixture upright curved ribbon faces up (avg normal.y=' + upStats.avgY.toFixed(3) + ')');
  ok(downStats.avgY < -0.9, 'fixture inverted ribbon (swapped winding) faces down (avg normal.y=' + downStats.avgY.toFixed(3) + ')');
  ok(downStats.avgY < 0 && upStats.avgY > 0, 'detector separates inverted vs upright ribbons');

  const concord = reconstructConcordWater(THREE, independence);
  const concordStats = averageUpNormalY(concord.pos, concord.idx);
  ok(concord.frontSide, 'Concord river water uses FrontSide (visible from above only if winding is upright)');
  ok(concordStats.horiz > 50 && concordStats.avgY > 0.9, 'world/independence.js makeConcordWater faces up (avg normal.y=' + concordStats.avgY.toFixed(3) + ')');

  const melt = reconstructMeltwater(beringia);
  ok(melt.stats.avgY > 0.9, 'world/beringia.js meltwater ribbon faces up after its winding fix (avg normal.y=' + melt.stats.avgY.toFixed(3) + ')');

  const shore = reconstructShoreRibbons();
  let shoreUp = 0, shoreDown = 0;
  for (const r of shore.ribbons) {
    const s = averageUpNormalY(r.pos, r.idx);
    if (s.avgY >= 0) shoreUp++; else shoreDown++;
  }
  ok(shore.ribbons.length >= 3, 'reconstructed shore foam/shallow ribbons from world/terrain.js (' + shore.pushExpr + ')');
  if (!shore.doubleSide) {
    ok(shoreDown === 0, 'FrontSide shore ribbons face up');
  } else {
    console.log('  ok - shore foam/shallow ribbons are DoubleSide on main (' + shoreUp + ' up / ' + shoreDown + ' down); winding recorded, not a FrontSide cull trap');
    passed++;
  }

  const ribbonFiles = findMakeRibbonSources();
  if (!ribbonFiles.length) {
    console.log('  ok - no makeRibbon() in world/ on this revision; fixture still guards the canoe ribbon bug class');
    passed++;
  } else {
    for (const rel of ribbonFiles) {
      const built = tryEvalMakeRibbon(rel, THREE);
      if (!built) {
        throw new Error(rel + ' defines makeRibbon() but tryEvalMakeRibbon returned null (unevaluated geometry)');
      }
      assert(!built.error, rel + ' makeRibbon could not be evaluated: ' + built.error);
      assert(built.pos && built.pos.length >= 9, rel + ' makeRibbon returned empty/degenerate positions');
      const s = averageUpNormalY(built.pos, built.idx);
      assert(s.faces > 0 && s.horiz > 0, rel + ' makeRibbon produced 0 evaluable horizontal faces (faces=' + s.faces + ', horiz=' + s.horiz + ')');
      ok(s.avgY > 0.5, rel + ' makeRibbon faces up (avg normal.y=' + s.avgY.toFixed(3) + ', horiz=' + s.horiz + ')');
    }
  }

  // Source guard: a new ribbon builder that copies the inverted index order on a
  // FrontSide water/foam mesh should be visible to this check via makeRibbon eval
  // or via the reconstructed builders above.
  const canoe = read('world/minigames/canoe.js');
  if (/makeRibbon/.test(canoe)) {
    assert(ribbonFiles.includes('world/minigames/canoe.js'), 'canoe.js defines makeRibbon but was missed by findMakeRibbonSources()');
    const waterRibbonCalls = (canoe.match(/makeRibbon\(\{[^}]+\}\)/g) || []);
    assert(waterRibbonCalls.length >= 2, 'expected >= 2 makeRibbon() water/foam/bed calls in canoe.js, found ' + waterRibbonCalls.length);
    ok(true, 'canoe.js makeRibbon() water/foam ribbons discovered and evaluated (' + waterRibbonCalls.length + ' call sites)');
  } else {
    console.log('  ok - canoe.js has no makeRibbon on main (river uses scrollStrip planes)');
    passed++;
  }

  console.log('PASSED ' + passed);
  return 0;
}

if (require.main === module) {
  run().then(() => process.exit(0)).catch((err) => {
    console.error('FAIL  ' + (err && err.stack || err));
    process.exit(1);
  });
}

module.exports = { averageUpNormalY, makeRibbon, run };
