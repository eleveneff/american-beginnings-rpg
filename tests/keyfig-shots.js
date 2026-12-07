/* v3.12: key figures and crowds in the real scenes (iPad landscape). For each "sid:role" a full-body view and the chase view
   from 3.8 m; for each "sid:x,z,yaw" a crowd view at eye height from that spot. Works on older builds too (missing figures are
   reported, not fatal), so the same script makes the before and after shots.
   Usage: NODE_PATH=/tmp/abrpg-puppeteer/node_modules BASE=http://localhost:8912/ node tests/keyfig-shots.js <outDir> [list separated by ;] */
const H = require('./harness-lib');
const OUT = (process.argv[2] || 'shots-harness/v3.12.0/figures') + '/'; H.fs.mkdirSync(OUT, { recursive: true });
const LIST = (process.argv[3] || 's5:johnsmith;s5:pocahontas;s6:franklin;s8:samadams;s8:revere;s9:washington').split(';');
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL }); const p = t.p; let cur = null;
  for (const item of LIST) {
    const [sid, what] = item.split(':'); if (sid !== cur) { await t.enter(sid); cur = sid; }
    if (/^-?[\d.]+,/.test(what)) {   // a crowd view: x,z,yaw
      const [x, z, yaw] = what.split(',').map(Number);
      await p.evaluate((x, z, yaw) => { __world.teleport(x, z); __world.faceCam(yaw); }, x, z, yaw);
      await t.sleep(900); await t.shot(OUT + sid + '-crowd-' + x + '_' + z + '.png'); continue;
    }
    if (what[0] === '@') {   // a crowd of one kit (e.g. @soldier): a direct render from 7 m at eye height, toward the group's centre
      const url = await p.evaluate(k => { const { L, renderer, THREE } = __world._dbg(); const pl = (L.lvl.people.placed || []).filter(q => q.kit === k || q.role === k); if (!pl.length) return null;
        const c = pl[0], grp = pl.filter(q => Math.hypot(q.x - c.x, q.z - c.z) < 8), cx = grp.reduce((a, q) => a + q.x, 0) / grp.length, cz = grp.reduce((a, q) => a + q.z, 0) / grp.length, cy = grp.reduce((a, q) => a + q.y, 0) / grp.length;
        const fx = Math.sin(c.ry), fz = Math.cos(c.ry); __world.qc(10);
        const cam = new THREE.PerspectiveCamera(38, renderer.domElement.width / renderer.domElement.height, 0.1, 160); cam.position.set(cx + fx * 7 + fz * 2, cy + 1.6, cz + fz * 7 - fx * 2); cam.lookAt(cx, cy + 0.95, cz);
        const sky = L.lvl.sky, sp = sky && sky.position.clone(); if (sky) { sky.position.copy(cam.position); sky.frustumCulled = false; }
        renderer.render(L.lvl.scene, cam); const u = renderer.domElement.toDataURL('image/png'); if (sky && sp) sky.position.copy(sp); return u; }, what.slice(1));
      if (url) H.fs.writeFileSync(OUT + sid + '-crowd-' + what.slice(1) + '.png', Buffer.from(url.split(',')[1], 'base64')); else console.log(item, 'none');
      await p.evaluate(() => __world.freezeFx(false)); continue;
    }
    const info = await p.evaluate(r => { const { L } = __world._dbg(); const pl = (L.lvl.people && L.lvl.people.placed) || []; return { g: pl.find(q => q.role === r) || null, draws: L.lvl.people && L.lvl.people.draws, n: pl.length }; }, what);
    console.log(item, JSON.stringify(info));
    if (!info.g) continue;
    const url = await p.evaluate(r => {
      const { L, renderer, THREE } = __world._dbg(); const g = L.lvl.people.placed.find(q => q.role === r);
      const fx = Math.sin(g.ry), fz = Math.cos(g.ry), rx = fz, rz = -fx; __world.qc(10);
      const hid = L.lvl.scene.children.filter(c => c.name && c.name.startsWith('ring:')); hid.forEach(c => { c.visible = false; });
      const cam = new THREE.PerspectiveCamera(30, renderer.domElement.width / renderer.domElement.height, 0.1, 120);
      cam.position.set(g.x + fx * 4.6 + rx * 1.2, g.y + 1.45, g.z + fz * 4.6 + rz * 1.2); cam.lookAt(g.x, g.y + 0.92, g.z);
      const sky = L.lvl.sky, sp = sky && sky.position.clone(); if (sky) { sky.position.copy(cam.position); sky.frustumCulled = false; }
      renderer.render(L.lvl.scene, cam); const u = renderer.domElement.toDataURL('image/png'); hid.forEach(c => { c.visible = true; }); if (sky && sp) sky.position.copy(sp); return u; }, what);
    H.fs.writeFileSync(OUT + sid + '-' + what + '-full.png', Buffer.from(url.split(',')[1], 'base64'));
    await p.evaluate(() => __world.freezeFx(false));
    await p.evaluate(r => { const { L } = __world._dbg(); const g = L.lvl.people.placed.find(q => q.role === r); const fx = Math.sin(g.ry), fz = Math.cos(g.ry);
      __world.teleport(g.x + fx * 3.8, g.z + fz * 3.8); __world.faceCam(Math.atan2(-fx, -fz)); }, what);
    await t.sleep(900); await t.shot(OUT + sid + '-' + what + '-chase.png');
  }
  if (t.errs.length) console.log('page errors: ' + t.errs.slice(0, 5).join(' | '));
  await t.close(); console.log('KEYFIG SHOTS in ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
