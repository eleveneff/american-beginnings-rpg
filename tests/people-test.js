/* v3.5.2: every level has instanced people (at most 4 draw calls, at most 36 figures), with faces, and no page errors. */
const H = require('./harness-lib');
const LEVELS = (process.env.LEVELS || H.SIDS.join(',')).split(',');
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const failures = [];
  for (const sid of LEVELS) {
    await t.enter(sid);
    const r = await t.p.evaluate(() => {
      const { L } = __world._dbg(), pe = L.lvl && L.lvl.people;
      const meshes = [];
      if (L.lvl && L.lvl.scene) L.lvl.scene.traverse(o => { if (o.isInstancedMesh && /^people-/.test(o.name || '')) meshes.push({ name: o.name, n: o.count }); });
      return { has: !!pe, count: pe && pe.count || 0, draws: pe && pe.draws || meshes.length, roles: pe && pe.roles || {}, kit: !!(pe && pe.kit), meshes };
    });
    const msgs = [];
    if (!r.has) msgs.push('no people system');
    if (r.count < 1) msgs.push('no figures placed');
    if (r.count > 36) msgs.push('too many figures: ' + r.count);
    if (r.draws > 4) msgs.push('too many instanced draws: ' + r.draws);
    if (r.draws < 1) msgs.push('no instanced people meshes');
    if (!r.kit) msgs.push('people kit not loaded');
    console.log('Level ' + sid + ': ' + r.count + ' people, ' + r.draws + ' instanced draws, kit ' + r.kit + ', roles ' + JSON.stringify(r.roles) + (msgs.length ? '  FAIL: ' + msgs.join('; ') : ''));
    msgs.forEach(m => failures.push(sid + ': ' + m));
  }
  if (t.errs.length) failures.push('page errors: ' + t.errs.slice(0, 3).join(' | '));
  await t.close();
  if (failures.length) { console.log('\nPEOPLE TEST FAILED (' + failures.length + '):'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
  console.log('\nPEOPLE TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
