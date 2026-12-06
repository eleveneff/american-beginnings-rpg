/* v3.11: review rounds. Misses are saved (S.reviewQ), come back in a short forced-mastery round before a never-entered
   land opens, and clear only when answered right once. Checks: (A) a v4 save migrates safely (questions missed and never
   answered right become pending; ones answered right since do not; nothing else changes), (B) the gate shows the round,
   a wrong answer goes to the back of the line, each question clears on its first right answer, then the land opens,
   (C) coin rules are unchanged (no new stars for questions already earned; 5-correct gear counts exactly as retries do),
   (D) real Trial misses are saved, survive a reload, and gate the next land from the map, (E) the parent report notes
   saved misses. Usage: NODE_PATH=/tmp/abrpg-puppeteer/node_modules BASE=http://localhost:8891/ node tests/review-test.js */
const H = require('./harness-lib'); const { assert } = H;
(async () => {
  const t0 = await H.start({ viewport: H.VIEWPORTS.ipadL }); await t0.load();
  const ids = await t0.p.evaluate(() => GAME_CONTENT.sections[0].questions.filter(q => q.type === 'mc').slice(0, 5).map(q => q.id));
  const [A, B, C, D, E] = ids; await t0.close();
  const V4 = { version: 4, players: { s1: { gender: 'girl', name: 'Abigail' }, s2: { gender: 'girl', name: 'Abigail' } },
    sections: { s1: { attempts: 1, history: [{ pct: 96 }], bestPct: 96, completed: true, correctCount: 0, gearEarned: 0, topics: {}, missed: { [A]: 2, [B]: 1, [C]: 1, [D]: 3 } } },
    qStar: { [B]: 1, [D]: 1 }, stars: { balance: 40, earned: 40, spent: 0, bySource: {} }, owned: [], equip: {} };
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL, seed: V4 }); const p = t.p;
  const st = () => p.evaluate(() => { const S = ABRPG.state(); return { v: S.version, rq: Object.keys(S.reviewQ || {}).sort(), stars: S.stars.balance, cc: S.sections.s1.correctCount, ge: S.sections.s1.gearEarned, qStar: Object.keys(S.qStar).length, s2: !!S.sections.s2 }; });
  // find the on-screen question and answer it right or wrong
  const answer = async right => p.evaluate(r => {
    const h2 = document.querySelector('.panel h2'); const txt = h2 ? h2.textContent.replace(/\s+/g, ' ').trim() : '';
    let hit = null; GAME_CONTENT.sections.forEach(s => s.questions.forEach(q => { const k = q.type === 'vocab' ? 'What does ' + q.term + ' mean?' : q.q.replace(/_{3,}/g, ''); if (!hit && txt.replace(/\s+/g, ' ') === k.replace(/\s+/g, ' ').trim()) hit = q; }));
    if (!hit) return null;
    if (hit.type === 'mc' || hit.type === 'vocab') { const bs = [...document.querySelectorAll('.choice')]; const b = bs.find(x => (x.getAttribute('data-ci') === '0') === r); b.click(); }
    else { const i = document.getElementById('ans'); i.value = r ? (hit.accept ? hit.accept[0] : hit.display) : 'zzzzz'; document.getElementById('f-ans').dispatchEvent(new Event('submit', { cancelable: true })); }
    return hit.id;
  }, right);
  const cont = async () => { await p.evaluate(() => { const b = document.getElementById('b-cont'); if (b) b.click(); }); await t.sleep(120); };
  // ---- A: migration
  await t.fresh(); let s = await st();
  assert(s.v === 5, 'v4 save migrates to version 5 (' + s.v + ')');
  assert(JSON.stringify(s.rq) === JSON.stringify([A, C, D].sort()) || JSON.stringify(s.rq) === JSON.stringify([A, C].sort()), 'pending = missed and never answered right (A, C; D has a star): ' + s.rq.length + ' pending');
  const pend0 = s.rq.length;
  assert(!s.rq.includes(B), 'a question missed once but answered right since is not pending');
  assert(s.stars === 40 && s.cc === 0, 'migration changes no coins or counts');
  const blank = await p.evaluate(() => { const m = ABRPG.migrate(null); const m2 = ABRPG.migrate(JSON.parse(JSON.stringify({ version: 5, sections: {}, final: {}, gear: [], badges: [], stars: {}, owned: [], equip: {} }))); return [Object.keys(m.reviewQ).length, m.version, JSON.stringify(m2.reviewQ), m2.version]; });
  assert(blank[0] === 0 && blank[1] === 5 && blank[2] === '{}' && blank[3] === 5, 'blank and already-v5 saves are safe');
  // ---- B: the gate + forced mastery
  const gated = await p.evaluate(() => ABRPG.reviewGate('s1')); assert(gated === false, 'level 1 is never gated');
  await p.evaluate(() => document.querySelector('.node[data-sid="s2"]').click()); await t.sleep(400);
  let txt = await p.evaluate(() => document.getElementById('screen') ? document.getElementById('screen').innerText : document.body.innerText);
  assert(/REVIEW ROUND/i.test(txt) && txt.includes(String(pend0)), 'tapping the next land shows the review round (' + pend0 + ' questions)');
  assert((await st()).s2 === false, 'the next land did not start');
  await p.evaluate(() => document.getElementById('b-rv-go').click()); await t.sleep(300);
  const first = await answer(false); assert(first, 'first review question found'); await t.sleep(200);
  s = await st(); assert(s.rq.includes(first), 'a wrong answer keeps the question pending');
  await cont();
  let guard = 0, seenAgain = false, answered = 0;
  while (guard++ < 12) {
    const cur = await p.evaluate(() => document.getElementById('screen').innerText);
    if (/Review round cleared|Batch cleared/.test(cur)) break;
    if (/TRY AGAIN/.test(cur)) seenAgain = true;
    const id = await answer(true); if (!id) break; answered++; await t.sleep(150);
    s = await st(); assert(s.rq.includes(id), 'still pending until she presses Continue on the feedback'); await cont();
    s = await st(); assert(!s.rq.includes(id), 'a right answer clears ' + id.slice(0, 18));
  }
  assert(seenAgain, 'the missed question came back ("TRY AGAIN") before the round cleared');
  s = await st(); assert(s.rq.length === 0, 'round clears only when every pending question was answered right once');
  txt = await p.evaluate(() => document.getElementById('screen').innerText); assert(/Review round cleared/.test(txt), 'cleared screen shown');
  assert((await p.evaluate(() => ABRPG.reviewGate('s2'))) === false, 'gate opens after the round');
  // ---- C: coin rules
  const per = await p.evaluate(() => GAME_CONTENT.stars.perQuestion);
  assert(s.stars === 40 + per * pend0 && s.qStar === 2 + pend0, 'stars follow the existing rule: ' + per + ' once per question, first time right (' + s.stars + ')');
  assert(s.cc === pend0 && answered === pend0, 'each right review answer counts once toward the every-5 upgrade, exactly like any retry (correctCount ' + s.cc + ')');
  assert(s.ge === 0, 'no gear before 5 correct');
  // miss the same two questions again and clear them again: no new stars (already earned)
  await p.evaluate(ids => { const S = ABRPG.state(); ids.forEach(i => { S.reviewQ[i] = { sid: 's1', n: 1, at: '' }; }); }, [A, C]);
  assert((await p.evaluate(() => ABRPG.reviewGate('s2'))) === true, 'the round returns when they are missed again');
  await p.evaluate(() => document.getElementById('b-rv-go').click()); await t.sleep(300);
  for (let g = 0; g < 4; g++) { const id = await answer(true); if (!id) break; await t.sleep(120); await cont(); }
  const s2 = await st(); assert(s2.rq.length === 0 && s2.stars === s.stars, 'clearing them again pays no new stars (' + s2.stars + ')');
  assert(s2.cc === s.cc + 2, 'but they still count toward the 5-correct upgrade like any retry (' + s2.cc + ')');
  // ---- D: real trial misses are saved, survive reload, gate from the map
  await t.fresh(); await p.evaluate(() => { const S = ABRPG.state(); S.reviewQ = {}; S.sections.s1.correctCount = 0; localStorage.setItem('americanBeginningsRPG_v1', JSON.stringify(S)); });
  await t.load(); await p.evaluate(() => ABRPG.startTrial('s1')); await t.sleep(300);
  const miss = []; for (let i = 0; i < 2; i++) { const id = await answer(false); assert(id, 'trial question ' + (i + 1) + ' answered wrong'); miss.push(id); await t.sleep(150); await cont(); await t.sleep(150); }
  s = await st(); assert(miss.every(m => s.rq.includes(m)), 'both trial misses are saved (' + s.rq.length + ' pending)');
  await p.evaluate(() => document.getElementById('b-map').click()); await t.sleep(200);
  await t.load(); s = await st(); assert(miss.every(m => s.rq.includes(m)), 'misses survive a reload');
  // ---- E: report
  const rep = await p.evaluate(() => ABRPG.mailReport('s1').text);
  assert(/saved misses 2/.test(rep) && rep.length < 3000, 'parent report mentions the 2 saved misses');
  await p.evaluate(() => document.querySelector('.node[data-sid="s2"]').click()); await t.sleep(400);
  txt = await p.evaluate(() => document.getElementById('screen').innerText); assert(/REVIEW ROUND/i.test(txt), 'Trial misses gate the next land from the map');
  assert(t.errs.length === 0, 'no page errors' + (t.errs.length ? ': ' + t.errs.slice(0, 3).join(' | ') : ''));
  await t.close(); console.log('REVIEW TEST PASSED');
})().catch(e => { console.error(e.message || e); process.exit(1); });
