/* v3.9.1 headless walkthrough (Princess Prep shared-skill item 7).
   Visits every level's start pad and every outdoor lesson ring, walks a short real-key step from the start,
   and fails on: blank or sky-only frames (pixel variance), asset 404s, WebGL warnings, or page errors.
   Known-missing lesson videos are ignored (the game has placeholder fact tours for those keys).
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8879/ [LEVELS=s1,s7] node tests/walkthrough-test.js */
const H = require('./harness-lib');
const { spawnSync } = require('child_process');
const LEVELS = (process.env.LEVELS || H.SIDS.join(',')).split(',');
const OUT = process.env.WALK_SHOTS || 'shots-harness/v3.9.1/walkthrough';
const flat = f => { const r = spawnSync('python3', ['-c', 'import sys;from PIL import Image,ImageStat;im=Image.open(sys.argv[1]).convert("RGB").resize((96,96));s=ImageStat.Stat(im);print(sum(s.stddev)/3)', f]); return parseFloat(r.stdout.toString()); };
const skyish = f => {
  const py = [
    'import sys',
    'from PIL import Image, ImageStat',
    'im = Image.open(sys.argv[1]).convert("RGB")',
    'w, h = im.size',
    'top = im.crop((0, 0, w, h // 3)).resize((64, 32))',
    'bot = im.crop((0, 2 * h // 3, w, h)).resize((64, 32))',
    'st, sb = ImageStat.Stat(top), ImageStat.Stat(bot)',
    'md = sum(abs(a - b) for a, b in zip(st.mean, sb.mean)) / 3',
    'contrast = sum(sb.stddev) / 3',
    'print("%.2f %.2f" % (md, contrast))'
  ].join('\n');
  const r = spawnSync('python3', ['-c', py, f]);
  const parts = r.stdout.toString().trim().split(/\s+/);
  return { md: parseFloat(parts[0] || '0'), contrast: parseFloat(parts[1] || '0') };
};

(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const p = t.p, failures = [], made = [];
  const badHttp = [];
  p.on('response', res => {
    const s = res.status(), u = res.url();
    if (s >= 400 && !/favicon|assets\/video\//.test(u)) badHttp.push(s + ' ' + u.replace(/[?#].*$/, '').slice(-80));
  });
  p.on('requestfailed', req => {
    const u = req.url(), err = (req.failure() && req.failure().errorText) || '';
    if (/favicon|assets\/video\//.test(u)) return;
    if (/net::ERR_ABORTED/.test(err)) return;
    badHttp.push('fail ' + err + ' ' + u.replace(/[?#].*$/, '').slice(-80));
  });
  const webgl = [];
  p.on('console', m => {
    const txt = m.text() || '';
    // Ignore SwiftShader screenshot noise ("GPU stall due to ReadPixels") — it is a performance note, not a shader error.
    if (/ReadPixels|GPU stall|GL_CLOSE_PATH_NV/i.test(txt)) return;
    if (/webgl|shader|THREE\.WebGLRenderer/i.test(txt) && /warn|error|fail/i.test(m.type() + ' ' + txt)) webgl.push(txt.slice(0, 180));
  });

  H.fs.mkdirSync(OUT, { recursive: true });

  for (const sid of LEVELS) {
    await t.enter(sid);
    // a real key walk from the start pad (W / ArrowUp is camera-forward)
    const start = await p.evaluate(() => ({ x: __world.pos.x, z: __world.pos.z }));
    await p.keyboard.down('ArrowUp'); await t.sleep(600); await p.keyboard.up('ArrowUp');
    const after = await p.evaluate(() => ({ x: __world.pos.x, z: __world.pos.z }));
    if (Math.hypot(after.x - start.x, after.z - start.z) < 0.3) failures.push(sid + ': ArrowUp from the start pad did not move her');
    await p.evaluate((x, z) => { __world.teleport(x, z); __world.faceCam(0); }, start.x, start.z);
    await t.sleep(400);
    const f0 = OUT + '/' + sid + '-start.png'; await t.shot(f0); made.push(f0);

    const rings = await p.evaluate(() => __world.rings().filter(r => r.zone === 'out' && /l\d+$/.test(r.id) && !/^mg-/.test(r.id)));
    for (const r of rings) {
      await p.evaluate((x, z) => { __world.teleport(x, z); __world.faceCam(0); }, r.x, r.z);
      await t.sleep(500);
      const f = OUT + '/' + sid + '-' + r.id.replace(/[^a-z0-9-]/gi, '') + '.png';
      await t.shot(f); made.push(f);
    }
    console.log(sid + ': start + ' + rings.length + ' lesson rings');
  }

  for (const f of made) {
    const s = flat(f);
    if (!(s > 8)) failures.push(f + ' looks blank or flat (spread ' + s + ')');
    const sk = skyish(f);
    if (sk.md < 6 && sk.contrast < 8) failures.push(f + ' looks sky-only (thirds differ by ' + sk.md + ', lower contrast ' + sk.contrast + ')');
  }
  if (t.errs.length) failures.push('page errors: ' + t.errs.slice(0, 4).join(' | '));
  if (webgl.length) failures.push('WebGL warnings: ' + webgl.slice(0, 3).join(' | '));
  if (badHttp.length) failures.push('asset HTTP errors: ' + [...new Set(badHttp)].slice(0, 4).join(' | '));

  await t.close();
  console.log(made.length + ' pictures in ' + OUT);
  if (failures.length) { console.log('\nWALKTHROUGH FAILED (' + failures.length + '):'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
  console.log('\nWALKTHROUGH TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
