#!/usr/bin/env node
/**
 * Unit tests for JOH-94 R2 follow-ups (Part A) and disjoint Wave 2 slice (Part B):
 *  - Part A #1: tests/mesh-winding-check.js fails loudly on unevaluated/empty makeRibbon()
 *  - Part A #2: <kbd> tags on in-play canoe prompt
 *  - Part A #3: window.__videoPause freezes update() state cleanly
 *  - Part A #4: peek() exposes uRiverScroll synced 1:1 with rScroll
 *  - Part A #5: deterministic eddy combo (eddyCombo: 1 -> 2 within <95m -> reset at >=95m)
 *  - Part A #6: barkHull() inner-rib contrast ratio stronger than baseline (0.50 vs 0.68)
 *  - Part B W2-3 R4: nextReview() Key Facts recap + animated interactive route map + scroll expander
 *  - Part B W2-4 R14: #w-dots progress dots rendered inside #w-obj
 *  - Part B W2-6 R9: migrateW() explicitly preserves valid collectibles across reloads/migrations
 *
 * Usage: node tests/canoe-followups-test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let passed = 0;
function ok(cond, msg) {
  assert.ok(cond, msg);
  passed++;
  console.log('  ok - ' + msg);
}

// ---------- Part A #1: mesh-winding-check strict failure guards ----------
{
  const mwc = read('tests/mesh-winding-check.js');
  ok(mwc.includes('tryEvalMakeRibbon returned null (unevaluated geometry)'), 'mesh-winding-check fails loudly when tryEvalMakeRibbon returns null');
  ok(mwc.includes('s.faces > 0 && s.horiz > 0'), 'mesh-winding-check fails if 0 horizontal faces evaluated');
  ok(mwc.includes("ribbonFiles.includes('world/minigames/canoe.js')"), 'mesh-winding-check verifies canoe.js is discovered and evaluated');
}

// ---------- Part A #2: <kbd> tags on canoe in-play prompt ----------
{
  const canoe = read('world/minigames/canoe.js');
  const m = canoe.match(/start\(\)\s*\{[\s\S]{0,120}ctx\.prompt\('([^']+)'/);
  assert(m, 'canoe.js start() calls ctx.prompt(...)');
  const promptText = m[1];
  ok(promptText.includes('<kbd>A</kbd>') && promptText.includes('<kbd>S</kbd>') && promptText.includes('<kbd>E</kbd>'),
    'canoe in-play prompt wraps A, S, and E in <kbd> tags');
}

// ---------- Part A #3: window.__videoPause freeze behavior ----------
{
  const canoe = read('world/minigames/canoe.js');
  const guardMatch = canoe.match(/update\(dt,\s*inp\)\s*\{[\s\S]{0,260}if\s*\((.+)\)\s*return;/);
  assert(guardMatch, 'canoe.js update() has pause guard');
  const cond = guardMatch[1];
  const fn = vm.runInNewContext('(ended, window) => (' + cond + ')');
  ok(fn(false, { __videoPause: true }) === true, 'window.__videoPause=true freezes canoe update()');
  ok(fn(false, { __videoPause: false }) === false, 'window.__videoPause=false resumes canoe update()');
  ok(fn(true, { __videoPause: false }) === true, 'ended=true freezes canoe update()');
}

// ---------- Part A #4: peek().uRiverScroll matches rScroll ----------
{
  const canoe = read('world/minigames/canoe.js');
  ok(/peek\(\)\s*\{\s*return\s*\{[^}]*uRiverScroll:\s*uRiverScroll\.value/.test(canoe),
    'canoe.js peek() exposes uRiverScroll uniform value');
  ok(/const rScroll = \(R\.dist \/ RIVER_PER\) % 1;\s*riverTex\.offset\.y = -rScroll;\s*foamTex\.offset\.y = [^;]+;\s*uRiverScroll\.value = rScroll;/.test(canoe),
    'uRiverScroll.value stays synced 1:1 with riverTex.offset.y');
}

// ---------- Part A #5: deterministic eddy combo unit test ----------
{
  const canoe = read('world/minigames/canoe.js');
  const m = canoe.match(/eddyCombo = (\(R\.dist[^;]+);/);
  assert(m, 'canoe.js defines eddyCombo update expression');
  const expr = m[1];
  const stepEddy = vm.runInNewContext(
    '(R, lastEddyDist, eddyCombo) => (' + expr + ')'
  );
  let eddyCombo = 0, lastEddyDist = -999;
  eddyCombo = stepEddy({ dist: 10 }, lastEddyDist, eddyCombo); lastEddyDist = 10;
  ok(eddyCombo === 1, 'first eddy sets eddyCombo = 1');
  eddyCombo = stepEddy({ dist: 90 }, lastEddyDist, eddyCombo); lastEddyDist = 90;
  ok(eddyCombo === 2, 'second eddy within <95m increments eddyCombo to 2');
  eddyCombo = stepEddy({ dist: 185 }, lastEddyDist, eddyCombo); lastEddyDist = 185;
  ok(eddyCombo === 1, 'eddy at exactly 95m gap resets eddyCombo to 1');
  eddyCombo = stepEddy({ dist: 210 }, lastEddyDist, eddyCombo); lastEddyDist = 210;
  ok(eddyCombo === 2, 'follow-up eddy at +25m increments eddyCombo to 2 again');
}

// ---------- Part A #6: barkHull() inner-rib contrast ----------
{
  const canoe = read('world/minigames/canoe.js');
  const innerStart = canoe.indexOf('const innerBase = pos.length / 3;');
  assert(innerStart > 0, 'barkHull() has inner lining block');
  const innerBlock = canoe.slice(innerStart, innerStart + 800);
  const ribM = innerBlock.match(/const rib = i % 4 === 0 \? ([0-9.]+) : 1;/);
  assert(ribM, 'inner lining defines rib darkening factor');
  const ribFactor = Number(ribM[1]);
  ok(ribFactor <= 0.55, 'inner-rib darkening factor (' + ribFactor + ') is stronger than 0.68 baseline');
  ok(innerBlock.includes('0.48 * rib, 0.34 * rib, 0.19 * rib'), 'inner plank color boosted for stronger chase-camera rib contrast');
}

// ---------- Part B W2-3 R4: nextReview() Key Facts + animated geo mini-map + scroll expander ----------
{
  const app = read('app.js');
  ok(app.includes('function reviewMiniMapHTML(s, topic)'), 'app.js defines reviewMiniMapHTML()');
  ok(app.includes('function reviewKeyFactsBlock(s, l, q)'), 'app.js defines reviewKeyFactsBlock()');
  ok(app.includes('class="review-scroll-expander"><summary>📜 Read the whole scroll</summary><div class="review-scroll-text">'), 'nextReview() wraps scroll text (not duplicate video/quiz) inside Read the whole scroll expander');
  ok(app.includes('reviewKeyFactsBlock(s, l, q)'), 'nextReview() renders Key Facts recap + mini-map');
  ok(!app.includes('paginateParagraphs'), 'app.js leaves W2-2 lesson() paging untouched');

  // Execute real reviewMiniMapHTML() in VM with a sample geomap section
  const geoStart = app.indexOf('function geoXY(');
  const geoEnd = app.indexOf('function shortLabel(');
  const fnStart = app.indexOf('function reviewRoutePath(');
  const fnEnd = app.indexOf('function nextReview(');
  const mapFn = app.slice(geoStart, geoEnd) + '\n' + app.slice(fnStart, fnEnd);
  const contentBox = { console };
  contentBox.window = contentBox;
  vm.createContext(contentBox);
  const indexHtml = read('index.html');
  const contentScripts = [...indexHtml.matchAll(/<script src="(content\/[^"]+)"><\/script>/g)].map((m) => m[1]);
  for (const rel of contentScripts) vm.runInContext(read(rel), contentBox, { filename: rel });
  const C = contentBox.GAME_CONTENT;

  const sandbox = {
    C,
    esc: (x) => String(x || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    md: (x) => String(x || ''),
    scrollBody: (l) => '<div class="SHOULD-NOT-BE-IN-EXPANDER">' + (l.videoKey || '') + '</div>',
    isFinite, Math, String, Number, Array, URL,
  };
  const sbStart = app.indexOf('function sourceBlock(l)');
  const sbEnd = app.indexOf('function goDeeperList(');
  assert(sbStart >= 0 && sbEnd > sbStart, 'could not extract sourceBlock()');
  const sbFn = app.slice(sbStart, sbEnd);
  vm.createContext(sandbox);
  vm.runInContext(sbFn + '\n' + mapFn + '\nthis.sourceBlock = sourceBlock;\nthis.reviewRoutePath = reviewRoutePath;\nthis.reviewMiniMapHTML = reviewMiniMapHTML;\nthis.reviewKeyFactsBlock = reviewKeyFactsBlock;', sandbox);

  // 1) All 19 non-video lessons produce non-empty Quick Recap from l.text (including src9a & voices3)
  let nonVideoCount = 0;
  let sawSrc9a = false, sawVoices3 = false;
  for (const s of C.sections) {
    for (const l of (s.lessons || [])) {
      const v = l.videoKey && C.videos && C.videos[l.videoKey];
      const hasFacts = v && Array.isArray(v.facts) && v.facts.length > 0;
      if (!hasFacts) {
        nonVideoCount++;
        const block = sandbox.reviewKeyFactsBlock(s, l, { topic: l.topic });
        ok(block.includes('🔑 Quick Recap:') && block.includes('<p>'), 'non-video lesson has Quick Recap: ' + s.id + '/' + l.topic);
        ok(!block.includes('SHOULD-NOT-BE-IN-EXPANDER'), 'expander excludes duplicate video/quiz scrollBody: ' + s.id + '/' + l.topic);
        if (l.source) ok(block.includes('class="src-scroll'), 'source scroll includes sourceBlock inside expander: ' + s.id + '/' + l.topic);
        if (l.topic === 'src9a') { sawSrc9a = true; ok(block.includes('src-quote') || block.includes('General Thomas Gage'), 'src9a expander includes primary-source excerpt'); }
        if (l.topic === 'voices3') sawVoices3 = true;
      }
    }
  }
  ok(nonVideoCount === 19 && sawSrc9a && sawVoices3, 'verified all 19 non-video lessons (incl. src9a and voices3) render Quick Recap from l.text');

  // 2) Every geomap activity renders real C.mapGeo[a.geo] coastlines into SVG
  let geoCount = 0;
  for (const s of C.sections) {
    const gm = (s.activities || []).find((a) => a.type === 'geomap' && a.targets && a.targets.length);
    if (!gm) continue;
    geoCount++;
    const html = sandbox.reviewMiniMapHTML(s, gm.targets[0].q ? (s.questions.find((q) => q.id === gm.targets[0].q) || {}).topic : '');
    ok(html.includes('rm-land') && html.includes('clipPath'), s.id + ' mini-map renders C.mapGeo[' + gm.geo + '] coastline path & clipPath');
    ok(html.includes('class="rm-pin-lbl"') && html.includes('class="rm-compass"'), s.id + ' mini-map includes active pin label and compass rose');
    const pillMatches = html.match(/class="rm-pill(?:\s|")/g) || [];
    ok(pillMatches.length === gm.targets.length, s.id + ' mini-map renders all ' + gm.targets.length + ' pills (got ' + pillMatches.length + ')');
  }
  ok(geoCount === 9, 'verified coastlines & full pills across all 9 sections');

  // 3) s3 Magellan-Elcano preserves all 21 route points across antimeridian + splits raw >180 jumps
  const s3 = C.sections.find((s) => s.id === 's3');
  const s3gm = s3.activities.find((a) => a.type === 'geomap');
  const s3Html = sandbox.reviewMiniMapHTML(s3, '');
  ok(s3Html.includes('data-rm-pts="21"'), 's3 Magellan-Elcano route preserves all 21 points with ±360 offsets');
  const magellan = s3gm.routes.find((r) => /Magellan/.test(r.name));
  assert.strictEqual(magellan.pts.length, 21);
  const s3Geo = C.mapGeo[s3gm.geo];
  const off0 = sandbox.reviewRoutePath(s3Geo, magellan.pts, 0, (v) => Math.round(v * 10) / 10);
  const off360 = sandbox.reviewRoutePath(s3Geo, magellan.pts, 360, (v) => Math.round(v * 10) / 10);
  const cmds0 = (off0.match(/[ML]/g) || []).length;
  const cmds360 = (off360.match(/[ML]/g) || []).length;
  ok(cmds0 === 21 && cmds360 === 21, 'both 0 and +360 Magellan-Elcano paths emit all 21 coordinates');
  // Raw >180 jump test: -170 to +170 (delta 340°) MUST split into 2 'M' subpaths
  const splitPath = sandbox.reviewRoutePath(s3Geo, [[5, -170], [5, 170]], 0, (v) => Math.round(v * 10) / 10);
  const mCount = (splitPath.match(/M/g) || []).length;
  ok(mCount === 2 && !splitPath.includes('L'), 'raw >180° longitude jump splits cleanly into 2 M subpaths (no slash across map)');

  // 4) s6 renders all 13 target pills (no slice(0,6) truncation)
  const s6 = C.sections.find((s) => s.id === 's6');
  const s6Html = sandbox.reviewMiniMapHTML(s6, '');
  ok((s6Html.match(/class="rm-pill(?:\s|")/g) || []).length === 13, 's6 mini-map renders all 13 target pills');

  // 5) CSS animations, reduced-motion, 44px touch pills, and focus-visible rings
  const css = read('style.css');
  ok(css.includes('@keyframes abRouteFlow') && css.includes('@keyframes abPinPulse'), 'style.css defines route flow and pin pulse animations');
  ok(css.includes('prefers-reduced-motion:reduce') && css.includes('animation:none'), 'style.css honors prefers-reduced-motion');
  const pm = css.match(/\.rm-pill\{[^}]*min-height:(\d+)px/);
  ok(pm && Number(pm[1]) >= 46 && Number(pm[1]) * 0.97 >= 44, 'style.css gives .rm-pill >= 46px (>= 44px after 0.97 scale)');
  ok(css.includes('.rm-pin.active .rm-pin-lbl{opacity:1}') && css.includes('.rm-compass{pointer-events:none}'), 'style.css styles active pin label and compass rose');
  ok(css.includes('.rm-comp-s') && !css.includes('.rm-scale-ln'), 'style.css defines south compass needle and drops unlabeled scale bar');
  const wcss = read('world/world.css');
  ok(/#w-prompt\{[^}]*bottom:max\(3\.2rem,/.test(wcss), 'world/world.css lifts #w-prompt above #w-keys on non-touch viewports');
  ok(/#w-banner\{[^}]*bottom:max\(7\.2rem,/.test(wcss), 'world/world.css keeps #w-banner clear above lifted #w-prompt');

  // 6) Tight label-collision & bounds assertions for EVERY pin on EVERY geomap + N/S compass
  const hitCircle = (b, px, py, r) => {
    const nx = Math.max(b.x0, Math.min(px, b.x1));
    const ny = Math.max(b.y0, Math.min(py, b.y1));
    const dx = px - nx, dy = py - ny;
    return (dx * dx + dy * dy) <= r * r;
  };
  const hitRect = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  let checkedPins = 0;
  for (const s of C.sections) {
    const gm = (s.activities || []).find((a) => a.type === 'geomap' && a.targets && a.targets.length);
    if (!gm) continue;
    const g = C.mapGeo[gm.geo];
    const html = sandbox.reviewMiniMapHTML(s, '');
    ok(html.includes('rm-comp-n') && html.includes('rm-comp-s') && !html.includes('rm-scale-ln'),
      s.id + ' compass rose has N & S needles and no unlabeled scale bar');
    const compM = html.match(/<circle class="rm-comp-bg" cx="([0-9.-]+)" cy="([0-9.-]+)" r="([0-9.-]+)"/);
    assert(compM, s.id + ' compass circle found');
    const cX = Number(compM[1]), cY = Number(compM[2]), cR = Number(compM[3]);
    const compBox = { x0: cX - cR, y0: cY - cR, x1: cX + cR, y1: cY + cR };
    const dotRe = /<circle class="rm-dot" cx="([0-9.-]+)" cy="([0-9.-]+)" r="([0-9.-]+)"/g;
    const lblRe = /<text class="rm-pin-lbl" x="([0-9.-]+)" y="([0-9.-]+)" text-anchor="(start|end|middle)" font-size="([0-9.-]+)"[^>]*>([^<]*)<\/text>/g;
    const dots = [...html.matchAll(dotRe)].map((m) => ({ x: Number(m[1]), y: Number(m[2]), r: Number(m[3]) }));
    const lbls = [...html.matchAll(lblRe)].map((m) => ({
      x: Number(m[1]), y: Number(m[2]), anchor: m[3], fs: Number(m[4]),
      txt: m[5].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'),
    }));
    assert.strictEqual(dots.length, gm.targets.length);
    assert.strictEqual(lbls.length, gm.targets.length);
    for (let i = 0; i < lbls.length; i++) {
      const l = lbls[i];
      const tw = Math.max(l.txt.length, 2) * l.fs * 0.58;
      const bx0 = l.anchor === 'start' ? l.x : (l.anchor === 'end' ? l.x - tw : l.x - tw / 2);
      const bx1 = bx0 + tw;
      const by0 = l.y - l.fs * 0.9, by1 = l.y + l.fs * 0.25;
      const box = { x0: bx0, y0: by0, x1: bx1, y1: by1 };
      ok(bx0 >= 0 && bx1 <= g.w && by0 >= 0 && by1 <= g.h,
        s.id + '[' + i + '] "' + l.txt + '" inside SVG bounds');
      ok(!hitRect(box, compBox), s.id + '[' + i + '] "' + l.txt + '" clears compass rose');
      for (let j = 0; j < dots.length; j++) {
        if (j === i) continue;
        ok(!hitCircle(box, dots[j].x, dots[j].y, dots[j].r),
          s.id + '[' + i + '] "' + l.txt + '" clears pin[' + j + '] dot');
      }
      checkedPins++;
    }
  }
  ok(checkedPins > 60, 'verified label-collision & bounds across ' + checkedPins + ' pins on all 9 geomaps');
  ok(css.includes('.rm-pin:focus-visible') && css.includes('.rm-pill:focus-visible'), 'style.css keeps visible :focus-visible rings on pins & pills');
}

// ---------- Part B W2-4 R14: #w-dots progress dots ----------
{
  const world = read('world.js');
  ok(world.includes('id="w-dots"'), 'world.js includes #w-dots inside #w-obj');
  ok(world.includes('W.read[L.sid]') && world.includes('secSt.acts') && world.includes('secSt.completed'),
    'world.js computes progress dots purely from existing W.read, S.acts, and completed state');
}

// ---------- Part B W2-6 R9: migrateW() preserves collectibles ----------
{
  const world = read('world.js');
  const start = world.indexOf('function migrateW(w)');
  const end = world.indexOf('let _saveWWarned');
  assert(start >= 0 && end > start, 'could not extract migrateW()');
  const fnSrc = world.slice(start, end);
  const sandbox = { wrapA: (a) => a, Number, Array, Set, Object };
  vm.createContext(sandbox);
  vm.runInContext(fnSrc + '\nthis.migrateW = migrateW;', sandbox);
  const fresh = sandbox.migrateW(null);
  ok(fresh.collectibles && typeof fresh.collectibles === 'object' && !Array.isArray(fresh.collectibles), 'migrateW(null) initializes collectibles object');
  const saved = sandbox.migrateW({
    ver: 1,
    collectibles: {
      s1: ['arrow-1', 'arrow-1', '', 42, 'beads-2'],
      s4: ['map-pin'],
      bad: ['should-drop'],
    },
  });
  assert.strictEqual(JSON.stringify(saved.collectibles.s1), JSON.stringify(['arrow-1', 'beads-2']));
  assert.strictEqual(JSON.stringify(saved.collectibles.s4), JSON.stringify(['map-pin']));
  ok(saved.collectibles.bad === undefined, 'migrateW() preserves valid per-section collectibles, deduplicates, sorts, and drops invalid keys');
  const reloaded = sandbox.migrateW(JSON.parse(JSON.stringify(saved)));
  assert.strictEqual(JSON.stringify(reloaded.collectibles), JSON.stringify(saved.collectibles));
  ok(true, 'collectibles survive JSON save/reload/migration round-trip');
}

console.log('PASSED ' + passed + ' checks');
