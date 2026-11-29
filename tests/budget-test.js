/* v3.4.3 renderer budget test (standard base A-series iPad is the target device). On every level, at the start spot and 7 other spots (rings spread across the map),
   at the iPad landscape size, it reads the renderer's own counters (renderer.info) for the frame that was just drawn and gates:
     draw calls <= 260 and triangles <= 220 000 (the iPad budget from the graphics plan), and no more than 120% of tests/budget-baseline.json (re-measured from live v3.9.0 at the start of v3.9.1; re-measure again after each later stage goes live)
     (draw calls, triangles, geometries, textures). A new stage that adds sky, water or landmarks must stay inside both.
   fps is logged for information only: the test Chrome draws in software (SwiftShader) at about 15–20 fps, so a ~50 fps fail gate would false-fail every run.
     On a real iPad, Auto already steps pixel ratio, shadows, ink and motes toward 40–56 fps. Re-measure budget-baseline.json from the live build after each stage that ships.
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ [LEVELS=s1,s7] [UPDATE=1 to rewrite the baseline] node tests/budget-test.js */
const H = require('./harness-lib');
const LEVELS = (process.env.LEVELS || H.SIDS.join(',')).split(','), CALLS_MAX = 260, TRIS_MAX = 220000, GROW = 1.2;
const BASE_FILE = __dirname + '/budget-baseline.json';
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL }); const p = t.p, sleep = t.sleep;
  const baseline = H.fs.existsSync(BASE_FILE) ? JSON.parse(H.fs.readFileSync(BASE_FILE, 'utf8')) : {}, now = {}, failures = [];
  for (const sid of LEVELS) {
    await t.enter(sid);
    const spots = await p.evaluate(() => { const rg = __world.rings().filter(r => r.zone === 'out' && !/^mg-/.test(r.id)), pick = [{ x: __world.pos.x, z: __world.pos.z, name: 'start' }];
      for (let i = 0; i < 7; i++) { const r = rg[Math.min(rg.length - 1, Math.floor((i + 0.5) * rg.length / 7))]; pick.push({ x: r.x, z: r.z, name: r.id }); } return pick; });
    const res = { calls: 0, tris: 0, geometries: 0, textures: 0, fps: [], dpr: null, worst: null };
    for (const s of spots) {
      await p.evaluate((x, z) => { __world.teleport(x, z); __world.faceCam(0); }, s.x, s.z); await sleep(1300);
      const o = await p.evaluate(() => { const { renderer, L } = __world._dbg(), i = __world.info(); return { calls: i.calls, tris: i.tris, dpr: i.dpr, g: renderer.info.memory.geometries, tx: renderer.info.memory.textures, fps: L.fps && L.fps.last }; });
      if (o.calls > res.calls) { res.calls = o.calls; res.worst = s.name; } res.tris = Math.max(res.tris, o.tris); res.geometries = Math.max(res.geometries, o.g); res.textures = Math.max(res.textures, o.tx); res.dpr = o.dpr; if (o.fps) res.fps.push(+o.fps.toFixed(1)); }
    const fps = res.fps.slice(1).sort((a, b) => a - b); res.fpsMedian = fps.length ? fps[Math.floor(fps.length / 2)] : null; delete res.fps; now[sid] = res;
    const b = baseline[sid]; const msgs = [];
    if (res.calls > CALLS_MAX) msgs.push('draw calls ' + res.calls + ' > ' + CALLS_MAX); if (res.tris > TRIS_MAX) msgs.push('triangles ' + res.tris + ' > ' + TRIS_MAX);
    if (b && !process.env.UPDATE) for (const k of ['calls', 'tris', 'geometries', 'textures']) if (res[k] > Math.ceil(b[k] * GROW)) msgs.push(k + ' ' + res[k] + ' > 120% of the baseline ' + b[k]);
    console.log('Level ' + sid + ': draw calls ' + res.calls + ' (worst at ' + res.worst + '), triangles ' + res.tris + ', geometries ' + res.geometries + ', textures ' + res.textures + ', dpr ' + res.dpr + ', fps ~' + res.fpsMedian + ' (info only)' + (b ? ' | baseline ' + b.calls + ' / ' + b.tris : ' | no baseline') + (msgs.length ? '  FAIL: ' + msgs.join('; ') : ''));
    msgs.forEach(m => failures.push(sid + ': ' + m));
  }
  if (t.errs.length) failures.push('page errors: ' + t.errs.slice(0, 3).join(' | '));
  if (process.env.UPDATE) { H.fs.writeFileSync(BASE_FILE, JSON.stringify(Object.assign(baseline, now), null, 1)); console.log('baseline written: ' + BASE_FILE); }
  await t.close();
  if (failures.length) { console.log('\nBUDGET TEST FAILED (' + failures.length + '):'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
  console.log('\nBUDGET TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
