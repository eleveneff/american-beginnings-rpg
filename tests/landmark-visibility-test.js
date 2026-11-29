/* v3.7 cheap landmark-visibility check for Levels 1–9. For each catalog landmark, the camera stands at the
   planned approach and a ray is cast toward the landmark. A named tree or tall shrub in front of it fails;
   hitting the landmark itself, the ground, or a building is fine. Tree-fade only covers the camera-to-hero line,
   so this is the test for the open-spot clearings.
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ [LEVELS=s1,s2] node tests/landmark-visibility-test.js */
const H = require('./harness-lib');
const LEVELS = (process.env.LEVELS || 's1,s2,s3,s4,s5,s6,s7,s8,s9').split(',');
const SWEEP = () => {
  const TREE = /^(elms|maples|oaks|pines|birches|palms|laurels|spruces|conifers|trees|cypress|junipers|shrubs|sage|olives|willows)$/;
  const { L, THREE } = __world._dbg();
  const lm = (L.lvl && (L.lvl.landmarks || (L.lvl.scene && L.lvl.scene.userData.landmarks))) || {};
  const list = lm.list || [];
  const ray = new THREE.Raycaster();
  const solids = []; L.lvl.scene.traverse(o => { if (!o.isMesh || !o.visible) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m) return;
    if (m.side === THREE.BackSide || (m.transparent && m.opacity < 0.95) || m.depthWrite === false) return; solids.push(o); });
  const nameOf = o => { const p = o.parent; return (o.name || (o.isInstancedMesh ? 'instanced' : (o.geometry && o.geometry.type) || 'mesh')) + (p && p.name ? ' < ' + p.name : ''); };
  const out = { sid: L.sid, trimmed: lm.trim && lm.trim.dropped, items: [] };
  for (const m of list) {
    if (!m.view || !m.look) continue;
    __world.teleport(m.view[0], m.view[1]);
    const yaw = Math.atan2(m.look[0] - m.view[0], m.look[1] - m.view[1]); __world.faceCam(yaw);
    const c = __world.cam, from = new THREE.Vector3(c.x, c.y, c.z);
    const gy = L.mods.B.groundH(m.look[0], m.look[1]);
    const to = new THREE.Vector3(m.look[0], gy + Math.max(1.6, (m.y || 3) * 0.45), m.look[1]);
    const dir = to.clone().sub(from), dist = dir.length(); dir.normalize();
    ray.set(from, dir); ray.far = Math.max(0.5, dist - 1.0);
    const h = ray.intersectObjects(solids, false)[0];
    const n = h ? nameOf(h.object) : '';
    const tree = !!(h && (TREE.test(h.object.name || '') || TREE.test((h.object.parent && h.object.parent.name) || '')));
    out.items.push({ id: m.id, tree, hit: n, dist: +dist.toFixed(1) });
  }
  return out;
};
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const failures = [];
  for (const sid of LEVELS) {
    console.log('Level ' + sid + ':'); await t.enter(sid);
    const r = await t.p.evaluate(SWEEP);
    if (!r.items.length) { console.log('  (no catalog landmarks)'); continue; }
    console.log('  trimmed ' + (r.trimmed || 0) + ' trees in clearings');
    for (const it of r.items) {
      console.log('  ' + it.id + ': ' + (it.tree ? 'TREE IN FRONT (' + it.hit + ')' : (it.hit ? 'clear (hit ' + it.hit + ' at ' + it.dist + ' m)' : 'clear sightline, ' + it.dist + ' m')));
      if (it.tree) failures.push(sid + ' ' + it.id + ' hidden by ' + it.hit);
    }
  }
  if (t.errs.length) failures.push('page errors: ' + t.errs.slice(0, 3).join(' | '));
  await t.close();
  if (failures.length) { console.log('\nLANDMARK VISIBILITY FAILED (' + failures.length + '):'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
  console.log('\nLANDMARK VISIBILITY PASSED');
})().catch(e => { console.error(e); process.exit(1); });
