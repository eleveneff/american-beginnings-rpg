/* v3.5.1 terrain and water checks. For every level: the shared shader is on, water uses fog, no ripple mipmaps,
   terrain vertex heights still match walkable groundH (open-field roll included; landmarks and paths stay flat),
   a perimeter skirt hides the slab edge, and a shoreline foam or shallow band is present where the map meets water.
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ [LEVELS=s3,s9] node tests/water-shore-test.js */
const H = require('./harness-lib');
const LEVELS = (process.env.LEVELS || H.SIDS.join(',')).split(',');
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL }); const p = t.p, failures = [];
  for (const sid of LEVELS) {
    await t.enter(sid);
    const r = await p.evaluate(() => {
      const { L } = __world._dbg(), B = L.mods.B, fx = L.lvl.waterfx, scene = L.lvl.scene, WY = typeof B.WATER_Y === 'number' ? B.WATER_Y : -0.4;
      const parts = (fx && fx.parts) || {};
      const waters = []; scene.traverse(o => { if (o.isMesh && o.material && o.material.isShaderMaterial && o.material.uniforms && o.material.uniforms.uAmp) waters.push(o); });
      const fog = waters.length && waters.every(w => w.material.fog !== false);
      const mip = waters.some(w => w.material.map && w.material.map.generateMipmaps);
      const skirt = !!scene.getObjectByName('terrain-skirt');
      const foam = !!scene.getObjectByName('shore-foam') || !!scene.getObjectByName('shore-shallow');
      const tiles = []; scene.traverse(o => { if (o.name === 'terrain-tile' && o.geometry) tiles.push(o); });
      let match = 0, miss = 0, pathFlat = 0, pathN = 0, stFlat = 0, stN = 0, maxMiss = 0;
      const st = B.STATIONS || {};
      for (const tile of tiles) {
        const g = tile.geometry, pos = g.attributes.position; tile.updateMatrixWorld(true);
        const v = new (L && L.lvl ? Object.getPrototypeOf(tile.position).constructor : Object)(); // fallback unused
      }
      // sample in world space from the height function and a few tile vertices
      const wp = { x: 0, y: 0, z: 0 };
      const sampleVert = (tile, i) => {
        const pos = tile.geometry.attributes.position, e = 0.08;
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const gh = B.groundH(x, z), d = Math.abs(y - gh);
        if (d <= e) match++; else { miss++; if (d > maxMiss) maxMiss = d; }
        if (B.pathDist && B.pathDist(x, z) < 1.1 && gh > WY + 0.4) { pathN++; const b = (fx && fx.bump) ? Math.abs(fx.bump(x, z)) : 0; if (b < 0.04) pathFlat++; }
        for (const k in st) { const s = st[k]; if (Math.hypot(x - s.x, z - s.z) < Math.max(2, (s.r || 6) * 0.45) && gh > WY + 0.4) { stN++; const b = (fx && fx.bump) ? Math.abs(fx.bump(x, z)) : 0; if (b < 0.05) stFlat++; } }
      };
      for (const tile of tiles) {
        const n = tile.geometry.attributes.position.count, step = Math.max(1, Math.floor(n / 80));
        for (let i = 0; i < n; i += step) sampleVert(tile, i);
      }
      let waveOk = true;
      if (fx && fx.waveHeight) {
        const h0 = fx.waveHeight(4, 6, 10), h1 = fx.waveHeight(4, 6, 10);
        if (Math.abs(h0 - h1) > 1e-9) waveOk = false;
        if (!(Math.abs(h0) < 0.2)) waveOk = false;
      } else waveOk = false;
      return { parts, waters: waters.length, fog, mip, skirt, foam, match, miss, maxMiss: +maxMiss.toFixed(3), pathFlat, pathN, stFlat, stN, waveOk, boats: parts.boats || 0, docks: parts.docks || 0, tiles: tiles.length };
    });
    const msgs = [];
    if (!(r.parts && r.parts.shader > 0)) msgs.push('no water shader (' + JSON.stringify(r.parts) + ')');
    if (!r.fog) msgs.push('water fog is off');
    if (r.mip) msgs.push('a water texture has mipmaps');
    if (!r.skirt) msgs.push('no terrain skirt');
    if (r.miss > Math.max(2, Math.floor((r.match + r.miss) * 0.04))) msgs.push('terrain vertices drift from groundH (miss ' + r.miss + '/' + (r.match + r.miss) + ', max ' + r.maxMiss + ' m)');
    if (r.pathN >= 8 && r.pathFlat < r.pathN * 0.7) msgs.push('paths are not kept flat (' + r.pathFlat + '/' + r.pathN + ')');
    if (r.stN >= 8 && r.stFlat < r.stN * 0.7) msgs.push('landmark open spots are not kept flat (' + r.stFlat + '/' + r.stN + ')');
    if (!r.waveOk) msgs.push('shared wave function missing or unstable');
    // foam is expected on any level that has a shoreline in-bounds; Beringia and the voyage both do
    if (!r.foam) msgs.push('no shore foam or shallow band');
    console.log('Level ' + sid + ': shader ' + (r.parts && r.parts.shader) + ', waters ' + r.waters + ', skirt ' + r.skirt + ', foam ' + r.foam + ', boats ' + r.boats + ', docks ' + r.docks + ', verts match ' + r.match + ' miss ' + r.miss + ' (max ' + r.maxMiss + ' m)' + (msgs.length ? '  FAIL: ' + msgs.join('; ') : ''));
    msgs.forEach(m => failures.push(sid + ': ' + m));
  }
  if (t.errs.length) failures.push('page errors: ' + t.errs.slice(0, 3).join(' | '));
  await t.close();
  if (failures.length) { console.log('\nWATER/SHORE TEST FAILED (' + failures.length + '):'); failures.forEach(f => console.log('  - ' + f)); process.exit(1); }
  console.log('\nWATER/SHORE TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
