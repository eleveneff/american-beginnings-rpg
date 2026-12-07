/* v3.13 mini-game tiers, history gate and recap (targeted; run per game while iterating).
   Per game: Master locked before the first win; a Journeyman bot win with real keys that answers the history gate;
   Master opens after that win, is playable and wins with the same pay cap (practice 2 ⭐, no bonus); a wrong gate
   answer costs something and is tagged; Apprentice (easy) still wins; a careless loss shows a tagged recap.
   Usage: NODE_PATH=... BASE=http://localhost:8913/ GAMES=s1:stalk,s2:salmon [SHOTS=dir] node tests/mg-tiers-test.js */
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/', KEY = 'americanBeginningsRPG_v1', WKEY = 'americanBeginningsRPG_world';
const GAMES = (process.env.GAMES || 's1:stalk').split(',').map(x => x.split(':')), SHOTS = process.env.SHOTS || 'shots-harness/v3.14.0/mg';
const sleep = ms => new Promise(r => setTimeout(r, ms)); let fails = 0; const t0 = Date.now();
function check(c, m) { if (!c) { fails++; console.log('  FAIL -', m); } else console.log('  ok -', m); }
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); await p.setViewport({ width: 1180, height: 820 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|assets\/video\//.test(m.text() + ((m.location() || {}).url || ''))) errs.push(m.text()); });
  const go = async () => { await p.goto(BASE + '?cb=' + Date.now(), { waitUntil: 'domcontentloaded' }); await sleep(1200); await p.evaluate(() => { if (window.__world) __world.quiet = true; window.__mgGates = true; }); };
  const players = {}, sections = {}; for (const s of ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9']) { players[s] = { gender: 'girl', name: 'Eleanor' }; sections[s] = { attempts: 1, history: [], bestPct: 96, completed: true, correctCount: 30, gearEarned: 5, topics: {}, missed: {} }; }
  await go(); await p.evaluate((k, wk, s) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem(wk, JSON.stringify({ ver: 1, mode: 'walk', seenIntro: true, seen: { help: 1, help2: 1, help3: 1, help4: 1, help5: 1, help6: 1, help7: 1, help8: 1, help9: 1 } })); localStorage.setItem('americanBeginningsRPG_sound', JSON.stringify({ asked: true, on: false, vol: 0.8 })); }, KEY, WKEY, { version: 3, players, sections, owned: [], equip: {} }); await go();
  const enter = async sid => { await p.evaluate(() => { if (window.__world && __world.phase === 'active' && __world.exitLevel) __world.exitLevel(); }); await sleep(500); await p.evaluate(s => document.querySelector('.node[data-sid="' + s + '"]').click(), sid);
    const t = Date.now(); while (Date.now() - t < 60000) { if ((await p.evaluate(() => __world.phase)) === 'active' && (await p.evaluate(() => __world.level)) === sid) break; await sleep(200); } await sleep(800); await p.evaluate(() => __world.closeCard()); };
  const stars = () => p.evaluate(k => (JSON.parse(localStorage.getItem(k)).stars || {}).balance || 0, KEY);
  const card = () => p.evaluate(() => __mg.card() || '');
  // bot loop with real keys; answers the gate (right or wrong) by clicking a real answer button; snapshots once
  const run = async (lose, maxS, { right = true, shot = null, shotAt = 7 } = {}) => { const held = new Set(); const setKey = async (k, on) => { if (on && !held.has(k)) { held.add(k); await p.keyboard.down(k); } if (!on && held.has(k)) { held.delete(k); await p.keyboard.up(k); } };
    const ts = Date.now(); let ph = 'play', gated = 0, shotDone = !shot;
    while (Date.now() - ts < maxS * 1000) {
      const r = await p.evaluate(l => { if (__mg.phase === 'gate') return { ph: 'gate', g: __mg.gate }; if (__mg.phase !== 'play') return { ph: __mg.phase, card: __mg.card() }; const g = __mg.game(); return Object.assign({ ph: 'play' }, g && g.bot ? g.bot(l) : {}); }, lose);
      if (r.ph === 'gate') { for (const k of [...held]) { held.delete(k); await p.keyboard.up(k); }
        if (!gated && shot) await p.screenshot({ path: SHOTS + '/' + shot + '-gate.png' });
        gated++; await p.evaluate(ok => { const k = __mg.gate ? null : null; return __mg.answer(ok); }, right); await sleep(300);
        if (/Not quite|Right/.test(await card())) await p.keyboard.press('KeyE'); await sleep(300); continue; }
      if (r.ph !== 'play') { ph = r.ph; break; }
      if (!shotDone && (Date.now() - ts) / 1000 > shotAt) { shotDone = true; await p.screenshot({ path: SHOTS + '/' + shot + '.png' }); }
      await setKey('ArrowRight', r.x > 0.3); await setKey('ArrowLeft', r.x < -0.3); await setKey('ArrowUp', r.y > 0.3); await setKey('ArrowDown', r.y < -0.3);
      if (r.press) await p.keyboard.press('KeyE'); await sleep(25); }
    for (const k of [...held]) await p.keyboard.up(k); return { ph, secs: (Date.now() - ts) / 1000, gated }; };
  const open = async (sid, id) => { await p.evaluate((s, i) => __mg.open(s, i), sid, id); await sleep(1100); };
  for (const [sid, id] of GAMES) {
    console.log(sid + ':' + id); if ((await p.evaluate(() => __world.phase !== 'active' ? '' : __world.level)) !== sid) await enter(sid);
    await p.evaluate(rid => { const r = __world.rings().find(q => q.id === rid); __world.teleport(r.x, r.z); }, 'mg-' + sid + '-' + id); await sleep(500);
    // 1. Master locked
    await open(sid, id); const intro = await card();
    check(/🔒/.test(intro) && !(await p.evaluate(() => __mg.masterOpen())), id + ': Master is locked before the first win');
    await p.evaluate(() => __mg.setTier('master')); check((await p.evaluate(() => __mg.tier)) === 'journeyman', id + ': asking for Master while locked stays Journeyman');
    await p.screenshot({ path: SHOTS + '/' + id + '-intro.png' });
    // 2. Journeyman bot win, gate answered right
    const s0 = await stars(); await p.keyboard.press('KeyE'); await sleep(400);
    check((await p.evaluate(() => __mg.phase === 'play' && __mg.tier === 'journeyman' && __mg.easy === false)), id + ': E plays Journeyman (ctx.easy false)');
    let r = await run(false, 200, { right: true, shot: id + '-journeyman' }); await sleep(1600);
    check(r.ph === 'won', id + ': Journeyman bot wins with real keys (' + r.ph + ', ' + r.secs.toFixed(1) + ' s)'); check(r.gated === 1, id + ': the history gate showed once (' + r.gated + ')');
    if (id === 'letter') check(/politely refuses/.test(await card()), 'letter: the win text keeps the French refusal');
    check((await stars()) - s0 === 10, id + ': first win pays 10 ⭐'); check(/Try Master/.test(await card()), id + ': win card offers Master');
    await p.screenshot({ path: SHOTS + '/' + id + '-win.png' });
    await p.keyboard.press('Escape'); await sleep(500);
    // 3. Master opens, wrong gate answer is tagged, win pays practice only
    await open(sid, id); check(/Master/.test(await card()) && !/🔒/.test(await card()) && (await p.evaluate(() => __mg.masterOpen())), id + ': Master is open after the first win');
    await p.evaluate(() => [...document.querySelectorAll('#mg-card button')].find(x => /Master/.test(x.textContent)).click()); await sleep(500);
    check((await p.evaluate(() => __mg.phase === 'play' && __mg.tier === 'master' && __mg.ctx().master === true && __mg.easy === false)), id + ': Master plays (ctx.master true)');
    const s1 = await stars(); r = await run(false, 200, { right: false, shot: id + '-master', shotAt: 12 });
    const mm = await p.evaluate(() => __mg.misses); await sleep(1600);
    check(r.ph === 'won', id + ': Master bot wins (' + r.ph + ', ' + r.secs.toFixed(1) + ' s)'); check(mm && mm.gate === 1, id + ': a wrong gate answer is tagged (' + JSON.stringify(mm) + ')');
    if (id === 'letter') { const wc = await card(); check(/refus/i.test(wc) && !/withdr|French (left|leave the)|won the Ohio/i.test(wc.replace(/refuses? to leave|refused to leave/g, '')), 'letter: a rude answer still ends with the French refusing (no invented withdrawal)'); check(mm && mm.rude === 1, 'letter: the rude choice is tagged'); }
    check((await stars()) - s1 === 2, id + ': a Master win pays the normal 2 ⭐ practice (no bonus)');
    await p.keyboard.press('Escape'); await sleep(500);
    // 4. careless loss → recap, then Apprentice via the easy offer still wins
    await open(sid, id); await p.keyboard.press('KeyE'); await sleep(400);
    r = await run(true, 200); await sleep(1500); const lc = await card(), lm = await p.evaluate(() => __mg.misses);
    check(r.ph === 'lost', id + ': a careless player loses (' + r.ph + ', ' + r.secs.toFixed(1) + ' s)'); check(/Coach/.test(lc), id + ': lose card shows tagged coach\'s notes (' + JSON.stringify(lm) + ')');
    const EXPECT = { quadrant: 'wrongstar', letter: 'cold', heights: 'rock', canoe: 'arrow' }; if (EXPECT[id]) check(lm && lm[EXPECT[id]] > 0, id + ': the careless bot shows the new failure (' + EXPECT[id] + ')');
    if (id === 'quadrant') check(!/won/.test(r.ph), 'quadrant: sighting the wrong star never counts');
    await p.screenshot({ path: SHOTS + '/' + id + '-lose.png' });
    await p.keyboard.press('KeyE'); await sleep(500); await p.evaluate(() => __mg.cheatLose()); await sleep(1400);
    await p.evaluate(() => [...document.querySelectorAll('#mg-card button')].find(x => /easy/i.test(x.textContent)).click()); await sleep(500);
    check((await p.evaluate(() => __mg.tier === 'apprentice' && __mg.easy === true && __mg.ctx().easy === true)), id + ': Apprentice = easy mode (ctx.easy alias)');
    r = await run(false, 200); await sleep(1500); check(r.ph === 'won', id + ': Apprentice bot wins (' + r.ph + ', ' + r.secs.toFixed(1) + ' s)');
    await p.keyboard.press('Escape'); await sleep(500); check(!(await p.evaluate(() => __mg.active)), id + ': leaves cleanly');
  }
  check(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log('\n' + (fails ? fails + ' FAILED' : 'ALL PASSED') + ' in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
