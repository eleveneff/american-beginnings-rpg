// Mini-game s1 · Stalk the Caribou. Red light / green light: creep toward a grazing herd while the lead cow's head is down,
// freeze when she looks up. Get within throwing range and press E. History: Ice Age hunters on the Beringian grassland
// followed herds of caribou, bison and mammoths; they moved quietly, stayed downwind and worked as a team.
// v3.13: the wind matters. An orange scent zone lies upwind of the herd (the wind carries her smell to them from there);
// W/Z creep in and out, A/S circle around the herd to stay downwind. Master: the wind swings once mid-stalk.
import { THREE, P, BOX, CYL, SPH, CONE, clamp, lerp, tuftGeo, rockGeo, rng, isTouch, cueText, reducedMotion } from './lib.js';

function caribou(kit, big) {
  const g = new THREE.Group(), c = '#8a6a48', d = '#5a4430', w = '#e8e0cc';
  // rounded body, chest, rump, neck and thicker tapered legs so the herd reads as caribou, not boxes
  g.add(kit.mesh([
    P(SPH(0.55, 10, 8), c, 0, 1.18, 0.05, 0, 0, 0, 0.72, 0.62, 1.35),
    P(SPH(0.28, 8, 6), w, 0, 0.95, 0.1, 0, 0, 0, 0.9, 0.4, 1.15),
    P(SPH(0.34, 8, 6), c, 0, 1.32, 0.55, 0, 0, 0, 0.9, 0.7, 0.85),
    P(CYL(0.13, 0.2, 0.5, 8), c, 0, 1.38, 0.78, 0.85),
    P(SPH(0.1, 6, 4), w, 0, 1.08, -0.72, 0.4, 0, 0, 0.7, 0.5, 1.1),
    ...[[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.48], [0.2, -0.48]].map(([x, z]) => P(CYL(0.07, 0.05, 0.95, 6), d, x, 0.48, z)),
  ]));
  const head = new THREE.Group(); head.position.set(0, 1.48, 0.95);
  head.add(kit.mesh([
    P(SPH(0.16, 8, 6), c, 0, 0.08, 0.05, 0, 0, 0, 0.95, 0.85, 1.15),
    P(SPH(0.11, 6, 5), d, 0, -0.02, 0.28, 0.4, 0, 0, 0.7, 0.55, 1.15),
    P(SPH(0.035, 5, 4), '#1a120a', 0, 0.04, 0.48),
    P(CONE(0.04, 0.14, 4), c, -0.1, 0.22, 0.12, 0, 0, 0.5), P(CONE(0.04, 0.14, 4), c, 0.1, 0.22, 0.12, 0, 0, -0.5),
    ...(big ? [-1, 1].flatMap(s => [P(CYL(0.025, 0.035, 0.85, 5), '#d8c8a0', s * 0.12, 0.55, 0.0, -0.35, 0, -s * 0.45), P(CYL(0.02, 0.025, 0.42, 4), '#d8c8a0', s * 0.38, 0.85, 0.18, 0.55, 0, -s * 0.25), P(CYL(0.018, 0.022, 0.32, 4), '#d8c8a0', s * 0.22, 0.95, -0.15, -0.55, 0, -s * 0.15)]) : [-1, 1].map(s => P(CYL(0.02, 0.028, 0.42, 4), '#d8c8a0', s * 0.1, 0.4, 0.05, -0.25, 0, -s * 0.35)))
  ]));
  g.add(head); g.userData.head = head; kit.ink(g); return g;
}

export default {
  title: 'Stalk the Caribou', icon: '🦌', era: 'Beringia & the first Americans · Ice Age', act: 'Creep closer',
  intro: 'Ice Age hunters followed <b>caribou</b> herds across the cold grasslands of <b>Beringia</b>. Caribou spook easily and smell well, so hunters crept in <b>slowly</b>, froze when the herd looked up, and stayed <b>downwind</b>.',
  how: 'Hold <kbd>W</kbd> (▲) to creep while the lead caribou <b>grazes</b>; <b>freeze</b> on <b>❗</b>. <kbd>A</kbd>/<kbd>S</kbd> circle around the herd to keep out of the <b>orange scent zone</b> (the wind carries your smell from there). Inside the green circle, press <kbd>E</kbd>.',
  tryit: 'Use A or S to slip around the orange scent zone, then creep in with W while her head is down.',
  hint: 'Watch the drifting dust: it blows toward the herd. Circle to the side with A or S so the orange zone is not behind you, then creep in only while the lead caribou eats.',
  master: true,   // v3.13: has Master knobs
  masterNote: 'shorter time, quicker look-ups, and the wind shifts once',
  recap: { freeze: 'Moved while she was looking. Let go the moment ❗ shows.', scent: 'Walked into the scent zone. Circle around it with A or S first.', early: 'Pressed E out of range. Wait for the green circle.', slow: 'Ran out of time. Circle wide early, then creep straight in.', shift: 'The wind shifted onto you. Watch the dust and slide away fast.' },
  fact: 'Caribou, bison and mammoths gave Ice Age people meat, warm hides for clothing and tents, and bone and antler for tools. Hunters moved quietly, kept <b>downwind</b> so the animals could not smell them (a pinch of dust or a blade of grass shows which way the wind blows), and worked together as a team.',
  build(ctx) {
    const { kit, root, easy, master } = ctx, D = Math.PI / 180;
    const STR = easy ? 5 : 3, TIME = easy ? 95 : master ? 70 : 80, WARN = easy ? 0.9 : master ? 0.5 : 0.65, RANGE = 8, SPD = 2.75;
    const HALF = (easy ? 20 : master ? 28 : 25) * D, LEN = easy ? 15 : master ? 20 : 18, SNIFF = easy ? 1.5 : master ? 0.6 : 0.9;
    ctx.isolate(['terrain', 'water', 'river', 'lake']);
    // v4.0 graphics (kit v1.1): instanced tufts / rounded rocks round the play area (own RNG stream, +-6% jitter, spare slots at y=-100)
    { const okc = (x, z) => true; kit.clutter(root, { geo: tuftGeo('#8a9a5a', '#bcc880', 0.5), n: 70, box: [-16, 16, -6, 42], ok: okc, y: (x, z) => ctx.gy(x, z), scale: [0.8, 1.6], rnd: rng(93) });
      kit.clutter(root, { geo: rockGeo(0.5, '#8a867c', 6), n: 10, box: [-16, 16, -6, 42], ok: okc, y: (x, z) => ctx.gy(x, z), scale: [0.6, 1.6], cast: true, rnd: rng(94) }); }
    const rm = reducedMotion;
    const FOV0 = ctx.L && ctx.L.cam ? ctx.L.cam.fov : null; let stepT = 0;   // v3.14 polish: focus zoom in range, soft steps
    let hx = 0, hz = 0, herdZ = 23, strikes = 0, t = 0, state = 'graze', sT = 3, ended = false, moving = false, spook = 0, sniff = 0;
    // wind: ax = direction (from the herd) of the upwind side, where her scent would blow onto them. Never straight down her start line.
    let shifted = 0; let ax = (ctx.rnd() < 0.5 ? -1 : 1) * (6 + ctx.rnd() * 10) * D, axGoal = ax, shiftT = -1, gated = false;
    const herd = new THREE.Group(); root.add(herd); const deer = [];
    for (const [x, z, big, ry] of [[0, 0, true, Math.PI], [-2.4, 1.6, false, 2.6], [2.2, 1.2, false, 3.5], [-1.2, 3.6, false, 3.0], [1.4, 4.2, false, 2.8], [3.6, 3.6, false, 3.3]]) {
      const c = caribou(kit, big); c.position.set(x, 0, z); c.rotation.y = ry; c.scale.setScalar(big ? 1.1 : 0.95); herd.add(c); deer.push(c); }
    const lead = deer[0];
    const warn = kit.label('❗', { size: 1.1, bg: 'rgba(200,40,40,.85)' }); warn.scale.set(1.1, 1.1, 1); warn.position.set(0, 3.4, 0); lead.add(warn); warn.visible = false;
    const tufts = []; for (let i = 0; i < 90; i++) { const x = (ctx.rnd() - 0.5) * 26, z = ctx.rnd() * 36 - 4; tufts.push(P(CONE(0.18, 0.5 + ctx.rnd() * 0.4, 4), ['#a8a060', '#8a9a50', '#b8a870'][i % 3], x, ctx.gy(x, z) + 0.2, z, 0, ctx.rnd() * 3)); }
    for (let i = 0; i < 8; i++) { const x = (i % 2 ? 1 : -1) * (5 + ctx.rnd() * 5), z = 2 + i * 3.5; tufts.push(P(new THREE.DodecahedronGeometry(0.5 + ctx.rnd() * 0.4, 0), '#8a8780', x, ctx.gy(x, z) + 0.2, z, 0, i, 0, 1.2, 0.7, 1)); }
    root.add(kit.mesh(tufts, { cast: false }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(RANGE - 0.25, RANGE, 48), kit.basic({ color: '#3ee0b0', transparent: true, opacity: 0.5, depthWrite: false })); ring.rotation.x = -Math.PI / 2; root.add(ring);
    // scent zone: a draped ground wedge (one draw), rebuilt only when the wind or the herd moves
    const NA = 12, NR = 7, zpos = new Float32Array((NA + 1) * (NR + 1) * 3), zidx = [];
    for (let a = 0; a < NA; a++) for (let r = 0; r < NR; r++) { const i = a * (NR + 1) + r, j = i + NR + 1; zidx.push(i, j, i + 1, i + 1, j, j + 1); }
    const zgeo = new THREE.BufferGeometry(); zgeo.setAttribute('position', new THREE.BufferAttribute(zpos, 3)); zgeo.setIndex(zidx);
    const zone = new THREE.Mesh(zgeo, kit.basic({ color: '#ff8a2a', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); zone.renderOrder = 2; zone.frustumCulled = false; root.add(zone);
    let zKey = '';
    const drape = () => { const k = ax.toFixed(3) + ':' + herdZ.toFixed(2); if (k === zKey) return; zKey = k;
      for (let a = 0; a <= NA; a++) for (let r = 0; r <= NR; r++) { const th = ax - HALF + 2 * HALF * a / NA, rr = 2 + (LEN - 2) * r / NR, x = Math.sin(th) * rr, z = herdZ - Math.cos(th) * rr; zpos.set([x, ctx.gy(x, z) + 0.1, z], (a * (NR + 1) + r) * 3); }
      zgeo.attributes.position.needsUpdate = true; };
    // drifting dust shows the wind (one Points draw)
    const ND = 70, dpos = new Float32Array(ND * 3), dust = new THREE.Points(new THREE.BufferGeometry(), kit.track(new THREE.PointsMaterial({ color: '#f3ead0', size: 0.2, transparent: true, opacity: 0.9, depthWrite: false, map: kit.canvasTex(32, 32, x => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }) })));
    for (let i = 0; i < ND; i++) dpos.set([(ctx.rnd() - 0.5) * 30, 0.3 + ctx.rnd() * 1.2, ctx.rnd() * 36 - 6], i * 3);
    dust.geometry.setAttribute('position', new THREE.BufferAttribute(dpos, 3)); dust.frustumCulled = false; root.add(dust);
    const place = () => { herd.position.set(0, ctx.gy(0, herdZ), herdZ); ring.position.set(0, ctx.gy(0, herdZ) + 0.12, herdZ); drape(); };
    place();
    const dist = () => Math.hypot(hx, herdZ - hz), phi = () => Math.atan2(hx, herdZ - hz);
    const inZone = (m = 0) => dist() < LEN && Math.abs(phi() - ax) < HALF + m;
    // wind as a screen arrow (where the dust blows, seen from behind her): short enough for an iPad portrait top bar
    const windWord = () => { const fx = -hx, fz = herdZ - hz, fl = Math.hypot(fx, fz) || 1, wx = -Math.sin(ax), wz = Math.cos(ax), along = (wx * fx + wz * fz) / fl, side = (wx * -fz + wz * fx) / fl;
      return ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][((Math.round(Math.atan2(side, along) / (Math.PI / 4)) % 8) + 8) % 8]; };
    const st = () => ctx.status('📏 ' + Math.max(0, Math.round(dist() - RANGE)) + ' m · 👀 ' + Math.max(0, STR - strikes) + ' · 🌬 ' + windWord() + ' · ⏱ ' + Math.max(0, Math.ceil(TIME - t)));
    const setHeads = k => { for (const c of deer) c.userData.head.rotation.x = lerp(c.userData.head.rotation.x, k, 0.2); };
    const strike = (tag, why) => { strikes++; spook = 1.1; state = 'graze'; sT = 2.5; sniff = -1.2; ctx.miss(tag); if (ctx.feel) ctx.feel.startShake(0.09, 0.08); for (const c of deer.slice(0, 3)) kit.puff(c.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.4, 0)), '#b8a888', 4, { spread: 0.6, up: 0.6 });
      kit.puff(new THREE.Vector3(0, ctx.gy(0, herdZ) + 0.4, herdZ), '#d8c8a0', 14, { spread: 1.5, up: 1 });
      if (ctx.grace(why + ' This first slip does not count.')) { strikes--; }
      else { ctx.msg(strikes >= STR ? 'They ran!' : '😮 ' + why, 'bad', 1.8); ctx.flash('bad'); ctx.sfx('miss'); } };
    ctx.placeHero(0, ctx.gy(0, 0), 0, 0);
    return {
      start() { st(); ctx.actLabel('Creep closer', isTouch(ctx) ? '▲' : 'W'); ctx.prompt(isTouch(ctx) ? 'Dust blows toward the herd. Circle around the orange scent zone with the stick, then creep in.' : 'Dust blows toward the herd. Circle around the orange scent zone (A/S or the stick), then creep in.', 4); ctx.msg('Stay downwind!', 'info', 1.5); },
      bot(lose) {
        if (lose) return { y: 1 }; if (dist() <= RANGE) return { press: true };
        if (!(state === 'graze' && sT > 0.25) || spook > 0) return {};
        const p = phi(), goal = shiftT >= 0 ? axGoal : ax, s = Math.abs(p - goal) > 0.04 ? Math.sign(p - goal) : (goal >= 0 ? -1 : 1);
        const tgt = clamp(goal + s * (HALF + 16 * D), -1.25, 1.25), dp = tgt - p, safe = !(dist() < LEN + 1.5 && Math.abs(p - goal) < HALF + 10 * D);
        return { x: dp < -0.05 ? 1 : dp > 0.05 ? -1 : 0, y: safe || dist() > LEN + 1.5 ? 1 : 0 };
      },
      action() { if (ended) return; if (dist() <= RANGE) { ended = true; warn.visible = false; ring.visible = false; ctx.meter(null); ctx.msg('🎯 In range!', 'good'); ctx.flash('good'); ctx.sfx('hit'); return ctx.win('You crept within ' + Math.round(dist()) + ' m of the herd, downwind and unseen. Now the hunters can throw their darts!'); } if (ctx.feel && ctx.feel.pressedWithin(0.15)) return; ctx.miss('early'); ctx.msg('Too far! Get inside the green circle first.', 'bad', 1.2); },
      update(dt, inp) {
        if (ended) return; t += dt; sT -= dt;
        if (state === 'graze' && sT <= 0) { state = 'warn'; sT = WARN; }
        else if (state === 'warn' && sT <= 0) { state = 'look'; sT = 1.3 + ctx.rnd() * 1.2; if (ctx.feel) ctx.feel.markOk(0.16); }
        else if (state === 'look' && sT <= 0) { state = 'graze'; sT = 1.8 + ctx.rnd() * 2.2; }
        warn.visible = state !== 'graze'; warn.material.opacity = state === 'warn' && !rm() ? 0.6 + 0.4 * Math.sin(t * 30) : 1;
        setHeads(state === 'look' ? -0.35 : state === 'warn' ? 0.35 : 0.95);
        lead.userData.head.rotation.z = state === 'warn' ? Math.sin(t * 25) * 0.08 : 0;
        // move: W/Z toward / away from the herd, A/S circle around it (camera-relative, so the stick feels the same)
        const mx = Math.abs(inp.x) > 0.22 ? Math.sign(inp.x) : 0, my = inp.y > 0.22 ? 1 : inp.y < -0.22 ? -0.6 : 0;
        moving = (mx !== 0 || my !== 0) && spook <= 0;
        if (moving) { const fx = -hx, fz = herdZ - hz, fl = Math.hypot(fx, fz) || 1, ux = fx / fl, uz = fz / fl, sp = SPD * (dist() > RANGE ? 1 : 0.3);
          hx += (ux * my + -uz * mx * 0.85) * sp * dt; hz += (uz * my + ux * mx * 0.85) * sp * dt;
          hx = clamp(hx, -12, 12); const d = dist(); if (d < 3) { hx = hx / d * 3; hz = herdZ - (herdZ - hz) / d * 3; } }
        if (spook > 0) { spook -= dt; herdZ += dt * 4.5; place(); }
        if (state === 'look' && moving && !(ctx.feel && ctx.feel.inCoyote())) strike('freeze', 'She saw you move! Freeze when you see ❗.');
        // history gate at the halfway beat, then (Master) the wind swings toward her once
        if (!gated && dist() < 15 && spook <= 0) { gated = true; ctx.gate({ q: 'A hunter beside you holds up a pinch of dust and watches it drift. Why did Ice Age hunters creep up on a herd from <b>downwind</b>?', a: ['So the animals could not smell them', 'So the wind pushed their darts farther', 'So they stayed warmer in the wind'], why: 'Caribou have a keen nose. Wind carries a hunter\'s scent, so hunters kept the wind blowing from the herd toward themselves.', cost: 'While you thought it over, the herd grazed farther off (−6 s).', done: ok => { if (!ok) t += 6; } }); return; }
        if (master && !shifted && shiftT < 0 && state === 'graze' && spook <= 0 && (t > TIME * 0.4 || (gated && dist() < 13))) { shiftT = 2.2; sT = Math.max(sT, 3.8); const s = Math.sign(phi() - ax) || 1; axGoal = clamp(ax + s * 22 * D, -1.1, 1.1); ctx.msg('🌬 The wind is shifting, watch the dust!', 'info', 2.2); ctx.sfx('warn'); }
        if (shiftT >= 0) { shiftT -= dt; if (shiftT < 0) { shifted = t; } }
        if (shiftT >= 0 && shiftT < 1.4) ax = lerp(ax, axGoal, Math.min(1, dt * 3.5)); else if (shifted) ax = axGoal;
        drape();
        // scent: the meter fills while she stands in the zone; full = the herd smells her
        if (inZone() && spook <= 0) { sniff += dt / SNIFF; if (sniff >= 1) strike(shiftT >= 0 || (shifted && t - shifted < 4) ? 'shift' : 'scent', 'They caught your scent! Stay out of the orange zone.'); else if (sniff > 0.15) kit.puff(new THREE.Vector3(hx, ctx.gy(hx, hz) + 1, hz), '#ffcf8a', 1, { spread: 0.2, up: 0.3, life: 0.6, size: 0.25, grav: 0 }); }
        else sniff = sniff < 0 ? Math.min(0, sniff + dt) : Math.max(0, sniff - dt * 0.8);
        if (sniff > 0.02) ctx.meter(sniff, { fill: true, label: '👃 The herd smells you: get out of the orange zone!' }); else ctx.meter(null);
        zone.material.opacity = inZone() ? (rm() ? 0.45 : 0.42 + 0.12 * Math.sin(t * 10)) : 0.28;
        // dust drifts with the wind toward the herd
        const wx = -Math.sin(ax) * 3.2 * dt, wz = Math.cos(ax) * 3.2 * dt;
        for (let i = 0; i < ND; i++) { let x = dpos[i * 3] + wx, z = dpos[i * 3 + 2] + wz; if (z > 32) z -= 38; if (z < -6) z += 38; if (x > 15) x -= 30; if (x < -15) x += 30; dpos[i * 3] = x; dpos[i * 3 + 2] = z; dpos[i * 3 + 1] = ctx.gy(x, z) + 0.3 + (i % 7) * 0.18 + Math.sin(t * 2 + i) * 0.08; }
        dust.geometry.attributes.position.needsUpdate = true;
        for (const c of deer) c.position.y = spook > 0 && !rm() ? Math.abs(Math.sin(t * 14 + c.position.x)) * 0.25 : 0;
        const fx = -hx, fz = herdZ - hz, fl = Math.hypot(fx, fz) || 1, ux = fx / fl, uz = fz / fl, gy = ctx.gy(hx, hz);
        ctx.placeHero(hx, gy, hz, Math.atan2(ux, uz), moving ? 0.9 : 0);
        ctx.cam(hx - ux * 4.6 - uz * 1.2, gy + 2.8, hz - uz * 4.6 + ux * 1.2, hx + ux * 9, gy + 1.0, hz + uz * 9);
        ring.material.opacity = dist() <= RANGE ? (rm() ? 0.9 : 0.75 + 0.2 * Math.sin(t * 8)) : 0.4;
        if (FOV0) ctx.setFov(dist() <= RANGE ? FOV0 - 7 : FOV0);
        if (moving) { stepT += dt; if (stepT > 0.55) { stepT = 0; ctx.sfx('grass'); } } else stepT = 0.4;
        st(); ctx.actLabel(dist() <= RANGE ? 'Throw — in range' : (state === 'look' || state === 'warn' ? 'Hold still' : 'Creep closer'), dist() <= RANGE ? (isTouch(ctx) ? undefined : 'E') : (isTouch(ctx) ? '▲' : 'W'));
        if (dist() <= RANGE && !ended) { ctx.prompt(isTouch(ctx) ? 'Tap to throw — you are in range of the herd.' : 'Press E to throw — you are in range of the herd.', 2.2); if (ctx.feel && ctx.feel.consume(0.15)) this.action(); }
        if (strikes >= STR) { ended = true; warn.visible = false; ring.visible = false; ctx.meter(null); return ctx.lose('The herd got nervous and ran off. Move only while the lead caribou eats, and keep out of the scent zone.'); }
        if (t >= TIME) { ended = true; warn.visible = false; ring.visible = false; ctx.meter(null); ctx.miss('slow'); return ctx.lose('The herd wandered away before you got close enough.'); }
      },
    };
  }
};
