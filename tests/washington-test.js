/* v3.10.1: one shared George Washington. Checks (a) the builder alone: single merged mesh, triangle budget, proportions vs the v3.10
   people, palette present; (b) in the game: exactly one Washington in Level 7 (1754 red Virginia Regiment) and Level 9 (shared blue and buff),
   none elsewhere, 36-person cap and 4 people draws kept, a contact shadow for him, he stands beside (not on) his ring; (c) the Level 7 dialogue
   shows the rendered portrait. Usage: NODE_PATH=/tmp/abrpg-puppeteer/node_modules BASE=http://localhost:8903/ node tests/washington-test.js */
const H = require('./harness-lib'); const puppeteer = require('puppeteer-core'); const { assert } = H;
const BASE = H.BASE;
(async () => {
  // (a) builder alone
  { const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
    const p = await b.newPage(); await p.setViewport({ width: 1024, height: 768 });
    for (const [variant, detail] of [['shared', 'world'], ['virginia1754', 'world'], ['shared', 'hero']]) {
      await p.goto(BASE + 'tests/gw-gallery.html?view=front&detail=' + detail + '&variant=' + variant + '&cb=' + Date.now(), { waitUntil: 'load' });
      await p.waitForFunction('window.__gw && window.__gw.ready', { timeout: 30000 });
      const g = await p.evaluate(() => window.__gw);
      console.log(variant + '/' + detail, JSON.stringify({ tris: g.tris, top: +g.top.toFixed(3), headRatio: +g.headRatio.toFixed(3), colors: g.colors }));
      assert(g.tris <= (detail === 'world' ? 10500 : 24000), variant + '/' + detail + ' triangles ' + g.tris + ' within budget');
      assert(g.top >= 1.8 && g.top <= 1.97 && g.bottom >= -0.01, 'total height with hat ' + g.top.toFixed(2) + ' m (about 6 ft 2 in plus hat), feet on the ground');
      assert(g.headRatio >= 0.14 && g.headRatio <= 0.19, 'head is ' + (1 / g.headRatio).toFixed(1) + ' heads tall (v3.10 people are about 6.6; not chibi, not tiny)');
      assert(g.calls <= 3, 'one body mesh (draw calls in the gallery ' + g.calls + ' incl. ground and shadow disc)');
      const c = g.colors;
      assert(c.skin > 50 && c.black > 100 && c.gold + c.silver > 20, 'skin, black hat, and trim are present');
      if (variant === 'shared') assert(c.navy > 300 && c.buff > 300 && c.cockade > 20 && c.redCoat === 0 && c.hair > 400 && c.auburn === 0, 'navy coat, buff waistcoat, red cockade, powdered white hair');
      else assert(c.redCoat > 400 && c.navy === 0 && c.cockade === 0 && c.auburn > 400 && c.auburn > c.hair, '1754 variant: red coat, no cockade, unpowdered reddish-brown hair');
    }
    await b.close(); }
  // (b) + (c) in the game
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const probe = () => t.p.evaluate(() => { const { L } = __world._dbg(); const pl = (L.lvl.people && L.lvl.people.placed) || [];
    return { n: pl.length, draws: L.lvl.people && L.lvl.people.draws, gws: pl.filter(r => r.role === 'washington'), shadows: L.lvl.contactShadows ? L.lvl.contactShadows.count : null, rings: __world.rings() }; });
  for (const sid of ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9']) {
    await t.enter(sid); const r = await probe();
    const want = sid === 's7' ? 'virginia1754' : sid === 's9' ? 'shared' : null;
    assert(r.n <= 36 && r.draws <= 4, sid + ': ' + r.n + ' people (cap 36), ' + r.draws + ' people draws (cap 4)');
    if (!want) { assert(r.gws.length === 0, sid + ': no Washington'); continue; }
    assert(r.gws.length === 1 && r.gws[0].pal === want && r.gws[0].kit === 'washington', sid + ': exactly one Washington (' + want + ')');
    assert(r.shadows === r.n + 1, sid + ': contact shadow discs ' + r.shadows + ' = people + hero');
    const ring = r.rings.find(x => x.id === (sid === 's7' ? 's7-washington' : 's9-washington9')) || r.rings.find(x => /washington/.test(x.id));
    const g = r.gws[0], d = ring ? Math.hypot(ring.x - g.x, ring.z - g.z) : null;
    console.log('  ring', ring && ring.id, 'distance to Washington', d && d.toFixed(2));
    assert(ring && d >= 1.8 && d <= 9, sid + ': he stands beside his ring (' + (d && d.toFixed(1)) + ' m), not on it');
    if (sid === 's7') {
      const rg = r.rings.find(x => x.id === 's7-washington'); await t.p.evaluate((x, z) => { __world.teleport(x, z); }, rg.x, rg.z); await t.sleep(900);
      await t.p.evaluate(() => __world.use()); await t.sleep(1200);
      const im = await t.p.evaluate(() => { const i = document.querySelector('.dlg-img'); return i ? { w: i.naturalWidth, src: i.getAttribute('src') } : null; });
      assert(im && im.w >= 200, 's7 dialogue shows the rendered Washington portrait (' + (im && im.src) + ', ' + (im && im.w) + ' px)');
    }
  }
  assert(t.errs.length === 0, 'no page errors' + (t.errs.length ? ': ' + t.errs.slice(0, 3).join(' | ') : ''));
  await t.close(); console.log('WASHINGTON TEST PASSED');
})().catch(e => { console.error(e.message || e); process.exit(1); });
