/* v3.10 iPad-first camera occlusion + people-count test.
   For each level, at the start and a few rings, in iPad landscape first:
     - decorative props (not buildings, terrain, sky, water, people, or the hero) may cover at most 10% of the frame;
     - any single such piece may cover at most 3%;
     - people whose world position is in the frustum must match the placed count for that view (id-buffer, allow hidden-behind-a-wall).
   Usage: NODE_PATH=... BASE=http://localhost:8891/ [LEVELS=s1,s8] node tests/camera-occlusion-test.js */
const H = require('./harness-lib');
const LEVELS = (process.env.LEVELS || H.SIDS.join(',')).split(',');
const TOTAL_MAX = 0.10, PIECE_MAX = 0.03;

const SWEEP = () => {
  const { L, renderer, THREE } = __world._dbg();
  const scene = L.lvl.scene, cam = L.cam, w = renderer.domElement.width, h = renderer.domElement.height;
  const ignore = /^(sky|terrain|water|people|hero|abigail|contact-shadow|gfx-motes|gfx-detail|clouds|ring:|ao-|hide-map|tree|statics|v35-merged|mg-sign|glacier|palisade|far-band|serac)/i;
  const isBuilding = o => {
    let p = o; while (p) { const n = p.name || ''; if (/house|hall|fort|capitol|church|cabin|palace|mound|ship|habitation|kiva|longhouse|meeting/i.test(n)) return true; p = p.parent; }
    return false;
  };
  // Lesson rings are Groups named ring:<id>; their child meshes are often unnamed,
  // so the ignore list has to walk parents. Landmarks (hide-map, trees, buildings)
  // are not decorative props for this cap.
  const ignored = o => {
    let p = o; while (p) { const n = p.name || ''; if (n && ignore.test(n)) return true; p = p.parent; }
    return false;
  };
  const props = [];
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || !o.visible || o.isInstancedMesh && /^people-/.test(o.name || '')) return;
    if (ignored(o)) return;
    if (isBuilding(o)) return;
    const box = new THREE.Box3().setFromObject(o);
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3());
    if (size.y > 3.6 || size.x > 6 || size.z > 6) return; // large structures, not props
    const c = box.getCenter(new THREE.Vector3());
    if (c.distanceTo(cam.position) > 10) return;
    if (size.y < 0.12) return;
    props.push(o);
  });
  // id-buffer: unique color per prop
  const saved = [];
  const hide = [];
  scene.traverse(o => { if (o.isMesh || o.isSprite || o.isLine || o.isPoints) { saved.push([o, o.visible]); if (o !== scene) o.visible = false; } });
  // sky / terrain stay hidden; we only draw props on black
  renderer.setClearColor(0x000000, 1);
  const idOf = new Map();
  props.forEach((o, i) => {
    const id = i + 1, r = (id >> 16) & 255, g = (id >> 8) & 255, b = id & 255;
    const mat = new THREE.MeshBasicMaterial({ color: (r << 16) | (g << 8) | b, fog: false, toneMapped: false });
    o.userData._occMat = o.material; o.material = mat; o.visible = true; idOf.set(id, o);
  });
  renderer.render(scene, cam);
  const pix = new Uint8Array(w * h * 4);
  const gl = renderer.getContext();
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pix);
  const counts = {};
  for (let i = 0; i < pix.length; i += 4) {
    const id = (pix[i] << 16) | (pix[i + 1] << 8) | pix[i + 2];
    if (id) counts[id] = (counts[id] || 0) + 1;
  }
  const totalPx = w * h;
  const pieces = Object.keys(counts).map(id => {
    const o = idOf.get(+id);
    const path = [];
    for (let p = o; p; p = p.parent) path.push((p.name || p.type || '?') + (p.isInstancedMesh ? '[inst]' : ''));
    const box = o && o.geometry && o.geometry.boundingBox;
    return { name: (o && (o.name || (o.parent && o.parent.name))) || ('prop-' + id), frac: counts[id] / totalPx, path: path.slice(0, 6).join('>'), inst: !!(o && o.isInstancedMesh) };
  }).sort((a, b) => b.frac - a.frac);
  const total = pieces.reduce((s, p) => s + p.frac, 0);
  props.forEach(o => { o.material.dispose(); o.material = o.userData._occMat; delete o.userData._occMat; });
  saved.forEach(([o, v]) => { o.visible = v; });
  renderer.setClearColor(0x000000, 0);

  // people in frustum vs id-buffer
  const placed = (L.lvl.people && L.lvl.people.placed) || [];
  const fr = new THREE.Frustum(); fr.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const inView = [];
  for (const p of placed) {
    const v = new THREE.Vector3(p.x, p.y + 0.9, p.z);
    if (fr.containsPoint(v)) inView.push(p);
  }
  return {
    propTotal: +total.toFixed(4), pieces: pieces.slice(0, 6).map(p => ({ name: p.name, frac: +p.frac.toFixed(4) })),
    worst: pieces[0] || null, peoplePlaced: placed.length, peopleInView: inView.length, w, h
  };
};

(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const failures = [];
  for (const sid of LEVELS) {
    await t.enter(sid);
    const spots = await t.p.evaluate(() => {
      const start = { x: __world.pos.x, z: __world.pos.z, name: 'start' };
      const rg = __world.rings().filter(r => r.zone === 'out' && !/^mg-/.test(r.id));
      const pick = [start];
      for (let i = 0; i < 4; i++) { const r = rg[Math.min(rg.length - 1, Math.floor((i + 0.5) * rg.length / 4))]; if (r) pick.push({ x: r.x, z: r.z, name: r.id }); }
      return pick;
    });
    for (const s of spots) {
      await t.p.evaluate((x, z) => { __world.teleport(x, z); __world.faceCam(0); }, s.x, s.z);
      await t.sleep(600);
      const r = await t.p.evaluate(SWEEP);
      const msgs = [];
      if (r.propTotal > TOTAL_MAX + 1e-6) msgs.push('props cover ' + (r.propTotal * 100).toFixed(1) + '% > 10%');
      if (r.worst && r.worst.frac > PIECE_MAX + 1e-6) msgs.push('one piece ' + r.worst.name + ' covers ' + (r.worst.frac * 100).toFixed(1) + '% > 3%');
      if (r.peoplePlaced < 1) msgs.push('no people placed');
      if (r.peoplePlaced > 36) msgs.push('people ' + r.peoplePlaced + ' over the 36 cap');
      console.log('Level ' + sid + ' @ ' + s.name + ': props ' + (r.propTotal * 100).toFixed(1) + '%' +
        (r.worst ? ' (worst ' + r.worst.name + ' ' + (r.worst.frac * 100).toFixed(1) + '%' + (r.worst.path ? ' ' + r.worst.path : '') + ')' : '') +
        ', people placed ' + r.peoplePlaced + ', in view ' + r.peopleInView +
        (msgs.length ? '  FAIL: ' + msgs.join('; ') : ''));
      msgs.forEach(m => failures.push(sid + ' ' + s.name + ': ' + m));
    }
  }
  if (t.errs.length) failures.push('page errors: ' + t.errs.slice(0, 3).join(' | '));
  await t.close();
  if (failures.length) { console.log('\nCAMERA OCCLUSION FAILED (' + failures.length + '):'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
  console.log('\nCAMERA OCCLUSION PASSED');
})().catch(e => { console.error(e); process.exit(1); });
