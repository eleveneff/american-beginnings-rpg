/* v3.10.1: Washington in the real scenes. iPad landscape: hero close-up, full body, and the normal chase view from the talk ring.
   Usage: NODE_PATH=/tmp/abrpg-puppeteer/node_modules BASE=http://localhost:8903/ node tests/gw-world-shots.js [outDir]
   Output: <sid>-gw-closeup|full|chase-ipadL.png ; prints one JSON metrics line per scene (count, draws, GW record, contact shadow count). */
const H = require('./harness-lib');
const OUT = (process.argv[2] || 'shots-harness/v3.10.1/world') + '/'; H.fs.mkdirSync(OUT, { recursive: true });
const SCENES = ['s7', 's9'];
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL }); const p = t.p;
  for (const sid of SCENES) {
    await t.enter(sid);
    const info = await p.evaluate(() => { const { L } = __world._dbg(); const pl = (L.lvl.people && L.lvl.people.placed) || []; const g = pl.find(r => r.role === 'washington'); return { n: pl.length, draws: L.lvl.people && L.lvl.people.draws, gw: g || null, shadows: L.lvl.contactShadows ? L.lvl.contactShadows.count : null, roles: L.lvl.people && L.lvl.people.roles }; });
    console.log(sid, JSON.stringify(info));
    if (!info.gw) throw new Error('no Washington in ' + sid);
    for (const [name, k] of [['closeup', { d: 1.75, side: 0.3, ey: 1.66, ty: 1.62, fov: 28 }], ['full', { d: 5.2, side: 0.9, ey: 1.5, ty: 0.98, fov: 32 }]]) {
      const url = await p.evaluate(k => {
        const { L, renderer, THREE } = __world._dbg(); const g = (L.lvl.people.placed).find(r => r.role === 'washington');
        const fx = Math.sin(g.ry), fz = Math.cos(g.ry), rx = fz, rz = -fx;
        __world.qc(10);
        const hid = L.lvl.scene.children.filter(c => c.name && c.name.startsWith('ring:')); hid.forEach(c => { c.visible = false; });
        const cam = new THREE.PerspectiveCamera(k.fov, renderer.domElement.width / renderer.domElement.height, 0.1, 120);
        cam.position.set(g.x + fx * k.d + rx * k.side, g.y + k.ey, g.z + fz * k.d + rz * k.side); cam.lookAt(g.x, g.y + k.ty, g.z);
        const sky = L.lvl.sky, sp = sky && sky.position.clone(); if (sky) { sky.position.copy(cam.position); sky.frustumCulled = false; }
        renderer.render(L.lvl.scene, cam); const u = renderer.domElement.toDataURL('image/png'); hid.forEach(c => { c.visible = true; }); if (sky && sp) sky.position.copy(sp); return u; }, k);
      H.fs.writeFileSync(OUT + sid + '-gw-' + name + '-ipadL.png', Buffer.from(url.split(',')[1], 'base64'));
      await p.evaluate(() => __world.freezeFx(false));
    }
    // chase view: the hero stands 3.8 m in front of him, looking at him
    await p.evaluate(() => { const { L } = __world._dbg(); const g = L.lvl.people.placed.find(r => r.role === 'washington'); const fx = Math.sin(g.ry), fz = Math.cos(g.ry);
      __world.teleport(g.x + fx * 3.8, g.z + fz * 3.8); __world.faceCam(Math.atan2(-fx, -fz)); });
    await t.sleep(900); await t.shot(OUT + sid + '-gw-chase-ipadL.png');
  }
  if (t.errs.length) console.log('page errors: ' + t.errs.slice(0, 5).join(' | '));
  await t.close(); console.log('GW WORLD SHOTS in ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
