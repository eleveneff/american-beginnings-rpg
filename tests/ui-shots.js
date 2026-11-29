/* v3.5.3 before/after shots: HUD at iPad landscape, iPad portrait and phone; hero vs portrait; King Street sentry.
   Usage: NODE_PATH=... BASE=http://localhost:8878/ node tests/ui-shots.js <before|after> [outDir] */
const H = require('./harness-lib');
const label = process.argv[2] || 'after';
const ROOT = (process.argv[3] || 'shots-harness/v3.5.3') + '/' + label + '/';
H.fs.mkdirSync(ROOT, { recursive: true });

async function closeup(p, path) {
  const data = await p.evaluate(() => {
    const { L, renderer, THREE } = __world._dbg();
    const root = L.hero && L.hero.root; if (!root) return null;
    const hx = L.pos.x, hy = L.pos.y, hz = L.pos.z;
    const cam = new THREE.PerspectiveCamera(32, renderer.domElement.width / renderer.domElement.height, 0.1, 80);
    cam.position.set(hx + 0.35, hy + 1.42, hz + 2.35);
    cam.lookAt(hx, hy + 1.22, hz);
    const sky = L.lvl.sky; const sp = sky && sky.position.clone();
    if (sky) { sky.position.copy(cam.position); sky.frustumCulled = false; }
    renderer.render(L.lvl.scene, cam);
    const url = renderer.domElement.toDataURL('image/png');
    if (sky && sp) sky.position.copy(sp);
    return url;
  });
  if (!data) throw new Error('no hero for close-up');
  H.fs.writeFileSync(path, Buffer.from(data.split(',')[1], 'base64'));
}

(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const p = t.p, sleep = t.sleep;

  const forceTouch = () => p.evaluate(() => { document.body.classList.add('touch'); if (window.__world) { const L = __world._dbg().L; L.touch = true; } });

  // Hero close-up and Character portrait (hair match)
  await t.enter('s2');
  await p.evaluate(() => { __world.faceCam(0); });
  await sleep(800);
  await closeup(p, ROOT + 's2-hero-closeup.png');
  await t.shot(ROOT + 's2-hero-eye.png');
  await p.evaluate(() => window.ABRPG.character());
  await sleep(600);
  await p.screenshot({ path: ROOT + 'portrait-character.png' });
  console.log('hero and portrait');

  // King Street + HUD at three viewports
  await t.enter('s8');
  await p.evaluate(() => {
    const B = __world._dbg().L.mods.B, s = B.STATIONS.kingstreet;
    __world.teleport(s.x + 1, s.z - 2);
    __world.faceCam(Math.atan2((s.x - 6) - (s.x + 1), (s.z + 4) - (s.z - 2)));
  });
  await sleep(800);
  await t.shot(ROOT + 's8-kingstreet-ipadL.png');

  // Prompt visible: stand in the King Street ring
  await p.evaluate(() => {
    const r = __world.rings().find(q => q.id === 'massacre8' || /kingstreet/.test(q.id) || /massacre/.test(q.id));
    if (r) __world.teleport(r.x, r.z);
  });
  await forceTouch();
  await sleep(400);
  await t.shot(ROOT + 's8-hud-ipadL.png');

  for (const vp of ['ipadP', 'phone']) {
    await t.setViewport(H.VIEWPORTS[vp]);
    await forceTouch();
    await p.evaluate(() => { if (typeof layoutHud === 'function') layoutHud(); });
    // layoutHud is not global; trigger via resize-equivalent
    await p.evaluate(() => { window.dispatchEvent(new Event('resize')); });
    await sleep(600);
    await forceTouch();
    await t.shot(ROOT + 's8-hud-' + vp + '.png');
  }
  console.log('King Street HUD viewports');

  if (t.errs.length) console.log('page errors:', t.errs.slice(0, 5));
  await t.close();
  console.log('SHOTS written to ' + ROOT);
})().catch(e => { console.error(e); process.exit(1); });
