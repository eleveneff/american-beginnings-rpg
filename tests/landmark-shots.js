/* v3.7 before/after shots of the planned L1–L5 hero landmarks (eye-height approach + a closer portrait camera).
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ node tests/landmark-shots.js <before|after> [outDir] */
const H = require('./harness-lib');
const label = process.argv[2] || 'after';
const OUT = (process.argv[3] || 'shots-harness/v3.7') + '/' + label + '/';
H.fs.mkdirSync(OUT, { recursive: true });

// Viewpoints chosen from the south or the path so the landmark fills the shot. look = [x, z] the camera aims at.
const MARKS = [
  { sid: 's1', id: 'ice-margin', x: -5, z: 108, look: [-5, 122], y: 12 },
  { sid: 's1', id: 'camp-shelters', x: 0, z: -4, look: [0, 9], y: 2.2 },
  { sid: 's1', id: 'herds', x: 18, z: 18, look: [44, 40], y: 2.4 },
  { sid: 's2', id: 'plank-houses', x: 38, z: 66, look: [41, 52], y: 3.2 },
  { sid: 's2', id: 'pueblo', x: 32, z: -28, look: [44, -55], y: 4.0 },
  { sid: 's2', id: 'cahokia-mound', x: -41, z: -24, look: [-41, -44], y: 5.0 },
  { sid: 's2', id: 'longhouses', x: -20, z: 30, look: [-42, 48], y: 3.4 },
  { sid: 's3', id: 'palos-square', x: -38, z: 44, look: [-38, 58], y: 6.0 },
  { sid: 's3', id: 'palos-quay', x: -34, z: 24, look: [-38, 14], y: 4.5 },
  { sid: 's3', id: 'lucayan', x: 58, z: 0, look: [70, 12], y: 3.0 },
  { sid: 's4', id: 'st-augustine', x: -56, z: -58, look: [-60, -48], y: 3.2 },
  { sid: 's4', id: 'governors-palace', x: 60, z: -28, look: [60, -14], y: 3.6 },
  { sid: 's4', id: 'quebec-habitation', x: -12, z: 55.4, look: [-12, 61.3], y: 4.2 },
  { sid: 's4', id: 'new-amsterdam', x: -58, z: 10, look: [-58, 18], y: 4.0 },
  { sid: 's5', id: 'james-fort', x: -22, z: -40, look: [-22, -24], y: 4.0 },
  { sid: 's5', id: 'mayflower', x: -46, z: 22, look: [-61, 22], y: 5.0 },
  { sid: 's5', id: 'plymouth-street', x: -19, z: 32, look: [-19, 42], y: 3.2 }
];

async function portrait(p, m, path) {
  const data = await p.evaluate((m) => {
    const { L, renderer, THREE } = __world._dbg();
    const cam = new THREE.PerspectiveCamera(42, renderer.domElement.width / renderer.domElement.height, 0.3, 420);
    const hy = (typeof L.mods.B.walkY === 'function' ? L.mods.B.walkY(m.x, m.z) : L.mods.B.groundH(m.x, m.z)) + 1.5;
    const ty = (typeof L.mods.B.walkY === 'function' ? L.mods.B.walkY(m.look[0], m.look[1]) : L.mods.B.groundH(m.look[0], m.look[1])) + (m.y || 3);
    cam.position.set(m.x, hy + 1.1, m.z);
    cam.lookAt(m.look[0], ty, m.look[1]);
    const sky = L.lvl.sky; const sp = sky && sky.position.clone();
    if (sky) { sky.position.copy(cam.position); sky.frustumCulled = false; }
    renderer.render(L.lvl.scene, cam);
    const url = renderer.domElement.toDataURL('image/png');
    if (sky && sp) sky.position.copy(sp);
    return url;
  }, m);
  H.fs.writeFileSync(path, Buffer.from(data.split(',')[1], 'base64'));
}

(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const p = t.p;
  let last = '';
  for (const m of MARKS) {
    if (m.sid !== last) { await t.enter(m.sid); last = m.sid; }
    const yaw = Math.atan2(m.look[0] - m.x, m.look[1] - m.z);
    await p.evaluate((x, z, yaw) => { __world.teleport(x, z); __world.faceCam(yaw); }, m.x, m.z, yaw);
    await t.sleep(700);
    const eye = OUT + m.sid + '-' + m.id + '-eye.png';
    await t.shot(eye);
    await p.evaluate(() => __world.qc(10));
    await t.sleep(200);
    const port = OUT + m.sid + '-' + m.id + '-portrait.png';
    await portrait(p, m, port);
    await p.evaluate(() => __world.freezeFx(false));
    console.log('wrote ' + m.sid + ' ' + m.id);
  }
  if (t.errs.length) console.log('page errors: ' + t.errs.slice(0, 5).join(' | '));
  await t.close();
  console.log('LANDMARK SHOTS ' + label.toUpperCase() + ' in ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
