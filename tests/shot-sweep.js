/* v3.4.3 screenshot sweep. For every level, at each device size (iPad landscape 1024x768, iPad portrait 820x1180, phone 390x844 by default), it writes:
     <level>-eye-0-start.png and two ring views at eye height (the game camera behind her, at the start heading and at a ring), and <level>-aerial.jpg (a free camera high above the map).
   Output: SHOTS (default shots-harness/<version>/sweep/<viewport>/). Gates: no page errors, and no image is blank or one flat colour (a black or white frame is a render failure).
   Review the pictures by eye for look; the test only guards against a broken render. Used as the before/after record of every graphics stage.
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ [SHOTS=dir] [LEVELS=s1,s7] [VIEWPORTS=ipadL,ipadP,phone] node tests/shot-sweep.js */
const H = require('./harness-lib');
const { spawnSync } = require('child_process');
const LEVELS = (process.env.LEVELS || H.SIDS.join(',')).split(','), VPS = (process.env.VIEWPORTS || 'ipadL,ipadP,phone').split(',');
const OUT = process.env.SHOTS || 'shots-harness/sweep';
const flat = f => { const r = spawnSync('python3', ['-c', 'import sys;from PIL import Image,ImageStat;im=Image.open(sys.argv[1]).convert("RGB").resize((96,96));s=ImageStat.Stat(im);print(sum(s.stddev)/3)', f]); return parseFloat(r.stdout.toString()); };
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS[VPS[0]] }); const p = t.p, failures = [], made = [];
  for (const vp of VPS) {
    const dir = OUT + '/' + vp + '/'; H.fs.mkdirSync(dir, { recursive: true }); await t.setViewport(H.VIEWPORTS[vp]);
    for (const sid of LEVELS) {
      await t.enter(sid);
      const info = await p.evaluate(() => { const { L } = __world._dbg(), B = L.mods.B, rg = __world.rings().filter(r => r.zone === 'out' && !/^mg-/.test(r.id)); return { start: { x: __world.pos.x, z: __world.pos.z }, b: B.BOUNDS, rings: [rg[Math.floor(rg.length * 0.3)], rg[Math.floor(rg.length * 0.75)]] }; });
      const f0 = dir + sid + '-eye-0-start.png'; await t.shot(f0); made.push(f0);
      let i = 1; for (const r of info.rings) { await p.evaluate((x, z, cx, cz) => { __world.teleport(x, z); __world.faceCam(Math.atan2(cx - x, cz - z)); }, r.x, r.z, (info.b.x0 + info.b.x1) / 2, (info.b.z0 + info.b.z1) / 2); await t.sleep(700); const f = dir + sid + '-eye-' + i + '-' + r.id.replace(/[^a-z0-9]/gi, '') + '.png'; await t.shot(f); made.push(f); i++; }
      await p.evaluate((x, z) => { __world.teleport(x, z); __world.faceCam(0); }, info.start.x, info.start.z); await t.closeCards(); await p.evaluate(() => __world.qc(10)); await t.sleep(300);
      const data = await p.evaluate((b, ang) => { const { L, renderer, THREE } = __world._dbg(), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, span = Math.max(b.x1 - b.x0, b.z1 - b.z0), cam = new THREE.PerspectiveCamera(50, renderer.domElement.width / renderer.domElement.height, 0.5, 600), d = span * 0.62;
        cam.position.set(cx + Math.sin(ang) * d, span * 0.62, cz - Math.cos(ang) * d); cam.lookAt(cx, 0, cz); const sky = L.lvl.sky; if (sky) { sky.position.copy(cam.position); sky.scale.setScalar(0.76); sky.frustumCulled = false; }
        renderer.render(L.lvl.scene, cam); return renderer.domElement.toDataURL('image/jpeg', 0.85); }, info.b, 0);
      const fa = dir + sid + '-aerial.jpg'; H.fs.writeFileSync(fa, Buffer.from(data.split(',')[1], 'base64')); made.push(fa); await p.evaluate(() => __world.freezeFx(false));
      console.log(vp + ' ' + sid + ': 4 pictures');
    }
  }
  for (const f of made) { const s = flat(f); if (!(s > 8)) failures.push(f + ' looks blank or flat (spread ' + s + ')'); }
  if (t.errs.length) failures.push('page errors: ' + t.errs.slice(0, 3).join(' | '));
  await t.close(); console.log(made.length + ' pictures in ' + OUT);
  if (failures.length) { console.log('SHOT SWEEP FAILED (' + failures.length + '):'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
  console.log('SHOT SWEEP PASSED');
})().catch(e => { console.error(e); process.exit(1); });
