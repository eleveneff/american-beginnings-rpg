/* v3.10: optional Go deeper YouTube videos.
   - No First Americans lesson (s1, s2) has the button.
   - Every button has an 11-character data-yt id from the verified list.
   - The in-game modal opens and closes, restores the 3D world, and offers a
     well-formed Open on YouTube fallback (https://www.youtube.com/watch?v=<id>,
     target=_blank, rel=noopener).
   - app.js contains setPlaybackRate(1.25) in onReady and on the first PLAYING
     state, plus youtube-nocookie.com / enablejsapi / playsinline / rel=0.
   Usage: NODE_PATH=... BASE=http://localhost:8891/ node tests/go-deeper-test.js */
const H = require('./harness-lib');
const YT = /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/;
const ID = /^[\w-]{11}$/;
const EXPECTED = [
  'ux54IJ06uHg', 'ROKlajKmJTA',
  'a33Fuz8wKDA', '_Ary51tmXgM', 'WYGLv_prbFM',
  'DTaZQC5oKYE', 'mnMb3q8sFfI', '0Ht2HpQRkns', 'qH7KRuW7E3o',
  'itV7bU66F6A', 'tHEF7_tmB9k', 'q8VMrSspbpA', 'anW1Ta3rAeY',
  '0JLvRJzvOic', 'oWpGe47SWNU', 'btHtBi02cKs', 'iw_kwE5inEI'
];

(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  await t.fresh();
  const failures = [];

  const src = await t.p.evaluate(async () => (await fetch('app.js')).text());
  const rateHits = src.match(/setPlaybackRate\(\s*1\.25\s*\)/g) || [];
  if (rateHits.length < 2) failures.push('setPlaybackRate(1.25) should appear in onReady and on first PLAYING (found ' + rateHits.length + ')');
  if (!/onReady/.test(src) || !/PlayerState\.PLAYING/.test(src)) failures.push('rate hooks should be onReady and YT.PlayerState.PLAYING');
  if (!/youtube-nocookie\.com/.test(src)) failures.push('player host should be youtube-nocookie.com');
  if (!/enablejsapi:\s*1/.test(src)) failures.push('playerVars.enablejsapi should be 1');
  if (!/playsinline:\s*1/.test(src)) failures.push('playerVars.playsinline should be 1');
  if (!/rel:\s*0/.test(src)) failures.push('playerVars.rel should be 0');
  console.log('Rate / iframe API code: ' + rateHits.length + ' setPlaybackRate(1.25) calls, nocookie=' + /youtube-nocookie\.com/.test(src));

  const r = await t.p.evaluate(() => {
    const C = window.GAME_CONTENT, out = { lessons: [], ids: [], errors: [] };
    if (!C || !C.sections) return { errors: ['GAME_CONTENT missing'] };
    if (C.goDeeper && (C.goDeeper.s1 || C.goDeeper.s2)) out.errors.push('goDeeper registry includes First Americans');
    (C.sections || []).forEach(s => {
      (s.lessons || []).forEach((l, i) => {
        if (typeof ABRPG.lesson !== 'function') { out.errors.push('ABRPG.lesson missing'); return; }
        ABRPG.lesson(s.id, i, false);
        const box = document.querySelector('.go-deeper');
        const btns = Array.from(document.querySelectorAll('.go-deeper-btn')).map(a => ({
          yt: a.getAttribute('data-yt') || '', tag: a.tagName
        }));
        out.lessons.push({ sid: s.id, i: i, title: l.title, topic: l.topic || '', n: btns.length, btns: btns, has: !!box });
        btns.forEach(x => { if (x.yt) out.ids.push(x.yt); });
      });
    });
    return out;
  });
  if (t.errs.length) failures.push('page errors: ' + t.errs.slice(0, 3).join(' | '));
  if (r.errors && r.errors.length) r.errors.forEach(e => failures.push(e));
  const bySid = {};
  (r.lessons || []).forEach(L => {
    bySid[L.sid] = (bySid[L.sid] || 0) + L.n;
    if (L.sid === 's1' || L.sid === 's2') {
      if (L.has || L.n) failures.push(L.sid + ' lesson ' + (L.i + 1) + ' (' + L.title + ') has a Go deeper button');
    }
    L.btns.forEach(a => {
      if (!ID.test(a.yt)) failures.push('bad data-yt on ' + L.sid + ' ' + L.title + ': ' + a.yt);
    });
  });
  const got = Array.from(new Set(r.ids || []));
  EXPECTED.forEach(id => { if (!got.includes(id)) failures.push('missing verified id ' + id); });
  got.forEach(id => { if (!EXPECTED.includes(id)) failures.push('unexpected id ' + id); });
  if (got.length !== EXPECTED.length) failures.push('expected ' + EXPECTED.length + ' unique ids, found ' + got.length);
  console.log('Go deeper counts by section: ' + JSON.stringify(bySid));
  console.log('Unique YouTube ids: ' + got.length);

  const battle = (r.lessons || []).find(L => L.btns.some(a => a.yt === 'iw_kwE5inEI'));
  if (battle) {
    const html = await t.p.evaluate((sid, i) => { ABRPG.lesson(sid, i, false); return document.querySelector('.go-deeper-note') && document.querySelector('.go-deeper-note').textContent; }, battle.sid, battle.i);
    if (!html || !/battle scenes/i.test(html)) failures.push('We Fight to Be Free is missing a battle-scenes note');
    else console.log('battle-scenes note: ' + html);
  } else failures.push('We Fight to Be Free button not found');

  // Modal open / close / world restore: open s3 Columbus from a lesson ring.
  await t.enter('s3');
  const walkPhase = await t.p.evaluate(() => __world.phase);
  if (walkPhase !== 'active') failures.push('expected walk phase active before the lesson, got ' + walkPhase);
  const opened = await t.p.evaluate(() => {
    if (typeof __world.openLesson !== 'function') return { ok: false, why: 'openLesson hook missing' };
    const s = GAME_CONTENT.sections.find(x => x.id === 's3');
    const i = s.lessons.findIndex(l => l.topic === 'columbus');
    if (i < 0) return { ok: false, why: 'columbus lesson missing' };
    __world.openLesson('s3', i);
    return { ok: true, i };
  });
  if (!opened.ok) failures.push(opened.why);
  else {
    await t.sleep(400);
    const mid = await t.p.evaluate(() => {
      const btn = document.querySelector('.go-deeper-btn');
      const phase = __world.phase;
      const calls = __world.info && __world.info().calls;
      if (!btn) return { ok: false, why: 'no Go deeper button on s3-l2', phase, calls };
      btn.click();
      const modal = document.getElementById('modal');
      const open = modal && !modal.classList.contains('hidden');
      const player = document.getElementById('go-deeper-player');
      const a = document.querySelector('.go-deeper-fallback a');
      return {
        ok: true, phase, calls, open: !!open, hasPlayer: !!player,
        href: a && a.getAttribute('href') || '', target: a && a.getAttribute('target') || '',
        rel: a && a.getAttribute('rel') || '', yt: btn.getAttribute('data-yt') || ''
      };
    });
    if (!mid.ok) failures.push(mid.why);
    else {
      if (mid.phase !== 'panel') failures.push('world should be in panel (paused) while the lesson/modal is open, got ' + mid.phase);
      if (!mid.open) failures.push('Go deeper modal did not open');
      if (!mid.hasPlayer) failures.push('modal is missing #go-deeper-player');
      if (!YT.test(mid.href)) failures.push('bad Open on YouTube href: ' + mid.href);
      if (mid.target !== '_blank') failures.push('Open on YouTube missing target=_blank');
      if (!/\bnoopener\b/.test(mid.rel)) failures.push('Open on YouTube missing rel=noopener');
      if (mid.yt && mid.href && mid.href.indexOf(mid.yt) < 0) failures.push('fallback href does not match data-yt');
      console.log('Modal open: phase=' + mid.phase + ' href=' + mid.href);

      const after = await t.p.evaluate(() => {
        ABRPG.closeModal();
        const modal = document.getElementById('modal');
        const hidden = !modal || modal.classList.contains('hidden');
        const leftover = !!(document.querySelector('#modal iframe') || document.getElementById('go-deeper-player'));
        const lesson = !!document.querySelector('.go-deeper, .panel h2');
        const phase = __world.phase;
        return { hidden, leftover, lesson, phase };
      });
      if (!after.hidden) failures.push('modal did not close');
      if (after.leftover) failures.push('player was not stopped/removed on close');
      if (!after.lesson) failures.push('lesson panel was lost when the modal closed');
      if (after.phase !== 'panel') failures.push('world should stay in panel (lesson still open) after close, got ' + after.phase);
      console.log('Modal close: hidden=' + after.hidden + ' leftover=' + after.leftover + ' phase=' + after.phase);

      await t.p.evaluate(() => __world.resume());
      await t.sleep(400);
      const back = await t.p.evaluate(() => ({ phase: __world.phase, modalHidden: document.getElementById('modal').classList.contains('hidden') }));
      if (back.phase !== 'active') failures.push('world did not resume to active after leaving the lesson, got ' + back.phase);
      if (!back.modalHidden) failures.push('modal still open after resume');
      console.log('World restored: phase=' + back.phase);
    }
  }

  if (t.errs.length) {
    const extra = t.errs.slice(0, 3).join(' | ');
    if (!failures.some(f => f.indexOf(extra) >= 0)) failures.push('page errors: ' + extra);
  }
  await t.close();
  if (failures.length) { console.log('\nGO DEEPER TEST FAILED (' + failures.length + '):'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
  console.log('\nGO DEEPER TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
