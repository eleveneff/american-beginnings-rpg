/* v3.10 before/after shots. iPad landscape first.
   Usage: NODE_PATH=/tmp/abrpg-puppeteer/node_modules BASE=http://localhost:8891/ node tests/v310-shots.js <before|after> [outDir] */
const H = require('./harness-lib');
const label = process.argv[2] || 'after';
const OUT = (process.argv[3] || 'shots-harness/v3.10') + '/' + label + '/';
H.fs.mkdirSync(OUT, { recursive: true });

// iPad landscape viewpoints: people in frame, lighting, and a hero close-up.
const SHOTS = [
  { sid: 's1', id: 'camp-people', x: 0, z: -4, look: [0, 3], y: 1.6 },
  { sid: 's2', id: 'hero-closeup', kind: 'hero' },
  { sid: 's2', id: 'ew-people', x: 0, z: -8, look: [0, 2], y: 1.6 },
  { sid: 's5', id: 'james-fort', x: -6, z: -22, look: [-22, -24], y: 4.0 },
  { sid: 's8', id: 'king-street', x: -6, z: -40, look: [-6, -20], y: 3.5 },
  { sid: 's9', id: 'lexington-green', x: -6, z: -70, look: [-6, -54], y: 4.5 }
];

async function heroCloseup(p, path) {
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
  const p = t.p;
  let last = '';
  for (const m of SHOTS) {
    if (m.sid !== last) { await t.enter(m.sid); last = m.sid; }
    if (m.kind === 'hero') {
      await p.evaluate(() => __world.qc(10));
      await t.sleep(200);
      await heroCloseup(p, OUT + m.sid + '-' + m.id + '-ipadL.png');
      await p.evaluate(() => __world.freezeFx(false));
      console.log('wrote ' + m.sid + ' ' + m.id);
      continue;
    }
    const yaw = Math.atan2(m.look[0] - m.x, m.look[1] - m.z);
    await p.evaluate((x, z, yaw) => { __world.teleport(x, z); __world.faceCam(yaw); }, m.x, m.z, yaw);
    await t.sleep(700);
    await t.shot(OUT + m.sid + '-' + m.id + '-ipadL.png');
    console.log('wrote ' + m.sid + ' ' + m.id);
  }
  if (t.errs.length) console.log('page errors: ' + t.errs.slice(0, 5).join(' | '));
  await t.close();
  console.log('V310 SHOTS ' + label.toUpperCase() + ' in ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
