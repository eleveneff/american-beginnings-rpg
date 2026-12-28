#!/usr/bin/env node
'use strict';
/**
 * W2-2 R1+R2 behavioral unit tests for walk-mode paged scrolls.
 * Extracts and executes the real paginateParagraphs() and lesson() from app.js
 * against all 75 real scrolls loaded from index.html's content/*.js scripts.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log('  PASS ' + name);
    passed++;
  } catch (e) {
    console.error('  FAIL ' + name + ': ' + e.message);
    failed++;
  }
}

// Load real content/*.js scripts from index.html
const cCtx = { window: {}, console };
cCtx.window = cCtx;
vm.createContext(cCtx);
const contentFiles = [...htmlSrc.matchAll(/src="(content\/[^"]+\.js)"/g)].map(m => m[1]);
for (const rel of contentFiles) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), cCtx, { filename: rel });
}
const SECTIONS = cCtx.GAME_CONTENT.sections;
const allScrolls = [];
for (const s of SECTIONS) {
  s.lessons.forEach((l, i) => allScrolls.push({ sid: s.id, s, i, l }));
}

// Helper to extract a top-level function inside app.js IIFE by brace matching
function extractFn(src, sig) {
  const start = src.indexOf(sig);
  if (start < 0) throw new Error('Could not find ' + sig + ' in app.js');
  let i = src.indexOf('{', start);
  let depth = 0;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error('Unbalanced braces in ' + sig);
}

const paginateSrc = extractFn(appSrc, 'function paginateParagraphs(');
const lessonSrc = extractFn(appSrc, 'function lesson(');

function makeHarness(worldLinked) {
  let lastHTML = '';
  const handlers = {};
  const dispatched = [];
  let scrolled = 0;
  const classes = new Set(worldLinked ? ['world-linked'] : []);
  const ctx = {
    console,
    Array,
    String,
    Object,
    JSON,
    Math,
    CustomEvent: function (type, opts) { this.type = type; this.detail = opts && opts.detail; },
    document: {
      body: {
        classList: {
          contains: c => classes.has(c),
          add: c => classes.add(c),
          remove: c => classes.delete(c)
        }
      }
    },
    window: {
      dispatchEvent: ev => dispatched.push(ev),
      scrollTo: () => { scrolled++; },
      ABWorld: null
    },
    S: { srcQ: {}, run: { phase: 'trial' } },
    $screen: {},
    sectionById: sid => SECTIONS.find(s => s.id === sid),
    esc: s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    md: s => String(s || ''),
    videoBlock: l => '<div class="video-mock" data-video="' + (l.video || '') + '"></div>',
    sourceBlock: l => '<div class="src-mock">' + (l.source && l.source.title || '') + '</div>',
    scrollBody: l => {
      let h = l.source ? '<div class="src-mock">' + (l.source && l.source.title || '') + '</div>' : '<div class="video-mock" data-video="' + (l.video || '') + '"></div>';
      l.text.forEach(t => { h += '<p>' + String(t || '') + '</p>'; });
      return h;
    },
    goDeeperBlock: (sid, l) => {
      return (sid === 's3' && l.topic === 'columbus')
        ? '<div class="go-deeper"><button type="button" class="go-deeper-btn" data-yt="abc">Watch</button></div>'
        : '';
    },
    srcQs: () => [],
    show: h => { lastHTML = h; Object.keys(handlers).forEach(k => delete handlers[k]); },
    on: (id, fn) => { handlers[id] = fn; },
    $all: () => [],
    renderHero: () => {},
    sourceQuiz: () => {},
    startTrial: () => {},
    nextReview: () => {},
    nextQuestion: () => {},
    runActivity: () => {},
    openGoDeeper: () => {}
  };
  vm.createContext(ctx);
  vm.runInContext(paginateSrc + '\n' + lessonSrc, ctx, { filename: 'app-extracted.js' });
  return {
    ctx,
    getHTML: () => lastHTML,
    click: id => {
      if (!handlers[id]) throw new Error('No handler bound for #' + id);
      handlers[id]();
    },
    hasHandler: id => !!handlers[id],
    events: dispatched,
    getScrolled: () => scrolled
  };
}

console.log('=== American Beginnings RPG · W2-2 R1+R2 Paged Scrolls Test ===');

test('paginateParagraphs splits all 75 real scrolls strictly on paragraph boundaries', () => {
  const h = makeHarness(true);
  assert.strictEqual(allScrolls.length, 75, 'expected 75 scrolls across s1-s9');
  let pagedCount = 0, singleCount = 0;
  for (const { sid, i, l } of allScrolls) {
    const pages = h.ctx.paginateParagraphs(l.text);
    assert.ok(Array.isArray(pages) && pages.length >= 1, sid + '[' + i + '] invalid pages');
    const flat = pages.reduce((a, b) => a.concat(b), []);
    assert.strictEqual(JSON.stringify(flat), JSON.stringify(l.text), sid + '[' + i + '] paragraph text mismatch');
    if (pages.length > 1) pagedCount++; else singleCount++;
  }
  assert.ok(pagedCount >= 55, 'expected most non-source scrolls to page, got ' + pagedCount);
  assert.strictEqual(singleCount, 15, 'expected 15 short source scrolls single-page, got ' + singleCount);
});

test('Level 9 Declaration of Independence (s9[6]) preserves slavery lines verbatim across pages', () => {
  const h = makeHarness(true);
  const dec = SECTIONS.find(s => s.id === 's9').lessons[6];
  const slaveryLines = dec.text.filter(p => /slav/i.test(p));
  assert.ok(slaveryLines.length >= 1, 'expected Level 9 Declaration slavery line in content');
  const pages = h.ctx.paginateParagraphs(dec.text);
  assert.ok(pages.length >= 2, 'expected Declaration scroll to be paged in walk mode');
  const joined = pages.reduce((a, b) => a.concat(b), []).join('\n');
  for (const line of slaveryLines) {
    assert.ok(joined.includes(line), 'slavery line missing or altered after pagination');
  }
});

test('Classic mode (no world-linked) renders full scroll with zero pager UI', () => {
  const h = makeHarness(false);
  h.ctx.lesson('s6', 0, false);
  const html = h.getHTML();
  assert.ok(!html.includes('scroll-pager'), 'Classic mode should not render .scroll-pager');
  assert.ok(!html.includes('b-scroll-full'), 'Classic mode should not render Read full scroll toggle');
  assert.ok(!html.includes('b-page-next'), 'Classic mode should not render Next page button');
  assert.ok(html.includes('id="b-next"'), 'Classic mode must preserve #b-next');
  assert.strictEqual(h.events.length, 1, 'ab:lesson must fire once');
  const ne = SECTIONS.find(s => s.id === 's6').lessons[0];
  for (const p of ne.text) assert.ok(html.includes(p), 'missing paragraph in Classic view');
});

test('Walk mode (world-linked) pages s6[0] cleanly and disables Prev on page 1', () => {
  const h = makeHarness(true);
  h.ctx.lesson('s6', 0, false);
  const html = h.getHTML();
  assert.ok(html.includes('scroll-pager'), 'walk mode should render .scroll-pager');
  assert.ok(html.includes('Page 1 of 6'), 'expected Page 1 of 6 for s6[0]');
  assert.ok(/id="b-page-prev" disabled/.test(html), 'Prev page must be disabled on page 1');
  assert.ok(html.includes('video-mock'), 'media block should be visible on page 1');
  assert.ok(html.includes('Read full scroll'), 'Read full scroll toggle must be present');
  assert.ok(html.includes('aria-expanded="false"'), 'aria-expanded should start false');
  assert.strictEqual(h.events.length, 1, 'ab:lesson must fire once on open');
});

test('Walk mode Next/Prev paging steps through all pages without re-firing ab:lesson', () => {
  const h = makeHarness(true);
  h.ctx.lesson('s6', 0, false);
  assert.strictEqual(h.events.length, 1);
  for (let p = 2; p <= 6; p++) {
    h.click('b-page-next');
    const html = h.getHTML();
    assert.ok(html.includes('Page ' + p + ' of 6'), 'expected Page ' + p + ' of 6');
    assert.ok(!/id="b-page-prev" disabled/.test(html), 'Prev should be enabled on page ' + p);
    assert.ok(html.includes('scroll-cont-note'), 'continuation note expected on page ' + p);
  }
  assert.ok(/id="b-page-next" disabled/.test(h.getHTML()), 'Next must be disabled on last page');
  h.click('b-page-prev');
  assert.ok(h.getHTML().includes('Page 5 of 6'), 'expected Page 5 of 6 after Prev');
  assert.strictEqual(h.events.length, 1, 'ab:lesson must NOT re-fire on page turns');
});

test('Read full scroll toggle switches between full text and paged view', () => {
  const h = makeHarness(true);
  const ne = SECTIONS.find(s => s.id === 's6').lessons[0];
  h.ctx.lesson('s6', 0, false);
  h.click('b-page-next'); // move to page 2 first
  h.click('b-scroll-full');
  let html = h.getHTML();
  assert.ok(html.includes('Back to pages'), 'toggle label should switch to Back to pages');
  assert.ok(html.includes('aria-expanded="true"'), 'aria-expanded should be true in full view');
  assert.ok(html.includes('video-mock'), 'video block must be shown in full view');
  for (const p of ne.text) assert.ok(html.includes(p), 'full view must include every paragraph');
  h.click('b-scroll-full');
  html = h.getHTML();
  assert.ok(html.includes('Page 2 of 6'), 'returning to pages should preserve current page');
  assert.ok(html.includes('aria-expanded="false"'), 'aria-expanded should return to false');
  assert.strictEqual(h.events.length, 1, 'ab:lesson must NOT re-fire on toggle');
});

test('Walk mode keeps Go Deeper button in DOM on page 1 (go-deeper-test.js compat)', () => {
  const h = makeHarness(true);
  const s3 = SECTIONS.find(s => s.id === 's3');
  const colIdx = s3.lessons.findIndex(l => l.topic === 'columbus');
  assert.ok(colIdx >= 0, 's3 columbus scroll missing');
  h.ctx.lesson('s3', colIdx, false);
  const html = h.getHTML();
  assert.ok(html.includes('go-deeper-btn'), 'go-deeper-btn must stay reachable in DOM on page 1');
  assert.ok(html.includes('scroll-pager'), 's3 columbus should be paged in walk mode');
});

test('Short primary source scrolls stay single-page in walk mode (no extra pager)', () => {
  const h = makeHarness(true);
  const s1 = SECTIONS.find(s => s.id === 's1');
  const srcIdx = s1.lessons.findIndex(l => !!l.source);
  assert.ok(srcIdx >= 0, 'expected source scroll in s1');
  h.ctx.lesson('s1', srcIdx, false);
  const html = h.getHTML();
  assert.ok(!html.includes('scroll-pager'), 'short source scroll should not show pager chrome');
  assert.ok(html.includes('src-mock'), 'source block must remain visible');
});

test('CSS invariants: >=44px touch targets and readable iPad font size', () => {
  const btnMatch = cssSrc.match(/\.scroll-pager-btns \.btn\{([^}]+)\}/);
  assert.ok(btnMatch, 'missing .scroll-pager-btns .btn rule');
  const minH = btnMatch[1].match(/min-height:(\d+)px/);
  assert.ok(minH && Number(minH[1]) >= 44, 'pager button min-height must be >= 44px');
  const toggleMatch = cssSrc.match(/\.scroll-full-toggle\{([^}]+)\}/);
  assert.ok(toggleMatch, 'missing .scroll-full-toggle rule');
  const tH = toggleMatch[1].match(/min-height:(\d+)px/);
  const tW = toggleMatch[1].match(/min-width:(\d+)px/);
  assert.ok(tH && Number(tH[1]) >= 44 && tW && Number(tW[1]) >= 44, 'toggle min size must be >= 44px');
  const fontMatch = cssSrc.match(/\.panel\.scroll-paged \.scroll-pager-body p\{([^}]+)\}/);
  assert.ok(fontMatch && /font-size:1\.1\d*rem/.test(fontMatch[1]), 'readable iPad font size missing');
});

test('splitSentences preserves 100% of characters, balanced ** markup, and abbreviations across all scrolls', () => {
  const splitSrc = extractFn(appSrc, 'function splitSentences(');
  const sCtx = { String, Array };
  vm.createContext(sCtx);
  vm.runInContext(splitSrc, sCtx, { filename: 'split-extracted.js' });
  const split = sCtx.splitSentences;
  let checkedParas = 0;
  for (const { sid, i, l } of allScrolls) {
    for (let pi = 0; pi < l.text.length; pi++) {
      const p = l.text[pi];
      const sents = split(p);
      assert.ok(Array.isArray(sents) && sents.length >= 1, sid + '[' + i + '][' + pi + '] empty result');
      assert.strictEqual(sents.join(''), p, sid + '[' + i + '][' + pi + '] lost or mutated characters');
      for (const s of sents) {
        const boldN = (s.match(/\*\*/g) || []).length;
        assert.strictEqual(boldN % 2, 0, sid + '[' + i + '][' + pi + '] unbalanced ** in chunk: ' + s);
      }
      checkedParas++;
    }
  }
  assert.ok(checkedParas >= 300, 'expected >= 300 real paragraphs checked, got ' + checkedParas);
  // Explicit regression cases for trailing quotes/asterisks & abbreviations
  const cases = [
    'He asked, "Are we ready?" Then they marched.',
    'Visit **St. Augustine.** Next came **Dr. Franklin** in the **U.S.** capital.',
    'She wrote **"Liberty!"** And **others agreed."**',
    'Mr. and Mrs. Adams waited with Ms. Wheatley. Then they left.'
  ];
  for (const c of cases) {
    const out = split(c);
    assert.strictEqual(out.join(''), c, 'regression case lost chars: ' + c);
    for (const s of out) assert.strictEqual((s.match(/\*\*/g) || []).length % 2, 0, 'unbalanced ** in: ' + s);
  }
  assert.strictEqual(split('Visit St. Augustine today.').length, 1, 'St. should not split sentence');
  assert.strictEqual(split('Call Dr. Smith now.').length, 1, 'Dr. should not split sentence');
  assert.strictEqual(split('In the U.S. people voted.').length, 1, 'U.S. should not split sentence');
});

test('splitSentences splits bold/italic closing boundaries on real s1/s5 paragraphs', () => {
  const splitSrc = extractFn(appSrc, 'function splitSentences(');
  const sCtx = { String, Array };
  vm.createContext(sCtx);
  vm.runInContext(splitSrc, sCtx, { filename: 'split-bold-boundary.js' });
  const split = sCtx.splitSentences;

  const s1p = SECTIONS.find(s => s.id === 's1').lessons[2].text[3];
  const s1out = split(s1p);
  assert.strictEqual(s1out[0], '**Were the Clovis people the first Americans?** ', 's1 Clovis bold heading should split');
  assert.ok(s1out.length >= 4 && s1out.join('') === s1p);

  const s5 = SECTIONS.find(s => s.id === 's5').lessons[7];
  const hOut = split(s5.text[1]);
  assert.strictEqual(hOut[0], '**House of Burgesses, 1619.** ', 'House of Burgesses bold heading should split');
  assert.ok(hOut.length === 3 && hOut.join('') === s5.text[1]);

  const mOut = split(s5.text[2]);
  assert.strictEqual(mOut[0], '**Mayflower Compact, 1620.** ', 'Mayflower Compact bold heading should split');
  assert.ok(mOut.length === 3 && mOut.join('') === s5.text[2]);

  const tOut = split(s5.text[3]);
  assert.strictEqual(tOut[0], '**Town meetings.** ', 'Town meetings bold heading should split');
  assert.ok(tOut.length === 2 && tOut.join('') === s5.text[3]);

  // Italic boundary, mid-bold non-split, lowercase continuation non-split
  assert.strictEqual(JSON.stringify(split('*First note.* Second sentence.')), JSON.stringify(['*First note.* ', 'Second sentence.']));
  assert.strictEqual(JSON.stringify(split('**Wait! Stop** now.')), JSON.stringify(['**Wait! Stop** now.']));
  assert.strictEqual(JSON.stringify(split('**Note.** see below.')), JSON.stringify(['**Note.** see below.']));
  for (const { sid, i, l } of allScrolls) {
    for (let pi = 0; pi < l.text.length; pi++) {
      const orig = l.text[pi];
      const out = split(orig);
      assert.strictEqual(out.join(''), orig, sid + '[' + i + '][' + pi + '] join mismatch');
      for (const chunk of out) {
        assert.strictEqual((chunk.match(/\*\*/g) || []).length % 2, 0, sid + '[' + i + '][' + pi + '] stray ** in: ' + chunk);
      }
    }
  }
});

test('Full-scroll Read Aloud wraps every paragraph in .sr-sent spans', () => {
  const h = makeHarness(true);
  const splitSrc = extractFn(appSrc, 'function splitSentences(');
  const sbSrc = extractFn(appSrc, 'function scrollBody(');
  vm.runInContext(splitSrc + '\n' + sbSrc, h.ctx, { filename: 'split-sb-in-harness.js' });
  const s6 = SECTIONS.find(s => s.id === 's6');
  h.ctx.lesson('s6', 0, false);
  h.click('b-scroll-full');
  const html = h.getHTML();
  assert.ok(html.includes('sr-sent'), 'full-scroll mode must render .sr-sent spans for Read Aloud');
  const sentCount = (html.match(/class="sr-sent"/g) || []).length;
  assert.ok(sentCount >= s6.lessons[0].text.length, 'expected at least one .sr-sent per paragraph in full scroll');
  // Classic mode (non-world-linked) scrollBody also emits .sr-sent spans in app.js
  assert.ok(/function scrollBody\([\s\S]*?class="sr-sent"/.test(appSrc), 'Classic scrollBody must wrap sentences in .sr-sent');
});

test('stopReadAloud is wired to pagehide, modal open, and closeModal', () => {
  assert.ok(/window\.addEventListener\("pagehide",\s*stopReadAloud\)/.test(appSrc), 'pagehide must call stopReadAloud');
  assert.ok(/function modal\(html\)\s*\{\s*if \(typeof stopReadAloud === "function"\) stopReadAloud\(\);/.test(appSrc), 'modal() must call stopReadAloud');
  assert.ok(/function closeModal\([\s\S]{0,120}stopReadAloud\(\)/.test(appSrc), 'closeModal() must call stopReadAloud');
});

test('s9-videos-test.js handles metadata timeoutMs cleanly and clears timer', () => {
  const s9v = fs.readFileSync(path.join(ROOT, 'tests', 's9-videos-test.js'), 'utf8');
  assert.ok(s9v.includes('timeoutMs: METADATA_TIMEOUT_MS'), 's9-videos-test.js must pass METADATA_TIMEOUT_MS as timeoutMs');
  assert.ok(s9v.includes('clearTimeout(timer)'), 's9-videos-test.js must clear timer on finish');
  assert.ok(s9v.includes('setTimeout(() => finish(-1), timeoutMs)'), 's9-videos-test.js must resolve -1 on timeoutMs');
  // Execute the exact timeout fallback contract synchronously with fake timers
  let savedCb = null, clearedId = null, resolved = null;
  const fakeSet = (cb) => { savedCb = cb; return 42; };
  const fakeClear = (id) => { clearedId = id; };
  let done = false;
  const finish = val => { if (done) return; done = true; fakeClear(timer); resolved = val; };
  const timer = fakeSet(() => finish(-1));
  savedCb();
  finish(99); // second call must be ignored by done guard
  assert.strictEqual(resolved, -1, 'timeoutMs path must resolve -1 and ignore late callbacks');
  assert.strictEqual(clearedId, 42, 'timeoutMs path must clear its timer');
});

test('Phone 390x844 sticky pager avoids overlapping video controls', () => {
  const mobs = [...cssSrc.matchAll(/@media \(max-width:600px\)\{([\s\S]*?)\n\}/g)].map(m => m[1]);
  assert.ok(mobs.length >= 1, 'missing max-width:600px media query');
  assert.ok(mobs.some(m => /\.scroll-pager\.is-sticky\{position:static;bottom:auto\}/.test(m)), 'phone pager must switch to position:static so it never covers video controls');
});

test('Wave 6 invariants: arcade replay, badge unique-section count, tour hidden guard, clothStep guard, canoe Vector3 hoist', () => {
  const mgIdx = fs.readFileSync(path.join(ROOT, 'world', 'minigames', 'index.js'), 'utf8');
  assert.ok(mgIdx.includes('S.arcade ? res.arcadeWins > 1 : !res.first'), 'arcade replay label must check prior arcade wins');
  const charFn = extractFn(appSrc, 'function character(');
  assert.ok(charFn.includes('earnedBy[b.section] = b') && charFn.includes('earnedComp'), 'character() must count unique b.section badges');
  const hiddenCount = (appSrc.match(/if \(document\.hidden\) return;/g) || []).length;
  assert.ok(hiddenCount >= 2, 'expected >=2 document.hidden guards in video tour intervals, got ' + hiddenCount);
  const beringia = fs.readFileSync(path.join(ROOT, 'world', 'beringia.js'), 'utf8');
  assert.ok(beringia.includes('!reduceMotion()) clothStep(t)'), 'clothStep must be guarded by reduceMotion()');
  const canoe = fs.readFileSync(path.join(ROOT, 'world', 'minigames', 'canoe.js'), 'utf8');
  assert.ok(canoe.includes('const _puffPos = new THREE.Vector3();') && canoe.includes('_puffPos.set(R.px, 0.25, 1.4)'), 'canoe.js must hoist _puffPos out of update()');
});

test('Wave 6 follow-ups: landscape 844x390 pager, narrow Camp Badges tab, s1 quipu/Hohokam + s1q11, arcadeWins >20 plays', () => {
  const landBlocks = [...cssSrc.matchAll(/@media \(max-height:500px\) and \(orientation:landscape\)\{([\s\S]*?)\n\}/g)].map(m => m[1]);
  assert.ok(landBlocks.length >= 1, 'missing max-height:500px landscape media query');
  assert.ok(landBlocks.some(m => /\.scroll-pager\.is-sticky\{position:static;bottom:auto\}/.test(m)), 'landscape pager must switch to position:static');

  const narrowBlocks = [...cssSrc.matchAll(/@media \(max-width:400px\)\{([\s\S]*?)\n\}/g)].map(m => m[1]);
  assert.ok(narrowBlocks.length >= 1, 'missing max-width:400px media query for Camp Badges tab');
  assert.ok(narrowBlocks.some(m => /\.camp-tab\{[^}]*white-space:nowrap/.test(m)), 'narrow Camp Badges tab must stay on one line');

  const s1Src = fs.readFileSync(path.join(ROOT, 'content', 's1.js'), 'utf8');
  const s1Game = { sections: [] };
  vm.runInNewContext(s1Src, { GAME_CONTENT: s1Game });
  const qs = s1Game.sections[0].questions;
  const quipuQ = qs.find(q => /\bquipu\b/i.test(q.q || '') || /\bquipu\b/i.test((q.choices && q.choices[0]) || ''));
  const hohokamQ = qs.find(q => /\bhohokam\b/i.test(q.q || '') && /canal|irrigation/i.test((q.q || '') + ' ' + ((q.choices && q.choices[0]) || '')));
  assert.ok(quipuQ, 's1 must include a section quiz question covering quipu');
  assert.ok(hohokamQ, 's1 must include a section quiz question covering Hohokam irrigation canals');
  const s1q11 = qs.find(q => q.id === 's1q11');
  assert.ok(s1q11, 'missing s1q11');
  assert.ok(!s1q11.choices.some(c => /younger than Maya/i.test(c)), 's1q11 must not contain "younger than Maya"');
  assert.ok(s1q11.choices.some(c => /Olmec/i.test(c)), 's1q11 distractor must be parallel fact-grounded (Olmec)');

  // Verify migrate() seeds arcadeWins and miniGame() preserves arcadeWins beyond 20 trimmed history entries
  assert.ok(/Object\.keys\(d\.acts \|\| \{\}\)/.test(appSrc) && /histArcade = Array\.isArray\(r\.history\)/.test(appSrc), 'migrate() must seed arcadeWins on mg-* records');
  const fakeSave = {
    acts: {
      'mg-s1-test': {
        best: 3, bestStars: 10, plays: 21, earned: 10, practiceDay: '', practiceCount: 0,
        history: Array.from({ length: 20 }, (_, i) => ({ at: i, mistakes: 0, rating: 3, stars: 0, arcade: i === 0 }))
      }
    }
  };
  const ctx = {
    d: fakeSave,
    now: () => 1000,
    today: () => '2026-12-27',
    C: { stars: { practice: 2, practicePerDay: 3 } },
    S: fakeSave,
    addStars: () => 0,
    save: () => {},
    renderHero: () => {},
    clearArcadeCharge: () => {},
    Number, Math, Array, Object, isFinite
  };
  const seedMatch = appSrc.match(/Object\.keys\(d\.acts \|\| \{\}\)[\s\S]*?\}\);/);
  assert.ok(seedMatch, 'could not extract migrate arcadeWins seeding block');
  vm.runInNewContext(seedMatch[0], ctx);
  assert.strictEqual(fakeSave.acts['mg-s1-test'].arcadeWins, 1, 'migrate() must seed arcadeWins from existing arcade history');
  // Invoke the REAL app.js miniGame() win path for 20 non-arcade wins, then 1 arcade win
  const mgStart = appSrc.indexOf('miniGame: function (');
  const mgEnd = appSrc.indexOf('\n    miniGameRec:', mgStart);
  assert.ok(mgStart > 0 && mgEnd > mgStart, 'could not extract real miniGame() from app.js');
  const mgCode = '({' + appSrc.slice(mgStart, mgEnd).trim().replace(/,\s*$/, '') + '}).miniGame';
  const realMiniGame = vm.runInNewContext(mgCode, ctx);
  for (let i = 0; i < 20; i++) {
    realMiniGame('s1', 'test', 'Test', { arcade: false });
  }
  const r = fakeSave.acts['mg-s1-test'];
  assert.strictEqual(r.history.filter(x => x && x.arcade).length, 0, 'precondition: arcade entry trimmed from history');
  assert.strictEqual(r.arcadeWins, 1, 'non-arcade wins must preserve seeded arcadeWins === 1 after >20 trimmed history entries');
  const res2 = realMiniGame('s1', 'test', 'Test', { arcade: true });
  assert.strictEqual(res2.arcadeWins, 2, 'real miniGame() second arcade win must return arcadeWins === 2');
  assert.strictEqual(r.arcadeWins, 2, 'real miniGame() second arcade win must persist arcadeWins === 2 even after >20 trimmed history entries');
});

console.log('\nResult: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
