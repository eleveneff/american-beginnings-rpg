// Mini-game s5 · Hornworm Patrol. Nine tobacco plants; fat green hornworms crawl onto the leaves. Walk between the plants
// (W/Z/A/S) and press E to pick the worm off before it chews the leaf. Pick 12 worms. History: John Rolfe's tobacco (1612),
// Virginia's cash crop, and the hard hand labour behind it: indentured servants and, from 1619, enslaved Africans.
// v3.13: spread. A worm left until it chews a leaf does not vanish: it crawls to the next plant and keeps eating, so one
// ignored worm can ruin a row. Triage the hungriest worm. Master: 3 leaves, 4 s worms, faster crawl-on, up to 3 at once.
import { THREE, P, BOX, CYL, SPH, CONE, clamp, lerp, person, tuftGeo, rockGeo, rng, isTouch, cueText, reducedMotion } from './lib.js';

export default {
  title: 'Hornworm Patrol', icon: '🐛', era: 'Virginia tobacco fields · about 1620', act: 'Pick the hornworm',
  intro: 'In <b>1612</b> John Rolfe grew a sweeter kind of <b>tobacco</b> in Virginia, from seeds brought from the Caribbean. People in England paid well for it, and tobacco became the crop that kept the colony alive. But fat green <b>hornworms</b> love tobacco leaves.',
  how: 'Walk from plant to plant with <kbd>W</kbd> <kbd>Z</kbd> <kbd>A</kbd> <kbd>S</kbd> (or the arrows). When you reach a plant with a worm, press <kbd>E</kbd> to pick it off. Pick <b>12 worms</b>. Careful: a worm left too long chews a leaf and then <b>crawls to the next plant</b>!',
  tryit: 'Walk with <kbd>W</kbd> <kbd>Z</kbd> <kbd>A</kbd> <kbd>S</kbd> to a worm, then press <kbd>E</kbd> to pick it off.',
  hint: 'Go for the hungriest worm first (its flag turns red). A worm that chews a leaf crawls to the next plant and keeps eating, so never let one get that far.',
  master: true,   // v3.13: has Master knobs
  masterNote: 'only 3 leaves to lose, hungrier worms, and they crawl on sooner',
  recap: { chewed: 'A worm chewed a leaf. Pick the one with the reddest flag first.', spread: 'A worm crawled to the next plant. Stop the old ones before they move on.', empty: 'Pressed E at a plant with no worm. Walk to a flag first.' },
  fact: 'Tobacco made Virginia rich, but it took endless hand work: planting, picking worms, cutting and drying. Much of it was done by <b>indentured servants</b> from England, and starting in <b>1619</b> by Africans who had been captured and <b>enslaved</b>. That same year Virginia also held the first <b>elected assembly</b> in English America.',
  build(ctx) {
    const { kit, root, easy, master } = ctx, N = 12, RUIN = easy ? 6 : master ? 3 : 4, LIFE = easy ? 7 : master ? 4 : 5, GAP = 1.7, Z0 = 2.4;
    const CAP = easy ? 2 : 3, REST = easy ? 0.3 : master ? 0.6 : 0.45, CRAWL = 0.8;   // REST: how hungry a worm still is when it reaches the next plant
    ctx.isolate();
    const g = [];
    // field, rows of tobacco beyond, a split-rail fence, a tobacco barn with leaves hanging, woods
    g.push(P(BOX(90, 0.4, 70), '#7a8a48', 0, -0.2, 8, 0, 0, 0, 1, 1, 1, 0.05), P(BOX(9, 0.06, 7.4), '#8a6a44', 0, 0.01, Z0 + GAP));
    const leafy = (x, z, s, a) => { g.push(P(CYL(0.04, 0.05, 1.0 * s, 5), '#6a8a3a', x, 0.5 * s, z)); for (let k = 0; k < 5; k++) { const ang = a + k * 1.26; g.push(P(SPH(0.32 * s, 7, 4), ['#4f8a34', '#5a9a3a', '#47803a'][k % 3], x + Math.cos(ang) * 0.26 * s, (0.25 + k * 0.14) * s, z + Math.sin(ang) * 0.26 * s, 0, -ang, 0.4, 1.4, 0.18, 0.7)); } g.push(P(SPH(0.07 * s, 5, 4), '#e890a8', x, 1.05 * s, z)); };
    for (let r = 0; r < 5; r++) for (let c = -9; c <= 9; c++) { const x = c * 1.3, z = Z0 + 4.6 + r * 1.3; if (ctx.rnd() < 0.1) continue; leafy(x + (ctx.rnd() - 0.5) * 0.3, z, 0.8 + ctx.rnd() * 0.25, ctx.rnd() * 6); }
    for (let r = 0; r < 4; r++) for (const s of [-1, 1]) for (let c = 0; c < 4; c++) leafy(s * (4.6 + c * 1.3), Z0 + r * 1.3, 0.85, ctx.rnd() * 6);
    for (let i = -10; i <= 10; i++) { g.push(P(BOX(0.12, 0.9, 0.12), '#7a5a3a', i * 2.2, 0.45, -1.6)); g.push(P(BOX(2.3, 0.08, 0.06), '#8a6a44', i * 2.2 + 1.1, 0.7, -1.6, 0, 0.12 * (i % 2 ? 1 : -1)), P(BOX(2.3, 0.08, 0.06), '#8a6a44', i * 2.2 + 1.1, 0.35, -1.6, 0, -0.1 * (i % 2 ? 1 : -1))); }
    g.push(P(BOX(5, 2.6, 3.4), '#7a5a3a', -9.5, 1.3, 16), P(CYL(0.1, 2.75, 5.4, 4, 1), '#5a4430', -9.5, 3.0, 16, 0, Math.PI / 4, Math.PI / 2, 1, 1, 0.62));
    for (let i = 0; i < 7; i++) g.push(P(BOX(0.25, 0.7, 0.04), '#a88a3a', -11.4 + i * 0.6, 1.9, 14.25));
    for (let i = 0; i < 26; i++) { const x = -32 + i * 2.6 + (ctx.rnd() - 0.5), z = 24 + ctx.rnd() * 4, h = 4 + ctx.rnd() * 3; g.push(P(CYL(0.15, 0.2, h, 5), '#5a3e26', x, h / 2, z), P(SPH(1.6, 7, 5), ['#3a6a30', '#4a7a36', '#2f5a2a'][i % 3], x, h + 0.4, z)); }
    root.add(kit.mesh(g, { cast: false, recv: true }));
    // v4.0 graphics: meadow grass and goldenrod round the field, and a few rounded stones by the fence (instanced, own RNG stream, jittered)
    const free = (x, z) => !(Math.abs(x) < 13.5 && z > 0.6 && z < 14.2) && !(Math.abs(x) < 4.8 && z > -1.2 && z < 7.4) && !(x < -6.5 && x > -12.8 && z > 13 && z < 19.2);
    kit.clutter(root, { geo: tuftGeo('#5a7a38', '#8aaa52', 0.5), n: 150, box: [-34, 34, -14, 22], ok: free, y: 0, scale: [0.8, 1.6], rnd: rng(51) });
    kit.clutter(root, { geo: tuftGeo('#5a8a3a', '#e8c84a', 0.45), n: 40, box: [-30, 30, -10, 20], ok: free, y: 0, scale: [0.8, 1.3], rnd: rng(52) });
    kit.clutter(root, { geo: rockGeo(0.4, '#8a8478', 5), n: 14, box: [-22, 22, -4.5, -2.4], ok: free, y: 0, scale: [0.6, 1.4], cast: true, rnd: rng(53) });
    // two other workers down the rows (servants in work clothes), bent over the plants
    const crew = [];
    for (const [x, z, c] of [[6.2, Z0 + 5.2, '#8a7a5a'], [-6.8, Z0 + 3.4, '#6a5a44']]) { const p = person(kit, { coat: c, pants: '#5a4a34', hat: 'brim', skin: x > 0 ? '#e2b48c' : '#7a4a2a' }); p.position.set(x, 0, z); p.rotation.y = Math.PI + (x > 0 ? 0.4 : -0.4); root.add(p); crew.push(p); }
    // the nine plants she tends: each has its own leaf material so chewed plants turn brown
    const plants = [];
    for (let r = 0; r < 3; r++) for (let c = -1; c <= 1; c++) {
      const x = -c * GAP, z = Z0 + r * GAP, pg = [], a = ctx.rnd() * 6;
      pg.push(P(CYL(0.05, 0.06, 1.2, 5), '#6a8a3a', 0, 0.6, 0));
      for (let k = 0; k < 6; k++) { const ang = a + k * 1.05; pg.push(P(SPH(0.4, 8, 4), k % 2 ? '#5aa03c' : '#4f9036', Math.cos(ang) * 0.33, 0.25 + k * 0.15, Math.sin(ang) * 0.33, 0, -ang, 0.4, 1.5, 0.18, 0.75)); }
      pg.push(P(SPH(0.09, 6, 4), '#f0a0b8', 0, 1.25, 0), P(SPH(0.07, 6, 4), '#f0a0b8', 0.08, 1.2, 0.05));
      const mat = kit.mat({ vertexColors: true }); const m = kit.mesh(pg, { mat }); kit.ink(m); m.position.set(x, 0, z); root.add(m);
      // the worm: fat green segments, white side stripes, a red horn at the tail
      const wg = []; for (let s = 0; s < 6; s++) wg.push(P(SPH(0.075 - Math.abs(s - 2) * 0.006, 7, 5), s % 2 ? '#7ac04a' : '#88cc55', 0, 0, s * 0.1 - 0.25, 0, 0, 0, 1, 0.95, 1.1), P(BOX(0.01, 0.05, 0.03), '#f4f4e0', 0.07, 0, s * 0.1 - 0.25, 0, 0, 0.3));
      wg.push(P(CONE(0.02, 0.12, 5), '#c83a2a', 0, 0.09, 0.28, -0.5), P(SPH(0.07, 6, 4), '#5a8a2a', 0, 0.01, -0.33));
      const worm = kit.mesh(wg); kit.ink(worm); worm.visible = false; root.add(worm);
      const fm = kit.basic({ color: '#ffd23a' }); const flag = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 8), fm); flag.rotation.x = Math.PI; flag.position.set(x, 1.85, z); flag.visible = false; root.add(flag);
      plants.push({ x, z, r, c: c + 1, m, mat, worm, flag, fm, t: -1, dmg: 0, ang: a, crawl: 0, fx: 0, fz: 0 });
    }
    const sel = kit.mesh([P(CYL(0.62, 0.62, 0.03, 18), '#ffe066', 0, 0.03, 0)]); root.add(sel);
    const pickRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.74, 20), kit.basic({ color: '#9ad860', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); pickRing.rotation.x = -Math.PI / 2; pickRing.visible = false; root.add(pickRing);
    let pickRingT = 0;
    const rm = reducedMotion;
    // AB-W7b diegetic station cues (auto-disposed via kit.dispose())
    const fieldCue = kit.label('Virginia Tobacco · 1620', { size: 0.9, bg: 'rgba(42,32,16,.84)', color: '#f6e7bd' }); fieldCue.position.set(-9.5, 4.9, 14.3); root.add(fieldCue);
    const hurryCue = kit.label('Pick first!', { size: 0.55, bg: 'rgba(186,42,24,.9)', color: '#fff8e8' }); hurryCue.visible = false; root.add(hurryCue);
    let picked = 0, ruined = 0, crawled = 0, gated = false, t = 0, cr = 0, cc = 1, hx = 0, hz = Z0 - 0.6, ended = false, pend = null, spawnT = 1.2, rep = 0, lastDir = '', wave = 0, lastPick = -9, streak = 0;   // v3.14 polish: quick-pick streak (praise only, no stars)
    const cur = () => plants[cr * 3 + cc];
    const st = () => ctx.status('🐛 ' + picked + '/' + N + ' · 🍂 ' + ruined + '/' + RUIN + ' leaves');
    ctx.cam(0.7, 5.6, Z0 - 3.6, 0, 0.2, Z0 + GAP * 1.15, true);
    const spawn = () => { const free = plants.filter(p => p.t < 0); if (!free.length) return; const live = plants.length - free.length; if (live >= CAP) return;
      const p = free[Math.floor(ctx.rnd() * free.length)]; p.t = 0; p.worm.visible = true; };
    const wormAt = p => { const ang = p.ang + 1.05 * 3, k = Math.min(1, p.t / LIFE);
      if (p.crawl > 0) { const u = 1 - p.crawl / CRAWL, tx = p.x + Math.cos(ang) * 0.42, tz = p.z + Math.sin(ang) * 0.42; p.worm.position.set(lerp(p.fx, tx, u), 0.12 + Math.sin(u * Math.PI) * 0.1 + u * 0.78 * u, lerp(p.fz, tz, u)); p.worm.rotation.set(0, Math.atan2(tx - p.fx, tz - p.fz) + Math.sin(t * 10) * 0.2, 0); }
      else { p.worm.position.set(p.x + Math.cos(ang) * 0.42, 0.9, p.z + Math.sin(ang) * 0.42); p.worm.rotation.set(0, -ang + Math.PI / 2 + Math.sin(t * 4) * 0.15, 0); } p.worm.scale.setScalar(1.6 + k * 0.5); p.flag.visible = p.crawl <= 0; p.flag.position.y = 1.85 + Math.abs(Math.sin(t * 5)) * 0.15; p.flag.rotation.y = t * 3; p.fm.color.setRGB(1, 0.82 - k * 0.6, 0.23 - k * 0.2); };
    const tint = p => { const k = Math.min(1, p.dmg * 0.34 + (p.t > 0 ? p.t / LIFE * 0.4 : 0)); p.mat.color.setRGB(1 - k * 0.1, 1 - k * 0.35, 1 - k * 0.75); };
    return {
      start() { st(); ctx.actLabel('Pick the hornworm'); ctx.prompt(isTouch(ctx) ? 'Walk to a plant with a worm, then tap to pick the hornworm off the leaf.' : 'Walk to a plant with a worm, then press E to pick the hornworm off the leaf.', 3.0); ctx.msg('Pick the hornworms!', 'info', 1.4); },
      bot(lose) { if (pend || ended) return {}; const live = plants.filter(p => p.t >= 0); if (lose || !live.length) return {};
        if (!plants.some(q => q.t >= 0 && q.crawl <= 0) && live.length) { const p = live[0]; const dc = p.c - cc, dr = p.r - cr; return !dc && !dr ? {} : Math.abs(dc) >= Math.abs(dr) ? { x: Math.sign(dc) } : { y: Math.sign(dr) }; }
        const p = live.sort((a, b) => b.t - a.t)[0]; const dc = p.c - cc, dr = p.r - cr;
        if (!dc && !dr) return { press: Math.hypot(hx - p.x, hz - (p.z - 0.6)) < 0.5 };
        return Math.abs(dc) >= Math.abs(dr) ? { x: Math.sign(dc) } : { y: Math.sign(dr) }; },
      action() { if (ended || pend) return; const p = cur();
        if (Math.hypot(hx - p.x, hz - (p.z - 0.6)) > 0.7) return;
        if (p.t < 0) { if (!rm() && ctx.feel && ctx.feel.startShake) ctx.feel.startShake(0.045, 0.025); ctx.miss('empty'); ctx.msg('No worm on this plant', 'info', 0.7); return; }
        if (p.crawl > 0) { ctx.msg('Wait, it is still crawling up!', 'info', 0.6); return; }
        p.t = -1; p.worm.visible = false; p.flag.visible = false; picked++; tint(p);
        wave = 1.0; if (!rm()) { pickRingT = 0.38; pickRing.position.set(p.x, 0.06, p.z); pickRing.visible = true; pickRing.scale.setScalar(0.9); } kit.puff(new THREE.Vector3(p.x, 0.9, p.z), '#9ad860', 6, { spread: 0.3, up: 0.8 }); streak = t - lastPick < 2.6 ? streak + 1 : 1; lastPick = t; if (!rm() && ctx.feel) { if (ctx.feel.startHitStop) ctx.feel.startHitStop(0.05); if (ctx.feel.startShake) ctx.feel.startShake(0.055, 0.03); } ctx.msg(streak >= 3 ? '🔥 ' + streak + ' in a row!' : ['Got it!', 'Plucked!', 'Off you go!', 'Nice catch!'][picked % 4], 'good', 0.7); ctx.flash('good'); ctx.sfx('hit'); st();
        if (picked >= N) { ended = true; pickRing.visible = false; hurryCue.visible = false; pend = { t: 1.0, f: () => ctx.win('You picked ' + N + ' hornworms' + (ruined ? ' and lost only ' + ruined + ' leaves' : ' and saved every leaf') + (crawled ? '' : ', and no worm ever reached a second plant') + '. The crop is safe for now.') }; }
        else if (!gated && picked >= 6) { gated = true; ctx.gate({ q: 'Tobacco made Virginia rich. Who did much of the hard field work after <b>1619</b>?', a: ['English indentured servants and enslaved Africans', 'Hired workers sent over from France', 'Only the rich planters and their families'], why: 'Indentured servants worked for years to pay for their trip from England. Starting in 1619, Africans who had been captured and enslaved were forced to work the fields. That same year Virginia held the first elected assembly in English America.', cost: 'While you thought, the hungriest worm kept chewing.', done: ok => { if (!ok) { const q = plants.filter(w => w.t >= 0).sort((a, b) => b.t - a.t)[0]; if (q) q.t = Math.min(LIFE - 0.4, q.t + 1.5); } } }); } },
      update(dt, inp) {
        t += dt;
        wave = Math.max(0, wave - dt);
        for (const p of crew) { const cheer = wave > 0; p.userData.armL.rotation.x = lerp(p.userData.armL.rotation.x, cheer ? -2.0 : -1.1 + Math.sin(t * 2.4 + p.position.x) * 0.3, dt * 8); p.userData.armR.rotation.x = lerp(p.userData.armR.rotation.x, cheer ? -2.0 : -1.1 + Math.cos(t * 2.1 + p.position.x) * 0.3, dt * 8); }
        if (pend) { pend.t -= dt; if (pend.t <= 0) { const f = pend.f; pend = null; f(); } }
        // grid moves: one step per tap, repeating while held (screen-right = local −x, so +x input → next column)
        const dir = Math.abs(inp.x) > 0.32 ? (inp.x > 0 ? 'r' : 'l') : Math.abs(inp.y) > 0.32 ? (inp.y > 0 ? 'f' : 'b') : '';
        rep -= dt; if (dir && !ended && (dir !== lastDir || rep <= 0)) { rep = 0.25;
          if (dir === 'r') cc = Math.min(2, cc + 1); if (dir === 'l') cc = Math.max(0, cc - 1); if (dir === 'f') cr = Math.min(2, cr + 1); if (dir === 'b') cr = Math.max(0, cr - 1); }
        lastDir = dir;
        const p = cur(), tx = p.x, tz = p.z - 0.6, d = Math.hypot(tx - hx, tz - hz), sp = Math.min(d, dt * 6.8);
        if (d > 1e-3) { hx += (tx - hx) / d * sp; hz += (tz - hz) / d * sp; }
        ctx.placeHero(hx, 0, hz, d > 0.05 ? Math.atan2(tx - hx, tz - hz) : 0, d > 0.05 ? 2.5 : 0);
        sel.position.set(p.x, 0, p.z); sel.scale.setScalar(rm() ? 1 : 1 + Math.sin(t * 6) * 0.05);
        if (pickRingT > 0) { pickRingT = Math.max(0, pickRingT - dt); const k = 1 - pickRingT / 0.38; pickRing.scale.setScalar(0.9 + k * 1.15); pickRing.material.opacity = (1 - k) * 0.85; if (pickRingT <= 0) pickRing.visible = false; }
        // worms grow and chew
        if (!ended) { spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = (easy ? 2.0 : master ? 1.35 : 1.6) - Math.min(0.5, picked * 0.04); }
          for (const q of plants) { if (q.t < 0) continue; if (q.crawl > 0) { q.crawl = Math.max(0, q.crawl - dt); wormAt(q); continue; } q.t += dt; wormAt(q); tint(q); { const k = q.t / LIFE; q.worm.scale.setScalar(1 + (!rm() && k > 0.6 ? 0.12 * Math.abs(Math.sin(t * (6 + 14 * k))) : 0)); }   // hungry worms wriggle faster
            if (q.t >= LIFE) { q.t = -1; q.worm.visible = false; q.flag.visible = false; q.dmg++; tint(q); kit.puff(new THREE.Vector3(q.x, 0.8, q.z), '#8a7a3a', 8, { spread: 0.4, up: 0.5 }); ctx.miss('chewed');
              // crawl on: the worm leaves the chewed leaf for a free neighbour, still hungry (not after the run is over)
              const nb = plants.filter(o => o.t < 0 && Math.abs(o.r - q.r) + Math.abs(o.c - q.c) === 1).sort((a, b) => a.dmg - b.dmg);
              if (nb.length && ruined + 1 < RUIN) { const o = nb[0], ang = q.ang + 3.15; o.t = LIFE * REST; o.crawl = CRAWL; o.fx = q.x + Math.cos(ang) * 0.42; o.fz = q.z + Math.sin(ang) * 0.42; o.worm.visible = true; wormAt(o); crawled++; if (!rm() && ctx.feel && ctx.feel.startShake) ctx.feel.startShake(0.06, 0.035); ctx.miss('spread'); ctx.prompt('🐛 It crawled to the next plant and is still hungry!', 1.8); }
              if (ctx.grace('A leaf got chewed up! Go for the hungriest worm first — this first loss does not count.')) { st(); }
              else { ruined++; if (!rm() && ctx.feel && ctx.feel.startShake) ctx.feel.startShake(0.09, 0.06); ctx.msg('A leaf got chewed up!', 'bad', 1.0); ctx.flash('bad'); ctx.sfx('miss'); st();
              if (ruined >= RUIN) { ended = true; pickRing.visible = false; hurryCue.visible = false; for (const w of plants) w.worm.visible = w.flag.visible = false; pend = { t: 1.1, f: () => ctx.lose('The worms chewed ' + ruined + ' leaves. You picked ' + picked + ' of ' + N + '.') }; break; } } } } }
        const near = plants.filter(q => q.t >= 0 && q.crawl <= 0).sort((a, b) => b.t - a.t)[0];
        if (near && !ended && near.t / LIFE >= 0.62) { hurryCue.visible = true; hurryCue.position.set(near.x, 2.55 + (rm() ? 0 : Math.sin(t * 7) * 0.08), near.z); } else hurryCue.visible = false;
        if (near && !ended) ctx.meter(1 - near.t / LIFE, { fill: true, label: '🐛 Hungriest worm' }); else ctx.meter(null);
      },
    };
  }
};
