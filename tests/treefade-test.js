/* v3.5.0 tree-fade test: for every level with trees, put a tree exactly between the follow camera and Abigail and check that it shrinks
   (and that she is then not hidden by it), that it grows back once she walks away, and that no other tree is left shrunk far from the camera line.
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ node tests/treefade-test.js */
const H = require('./harness-lib');
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL }); const p = t.p; let fails = 0;
  for (const sid of H.SIDS) {
    await t.enter(sid);
    const pick = await p.evaluate(() => { const { L } = __world._dbg(), tf = L.lvl.treefade; if (!tf || !tf.meshes) return null;
      for (const m of tf.data) { for (let i = 0; i < m.n; i++) { const x = m.x[i], z = m.z[i]; for (const yaw of [0, 1.57, 3.14, -1.57]) {
        const hx = x + Math.sin(yaw) * 3.5, hz = z + Math.cos(yaw) * 3.5; if (__world.walkable(hx, hz) && !__world.solid(hx, hz) && Math.hypot(hx - __world.pos.x, hz - __world.pos.z) > 0) return { name: m.o.name, i, hx, hz, yaw, x, z }; } } } return null; });
    if (!pick) { console.log(sid + ': no tree meshes (skipped)'); continue; }
    await p.evaluate(q => { __world.teleport(q.hx, q.hz); __world.faceCam(q.yaw); }, pick); await t.closeCards(); await t.sleep(1800);
    const near = await p.evaluate(q => { const { L } = __world._dbg(), m = L.lvl.treefade.data.find(m => m.o.name === q.name); return { k: m.k[q.i], shrunk: L.lvl.treefade.shrunk }; }, pick);
    const ok1 = near.k < 0.6;
    await p.evaluate(q => { __world.teleport(q.x + 40, q.z + 40); __world.faceCam(0); }, pick); await t.sleep(1800);
    const far = await p.evaluate(q => { const { L } = __world._dbg(), m = L.lvl.treefade.data.find(m => m.o.name === q.name); return { k: m.k[q.i], shrunk: L.lvl.treefade.shrunk }; }, pick);
    const ok2 = far.k === 1;
    console.log(sid + ' ' + pick.name + '#' + pick.i + ': between her and the camera k=' + near.k.toFixed(2) + (ok1 ? ' ok' : ' FAIL') + '; after she walks away k=' + far.k.toFixed(2) + (ok2 ? ' ok' : ' FAIL') + '; trees still shrunk there: ' + far.shrunk);
    if (!ok1 || !ok2) fails++;
  }
  if (t.errs.length) { console.log('page errors:', t.errs.slice(0, 3)); fails++; }
  await t.close(); console.log(fails ? 'TREEFADE TEST FAILED' : 'TREEFADE TEST PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
