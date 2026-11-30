/* v3.10 lighting / exposure check. iPad landscape, start + one landmark-ish spot per level.
   Fails if a frame is washed out (too many clipped highlights), too dark, or a dark brown cast.
   Usage: NODE_PATH=... BASE=http://localhost:8891/ [LEVELS=s1,s8] node tests/exposure-test.js */
const H = require('./harness-lib');
const LEVELS = (process.env.LEVELS || H.SIDS.join(',')).split(',');

const SAMPLE = () => {
  const { renderer } = __world._dbg();
  const w = renderer.domElement.width, h = renderer.domElement.height;
  renderer.render(__world._dbg().L.lvl.scene, __world._dbg().L.cam);
  const pix = new Uint8Array(w * h * 4);
  const gl = renderer.getContext();
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pix);
  // skip a 12% HUD band at the top and 14% at the bottom (stick / Use)
  const y0 = Math.floor(h * 0.14), y1 = Math.floor(h * 0.88);
  let n = 0, sumY = 0, sumR = 0, sumG = 0, sumB = 0, clip = 0, dark = 0;
  for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) {
    const i = ((h - 1 - y) * w + x) * 4; // readPixels origin is bottom-left
    const r = pix[i] / 255, g = pix[i + 1] / 255, b = pix[i + 2] / 255;
    const yv = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    sumY += yv; sumR += r; sumG += g; sumB += b; n++;
    if (yv > 0.97) clip++;
    if (yv < 0.08) dark++;
  }
  return { mean: sumY / n, r: sumR / n, g: sumG / n, b: sumB / n, clip: clip / n, dark: dark / n, n };
};

(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const failures = [];
  const want = { s1: 0.97, s2: 0.99, s3: 0.99, s4: 0.98, s5: 0.98, s6: 0.99, s7: 0.98, s8: 0.96, s9: 0.98 };
  for (const sid of LEVELS) {
    await t.enter(sid);
    const exp = await t.p.evaluate(() => __world._dbg().renderer.toneMappingExposure);
    if (want[sid] != null && Math.abs(exp - want[sid]) > 0.015) {
      failures.push(sid + ': exposure ' + exp + ' != ' + want[sid]);
    }
    await t.p.evaluate(() => { __world.faceCam(0); });
    await t.sleep(500);
    const r = await t.p.evaluate(SAMPLE);
    const msgs = [];
    if (r.mean < 0.22) msgs.push('too dark (mean luma ' + r.mean.toFixed(3) + ')');
    if (r.mean > 0.78) msgs.push('washed out (mean luma ' + r.mean.toFixed(3) + ')');
    if (r.clip > 0.12) msgs.push('clipped highlights ' + (r.clip * 100).toFixed(1) + '%');
    // a too-dark brown frame: dark overall and red/green dominate blue
    if (r.mean < 0.34 && r.r > r.b * 1.25 && r.g > r.b * 1.15 && r.r + r.g > r.b * 2.4) {
      msgs.push('too-dark brown cast (luma ' + r.mean.toFixed(3) + ', rgb ' + [r.r, r.g, r.b].map(x => x.toFixed(2)).join(',') + ')');
    }
    console.log('Level ' + sid + ': exposure ' + exp.toFixed(3) + ', mean luma ' + r.mean.toFixed(3) +
      ', clip ' + (r.clip * 100).toFixed(1) + '%, dark ' + (r.dark * 100).toFixed(1) + '%' +
      (msgs.length ? '  FAIL: ' + msgs.join('; ') : ''));
    msgs.forEach(m => failures.push(sid + ': ' + m));
  }
  if (t.errs.length) failures.push('page errors: ' + t.errs.slice(0, 3).join(' | '));
  await t.close();
  if (failures.length) { console.log('\nEXPOSURE TEST FAILED (' + failures.length + '):'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
  console.log('\nEXPOSURE TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
