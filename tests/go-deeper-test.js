/* v3.10: optional Go deeper YouTube links.
   - No First Americans lesson (s1, s2) has the button.
   - Every link is https://www.youtube.com/watch?v=<11-char id>, target=_blank, rel=noopener.
   - The 17 verified IDs are all present, and no other IDs sneak in.
   Usage: NODE_PATH=... BASE=http://localhost:8891/ node tests/go-deeper-test.js */
const H = require('./harness-lib');
const YT = /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/;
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
  const r = await t.p.evaluate(() => {
    const C = window.GAME_CONTENT, out = { lessons: [], ids: [], errors: [] };
    if (!C || !C.sections) return { errors: ['GAME_CONTENT missing'] };
    if (C.goDeeper && (C.goDeeper.s1 || C.goDeeper.s2)) out.errors.push('goDeeper registry includes First Americans');
    (C.sections || []).forEach(s => {
      (s.lessons || []).forEach((l, i) => {
        if (typeof ABRPG.lesson !== 'function') { out.errors.push('ABRPG.lesson missing'); return; }
        ABRPG.lesson(s.id, i, false);
        const box = document.querySelector('.go-deeper');
        const links = Array.from(document.querySelectorAll('.go-deeper a')).map(a => ({
          href: a.getAttribute('href') || '', target: a.getAttribute('target') || '',
          rel: a.getAttribute('rel') || '', yt: a.getAttribute('data-yt') || ''
        }));
        out.lessons.push({ sid: s.id, i: i, title: l.title, topic: l.topic || '', n: links.length, links: links, has: !!box });
        links.forEach(x => { if (x.yt) out.ids.push(x.yt); });
      });
    });
    return out;
  });
  const failures = [];
  if (t.errs.length) failures.push('page errors: ' + t.errs.slice(0, 3).join(' | '));
  if (r.errors && r.errors.length) r.errors.forEach(e => failures.push(e));
  const bySid = {};
  (r.lessons || []).forEach(L => {
    bySid[L.sid] = (bySid[L.sid] || 0) + L.n;
    if (L.sid === 's1' || L.sid === 's2') {
      if (L.has || L.n) failures.push(L.sid + ' lesson ' + (L.i + 1) + ' (' + L.title + ') has a Go deeper button');
    }
    L.links.forEach(a => {
      if (!YT.test(a.href)) failures.push('bad href on ' + L.sid + ' ' + L.title + ': ' + a.href);
      if (a.target !== '_blank') failures.push('missing target=_blank on ' + a.href);
      if (!/\bnoopener\b/.test(a.rel)) failures.push('missing rel=noopener on ' + a.href);
    });
  });
  const got = Array.from(new Set(r.ids || []));
  EXPECTED.forEach(id => { if (!got.includes(id)) failures.push('missing verified id ' + id); });
  got.forEach(id => { if (!EXPECTED.includes(id)) failures.push('unexpected id ' + id); });
  if (got.length !== EXPECTED.length) failures.push('expected ' + EXPECTED.length + ' unique ids, found ' + got.length);
  console.log('Go deeper counts by section: ' + JSON.stringify(bySid));
  console.log('Unique YouTube ids: ' + got.length);
  const battle = (r.lessons || []).find(L => L.links.some(a => a.yt === 'iw_kwE5inEI'));
  if (battle) {
    const html = await t.p.evaluate((sid, i) => { ABRPG.lesson(sid, i, false); return document.querySelector('.go-deeper-note') && document.querySelector('.go-deeper-note').textContent; }, battle.sid, battle.i);
    if (!html || !/battle scenes/i.test(html)) failures.push('We Fight to Be Free is missing a battle-scenes note');
    else console.log('battle-scenes note: ' + html);
  } else failures.push('We Fight to Be Free link not found');
  await t.close();
  if (failures.length) { console.log('\nGO DEEPER TEST FAILED (' + failures.length + '):'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
  console.log('\nGO DEEPER TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
