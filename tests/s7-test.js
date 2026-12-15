/* American Beginnings RPG v3.0 Level 7 test (Section 7: The French and Indian War).
   Usage: NODE_PATH=<dir with puppeteer-core> BASE=http://localhost:8765/ SHOTS=/tmp/wshots/ node tests/s7-test.js
   Run it on its own (SwiftShader is slow). */
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const SHOTS = process.env.SHOTS || '/tmp/wshots/'; fs.mkdirSync(SHOTS, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:8765/';
const KEY = 'americanBeginningsRPG_v1', WKEY = 'americanBeginningsRPG_world';
const sleep = ms => new Promise(r => setTimeout(r, ms));
function assert(c, m) { if (!c) throw new Error('ASSERT: ' + m); console.log('  ok -', m); }
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|assets\/video\//.test(m.text() + ((m.location() || {}).url || ''))) errs.push(m.text()); });
  const url = () => BASE + (BASE.includes('?') ? '&' : '?') + 'cb=' + Date.now();
  const go = async () => { await p.goto(url(), { waitUntil: 'domcontentloaded' }); await sleep(1200); await p.evaluate(() => { if (window.__world) __world.quiet = true; }); };
  const click = async sel => { await p.waitForSelector(sel, { timeout: 10000 }); await p.$eval(sel, e => e.click()); await sleep(60); };
  const W = () => p.evaluate(() => ({ mode: __world.mode, phase: __world.phase, zone: __world.zone, pos: __world.pos, near: __world.near, card: __world.card(), failed: __world.failed }));
  const waitPhase = async (ph, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if ((await p.evaluate(() => __world.phase)) === ph) return true; await sleep(150); } throw new Error('timeout waiting for phase ' + ph); };
  const closeCards = async () => { await p.evaluate(() => __world.closeCard()); };
  const seed = async (save, world) => { await go(); await p.evaluate((k, wk, s, w) => { localStorage.clear(); if (s) localStorage.setItem(k, JSON.stringify(s)); if (w) localStorage.setItem(wk, JSON.stringify(w)); }, KEY, WKEY, save, world); await go(); };
  const base = (extra = {}) => Object.assign({ version: 3, players: { s1: { gender: 'girl', name: 'Abigail' } }, sections: {}, owned: [], equip: {} }, extra);
  const hold = async (key, ms) => { await closeCards(); await p.keyboard.down(key); await sleep(ms); await p.keyboard.up(key); await sleep(100); };
  const tp = async (x, z) => { await p.evaluate((x, z) => __world.teleport(x, z), x, z); await sleep(250); };
  const shot = async name => { await closeCards(); await sleep(400); await p.screenshot({ path: SHOTS + name }); };
  async function answer(correct) {
    if (await p.$('.choice')) await click(correct ? '.choice[data-ci="0"]' : '.choice:not([data-ci="0"])');
    else {
      const ans = await p.evaluate(c => { const h2 = document.querySelector('#screen h2').textContent;
        for (const s of GAME_CONTENT.sections) for (const q of s.questions) if (q.q && h2.replace(/\s+/g, ' ').trim() === q.q.replace(/_{3,}/g, '').replace(/\s+/g, ' ').trim()) return c ? q.accept[0].toUpperCase() + '!' : 'zzzz';
        return 'NOTFOUND'; }, correct);
      if (ans === 'NOTFOUND') throw new Error('typed q not found');
      await p.type('#ans', ans); await click('#f-ans button');
    }
    await click('#b-cont');
    if (await p.$('#modal:not(.hidden) #b-ok')) await click('#b-ok');
  }

  console.log('v3.0 Section 7: The French and Indian War:');
  const G = { gender: 'girl', name: 'Abigail' }, DONE = () => ({ attempts: 1, history: [{ pct: 96 }], bestPct: 96, completed: true, correctCount: 24, gearEarned: 4, topics: {}, missed: {} });
  const s7base = (extra = {}) => base({ players: { s1: G, s2: G, s3: G, s4: G, s5: G, s6: G, s7: G }, sections: { s1: DONE(), s2: DONE(), s3: DONE(), s4: DONE(), s5: DONE(), s6: DONE() }, ...extra });
  const enterS7 = async () => { await p.evaluate(() => document.querySelector('.node[data-sid="s7"]').click()); await waitPhase('active', 60000); await sleep(800); await closeCards(); };
  const ringAt = id => p.evaluate(id => __world.rings().find(r => r.id === id), id);
  const tpRing = async id => { const r = await ringAt(id); await tp(r.x, r.z); await sleep(200); return r; };
  const useCard = async id => { await tpRing(id); await p.evaluate(() => __world.use()); await sleep(300); return (await W()).card || ''; };
  await seed(s7base(), null);
  assert(/^v[34]\.\d/.test(await p.$eval('#game-version', e => e.textContent)), 'version marker v3.0');
  const before7 = await p.evaluate(k => localStorage.getItem(k), KEY);
  await enterS7(); let w = await W();
  assert((await p.evaluate(() => __world.level)) === 's7' && w.phase === 'active' && Math.abs(w.pos.x + 4) < 0.01 && Math.abs(w.pos.z + 61) < 0.01, 'tapping Section 7 opens the French and Indian War at the frontier farm (-4, -61; v3.4.3 moved the start out of the cabin wall)');
  assert(/Section 7 · The French and Indian War/.test(await p.$eval('#w-era', e => e.textContent)), 'era label names Section 7');
  { const bn = await p.evaluate(() => __world.banner); assert(/^Marker 1 · /.test(bn), 'at the start the banner names a Marker 1 ring at the farm ("' + bn + '")'); }
  { const hk = await p.evaluate(() => __world._dbg().L.heroKey); assert(/"wool"/.test(hk), 'in the 1750s she wears the wool dress (' + hk + ')'); }
  await p.evaluate(() => __world.faceCam(0)); await sleep(600); await shot('v30-farm.png');
  // geography: north = +z, WEST = +x. Farm (Virginia) south; the Forks west of Fort Necessity; Albany north-east; Quebec farthest north.
  { const S = await p.evaluate(() => __world.stations());
    assert(S.forks.x > S.meadows.x && S.meadows.x > S.willscreek.x && S.albany.z > S.forks.z && S.albany.x < S.forks.x - 40 && S.gate.z > S.albany.z + 30 && S.levis.z < S.gate.z, 'the places sit in their real directions (Forks west of Fort Necessity; Albany north-east; Quebec farthest north, Lévis on the south shore)'); }
  { const rs = await p.evaluate(() => __world.rings().filter(r => !/^mg-/.test(r.id)).map(r => ({ id: r.id, w: __world.walkable(r.x, r.z), s: __world.solid(r.x, r.z) })));
    const off = rs.filter(r => !r.w || r.s); assert(rs.length === 27 && !off.length, 'all 27 rings are on dry, open land (' + rs.length + ' rings; ' + JSON.stringify(off) + ')'); }
  { const rs = await p.evaluate(() => __world.rings()), close = [];
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) if (Math.hypot(rs[i].x - rs[j].x, rs[i].z - rs[j].z) < 2.6) close.push(rs[i].id + '/' + rs[j].id);
    assert(!close.length, 'no two rings overlap (' + close.join(', ') + ')'); }
  { let bad = [], n = 0; const ids = (await p.evaluate(() => __world.rings().map(r => r.id)));
    for (const id of ids) { await tpRing(id);
      for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { await p.evaluate(a => __world.faceCam(a), a); await sleep(260); const c = await p.evaluate(() => __world.cam); n++; if (c.blocked) bad.push(id + '@' + a.toFixed(1)); } }
    assert(n === ids.length * 4 && !bad.length, 'camera never inside a building, wall or tree at ' + ids.length + ' rings × 4 views (' + bad.join(', ') + ')'); }
  { await tp(-14, -62); await p.evaluate(() => __world.faceCam(0)); await hold('KeyW', 6000); w = await W();
    assert(w.pos.z > -56, 'she can walk north up the road from the farm (z ' + w.pos.z.toFixed(2) + ')'); }
  console.log('  the St. Lawrence and the cliff:');
  { await tp(0, 61.5); await p.evaluate(() => __world.faceCam(0)); await hold('KeyW', 3000); w = await W();
    assert(w.pos.z < 63.6, 'the cliff below the Plains blocks her (z ' + w.pos.z.toFixed(2) + ')'); }
  { await tp(14, 61.6); await p.evaluate(() => __world.faceCam(0)); await hold('KeyW', 5000); w = await W();
    assert(w.pos.z > 67, 'the Anse au Foulon path climbs the cliff (z ' + w.pos.z.toFixed(2) + ')'); }
  { const bn = await p.evaluate(() => __world.banner); await tp(-14, -62); await sleep(400); }
  { await tpRing('wolfe'); await p.evaluate(() => __world.faceCam(0)); await sleep(600); await shot('v30-levis.png'); }
  { const cd = await useCard('boat-south'); assert(/story jump/i.test(cd) && /Anse au Foulon/.test(cd), 'the Point Lévis boat explains the 1759 story jump');
    await p.evaluate(() => __world.boat7('north')); await sleep(1600); await closeCards(); w = await W();
    assert(w.pos.z > 60 && w.pos.z < 63 && !(await p.evaluate(() => __world.solid(__world.pos.x, __world.pos.z))), 'the boat lands her at the Anse au Foulon, under the cliff (' + w.pos.x.toFixed(1) + ', ' + w.pos.z.toFixed(1) + ')');
    const bn = await p.evaluate(() => __world.banner); assert(/^Marker \d · /.test(bn), 'north of the river the banner still names a marker ("' + bn + '")');
    await p.evaluate(() => __world.boat7('south')); await sleep(1600); await closeCards(); w = await W();
    assert(w.pos.z < 48 && w.pos.z > 44, 'the boat back lands her at Point Lévis (z ' + w.pos.z.toFixed(1) + ')'); }
  console.log('  scrolls and cards:');
  for (const [id, re, i] of [['s7-l0', /France|Ohio/, 0], ['s7-l1', /Washington/, 1]]) {
    await tpRing(id); await p.evaluate(() => __world.use()); await sleep(400);
    assert((await W()).phase === 'panel' && re.test(await p.$eval('#screen', e => e.textContent)), id + ' ring opens its scroll');
    if (i === 0) assert(/Back to the French and Indian War/.test(await p.$eval('#w-back', e => e.textContent)), '"Back to the French and Indian War" chip shows while a Section 7 panel is open');
    assert((await p.evaluate(() => __world.readL('s7'))).includes(i), 'scroll ' + (i + 1) + ' marked read for Section 7 (world key)');
    await p.evaluate(() => ABRPG.home()); await waitPhase('active'); }
  for (const [id, re] of [['cabin', /Ohio Company/], ['furtrade7', /Wills Creek/], ['necessity', /July 3, 1754/], ['duquesne', /fleurs-de-lis/], ['braddock', /July 9, 1755/], ['hendrick', /Six Nations/], ['snake7', /8 pieces/], ['wolfe', /Point Lévis/], ['plains', /Both generals/]]) {
    const cd = await useCard(id); assert(re.test(cd) && (await p.evaluate(id => __world.seen()[id], id)), id + ' card tells its fact (' + re + ')'); await closeCards(); }
  { const cd = await useCard('cabin'); assert(/Shawnee/.test(cd) && /never given it/.test(cd), 'the farm card is honest that the Ohio Valley was Native land'); await closeCards(); }
  { const cd = await useCard('necessity'); assert(/surrendered/.test(cd) && /Tanacharison/.test(cd), 'the Fort Necessity card tells the defeat honestly'); await closeCards(); }
  { await tp(-2, -24); await p.evaluate(() => __world.faceCam(0.4)); await sleep(600); await shot('v30-fort-necessity.png'); }
  { await tp(30, 4); await p.evaluate(() => __world.faceCam(-1.2)); await sleep(600); await shot('v30-forks.png'); }
  { await tp(-30, 22); await p.evaluate(() => __world.faceCam(0)); await sleep(600); await shot('v30-albany.png'); }
  { await tp(8, 68); await p.evaluate(() => __world.faceCam(0)); await sleep(600); await shot('v30-plains.png'); }
  { await tpRing('market'); await p.evaluate(() => __world.use()); await sleep(500);
    assert((await W()).phase === 'panel' && /Wills Creek/.test(await p.$eval('#screen', e => e.textContent)), 'the market ring opens the Trading Post at Wills Creek');
    await p.evaluate(() => ABRPG.home()); await waitPhase('active'); }
  const after7 = await p.evaluate(k => localStorage.getItem(k), KEY);
  assert(Object.keys(JSON.parse(after7)).sort().join(',') === Object.keys(JSON.parse(before7)).sort().join(','), 'no new progress-save fields from exploring Section 7');
  console.log('  the Plains of Abraham (Trial):');
  { const cd = await useCard('trial'); assert(/all 9 scrolls/.test(cd) && (await W()).phase === 'active', 'the Trial ring stays locked until all 9 scrolls are read'); await closeCards(); }
  for (const i of [0, 1, 2, 3, 4, 5, 6]) { await p.evaluate(i => ABRPG.lesson('s7', i, false), i); await sleep(80); }
  await p.evaluate(() => ABRPG.home()); await waitPhase('active');
  assert(!(await p.evaluate(() => __world.gateOpenS7())), 'with 7 of 9 scrolls the Trial is still shut');
  for (const i of [7, 8]) { await p.evaluate(i => ABRPG.lesson('s7', i, false), i); await sleep(80); }
  await p.evaluate(() => ABRPG.home()); await waitPhase('active');
  assert(await p.evaluate(() => __world.gateOpenS7()) && (await ringAt('trial')).state === 'new', 'with all 9 scrolls read the Trial opens');
  await tpRing('trial'); await p.evaluate(() => __world.use()); await sleep(500);
  assert((await W()).phase === 'panel', 'the Trial opens as the real Section 7 trial panel');
  if (await p.$('#b-trial')) await click('#b-trial');
  for (let i = 0; i < 3; i++) await answer(true);
  await go(); await enterS7(); w = await W();
  { const t = await ringAt('trial'); assert((await p.evaluate(() => __world.level)) === 's7' && Math.hypot(w.pos.x - t.x, w.pos.z - t.z + 4) < 1, 'reload mid-trial: entering Section 7 puts her by the Trial ring'); }
  await tpRing('trial'); await p.evaluate(() => __world.use()); await sleep(500); if (await p.$('#b-resume')) await click('#b-resume');
  assert((await p.evaluate(() => ABRPG.state().run.idx)) === 3, 'the Section 7 Trial resumes at question 4');
  await p.evaluate(() => ABRPG.home()); await waitPhase('active');
  { const wk = await p.evaluate(k => JSON.parse(localStorage.getItem(k)), WKEY); assert(wk.read.s7.length === 9 && wk.seen.cabin && wk.seen.plains && wk.at && wk.at.s7, 'Section 7 scrolls, cards and position live in the world key'); }
  console.log('  world key safety + frontier gear:');
  await seed(s7base(), { ver: 1, mode: 'walk', at: { s7: { x: 1e9, z: 3, yaw: 'q' } }, read: { s7: [0, 9, 'a', 8, 8] }, seen: { help7: true, cabin: 'yes', bogus: true } });
  await enterS7(); w = await W();
  assert(Math.abs(w.pos.x + 4) < 0.01 && Math.abs(w.pos.z + 61) < 0.01 && JSON.stringify(await p.evaluate(() => __world.readL('s7'))) === '[0,8]' && !(await p.evaluate(() => __world.seen())).bogus, 'junk Section 7 world data is cleaned (start spot, only valid scroll ids)');
  await seed(s7base({ owned: ['short-gown', 'frontier-cloak'], equip: { dress: 'short-gown', cloak: 'frontier-cloak' } }), { ver: 1, mode: 'walk', at: { s7: { x: 8, z: 74, yaw: 0 } }, seen: { help7: true } });
  await enterS7(); w = await W();
  assert(Math.abs(w.pos.x - 8) < 0.01 && Math.abs(w.pos.z - 74) < 0.01, 'a saved spot on the Plains (north of the river) is restored');
  { const hk = await p.evaluate(() => __world._dbg().L.heroKey); assert(/short-gown/.test(hk), 'the Wills Creek short gown shows in Level 7 (' + hk + ')'); }
  await p.evaluate(() => __world.faceCam(Math.PI / 2)); await sleep(900); await shot('v30-hero.png');
  { await p.setViewport({ width: 390, height: 844 }); await p.evaluate(() => document.body.classList.add('touch')); await tpRing('necessity'); await sleep(700); await shot('v30-phone-390x844.png');
    await p.evaluate(() => document.body.classList.remove('touch')); await p.setViewport({ width: 1280, height: 800 }); await sleep(300); }
  console.log('errors:'); assert(!errs.length, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
  await b.close(); console.log('ALL S7 TESTS PASSED');
})().catch(async e => { console.error('FAIL', e.message); process.exit(1); });
