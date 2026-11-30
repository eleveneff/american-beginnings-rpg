/* v3.4.3 input test: real keypresses (W forward, Z back, A left, S right) AND real touch-joystick drags, all camera-relative, on every level, at an iPad size.
   For each level: from the natural start spot, W moves her away from the camera (a clear first step: the Level 7 start used to put the camera in a cabin);
   then at an open spot and three camera headings, W/Z/A/S keys and joystick up/down/left/right each move her ahead / back / screen-left / screen-right
   relative to the camera, D does nothing, and letting go of the joystick stops her. Touch is a real CDP touch: lands in the lower-left of the canvas (the floating stick).
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ [VIEWPORT=ipadL|ipadP|phone|desk] [LEVELS=s1,s7] node tests/input-test.js */
const H = require('./harness-lib');
const LEVELS = (process.env.LEVELS || H.SIDS.join(',')).split(','), VP = process.env.VIEWPORT || 'ipadL';
const YAWS = [0, 2.1, -1.3];
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS[VP] }); const p = t.p, sleep = t.sleep, assert = H.assert;
  const W = () => p.evaluate(() => { const { L, THREE } = __world._dbg(); L.cam.updateMatrixWorld(); const r = new THREE.Vector3().setFromMatrixColumn(L.cam.matrixWorld, 0), f = new THREE.Vector3(); L.cam.getWorldDirection(f); return { x: L.pos.x, z: L.pos.z, rx: r.x, rz: r.z, fx: f.x, fz: f.z, cx: L.cam.position.x, cz: L.cam.position.z, yaw: L.camYaw }; });
  const measure = async (act, yaw, spot) => { await p.evaluate((x, z, y) => { __world.closeCard(); __world.teleport(x, z); __world.faceCam(y); }, spot.x, spot.z, yaw); await sleep(500);
    const a = await W(); await act(); const c = await W(); const fx = Math.sin(yaw), fz = Math.cos(yaw), dx = c.x - a.x, dz = c.z - a.z;
    return { fwd: dx * fx + dz * fz, right: dx * -fz + dz * fx, dist: Math.hypot(dx, dz), dCam: Math.hypot(c.x - a.cx, c.z - a.cz) - Math.hypot(a.x - a.cx, a.z - a.cz), dsx: (dx * a.rx + dz * a.rz) / (Math.hypot(a.rx, a.rz) || 1), dlook: (dx * a.fx + dz * a.fz) / (Math.hypot(a.fx, a.fz) || 1) }; };
  const key = k => async () => { await p.evaluate(() => __world.closeCard()); await p.keyboard.down(k); await sleep(1200); await p.keyboard.up(k); await sleep(150); };
  const vw = VP === 'desk' ? 1280 : H.VIEWPORTS[VP].width, vh = VP === 'desk' ? 800 : H.VIEWPORTS[VP].height;
  const swipe = (dx, dy) => async () => { await p.evaluate(() => __world.closeCard()); const x0 = Math.round(vw * 0.2), y0 = Math.round(vh * 0.72);
    await p.touchscreen.touchStart(x0, y0); await sleep(80); await p.touchscreen.touchMove(x0 + dx, y0 + dy); await sleep(1200); await p.touchscreen.touchEnd(); await sleep(150); };
  const f = n => n.toFixed(2);
  const checks = (R, tag) => {
    assert(R.up.fwd > 1 && Math.abs(R.up.right) < 0.3 * R.up.fwd && R.up.dCam > 0.8 && R.up.dlook > 1, tag + ': forward walks away from the camera (fwd ' + f(R.up.fwd) + ', side ' + f(R.up.right) + ')');
    assert(R.down.fwd < -1 && Math.abs(R.down.right) < 0.3 * -R.down.fwd && R.down.dlook < -1, tag + ': back walks toward the camera (fwd ' + f(R.down.fwd) + ')');
    assert(R.left.right < -1 && Math.abs(R.left.fwd) < 0.3 * -R.left.right && R.left.dsx < -1, tag + ': left walks to screen-left (side ' + f(R.left.right) + ', along camera right ' + f(R.left.dsx) + ')');
    assert(R.right.right > 1 && Math.abs(R.right.fwd) < 0.3 * R.right.right && R.right.dsx > 1, tag + ': right walks to screen-right (side ' + f(R.right.right) + ', along camera right ' + f(R.right.dsx) + ')'); };
  for (const sid of LEVELS) {
    console.log('Level ' + sid + ' (' + VP + '):'); await t.enter(sid);
    const start = await W();
    // 1. the first step from the natural start, with a real key and a real touch
    { const a = await W(); await key('KeyW')(); const c = await W(); const cam = await p.evaluate(() => ({ b: __world.cam.blocked, d: __world._dbg().L.camD }));
      assert(Math.hypot(c.x - a.x, c.z - a.z) > 1.5 && !cam.b && cam.d > 2.5, 'first step from the start spot: she walks ' + f(Math.hypot(c.x - a.x, c.z - a.z)) + ' m, the camera is clear (' + f(cam.d) + ' m behind her)'); }
    const spot = await p.evaluate((x0, z0) => { for (let r = 0; r < 30; r += 2) for (let a = 0; a < 6.28; a += 0.5) { const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; let ok = __world.walkable(x, z); for (let b = 0; ok && b < 6.28; b += 0.4) for (const d of [1.5, 3, 4]) if (!__world.walkable(x + Math.cos(b) * d, z + Math.sin(b) * d)) { ok = false; break; } if (ok) return { x, z }; } return { x: x0, z: z0 }; }, start.x, start.z);
    for (const yaw of YAWS) {
      const K = { up: await measure(key('KeyW'), yaw, spot), down: await measure(key('KeyZ'), yaw, spot), left: await measure(key('KeyA'), yaw, spot), right: await measure(key('KeyS'), yaw, spot) };
      checks(K, 'keys, camera yaw ' + yaw);
      const D = await measure(key('KeyD'), yaw, spot); assert(D.dist < 0.05, 'keys, camera yaw ' + yaw + ': D does not move her (' + f(D.dist) + ' m)');
    }
    for (const yaw of [YAWS[0], YAWS[1]]) {
      const T = { up: await measure(swipe(0, -42), yaw, spot), down: await measure(swipe(0, 42), yaw, spot), left: await measure(swipe(-42, 0), yaw, spot), right: await measure(swipe(42, 0), yaw, spot) };
      checks(T, 'touch stick, camera yaw ' + yaw);
      const tail = await p.evaluate(() => ({ id: __world.joy.id, x: __world.joy.x, y: __world.joy.y })); assert(tail.id == null && tail.x === 0 && tail.y === 0, 'touch stick, camera yaw ' + yaw + ': letting go stops her (stick released)');
    }
  }
  // v3.5.3: docked thumb stick, Use button, and 120 ms Use buffer (arcade skill)
  {
    const sid = LEVELS[0];
    await t.enter(sid);
    await p.evaluate(() => document.body.classList.add('touch'));
    await sleep(200);
    const start = await W();
    const spot = await p.evaluate((x0, z0) => { for (let r = 0; r < 30; r += 2) for (let a = 0; a < 6.28; a += 0.5) { const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; let ok = __world.walkable(x, z); for (let b = 0; ok && b < 6.28; b += 0.4) for (const d of [1.5, 3, 4]) if (!__world.walkable(x + Math.cos(b) * d, z + Math.sin(b) * d)) { ok = false; break; } if (ok) return { x, z }; } return { x: x0, z: z0 }; }, start.x, start.z);
    const docked = async (dx, dy) => {
      await p.evaluate(() => { __world.closeCard(); document.body.classList.add('touch'); });
      const r = await p.evaluate(() => { const j = document.getElementById('w-joy'); const b = j.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; });
      assert(r.w >= 48 && r.h >= 48, 'docked joystick is at least 48 px (' + r.w + 'x' + r.h + ')');
      await p.touchscreen.touchStart(r.x, r.y); await sleep(60); await p.touchscreen.touchMove(r.x + dx, r.y + dy); await sleep(1200); await p.touchscreen.touchEnd(); await sleep(150);
    };
    const T = { up: await measure(() => docked(0, -42), 0, spot) };
    assert(T.up.fwd > 1 && Math.abs(T.up.right) < 0.3 * T.up.fwd, 'docked joystick: forward walks away from the camera (fwd ' + f(T.up.fwd) + ')');

    const rings = await p.evaluate(() => __world.rings().filter(q => q.zone !== 'cave' && __world.walkable(q.x, q.z) && !/^mg-/.test(q.id) && !/^(market|trial)$/.test(q.id) && !/^s\d-/.test(q.id)));
    let ring = null;
    for (const r of rings) {
      await p.evaluate((x, z) => { __world.closeCard(); __world.teleport(x, z); }, r.x, r.z);
      await sleep(120);
      await p.evaluate(() => __world.use());
      await sleep(120);
      const opened = await p.evaluate(() => !!__world.card());
      await t.closeCards();
      if (opened) { ring = r; break; }
    }
    assert(ring, 'found a walkable ring that opens a world card to test Use');
    await p.evaluate((x, z) => { __world.closeCard(); __world.teleport(x, z); document.body.classList.add('touch'); }, ring.x, ring.z);
    await sleep(350);
    const useBox = await p.evaluate(() => { const b = document.getElementById('w-use').getBoundingClientRect(); return { w: b.width, h: b.height, vis: getComputedStyle(document.getElementById('w-use')).display !== 'none' }; });
    assert(useBox.vis && Math.min(useBox.w, useBox.h) >= 48, 'Use button is visible and at least 48 px');
    await p.evaluate(() => document.getElementById('w-use').click()); await sleep(350);
    assert(await p.evaluate(() => !!__world.card()), 'tapping Use opens the ring card');
    await t.closeCards();

    await p.evaluate((x, z) => { __world.closeCard(); __world.teleport(x, z - 2.2); }, ring.x, ring.z);
    await sleep(250);
    assert(!(await p.evaluate(() => __world.near)), 'buffer test starts outside the ring');
    const buf = await p.evaluate((x, z) => {
      const fired = __world.use();
      const armed = __world.useBuf.armed;
      const card0 = __world.card();
      __world.teleport(x, z);   // step into the ring while the 120 ms buffer is still armed
      return { fired, armed, card0 };
    }, ring.x, ring.z);
    assert(!buf.fired && !buf.card0, 'Use outside the ring does not fire immediately');
    assert(buf.armed > 0 && buf.armed <= 0.16, 'Use is buffered for about 120 ms (armed ' + buf.armed + ')');
    await sleep(150);
    assert(await p.evaluate(() => !!__world.card()), 'Use buffer fires when she enters the ring within 120 ms');
    await t.closeCards();
  }
  assert(t.errs.length === 0, 'no page errors' + (t.errs.length ? ': ' + t.errs.slice(0, 3).join(' | ') : ''));
  await t.close(); console.log('INPUT TEST PASSED (' + VP + ')');
})().catch(e => { console.error(e); process.exit(1); });
