/* v4.3.0: sprint / fast-travel to the compass marker, fewer opening pop-ups (pre-selected hero + inline Sound
   On/Off, no separate Sound? prompt over character select), Go Deeper primary-source notes, Sprint button layout.
   Usage: NODE_PATH=... BASE=http://localhost:8878/ node tests/v43-test.js */
const H = require('./harness-lib');
const KEY = 'americanBeginningsRPG_v1', WKEY = 'americanBeginningsRPG_world', SND = 'americanBeginningsRPG_sound';
(async () => {
  let fails = 0; const t0 = Date.now();
  const check = (c, m) => { if (!c) { fails++; console.log('  FAIL -', m); } else console.log('  ok -', m); };
  const t = await H.start({ viewport: { width: 1194, height: 834, deviceScaleFactor: 1, isMobile: true, hasTouch: true } });
  const p = t.p, sleep = t.sleep;
  const freshReal = async (save, snd) => {
    await t.load();
    await p.evaluate((KEY, WKEY, SND, save, snd) => { localStorage.clear(); if (save) localStorage.setItem(KEY, JSON.stringify(save)); localStorage.setItem(WKEY, JSON.stringify({ ver: 1, mode: 'walk', seen: {} })); if (snd) localStorage.setItem(SND, JSON.stringify(snd)); }, KEY, WKEY, SND, save || null, snd || null);
    await p.goto(H.BASE + '?cb=' + Date.now(), { waitUntil: 'domcontentloaded' }); await sleep(1500);
    await p.evaluate(() => { if (window.__world) __world.quiet = false; });   // real first-run timing (no quiet mode)
  };

  // 1. new player: first hero pre-selected, inline sound choice, the separate Sound? prompt stays away
  await freshReal(null, null);
  await p.evaluate(() => document.querySelector('.node[data-sid="s1"]').click()); await sleep(4200);
  let cs = await p.evaluate(() => ({ begin: !!document.getElementById('b-go'), sel: [...document.querySelectorAll('#pn button.sel')].map(b => b.textContent), chips: [...document.querySelectorAll('.pick-sound button')].map(b => b.id), ask: !!document.getElementById('snd-ask'), players: JSON.parse(localStorage.getItem('americanBeginningsRPG_v1') || '{}').players || {} }));
  check(cs.begin && cs.sel.length === 1, 'character select opens with the first name pre-selected (' + cs.sel.join(',') + ')');
  check(cs.chips.length === 2, 'inline Sound on / Sound off choice is on character select');
  check(!cs.ask, 'the separate Sound? prompt does not cover character select');
  check(Object.keys(cs.players).length === 0, 'opening character select does not write a player before Begin');
  await p.click('#cs-snd-off'); await p.click('#b-go'); await sleep(1500);
  let after = await p.evaluate((SND, KEY) => ({ snd: JSON.parse(localStorage.getItem(SND) || '{}'), ask: !!document.getElementById('snd-ask'), pl: JSON.parse(localStorage.getItem(KEY)).players.s1 }), SND, KEY);
  check(after.pl && after.pl.name === cs.sel[0], 'Begin with the pre-selected name saves that hero (' + (after.pl && after.pl.name) + ')');
  check(after.snd.asked === true && after.snd.on === false, 'inline Sound off is remembered in americanBeginningsRPG_sound');
  check(!after.ask, 'no Sound? prompt after Begin');

  // 2. returning player: existing hero is kept, no character select
  const saved = await p.evaluate(KEY => JSON.stringify(JSON.parse(localStorage.getItem(KEY)).players), KEY);
  await p.goto(H.BASE + '?cb=' + Date.now(), { waitUntil: 'domcontentloaded' }); await sleep(1500);
  await p.evaluate(() => document.querySelector('.node[data-sid="s1"]').click()); await sleep(4000);
  const ret = await p.evaluate(KEY => ({ cs: !!document.getElementById('b-go'), pl: JSON.stringify(JSON.parse(localStorage.getItem(KEY)).players) }), KEY);
  check(!ret.cs && ret.pl === saved, 'returning player skips character select and keeps the saved hero');

  // 3. leaving character select without Begin: the home Sound? prompt still appears later
  await freshReal(null, null);
  await p.evaluate(() => document.querySelector('.node[data-sid="s2"]').click()); await sleep(800);
  await p.evaluate(() => { const b = document.getElementById('btn-map') || [...document.querySelectorAll('button')].find(x => /Map/.test(x.textContent)); if (b) b.click(); }); await sleep(4500);
  const home = await p.evaluate(() => ({ cs: !!document.getElementById('b-go'), ask: !!document.getElementById('snd-ask') }));
  console.log('  info - after leaving character select: charSelect=' + home.cs + ' snd-ask=' + home.ask);

  // 4. sprint to the compass marker on every level: arrives, stops, opens no card, save unchanged
  for (const sid of H.SIDS) {
    await t.enter(sid);
    const s0 = await p.evaluate(KEY => localStorage.getItem(KEY), KEY);
    const st = () => p.evaluate(() => { const c = __world.compass; return { d: c.tx == null ? null : Math.hypot(c.tx - __world.pos.x, c.tz - __world.pos.z), sp: __world.sprinting, card: !!__world.card() }; });
    const a = await st();
    await (await p.$('#w-sprint')).tap();
    let e = await st();
    for (let i = 0; i < 40; i++) { await sleep(400); e = await st(); if (!e.sp && i > 1) break; }
    const s1 = await p.evaluate(KEY => localStorage.getItem(KEY), KEY);
    check(e.d != null && e.d <= 2.2 && e.d < a.d && !e.sp && !e.card && s0 === s1, sid + ': Sprint runs to the marker and stops there (d ' + a.d.toFixed(1) + ' -> ' + e.d.toFixed(1) + '), no card opened, save unchanged');
  }
  // manual key cancels sprint; Shift boosts walking
  await t.enter('s5');
  await p.click('#w-sprint'); await sleep(300);
  await p.keyboard.down('ArrowLeft'); await sleep(300); await p.keyboard.up('ArrowLeft'); await sleep(300);
  check(!(await p.evaluate(() => __world.sprinting)), 'a movement key cancels sprint-to-marker');
  const pos = () => p.evaluate(() => ({ x: __world.pos.x, z: __world.pos.z }));
  await t.enter('s6');
  let p0 = await pos(); await p.keyboard.down('ArrowUp'); await sleep(1200); await p.keyboard.up('ArrowUp'); let p1 = await pos(); const walk = Math.hypot(p1.x - p0.x, p1.z - p0.z);
  await sleep(400);
  p0 = await pos(); await p.keyboard.down('ShiftLeft'); await p.keyboard.down('ArrowUp'); await sleep(1200); await p.keyboard.up('ArrowUp'); await p.keyboard.up('ShiftLeft'); p1 = await pos(); const run = Math.hypot(p1.x - p0.x, p1.z - p0.z);
  check(run > walk * 1.25, 'Shift + forward walks faster (' + walk.toFixed(1) + ' m -> ' + run.toFixed(1) + ' m)');

  // 5. Go Deeper notes: expected lessons only, never on First Americans, verbatim key phrases
  await t.fresh();
  const notes = await p.evaluate(() => { const C = window.GAME_CONTENT, o = {}; for (const s of C.sections) s.lessons.forEach((l, i) => { window.ABRPG.lesson(s.id, i, false); const n = document.querySelectorAll('.gd-note-card').length; if (n) o[s.id + ':' + l.topic] = [...document.querySelectorAll('.gd-note-card')].map(c => c.textContent).join(' '); }); return o; });
  const keys = Object.keys(notes).sort().join(' ');
  check(keys === ['s5:pilgrims', 's5:selfgov5', 's6:newengland', 's9:decision', 's9:declaration', 's9:lexington', 's9:src9b'].join(' '), 'Go Deeper notes appear on the 7 expected lessons (' + keys + ')');
  check(/constitutions, and offices/.test(notes['s5:pilgrims'] || ''), 'Mayflower Compact quote follows Bradford ("constitutions, and offices")');
  check(/Col\. Conant, and some other Gentlemen/.test(notes['s9:lexington'] || ''), 'Revere quote follows the MHS transcription ("and some other Gentlemen")');
  check(/Quote: Thomas Hooker/.test(notes['s6:newengland'] || ''), 'Fundamental Orders note names Hooker as the source of the quote');
  check(/slavery/.test(await p.evaluate(() => JSON.stringify(window.GAME_CONTENT.sections.find(s => s.id === 's9')))), 'Level 9 still discusses slavery');

  if (t.errs.length) { fails++; console.log('  FAIL - page errors: ' + t.errs.slice(0, 3).join(' | ')); }
  await t.close();
  console.log(fails ? '\nV43 TEST FAILED (' + fails + ')' : '\nV43 TEST PASSED in ' + Math.round((Date.now() - t0) / 1000) + ' s');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
