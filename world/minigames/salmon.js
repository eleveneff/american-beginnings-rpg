// Mini-game s2 · Salmon Dip-Net. Stand on a wooden platform over a waterfall; salmon leap up the falls. Slide the long-handled
// net with A / S and press E to scoop a fish while it is in the air. History: Columbia River peoples fished from platforms at
// Celilo Falls for thousands of years; salmon was dried and smoked for winter; the First Salmon Ceremony.
// v3.13: a winter quota. Big salmon fill the drying rack; small ones stand for the fish the people let swim on upriver,
// so scooping one is a slip. Master: 50 s, a smaller net, and more small fish late in the run.
import { THREE, P, BOX, CYL, SPH, CONE, clamp, lerp, tuftGeo, rockGeo, rng, isTouch } from './lib.js';

export default {
  title: 'Salmon Dip-Net', icon: '🐟', era: 'Pacific Northwest · long before 1492', act: 'Scoop the salmon',
  intro: 'Every year, huge runs of <b>salmon</b> swam up the rivers of the Pacific Northwest. At waterfalls like <b>Celilo Falls</b> on the Columbia River, fishers stood on <b>wooden platforms</b> and caught leaping salmon with long-handled <b>dip nets</b>.',
  how: 'Slide the net with <kbd>A</kbd> / <kbd>S</kbd> (or ◀ ▶). When a <b>big red salmon</b> leaps into the glowing ring, press <kbd>E</kbd>. Fill the <b>winter drying rack</b>. Let the <b>small silver</b> fish swim on! (🐠 counts small ones scooped.)',
  tryit: 'Move the net with <kbd>A</kbd> / <kbd>S</kbd>. Press <kbd>E</kbd> when a big red salmon leaps through the ring. Skip the small ones.',
  hint: 'Watch for the splash: a fish jumps from that spot a moment later. Big red salmon only! Let the small silver ones go by, even when they leap right at your net.',
  master: true,   // v3.13: has Master knobs
  masterNote: 'less time, a smaller net, and more small fish late',
  recap: { small: 'Scooped a small salmon. Let the little silver ones swim on.', whiff: 'Scooped at empty air. Wait until the fish is up in the ring.', slow: 'Ran out of time. Slide under the splash before the fish leaps.' },
  fact: 'People fished at Celilo Falls for more than 10,000 years. They dried and smoked salmon to eat all winter and traded it far and wide. Many peoples held a <b>First Salmon Ceremony</b> to give thanks, and they let plenty of fish swim on upriver so the salmon would return the next year. (In this game, the small fish stand for the ones they let pass.)',
  build(ctx) {
    const { kit, root, easy, master } = ctx, NEED = easy ? 6 : 8, TIME = easy ? 70 : master ? 50 : 60, NR = easy ? 0.95 : master ? 0.6 : 0.7, NETZ = 4.2;
    const SPAWN = easy ? 1.6 : master ? 1.15 : 1.3, LEAP = easy ? 1.5 : master ? 1.15 : 1.25, SMALL0 = easy ? 0.25 : master ? 0.38 : 0.32, SMALL1 = easy ? 0.3 : master ? 0.55 : 0.42, KEEP = easy ? 4 : master ? 2 : 3;
    ctx.isolate();
    // river below the falls, the falls, basalt cliffs, the platform
    const bed = -2.0, GL = bed + 2.6, RX = -0.95, RZ = 0.42;   // RX/RZ: the drying rack on the near bank   // river surface, ground level of the gorge rim
    const gr = [P(BOX(80, 3, 30), '#5a8a3a', 0, GL - 1.5, -14.6), P(BOX(80, 3, 40), '#5a8a3a', 0, GL - 1.2, 30.5), P(BOX(30, 3, 10.4), '#5a8a3a', -23, GL - 1.5, 5.4), P(BOX(30, 3, 10.4), '#5a8a3a', 23, GL - 1.5, 5.4),
      P(BOX(80, 2.6, 0.6), '#5a5248', 0, GL - 1.3, 0.1), P(BOX(0.6, 2.6, 10.4), '#5a5248', 7.9, GL - 1.3, 5.4), P(BOX(0.6, 2.6, 10.4), '#5a5248', -7.9, GL - 1.3, 5.4)];
    for (let i = 0; i < 26; i++) { const sd = i % 2 ? 1 : -1, x = sd * (9.5 + ctx.rnd() * 18), z = -6 + ctx.rnd() * 34, h = 3 + ctx.rnd() * 3; if (z < 0 && Math.abs(x) < 12) continue;
      gr.push(P(CYL(0.15, 0.22, 1.2, 5), '#4a3220', x, GL + 0.6 + (z > 10.5 ? 0.3 : 0), z), P(CONE(0.9 + h * 0.12, h, 7), i % 3 ? '#1f4a2e' : '#2a5a36', x, GL + 1.2 + h / 2 + (z > 10.5 ? 0.3 : 0), z)); }
    root.add(kit.mesh(gr, { recv: true }));
    // v4.0 graphics: grass tufts and rounded river stones on the gorge rims (instanced, own RNG stream)
    const rim = (x, z) => !(Math.abs(x) < 8.2 && z > -1 && z < 11) && !(Math.abs(x + RX) < 1.6 && Math.abs(z - RZ) < 1.6);
    kit.clutter(root, { geo: tuftGeo('#4a7a34', '#86aa4e', 0.5), n: 120, box: [-34, 34, -26, 40], ok: rim, y: GL, scale: [0.8, 1.6], rnd: rng(61) });
    kit.clutter(root, { geo: tuftGeo('#4a7a34', '#a8c45a', 0.6), n: 90, box: [-14, 14, -12, -0.8], ok: rim, y: GL, scale: [1.1, 2.0], rnd: rng(63) });
    kit.clutter(root, { geo: tuftGeo('#5a8a3a', '#f0d24a', 0.5), n: 36, box: [-12, 12, -10, -0.8], ok: rim, y: GL, scale: [1.0, 1.6], rnd: rng(64) });
    kit.clutter(root, { geo: rockGeo(0.5, '#7d7a74', 8), n: 18, box: [-26, 26, -6, 8], ok: (x, z) => Math.abs(x) > 8.5, y: GL, scale: [0.6, 1.6], cast: true, rnd: rng(62) });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 10.6), kit.mat({ color: '#3a7aa0' })); water.rotation.x = -Math.PI / 2; water.position.set(0, bed, 5); root.add(water);
    const fallsTex = kit.canvasTex(128, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d8f0fa'); gr.addColorStop(0.4, '#9fd0e8'); gr.addColorStop(1, '#eef8ff'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 70; i++) { x.lineWidth = 1.5 + Math.random() * 3; const a = Math.random() * w; x.beginPath(); x.moveTo(a, 0); x.quadraticCurveTo(a + (Math.random()-0.5)*14, h*0.5, a + (Math.random()-0.5)*8, h); x.stroke(); } });
    fallsTex.wrapT = THREE.RepeatWrapping; fallsTex.repeat.set(4, 1);
    const falls = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 2.95), kit.track(new THREE.MeshBasicMaterial({ map: fallsTex }))); falls.position.set(0, bed + 1.47, 10.25); falls.rotation.y = Math.PI; root.add(falls);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 20), kit.mat({ color: '#4a8ab0' })); top.rotation.x = -Math.PI / 2; top.position.set(0, GL + 0.33, 20.6); root.add(top);
    const cl = []; for (let i = 0; i < 9; i++) { const x = -8 + i * 2; cl.push(P(new THREE.DodecahedronGeometry(1.1, 0), i % 2 ? '#3e3a36' : '#4a4540', x, bed + 2.3, 10.6, 0, i, 0, 1, 0.5, 0.7)); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) cl.push(P(new THREE.DodecahedronGeometry(1.4, 0), '#4a4540', s * (8.4 + ctx.rnd()), bed + 1 + i * 0.3, 2 + i * 3, 0, i, 0, 1, 1.4, 1));
    root.add(kit.mesh(cl));
    const foam = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.9, 10), kit.basic({ color: '#fff', transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(-7 + i * 2.8, bed + 0.04, 9.3); root.add(m); foam.push(m); }
    const plat = kit.mesh([P(BOX(3.4, 0.14, 2.4), '#8a6238', 0, bed + 2.0, 1.4), P(BOX(3.4, 0.08, 0.1), '#5a3a1e', 0, bed + 2.5, 2.55), ...[[-1.6, 0.3], [1.6, 0.3], [-1.6, 2.5], [1.6, 2.5]].map(([x, z]) => P(CYL(0.1, 0.12, 2.6, 6), '#5a3a1e', x, bed + 0.9, z)),
      P(BOX(0.06, 0.6, 0.06), '#5a3a1e', -1.6, bed + 2.3, 2.55), P(BOX(0.06, 0.6, 0.06), '#5a3a1e', 1.6, bed + 2.3, 2.55),
      // drying rack with salmon on the bank
      P(CYL(0.04, 0.04, 1.1, 5), '#5a3a1e', RX - 0.7, bed + 2.62, RZ), P(CYL(0.04, 0.04, 1.1, 5), '#5a3a1e', RX + 0.7, bed + 2.62, RZ),
      P(CYL(0.03, 0.03, 1.55, 5), '#5a3a1e', RX, bed + 3.12, RZ, 0, 0, Math.PI / 2)]);
    root.add(plat); kit.ink(plat);
    // winter quota: one split salmon on the drying rack per big fish caught (all strips share one geometry and material)
    const stripG = new THREE.BoxGeometry(0.12, 0.6, 0.04), stripM = kit.mat({ color: '#d8603a' }), strips = [];
    for (let i = 0; i < NEED; i++) { const m = new THREE.Mesh(stripG, stripM); m.position.set(RX - 0.62 + i * (1.24 / (NEED - 1)), bed + 2.8, RZ); m.visible = false; root.add(m); strips.push(m); }
    const rm = () => { try { return !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
    // AB-W7b diegetic station cues (auto-disposed via kit.dispose())
    const rackCue = kit.label('Winter Rack', { size: 0.62, bg: 'rgba(54,36,18,.84)', color: '#ffe5a8' }); rackCue.position.set(RX, bed + 3.65, RZ); root.add(rackCue);
    const ruleCue = kit.label('Big Red Only', { size: 0.72, bg: 'rgba(136,42,32,.86)', color: '#fff5e0' }); ruleCue.position.set(0, bed + 3.45, 9.8); root.add(ruleCue);
    // the net: handle + hoop + mesh bag, slides along x on the platform edge
    const net = new THREE.Group(); root.add(net);
    net.add(kit.mesh([P(CYL(0.035, 0.035, 3.2, 5), '#9a7040', 0, 0.8, -1.4, 1.05), P(new THREE.TorusGeometry(NR * 0.75, 0.04, 5, 16), '#7a5230', 0, 0, 0, Math.PI / 2)]));
    const bag = new THREE.Mesh(new THREE.ConeGeometry(NR * 0.72, 0.9, 12, 1, true), kit.mat({ color: '#d8cfa8', transparent: true, opacity: 0.75, side: THREE.DoubleSide })); bag.rotation.x = Math.PI; bag.position.y = -0.45; net.add(bag);
    const glow = new THREE.Mesh(new THREE.RingGeometry(NR - 0.12, NR, 24), kit.basic({ color: '#3ee0b0', transparent: true, opacity: 0.7, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.05; net.add(glow);
    // big: a spawning chinook, deep red with a dark back; small: a little silver fish (one shared geometry each)
    const bigG = kit.mesh([P(SPH(0.22, 8, 6), '#b8443c', 0, 0, 0, 0, 0, 0, 0.75, 0.85, 2.2), P(SPH(0.2, 8, 6), '#4a3a30', 0, 0.08, 0, 0, 0, 0, 0.6, 0.55, 2.0), P(CONE(0.2, 0.32, 4), '#6a2a24', 0, 0, -0.6, -Math.PI / 2, 0, 0, 0.3, 1, 1), P(CONE(0.07, 0.2, 4), '#4a3a30', 0, 0.2, 0, 0, 0, 0), P(BOX(0.04, 0.04, 0.04), '#111', 0.11, 0.08, 0.36)]).geometry;
    const smallG = kit.mesh([P(SPH(0.22, 8, 6), '#eef3f8', 0, 0, 0, 0, 0, 0, 0.7, 0.75, 2.1), P(SPH(0.2, 8, 6), '#5a7a96', 0, 0.07, 0, 0, 0, 0, 0.6, 0.5, 1.9), P(CONE(0.2, 0.32, 4), '#8a98a8', 0, 0, -0.6, -Math.PI / 2, 0, 0, 0.3, 1, 1), P(BOX(0.04, 0.04, 0.04), '#111', 0.11, 0.08, 0.36)]).geometry;
    const fishMat = kit.mat({ vertexColors: true });
    for (const g of [bigG, smallG]) { const h = new THREE.Mesh(g, fishMat); h.visible = false; root.add(h); }   // holders, so dispose() frees the shared fish shapes
    const fishGeo = big => { const m = new THREE.Mesh(big ? bigG : smallG, fishMat); m.scale.setScalar(big ? 1.3 : 0.82); m.castShadow = true; m.userData.shared = true; return m; };
    let nx = 0, caught = 0, kept = 0, gated = false, missed = 0, t = 0, sT = 1.2, ended = false, scoop = 0, pend = null, pendingScoop = false; const fish = [];
    const NY = bed + 1.6;
    const st = () => ctx.status('🐟 Rack ' + caught + '/' + NEED + ' · 🐠 ' + kept + '/' + KEEP + ' · ⏱ ' + Math.max(0, Math.ceil(TIME - t)));
    const spawn = (x, big, delay) => { const m = fishGeo(big); m.visible = false; root.add(m); fish.push({ m, x, big, k: -0.7 - delay / LEAP, t0: t + delay, dur: LEAP, done: false }); kit.puff(new THREE.Vector3(x, bed + 0.1, NETZ), '#ffffff', big ? 7 : 4, { spread: big ? 0.45 : 0.25, up: big ? 1.1 : 0.7 }); };
    // the fish in the net's ring nearest its centre (so a pair never scoops the wrong one by list order)
    const pick = (lo, hi, rad) => { let best = null, bd = 1e9; for (const f of fish) { if (f.done || f.k <= lo || f.k >= hi) continue; const d = Math.abs(f.x - nx); if (d < rad && d < bd) { bd = d; best = f; } } return best; };
    ctx.placeHero(0.4, bed + 2.07, 1.0, 0);
    ctx.cam(-0.8, bed + 6.0, -2.6, 0, bed + 0.4, 7.2, true);
    return {
      start() { st(); ctx.actLabel('Scoop the salmon'); ctx.prompt(isTouch(ctx) ? 'Steer with ◀/▶ under the splash. Scoop only the BIG red salmon; let the small silver ones go.' : 'Steer with A/S under the splash. Scoop only the BIG red salmon; let the small silver ones go.', 3.6); ctx.msg('Watch for leaping salmon!', 'info', 1.5); },
      bot(lose) { const f = fish.filter(f => !f.done && f.big === !lose && f.k < 0.8).sort((a, b) => a.t0 - b.t0)[0]; if (!f) return {}; const dx = f.x - nx; const up = f.k > 0 && f.k < 1;
        const near = pick(0.12, 0.9, NR); return { x: Math.abs(dx) < 0.15 ? 0 : (dx > 0 ? -1 : 1), press: up && near === f && Math.abs(dx) < NR * 0.6 && f.k > 0.25 && f.k < 0.75 && scoop <= 0 }; },
      action() { if (ended || scoop > 0) return;
        let got = pick(0.12, 0.9, NR) || pick(0.05, 1.0, NR * 1.15);
        if (got && !got.big) { pendingScoop = false; scoop = 0.45; got.done = true; got.caught = true; got.release = true; kept++; ctx.miss('small');
          kit.puff(new THREE.Vector3(nx, NY, NETZ), '#bfe6ff', 8, { spread: 0.5, up: 1.2 });
          if (!rm() && ctx.feel && ctx.feel.startShake) ctx.feel.startShake(0.09, 0.06);
          if (ctx.grace('That was a small one! Let it go. Only big red salmon go on the rack. (This first one does not count.)')) kept--;
          else { ctx.msg('🐠 A small one! You let it go, but that counts.', 'bad', 1.5); ctx.flash('bad'); ctx.sfx('miss'); }
          st(); if (kept >= KEEP) { ended = true; pend = { t: 0.8, f: () => ctx.lose('Too many small salmon were scooped. The people let young fish swim on so the run would come back.') }; } return; }
        if (got) { pendingScoop = false; scoop = 0.45; got.done = true; got.caught = true; caught++; kit.puff(new THREE.Vector3(nx, NY, NETZ), '#bfe6ff', 12, { spread: 0.6, up: 1.6 }); ctx.msg(['Got one!', 'Nice scoop!', 'Big chinook!', 'Great catch!'][caught % 4], 'good'); ctx.flash('good'); ctx.sfx('scoop'); if (strips[caught - 1]) { strips[caught - 1].visible = true; strips[caught - 1].userData.pop = 0.35; } if (!rm() && ctx.feel) { if (ctx.feel.startHitStop) ctx.feel.startHitStop(0.05); if (ctx.feel.startShake) ctx.feel.startShake(0.055, 0.032); }  st();
          if (caught >= NEED) { ended = true; pend = { t: 0.8, f: () => ctx.win('The drying rack is full: ' + caught + ' big salmon for winter, and ' + missed + ' fish swam on upriver to spawn.') }; }
          else if (!gated && caught >= Math.ceil(NEED / 2)) { gated = true; ctx.gate({ q: 'Half the rack is full. Why did fishers at Celilo Falls let many salmon swim on upriver?', a: ['So enough would spawn and the run would come back', 'Because their nets could not hold any more', 'Because salmon was only eaten in summer'], why: 'Salmon swim upriver to lay their eggs. Letting plenty pass meant salmon returned year after year. Many peoples also held a First Salmon Ceremony to give thanks.', cost: 'A big salmon slipped past while you thought it over (−4 s).', done: ok => { if (!ok) t += 4; } }); } }
        else if (ctx.feel && ctx.feel.pressedWithin(0.15) && fish.some(f => !f.done && f.k > -0.15 && f.k < 1.05)) { pendingScoop = true; }
        else { pendingScoop = false; scoop = 0.45; if (!rm() && ctx.feel && ctx.feel.startShake) ctx.feel.startShake(0.05, 0.028); ctx.miss('whiff'); ctx.msg('Missed! Wait for a leap.', 'bad', 0.9); ctx.sfx('miss'); }
      },
      update(dt, inp) {
        t += dt; if (pend) { pend.t -= dt; if (pend.t <= 0) { const f = pend.f; pend = null; f(); } return; }
        if (ended) return;
        nx = clamp(nx - inp.x * 5.1 * dt, -5.5, 5.5);
        scoop = Math.max(0, scoop - dt); const sk = scoop > 0 ? Math.sin((0.45 - scoop) / 0.45 * Math.PI) : 0;
        net.position.set(nx, NY + 0.1 + sk * 0.6, NETZ - sk * 0.4); net.rotation.x = -sk * 0.5;
        ctx.placeHero(clamp(nx * 0.25, -1.2, 1.2) + 1.0, bed + 2.07, 1.2, 0);
        fallsTex.offset.y = (fallsTex.offset.y + dt * 1.4) % 1; foam.forEach((f, i) => { const s = 1 + 0.15 * Math.sin(t * 5 + i); f.scale.set(s, s, 1); });
        sT -= dt;
        if (sT <= 0 && t < TIME - 1.5) { sT = SPAWN + ctx.rnd() * 0.9; const late = t > TIME * 0.5, pS = late ? SMALL1 : SMALL0;
          const x = (ctx.rnd() - 0.5) * 9.6, big = ctx.rnd() >= pS; spawn(x, big, 0);
          // sometimes a pair leaps together, one of each size and far enough apart that only one fits the net
          if (!easy && ctx.rnd() < (master ? 0.35 : 0.25)) { const x2 = clamp(x + (x > 0 ? -1 : 1) * (2.4 + ctx.rnd() * 1.6), -4.8, 4.8); spawn(x2, !big, 0.15); } }
        for (const f of fish) {
          if (f.caught && f.release) { f.fade = (f.fade || 0) + dt; f.m.position.set(f.x, NY - f.fade * 3, NETZ + f.fade * 4); f.m.rotation.x = 0.6; if (f.fade > 0.6) { f.m.visible = false; f.gone = true; } continue; }
          if (f.caught) { f.m.position.lerp(new THREE.Vector3(nx, NY - 0.2, NETZ), Math.min(1, dt * 10)); f.fade = (f.fade || 0) + dt; if (f.fade > 0.5) { f.m.visible = false; f.gone = true; } continue; }
          f.k += dt / f.dur; if (f.k < 0) continue; f.m.visible = f.k <= 1.05;
          // leap: from the pool below the platform up toward the falls lip
          const k = Math.min(f.k, 1); f.m.position.set(f.x, bed + Math.sin(k * Math.PI) * 2.3 + k * 0.5, NETZ - 1.2 + k * 5.6); f.m.rotation.x = -Math.cos(k * Math.PI) * 0.9; f.m.rotation.z = Math.sin(t * 20) * 0.15;
          if (f.k > 1 && !f.done) { f.done = true; if (f.big) missed++; kit.puff(new THREE.Vector3(f.x, bed + 2.6, 9.8), '#ffffff', 5, { spread: 0.3, up: 0.8 }); }
          if (f.k > 1.1) { f.m.visible = false; f.gone = true; }
        }
        for (let i = fish.length - 1; i >= 0; i--) if (fish[i].gone) { root.remove(fish[i].m); fish.splice(i, 1); }
        // v3.14 polish: the ring reads the fish in reach (gold = big salmon, pale = small one), and new rack strips pop in
        { const nf = pick(0.12, 0.9, NR); glow.material.color.set(nf ? (nf.big ? '#ffd34a' : '#dfe8f0') : '#3ee0b0'); glow.material.opacity = nf ? 0.95 : 0.5 + 0.3 * Math.sin(t * 7); }
        for (const m of strips) if (m.userData.pop > 0) { m.userData.pop = Math.max(0, m.userData.pop - dt); const k = 1 - m.userData.pop / 0.35; m.scale.set(1 + 0.5 * Math.sin(k * Math.PI), 0.3 + 0.7 * k + 0.25 * Math.sin(k * Math.PI), 1); }
        st();
        if (pendingScoop && !ended) this.action();
        if (t >= TIME) { ended = true; ctx.miss('slow'); return ctx.lose('Time is up! The rack holds ' + caught + ' of ' + NEED + ' big salmon. Move the net under the splash before the fish jumps.'); }
      },
    };
  }
};
