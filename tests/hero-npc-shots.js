/* v3.5.2 before/after shots: 3D hero close-up, Character-screen portrait, and one NPC scene.
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ node tests/hero-npc-shots.js <before|after> [outDir] */
const H = require('./harness-lib');
const label = process.argv[2] || 'after';
const OUT = (process.argv[3] || 'shots-harness/v3.5.2') + '/' + label + '/';
H.fs.mkdirSync(OUT, { recursive: true });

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

async function threeQuarter(p, path) {
  const data = await p.evaluate(() => {
    const { L, renderer, THREE } = __world._dbg();
    const hx = L.pos.x, hy = L.pos.y, hz = L.pos.z;
    const cam = new THREE.PerspectiveCamera(40, renderer.domElement.width / renderer.domElement.height, 0.1, 80);
    cam.position.set(hx + 1.15, hy + 1.15, hz + 2.6);
    cam.lookAt(hx, hy + 0.85, hz);
    const sky = L.lvl.sky; const sp = sky && sky.position.clone();
    if (sky) { sky.position.copy(cam.position); sky.frustumCulled = false; }
    renderer.render(L.lvl.scene, cam);
    const url = renderer.domElement.toDataURL('image/png');
    if (sky && sp) sky.position.copy(sp);
    return url;
  });
  H.fs.writeFileSync(path, Buffer.from(data.split(',')[1], 'base64'));
}

(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const p = t.p;

  // L2: a clear day for a hero close-up (hide tunic, two braids)
  await t.enter('s2');
  await p.evaluate(() => { __world.faceCam(0); });
  await t.sleep(800);
  await t.shot(OUT + 's2-hero-eye.png');
  await closeup(p, OUT + 's2-hero-closeup.png');
  await threeQuarter(p, OUT + 's2-hero-threequarter.png');
  console.log('hero 3D shots');

  // Character screen portrait (leaves the world)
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
  console.log('portrait shots');

  // L9 Lexington Green: existing (before) or redesigned (after) people
  await t.enter('s9');
  await p.evaluate(() => {
    const B = __world._dbg().L.mods.B, s = B.STATIONS.lexington;
    __world.teleport(s.x - 1, s.z + 2);
    __world.faceCam(Math.atan2(0 - (s.x - 1), (s.z - 8) - (s.z + 2)));
  });
  await t.sleep(900);
  await t.shot(OUT + 's9-lexington-npcs.png');
  console.log('L9 Lexington NPC scene');

  // L8 King Street crowds
  await t.enter('s8');
  await p.evaluate(() => {
    const B = __world._dbg().L.mods.B, s = B.STATIONS.kingstreet;
    // From the south end of the street, look toward the Custom House redcoat line
    __world.teleport(s.x + 1, s.z - 2);
    __world.faceCam(Math.atan2((s.x - 6) - (s.x + 1), (s.z + 4) - (s.z - 2)));
  });
  await t.sleep(900);
  await t.shot(OUT + 's8-kingstreet-npcs.png');
  console.log('L8 King Street NPC scene');

  if (t.errs.length) console.log('page errors:', t.errs.slice(0, 5));
  await t.close();
  console.log('SHOTS written to ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
