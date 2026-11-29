/* v3.9 before/after shots of the planned L6–L9 hero landmarks (eye-height approach + a closer portrait camera).
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ node tests/landmark-shots.js <before|after> [outDir] */
const H = require('./harness-lib');
const label = process.argv[2] || 'after';
const OUT = (process.argv[3] || 'shots-harness/v3.9') + '/' + label + '/';
H.fs.mkdirSync(OUT, { recursive: true });

// Viewpoints chosen from the south or the path so the landmark fills the shot. look = [x, z] the camera aims at.
const MARKS = [
  { sid: 's6', id: 'williamsburg-capitol', x: -14, z: -36, look: [-16, -22], y: 6.5 },
  { sid: 's6', id: 'charles-town-rice', x: -36, z: -68, look: [-33, -56], y: 2.4 },
  { sid: 's6', id: 'philadelphia-street', x: -28, z: 4, look: [-28, 14], y: 4.2 },
  { sid: 's6', id: 'ne-meetinghouse', x: -44, z: 24, look: [-44, 34], y: 7.0 },
  { sid: 's7', id: 'fort-necessity', x: 7, z: -20, look: [7, -7], y: 3.2 },
  { sid: 's7', id: 'wills-creek', x: -34, z: -42, look: [-35, -27], y: 3.6 },
  { sid: 's7', id: 'albany-street', x: -30, z: 20, look: [-30, 39], y: 6.0 },
  { sid: 's7', id: 'quebec-heights', x: 8, z: 72, look: [-16, 79], y: 8.0 },
  { sid: 's8', id: 'old-south', x: 28, z: -12, look: [29, 16.5], y: 10.0 },
  { sid: 's8', id: 'faneuil-hall', x: 2, z: 28, look: [1, 43.5], y: 7.0 },
  { sid: 's8', id: 'long-wharf', x: -24, z: -44, look: [-48, -34], y: 4.5 },
  { sid: 's8', id: 'liberty-tree', x: -2, z: -66, look: [-10.5, -56], y: 7.0 },
  { sid: 's9', id: 'buckman-green', x: -6, z: -70, look: [-6, -54], y: 4.5 },
  { sid: 's9', id: 'north-bridge', x: -44, z: -32, look: [-32, -24], y: 3.0 },
  { sid: 's9', id: 'breeds-hill', x: 16, z: -6, look: [16, 8], y: 3.2 },
  { sid: 's9', id: 'independence-hall', x: 8, z: 80, look: [8, 98], y: 14.0 }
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
