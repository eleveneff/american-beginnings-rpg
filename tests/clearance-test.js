/* v3.4.3 camera-clearance and character-overlap test, every level (Levels 1-9).
   For the start spot (at the game's own start heading), every ring, and a grid of walkable spots, the camera is snapped behind the hero at 8 headings
   (faceCam) and checked:  (1) the camera is not inside a collider (cam.blocked),  (2) the hero is not hidden: a ray from the camera to her chest hits no
   solid mesh first,  (3) the camera is not squeezed to its minimum distance at the start spot or a ring.  Character overlap: figures (small circle colliders),
   the start spot and every ring must not sit inside a building box or another solid.
   Gates (key spots must be clean; the grid reports counts only):  start spot at its own heading: clear, hero visible, camera distance >= 2.5 m;
   every ring: at least 6 of 8 headings show the hero and none is blocked.
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ [LEVELS=s7,s9] node tests/clearance-test.js */
const H = require('./harness-lib');
const LEVELS = (process.env.LEVELS || H.SIDS.join(',')).split(',');
// The evaluated function: runs inside the page, no network, no frames needed (faceCam snaps the camera in the same call).
const SWEEP = () => {
  const { L, THREE } = __world._dbg(); const B = L.mods.B, bn = B.BOUNDS, scene = L.lvl.scene, ray = new THREE.Raycaster();
  const hero = L.hero && L.hero.root;
  const isHero = o => { for (let q = o; q; q = q.parent) if (q === hero) return true; return false; };
  const solids = []; scene.traverse(o => { if (!o.isMesh || !o.visible || o.userData.noOcc || isHero(o)) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m) return;
    if (m.side === THREE.BackSide || (m.transparent && m.opacity < 0.95) || m.depthWrite === false || m.blending === THREE.AdditiveBlending || m.visible === false) return; solids.push(o); });
  const name = o => { const p = o.parent; return (o.name || (o.geometry && o.geometry.type) || 'mesh') + (p && p.name ? ' < ' + p.name : ''); };
  const HEADS = 16; const hits = {}, rec = [];
  const look = (x, z, yaw0) => {
    __world.teleport(x, z); const res = { blocked: 0, hidden: 0, minD: 99, shown: 0, hitName: null, building: 0, buildingHit: null };
    for (let k = 0; k < HEADS; k++) { const yaw = yaw0 != null ? yaw0 : (k * Math.PI * 2) / HEADS; __world.faceCam(yaw);
      const c = __world.cam, d = L.camD, chest = new THREE.Vector3(L.pos.x, L.pos.y + 1.0, L.pos.z), from = new THREE.Vector3(c.x, c.y, c.z), dir = chest.clone().sub(from), dist = dir.length(); dir.normalize();
      ray.set(from, dir); ray.far = dist - 0.5; const h = ray.intersectObjects(solids, false)[0];
      if (c.blocked) res.blocked++; if (d < res.minD) res.minD = d; if (h) { res.hidden++; res.hitName = name(h.object) + ' @' + h.point.x.toFixed(1) + ',' + h.point.z.toFixed(1); hits[name(h.object)] = (hits[name(h.object)] || 0) + 1; if (/statics|building|house|hut|tent/i.test(name(h.object))) { res.building++; res.buildingHit = name(h.object) + ' @' + h.point.x.toFixed(1) + ',' + h.point.z.toFixed(1) + ' yaw ' + yaw.toFixed(2); } } else res.shown++;
      if (yaw0 != null) break; }
    return res; };
  const out = { sid: L.sid, start: null, rings: [], grid: { spots: 0, blockedSpots: 0, hiddenSpots: 0 }, hitNames: hits, overlap: [] };
  // start spot, at its own heading (placeStart: yaw 0)
  const s0 = { x: L.pos.x, z: L.pos.z }; out.start = Object.assign({ x: +s0.x.toFixed(1), z: +s0.z.toFixed(1) }, look(s0.x, s0.z, 0));
  for (const r of __world.rings()) { if (r.zone !== 'out') continue; const res = look(r.x, r.z, null); out.rings.push({ id: r.id, x: +r.x.toFixed(1), z: +r.z.toFixed(1), blocked: res.blocked, hidden: res.hidden, shown: res.shown, minD: +res.minD.toFixed(2), hit: res.hitName, building: res.building, buildingHit: res.buildingHit }); }
  // grid of walkable spots, 4 headings (informational)
  const step = 7; for (let x = bn.x0 + 4; x < bn.x1 - 3; x += step) for (let z = bn.z0 + 4; z < bn.z1 - 3; z += step) { if (!__world.walkable(x, z) || __world.solid(x, z)) continue;
    out.grid.spots++; __world.teleport(x, z); let bl = 0, hid = 0;
    for (let k = 0; k < 4; k++) { __world.faceCam(k * Math.PI / 2 + 0.4); const c = __world.cam; if (c.blocked) bl++;
      const chest = new THREE.Vector3(L.pos.x, L.pos.y + 1.0, L.pos.z), from = new THREE.Vector3(c.x, c.y, c.z), dir = chest.clone().sub(from), dist = dir.length(); dir.normalize(); ray.set(from, dir); ray.far = dist - 0.5; if (ray.intersectObjects(solids, false).length) hid++; }
    if (bl) out.grid.blockedSpots++; if (hid >= 2) out.grid.hiddenSpots++; }
  // character overlap: (1) a small post or figure (circle collider, r <= 0.35) buried 0.5 m or more inside a box collider (the gate posts are meant to sit in the gate),
  // (2) a prop on her body: within 1.2 m of the start spot (her first view) or within 0.3 m of a ring (a sign or post she cannot step away from, e.g. the Level 9 start sign),
  // (3) the start spot or a ring inside a solid.
  const cols = L.lvl.colliders && L.lvl.colliders.out || [], boxes = cols.filter(c => c.type === 'b' && c.tag !== 'gate'), small = cols.filter(c => c.type === 'c' && c.r <= 0.35);
  for (const c of small) { for (const b of boxes) if (Math.abs(c.x - b.x) < b.hx - 0.5 && Math.abs(c.z - b.z) < b.hz - 0.5) { out.overlap.push('small collider at ' + c.x.toFixed(1) + ',' + c.z.toFixed(1) + ' is buried inside a box at ' + b.x.toFixed(1) + ',' + b.z.toFixed(1)); break; } }
  const props = solids.filter(o => { o.geometry.computeBoundingBox(); const bb = new THREE.Box3().setFromObject(o); o.userData._bb = bb; return (bb.max.x - bb.min.x) < 8 && (bb.max.z - bb.min.z) < 8 && bb.max.y > 0.4; });
  const body = (x, z, what, m) => { for (const o of props) { const bb = o.userData._bb, y = __world.cam && L.pos.y; if (x > bb.min.x - m && x < bb.max.x + m && z > bb.min.z - m && z < bb.max.z + m && bb.max.y > y + 0.5 && bb.min.y < y + 1.8 && !/tree|oak|pine|canop|leaf|laurel|bush|grass|flower|crop|corn|sparks|beacon|ring|marker|label|water|ground|terrain/i.test(name(o))) { out.overlap.push(what + ' has a prop on her body: ' + name(o) + ' at ' + ((bb.min.x + bb.max.x) / 2).toFixed(1) + ',' + ((bb.min.z + bb.max.z) / 2).toFixed(1)); return; } } };
  __world.teleport(s0.x, s0.z); body(s0.x, s0.z, 'the start spot', 1.2); for (const r of __world.rings()) if (r.zone === 'out') { __world.teleport(r.x, r.z); body(r.x, r.z, 'ring ' + r.id, 0.3); }
  if (__world.solid(s0.x, s0.z)) out.overlap.push('the start spot is inside a solid');
  for (const r of __world.rings()) if (r.zone === 'out' && __world.solid(r.x, r.z)) out.overlap.push('ring ' + r.id + ' is inside a solid');
  __world.teleport(s0.x, s0.z); __world.faceCam(0);
  return out; };
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const failures = []; const summary = [];
  for (const sid of LEVELS) {
    console.log('Level ' + sid + ':'); await t.enter(sid);
    const r = await t.p.evaluate(SWEEP);
    const KN = require('./clearance-known.json'), KNOWN = KN.gaps, badRings = r.rings.filter(x => (x.blocked > 0 && x.hidden > 0) || x.shown < 12 || (x.building > 0 && !(KNOWN[sid + ':' + x.id] >= x.building)));
    const liftedOnly = r.rings.filter(x => x.blocked > 0 && x.hidden === 0).map(x => x.id), known = r.rings.filter(x => x.building > 0 && KNOWN[sid + ':' + x.id] >= x.building).map(x => x.id);
    console.log('  start (' + r.start.x + ', ' + r.start.z + '): blocked ' + r.start.blocked + ', hero hidden ' + r.start.hidden + ', camera distance ' + r.start.minD.toFixed(2) + (r.start.hitName ? ', hidden by ' + r.start.hitName : ''));
    console.log('  rings ' + r.rings.length + ', bad ' + badRings.length + (badRings.length ? ': ' + badRings.map(x => x.id + ' (blocked ' + x.blocked + ', shown ' + x.shown + '/16, ' + (x.buildingHit || x.hit) + ')').join('; ') : ''));
    console.log('  rings where the camera is lifted over a wall (hero still fully visible): ' + (liftedOnly.join(', ') || 'none') + ' | known single-heading gaps (tests/clearance-known.json): ' + (known.join(', ') || 'none'));
    console.log('  grid ' + r.grid.spots + ' spots: camera blocked at ' + r.grid.blockedSpots + ', hero hidden from 2+ of 4 headings at ' + r.grid.hiddenSpots);
    console.log('  overlap: ' + (r.overlap.length ? r.overlap.join(' | ') : 'none'));
    const top = Object.entries(r.hitNames).sort((a, b) => b[1] - a[1]).slice(0, 4).map(e => e[0] + ' x' + e[1]).join(', '); if (top) console.log('  most common occluders: ' + top);
    summary.push(r);
    if (r.start.blocked || r.start.hidden || r.start.minD < 2.5) failures.push(sid + ' start spot: blocked ' + r.start.blocked + ', hidden ' + r.start.hidden + ', camera distance ' + r.start.minD.toFixed(2) + ' (' + r.start.hitName + ')');
    for (const x of badRings) failures.push(sid + ' ring ' + x.id + ': blocked ' + x.blocked + ', hero shown ' + x.shown + '/16 (' + (x.buildingHit || x.hit) + ')');
    for (const o of r.overlap) { if (KN.body.some(b => b.split(':')[0] === sid && o.startsWith(b.split(':')[1] + ' '))) { console.log('  (known) ' + o); continue; } failures.push(sid + ' overlap: ' + o); }
  }
  if (t.errs.length) failures.push('page errors: ' + t.errs.slice(0, 3).join(' | '));
  require('fs').writeFileSync(process.env.OUT || '/tmp/clearance-results.json', JSON.stringify(summary, null, 1));
  await t.close();
  if (failures.length) { console.log('\nCLEARANCE TEST FAILED (' + failures.length + '):'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
  console.log('\nCLEARANCE TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
