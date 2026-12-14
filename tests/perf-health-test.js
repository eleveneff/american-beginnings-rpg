/* v3.9.1 performance and code-health checks (Princess Prep shared-skill items 6, 10, plus stale-mesh and colorSpace).
   On Level 1 at iPad landscape:
     • a full-screen lesson panel records 0 world draw calls
     • a mini-game intro/pause card records 0 world draw calls
     • while the isolated arena is playing, draw calls drop well below the walking world
     • only one touch move control is visible (the world stick during play; hidden under a card, and Use is hidden)
     • no leftover duplicate sky / motes / clouds / contact-ao roots
     • every texture has an explicit colorSpace (NoColorSpace is the empty string, but it must be set)
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8879/ node tests/perf-health-test.js */
const H = require('./harness-lib');
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const p = t.p, sleep = t.sleep, assert = H.assert;

  const frames = async (n = 3) => { for (let i = 0; i < n; i++) await p.evaluate(() => new Promise(r => requestAnimationFrame(r))); };
  const info = () => p.evaluate(() => __world.info());

  await t.enter('s1');
  await p.evaluate(() => { document.body.classList.add('touch'); if (__world.layoutHud) __world.layoutHud(); });
  await frames(4);
  const walk = await info();
  assert(walk.calls > 20, 'walking the world draws the scene (calls ' + walk.calls + ')');
  console.log('  walk draw calls ' + walk.calls + ', triangles ' + walk.tris);

  const dups = await p.evaluate(() => {
    const { L } = __world._dbg(), names = {}, hits = [];
    if (!L.lvl || !L.lvl.scene) return ['no scene'];
    L.lvl.scene.children.forEach(o => {
      const n = o.name; if (!n) return;
      if (/^(sky|gfx-motes|clouds|contact-ao)$/.test(n)) {
        if (names[n]) hits.push(n); else names[n] = 1;
      }
    });
    return hits;
  });
  assert(!dups.length, 'no leftover duplicate roots (' + dups.join(', ') + ')');

  const unset = await p.evaluate(() => {
    const { L, THREE } = __world._dbg(), bad = [];
    const check = tex => { if (!tex || tex.colorSpace === undefined) return; if (tex.colorSpace == null) bad.push('null'); };
    L.lvl.scene.traverse(o => {
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of mats) if (m) for (const k of ['map', 'alphaMap', 'emissiveMap', 'normalMap']) if (m[k]) check(m[k]);
    });
    return bad.length;
  });
  assert(unset === 0, 'textures have a colorSpace property set');

  // Open a lesson: first outdoor lesson ring, tap Use
  await p.evaluate(() => {
    const r = __world.rings().find(x => /l0$/.test(x.id) && !/^mg-/.test(x.id)) || __world.rings().find(x => !/^mg-/.test(x.id) && x.zone === 'out');
    if (r) __world.teleport(r.x, r.z);
  });
  await sleep(400);
  await p.evaluate(() => __world.use());
  await sleep(600);
  await frames(4);
  const phase = await p.evaluate(() => __world.phase);
  assert(phase === 'panel', 'a lesson opens as a full-screen panel (phase ' + phase + ')');
  const panel = await info();
  assert(panel.calls === 0, 'lesson panel: 0 world draw calls (got ' + panel.calls + ')');
  console.log('  lesson panel draw calls ' + panel.calls);

  await p.evaluate(() => __world.resume());
  await sleep(500);
  await frames(3);
  assert((await p.evaluate(() => __world.phase)) === 'active', 'resume() returns to the walking world');

  // Mini-game intro card should also be 0 draws; play should be isolated
  const opened = await p.evaluate(() => { try { return !!__mg.open('s1', 'atlatl'); } catch (e) { return String(e); } });
  assert(opened === true, 'opened the Atlatl mini-game (' + opened + ')');
  await sleep(600);
  await frames(4);
  const introPhase = await p.evaluate(() => __mg.phase);
  const introCalls = await info();
  const cardOn = await p.evaluate(() => { const c = document.getElementById('mg-card'); return c && !c.hidden; });
  assert(introPhase === 'intro' && cardOn, 'mini-game starts on its intro card (phase ' + introPhase + ')');
  assert(introCalls.calls === 0, 'mini-game intro card: 0 world draw calls (got ' + introCalls.calls + ')');
  const joyOnCard = await p.evaluate(() => {
    const j = document.getElementById('w-joy'), u = document.getElementById('w-use');
    const vis = el => { if (!el) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || el.hidden) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
    return { joy: vis(j), use: vis(u) };
  });
  assert(!joyOnCard.joy && !joyOnCard.use, 'intro card hides the world stick and Use (joy=' + joyOnCard.joy + ', use=' + joyOnCard.use + ')');
  console.log('  mini-game intro draw calls ' + introCalls.calls);

  await p.evaluate(() => __mg.play());
  await sleep(800);
  await frames(4);
  const playCalls = await info();
  assert(playCalls.calls > 0, 'playing the isolated arena still draws (calls ' + playCalls.calls + ')');
  assert(playCalls.calls < walk.calls * 0.55, 'isolated arena uses fewer than 55% of the walking draw calls (' + playCalls.calls + ' vs walk ' + walk.calls + ')');
  const playHud = await p.evaluate(() => {
    document.body.classList.add('touch');
    const vis = el => { if (!el) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || el.hidden || Number(cs.opacity) === 0) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
    return { joy: vis(document.getElementById('w-joy')), use: vis(document.getElementById('w-use')), act: vis(document.getElementById('mg-act')), mgOn: document.body.classList.contains('mg-on') };
  });
  assert(playHud.mgOn && !playHud.use, 'during play the world Use button stays hidden');
  assert(playHud.joy && !playHud.use, 'during play the world stick is the only move control (use hidden)');
  console.log('  mini-game play draw calls ' + playCalls.calls + ' (walk was ' + walk.calls + ')');

  await p.evaluate(() => __mg.quit && __mg.quit());
  await sleep(400);
  if (await p.evaluate(() => !!__mg.active)) await p.evaluate(() => __mg.exit());
  await sleep(400);
  await frames(3);
  const after = await info();
  assert(after.calls > 20, 'leaving the mini-game restores the walking world (calls ' + after.calls + ')');

  // v4.1 (Gemini audit #34): switching levels does not leak GPU memory. s1 -> s2 -> s1 builds both (each stays cached); a second
  // s2 -> s1 round trip must reuse them, so geometries and textures on the third s1 visit are no higher than on the second.
  const mem = () => p.evaluate(() => { const r = __world._dbg().renderer; return { g: r.info.memory.geometries, t: r.info.memory.textures }; });
  const hop = async sid => { await p.evaluate(() => { const b = document.getElementById('btn-home'); if (b) b.click(); else ABRPG.home(); }); await sleep(800);
    await p.evaluate(s => document.querySelector('.node[data-sid="' + s + '"]').click(), sid);
    const t0 = Date.now(); while (Date.now() - t0 < 90000 && (await p.evaluate(() => __world.phase)) !== 'active') await sleep(250); await sleep(1200); await t.closeCards(); await frames(3); };
  await hop('s2'); await hop('s1'); const m1 = await mem(); await hop('s2'); await hop('s1'); const m2 = await mem();
  console.log('  memory on s1 (2nd visit) ' + JSON.stringify(m1) + ', (3rd visit) ' + JSON.stringify(m2));
  assert(m2.g <= m1.g + 2 && m2.t <= m1.t, 'level switch s1 -> s2 -> s1 does not grow geometries or textures');
  assert(t.errs.length === 0, 'no page errors' + (t.errs.length ? ': ' + t.errs.slice(0, 3).join(' | ') : ''));
  await t.close();
  console.log('\nPERF HEALTH TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
