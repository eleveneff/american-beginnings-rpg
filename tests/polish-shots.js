/* v3.9 polish before/after shots: map edges, sea foam, hair, windbreaks, better landmark cameras, and the retried landmarks.
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ node tests/polish-shots.js <before|after> [outDir] */
const H = require('./harness-lib');
const label = process.argv[2] || 'after';
const OUT = (process.argv[3] || 'shots-harness/v3.9') + '/' + label + '/';
H.fs.mkdirSync(OUT, { recursive: true });

// Camera-change items use the live v3.8 framing on "before" and the new framing on "after".
// Geometry-only items use the same camera in both passes.
const CAMS = {
  before: [
    { sid: 's1', id: 'ice-margin', x: -5, z: 108, look: [-5, 122], y: 12 },
    { sid: 's1', id: 'camp-shelters', x: 0, z: -4, look: [0, 9], y: 2.2 },
    { sid: 's2', id: 'cahokia-mound', x: -41, z: -24, look: [-44, -54], y: 8.0 },
    { sid: 's4', id: 'quebec-habitation', x: -12, z: 55.4, look: [-12, 61.3], y: 5.0 },
    { sid: 's5', id: 'james-fort', x: -22, z: -40, look: [-22, -24], y: 4.0 },
    { sid: 's6', id: 'williamsburg-capitol', x: -14, z: -36, look: [-16, -22], y: 6.5 },
    { sid: 's7', id: 'fort-necessity', x: 7, z: -20, look: [7, -7], y: 3.2 },
    { sid: 's7', id: 'wills-creek', x: -34, z: -42, look: [-35, -27], y: 3.6 },
    { sid: 's7', id: 'wills-creek-canoe', x: -42, z: -40, look: [-50, -34], y: 3.0 },
    { sid: 's8', id: 'old-south', x: 28, z: 0, look: [29, 16.5], y: 10.0 }
  ],
  after: [
    { sid: 's1', id: 'ice-margin', x: -25, z: 102, look: [-20, 124], y: 12 },
    { sid: 's1', id: 'camp-shelters', x: 0, z: -4, look: [0, 9], y: 2.2 },
    { sid: 's2', id: 'cahokia-mound', x: -32, z: -29, look: [-44, -54], y: 8.0 },
    { sid: 's4', id: 'quebec-habitation', x: -12, z: 55.4, look: [-12, 61.3], y: 5.0 },
    { sid: 's5', id: 'james-fort', x: -6, z: -22, look: [-22, -24], y: 4.0 },
    { sid: 's6', id: 'williamsburg-capitol', x: -14, z: -36, look: [-16, -22], y: 6.5 },
    { sid: 's7', id: 'fort-necessity', x: 7, z: -20, look: [7, -7], y: 3.2 },
    { sid: 's7', id: 'wills-creek', x: -34, z: -42, look: [-35, -27], y: 3.6 },
    { sid: 's7', id: 'wills-creek-canoe', x: -42, z: -40, look: [-50, -34], y: 3.0 },
    { sid: 's8', id: 'old-south', x: 28, z: -5, look: [29, 16.5], y: 10.0 }
  ]
};

async function freeCam(p, path, place) {
  const data = await p.evaluate((m) => {
    const { L, renderer, THREE } = __world._dbg();
    const cam = new THREE.PerspectiveCamera(m.fov || 50, renderer.domElement.width / renderer.domElement.height, 0.3, 600);
    cam.position.set(m.x, m.y, m.z);
    cam.lookAt(m.look[0], m.look[1], m.look[2]);
    const sky = L.lvl.sky; const sp = sky && sky.position.clone(), ss = sky && sky.scale.clone();
    if (sky) { sky.position.copy(cam.position); if (m.skyScale) sky.scale.setScalar(m.skyScale); sky.frustumCulled = false; }
    renderer.render(L.lvl.scene, cam);
    const url = renderer.domElement.toDataURL('image/png');
    if (sky && sp) { sky.position.copy(sp); if (ss) sky.scale.copy(ss); }
    return url;
  }, place);
  H.fs.writeFileSync(path, Buffer.from(data.split(',')[1], 'base64'));
}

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
  if (data) H.fs.writeFileSync(path, Buffer.from(data.split(',')[1], 'base64'));
}

(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const p = t.p;
  const marks = CAMS[label] || CAMS.after;
  let last = '';
  for (const m of marks) {
    if (m.sid !== last) { await t.enter(m.sid); last = m.sid; }
    const yaw = Math.atan2(m.look[0] - m.x, m.look[1] - m.z);
    await p.evaluate((x, z, yaw) => { __world.teleport(x, z); __world.faceCam(yaw); }, m.x, m.z, yaw);
    await t.sleep(700);
    await t.shot(OUT + m.sid + '-' + m.id + '-eye.png');
    await p.evaluate(() => __world.qc(10));
    await t.sleep(200);
    await portrait(p, m, OUT + m.sid + '-' + m.id + '-portrait.png');
    await p.evaluate(() => __world.freezeFx(false));
    console.log('wrote ' + m.sid + ' ' + m.id);
  }

  // Abigail hair close-up and the Character-screen portrait
  await t.enter('s2');
  await p.evaluate(() => { __world.faceCam(0); });
  await t.sleep(800);
  await t.shot(OUT + 's2-hero-eye.png');
  await closeup(p, OUT + 's2-hero-closeup.png');
  console.log('wrote hero hair');
  await p.evaluate(() => window.ABRPG.character());
  await t.sleep(600);
  await p.screenshot({ path: OUT + 'portrait-character.png' });
  const clip = await p.evaluate(() => {
    const el = document.querySelector('#char-hero, .char-hero, #hero');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.max(0, r.x - 8), y: Math.max(0, r.y - 8), width: Math.min(r.width + 16, 1024), height: Math.min(r.height + 16, 768) };
  });
  if (clip && clip.width > 20 && clip.height > 20) {
    await p.screenshot({ path: OUT + 'portrait-hero-svg.png', clip });
  }
  console.log('wrote portrait');

  // Aerial: map-edge apron on a land level, and San Salvador open-sea foam
  await t.enter('s1');
  await p.evaluate(() => __world.qc(10));
  await t.sleep(300);
  const b1 = await p.evaluate(() => { const B = __world._dbg().L.mods.B.BOUNDS; return B; });
  const cx1 = (b1.x0 + b1.x1) / 2, cz1 = (b1.z0 + b1.z1) / 2, span1 = Math.max(b1.x1 - b1.x0, b1.z1 - b1.z0);
  await freeCam(p, OUT + 's1-map-edges-aerial.png', {
    x: cx1 + Math.sin(0.35) * span1 * 0.62, y: span1 * 0.62, z: cz1 - Math.cos(0.35) * span1 * 0.62,
    look: [cx1, 0, cz1], fov: 50, skyScale: 0.76
  });
  await p.evaluate(() => __world.freezeFx(false));
  console.log('wrote s1 map-edge aerial');

  await t.enter('s3');
  await p.evaluate(() => __world.qc(10));
  await t.sleep(300);
  // high camera over the Lucayan / San Salvador sea so crest foam would show if it were not faded
  await freeCam(p, OUT + 's3-san-salvador-aerial.png', {
    x: 70, y: 42, z: -8, look: [70, 0, 16], fov: 48, skyScale: 0.76
  });
  await p.evaluate(() => __world.freezeFx(false));
  console.log('wrote s3 San Salvador aerial');

  if (t.errs.length) console.log('page errors: ' + t.errs.slice(0, 5).join(' | '));
  await t.close();
  console.log('POLISH SHOTS ' + label.toUpperCase() + ' in ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
