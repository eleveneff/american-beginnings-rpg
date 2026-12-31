// Mini-game s7 · Washington's Winter Mission, 1753. Walk the snow path, ford icy creeks, and deliver
// Governor Dinwiddie's letter to the French at Fort Le Boeuf. History: 21-year-old George Washington
// and the guide Christopher Gist; the French commander politely refused; Washington nearly drowned
// in the Allegheny on the way home. Courage and diplomacy first; the same young officer later led
// the Continental Army.
// v3.14: wind gusts push you sideways; leaving the packed path drains a 🔥 warmth meter (empty = a miss). At the fort, a short
// courteous dialogue (the history gate). Win or rude, the French still refuse: never invent a French withdrawal.
import { THREE, P, BOX, CYL, SPH, CONE, clamp, lerp, person, tuftGeo, rockGeo, rng, isTouch } from './lib.js';
import { chasePose, turnRoll } from './feel.js';
import { makeToboggan, makeSpeedLines, makeSpray, makeSpring } from './ride.js';
import { neonNightOn, startLetterNeon } from './letter-neon.js';

export default {
  title: "Washington's Winter Mission", icon: '✉️', era: 'Ohio Country · winter 1753', act: 'Steer toward the fort',
  intro: 'In late <b>1753</b>, Virginia’s governor sent 21-year-old <b>George Washington</b> through the winter woods to <b>Fort Le Boeuf</b> with a letter telling the French to leave. The guide <b>Christopher Gist</b> went with him. You walk that same icy road.',
  how: 'Steer with <kbd>A</kbd> / <kbd>S</kbd> to stay on the packed-snow path (and to steer the toboggan round stumps on the last slope). At each creek, press <kbd>E</kbd> in the <b>green</b> to ford. At the fort, press <kbd>E</kbd> to deliver the letter. Ford <b>3 creeks</b> and deliver it.',
  tryit: 'Steer with <kbd>A</kbd> / <kbd>S</kbd> to stay on the path. At the first creek, press <kbd>E</kbd> when the needle is in the green — to ford the water.',
  hint: 'Keep to the packed snow (the lighter strip): steer against the gusts, because deep snow is slow and drains your warmth 🔥. At a creek, wait for the needle to enter the green, then press E — not before. The first creek is slower on purpose.',
  neonNight: true,   // optional night-ride skin; historical look stays the default
  master: true,   // v3.14
  masterNote: 'a faster walk, stronger gusts, tighter later fords and faster cold',
  recap: { stump: 'Hit a stump on the toboggan run. Steer round the dark stumps, not over them.', cold: 'Got too cold in the deep snow. Steer back against the gusts.', soon: 'Forded too soon. Wait for the needle to reach the green.', late: 'Forded too late. Press as the needle enters the green.', rude: 'A rude message helps no one. Washington delivered it firmly and courteously.' },
  fact: 'Washington reached <b>Fort Le Boeuf</b> (near today’s Waterford, Pennsylvania) in December 1753. The French commander, <b>Legardeur de Saint-Pierre</b>, received him politely and <b>refused</b> to leave. On the way home Washington fell into the icy <b>Allegheny</b> and was pulled out by Gist. The mission failed, but the young officer learned hard lessons of duty, weather, and command — lessons he later carried into the Continental Army.',
  build(ctx) {
    const { kit, root, easy, master } = ctx, CREEKS = [9, 18, 27], FORT = 62, SL0 = 33, SL1 = 57, MISS = easy ? 5 : 3;   // v4.0: the trail is longer so a toboggan run fits between the third creek and the fort
    const WALK = easy ? 3.4 : master ? 4.7 : 4.1, DRAIN = easy ? 0.4 : master ? 0.8 : 0.6, GUST = easy ? 0.9 : master ? 1.7 : 1.3, GUST_GAP = easy ? 5.5 : master ? 3.4 : 4.2;
    ctx.isolate([], ['sky', 'sea', 'sea-floor']);
    // v3.14 polish: a pale overcast winter sky instead of the black void behind the hills (restored on dispose)
    const sc = ctx.L && ctx.L.lvl && ctx.L.lvl.scene, oldBg = sc ? sc.background : null; if (sc) sc.background = new THREE.Color('#a9b6c6');
    const g = [];
    // snow ground + a slightly raised packed-snow path (judge scale from the gameplay camera)
    g.push(P(CYL(58, 58, 0.4, 24), '#e8eef4', 0, -0.2, 30, 0, 0, 0, 1, 1, 1, 0.03));
    g.push(P(BOX(3.2, 0.08, 74), '#d4dde6', 0, 0.02, 32, 0, 0, 0, 1, 1, 1, 0.02));
    // overcast hills
    for (const [x, z, s] of [[-22, 68, 9], [24, 70, 11], [-16, 76, 8], [18, 78, 10]]) g.push(P(CONE(s, s * 0.7, 6), '#c5d0dc', x, s * 0.25, z));
    // pines cleared off the path (|x| > 3.2) — never plant on the trail
    for (let i = 0; i < 40; i++) {
      const x = (i % 2 ? 1 : -1) * (4.2 + (i * 1.7) % 9), z = 2 + (i * 1.9) % 66, h = 2.4 + (i % 5) * 0.4;
      g.push(P(CYL(0.16, 0.2, 0.8, 6), '#4a3020', x, 0.4, z), P(CONE(1.1, h, 6), i % 3 ? '#2d4a38' : '#355544', x, 0.8 + h / 2, z));
    }
    // three creeks: bright water lifted just above a thin dark bank lip (Princess water lesson)
    CREEKS.forEach((cz, i) => {
      g.push(P(BOX(16, 0.4, 0.45), '#5a4a3a', 0, -0.15, cz)); // bank lip
      g.push(P(BOX(14, 0.08, 1.5), '#3aa0c8', 0, 0.06, cz));  // bright water slightly above the lip
    });
    // Fort Le Boeuf: small palisade, storehouse, white Bourbon flag — grounded on the snow
    const FZ = FORT + 3;
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, r = 3.4; g.push(P(CYL(0.12, 0.08, 1.8, 5), '#6b4a2e', Math.cos(a) * r, 0.9, FZ + Math.sin(a) * r)); }
    g.push(P(BOX(2.2, 1.6, 1.8), '#7a5a38', 0, 0.8, FZ), P(BOX(2.5, 0.2, 2.1), '#5a3a22', 0, 1.65, FZ));
    g.push(P(CYL(0.06, 0.06, 2.6, 6), '#6b4f36', 1.1, 2.1, FZ));
    g.push(P(BOX(0.9, 0.55, 0.04), '#f6f3ea', 1.6, 3.1, FZ)); // white flag cloth
    for (const [dx, dy] of [[-0.2, 0.1], [0.15, -0.08], [0, 0.18]]) g.push(P(SPH(0.05, 6, 4), '#c9a227', 1.6 + dx, 3.1 + dy, FZ + 0.04));
    // solid post sign (not a translucent billboard)
    g.push(P(CYL(0.05, 0.05, 1.5, 6), '#5a3a22', -2.2, 0.75, FORT - 0.6), P(BOX(1.5, 0.7, 0.08), '#c8b48a', -2.2, 1.55, FORT - 0.6));
    root.add(kit.mesh(g, { cast: false, recv: true }));
    const letters = kit.mesh([
      P(BOX(1.36, 0.14, 0.03), '#3a2a18', -2.2, 1.62, FORT - 0.55),
      P(BOX(1.1, 0.08, 0.03), '#5a3a22', -2.2, 1.42, FORT - 0.55)
    ]); root.add(letters);
    // diegetic gate/beacon labels via kit.label (lib.js provides kit.label rather than kit.sign)
    const fortLab = kit.label('Fort Le Boeuf · 1753', { size: 0.72, bg: 'rgba(38,26,16,.88)', color: '#f7efd8', font: 'bold 34px Trebuchet MS, sans-serif' });
    fortLab.position.set(-2.2, 2.35, FORT - 0.6); root.add(fortLab);
    CREEKS.forEach((cz, i) => {
      const cLab = kit.label('Creek ' + (i + 1) + ' · Ford' + (isTouch(ctx) ? '' : ' [E]'), { size: 0.55, bg: 'rgba(18,52,78,.86)', color: '#e6f7ff', font: 'bold 32px Trebuchet MS, sans-serif' });
      cLab.position.set(-2.6, 1.75, cz); root.add(cLab);
    });
    const slopeLab = kit.label('Toboggan Slope ↓', { size: 0.6, bg: 'rgba(28,46,66,.86)', color: '#fff3cc', font: 'bold 32px Trebuchet MS, sans-serif' });
    slopeLab.position.set(2.7, 1.85, SL0); slopeLab.visible = true; root.add(slopeLab);

    // v4.0 graphics: snow-grass tufts and rounded drifts/rocks beside the trail (instanced, jittered, parked at y=-100 when unused)
    const offTrail = x => Math.abs(x) > 2.0;
    kit.clutter(root, { geo: tuftGeo('#9aa890', '#cfd8c8', 0.5), n: 90, box: [-13, 13, 1, FORT + 4], ok: offTrail, y: 0, scale: [0.7, 1.4], rnd: rng(71) });
    kit.clutter(root, { geo: rockGeo(0.55, '#aab4bf', 3), n: 26, box: [-14, 14, 4, FORT + 8], ok: (x, z) => Math.abs(x) > 3.0, y: 0, scale: [0.6, 1.5], cast: true, rnd: rng(72) });
    // the toboggan run (kit ride.js): a packed-snow slope lane with stumps to steer round
    const fov0 = (ctx.L && ctx.L.cam && ctx.L.cam.fov) || 58;
    const sled = makeToboggan(kit); sled.visible = false; root.add(sled); const rollSp = makeSpring(), pitchSp = makeSpring(), lines = makeSpeedLines(kit, root, { n: 32 }), spray = makeSpray(kit, { color: '#ffffff' });
    const STUMPS = (master ? [[-1.2, 37], [1.3, 40.5], [0, 44], [-1.5, 47.5], [1.1, 51], [-0.3, 54.5]] : [[-1.3, 38], [1.2, 43], [-0.2, 48], [1.1, 53]]).map(([x, z]) => ({ x, z, hit: false }));
    const stumpMeshes = []; for (const s of STUMPS) { const st = kit.mesh([P(CYL(0.34, 0.42, 0.55, 8), '#5a3e24', 0, 0.27, 0), P(CYL(0.3, 0.3, 0.04, 8), '#b08a5a', 0, 0.56, 0), P(SPH(0.3, 7, 4), '#f4f8fb', 0, 0.58, 0, 0, 0, 0, 1, 0.3, 1)]); st.position.set(s.x, 0, s.z); root.add(st); stumpMeshes.push(st); }
    const packedRun = kit.mesh([P(BOX(5.2, 0.03, SL1 - SL0), '#e6eef6', 0, 0.045, (SL0 + SL1) / 2, 0, 0, 0, 1, 1, 1, 0.02)], { cast: false, recv: true }); packedRun.name = 'letter-packed-run'; root.add(packedRun);   // the packed run
    const gist = person(kit, { coat: '#4a3a2a', pants: '#3a3028', hat: 'brim', skin: '#c4a07a' });
    gist.position.set(0.9, 0, CREEKS[0] + 1.6); gist.rotation.y = Math.PI; root.add(gist);
    const cmdr = person(kit, { coat: '#e2ded2', pants: '#b8302a', hat: 'tricorn', skin: '#e0c4a0' });
    cmdr.position.set(0, 0, FZ + 0.4); cmdr.rotation.y = Math.PI; root.add(cmdr);

    let px = 0, pz = 0, miss = 0, ci = 0, phase = 'walk', nd = 0, nv = 1, ended = false, pend = null, slipT = 0, gistWave = 0, t = 0, bounce = 0;
    let slid = false, sv = 0, sx = 0, sprayX = 0, warm = 1, gustT = 2.5, gustDir = 0, gustLeft = 0, stepT = 0, breathT = 0, talk = 0;
    let neon = null;
    const stopNeon = () => { if (neon) { neon.stop(); neon = null; } };
    const zW = () => (ci === 0 ? (easy ? 0.42 : 0.34) : ci >= 2 ? (easy ? 0.3 : master ? 0.18 : 0.22) : (easy ? 0.34 : master ? 0.22 : 0.26));
    const zone = () => { const c = 0.5, w = zW(); return [c - w / 2, c + w / 2]; };
    const st = () => ctx.status('✉️ ' + Math.min(ci, 3) + '/3 · 🔥 ' + Math.round(warm * 100) + '% · ❄ ' + miss + '/' + MISS);
    const camSet = snap => {
      const port = ctx.portrait();
      if (phase === 'slide') { const k = clamp(sv / 11, 0, 1), p = chasePose({ x: px, speed: sv, top: 11, behind: port ? 8 : 6.2, height: port ? 4.2 : 2.9, look: 9, lookY: 0.7, fov0: 58, fovKick: 12 });
        ctx.cam(px + p.x, p.y, pz + p.z, px + p.lx, p.ly, pz + p.lz, snap); ctx.setFov(p.fov); ctx.roll(turnRoll(sx, k)); return; }
      ctx.roll(0); ctx.setFov(fov0);
      if (phase === 'fort') ctx.cam(port ? 0.6 : 1.4, port ? 4.2 : 2.6, FORT - (port ? 8 : 5.2), 0, 1.1, FORT + 2.2, snap);
      else ctx.cam(px + (port ? 0.4 : 0.8), port ? 5.2 : 3.2, pz - (port ? 9 : 6.2), px, 0.6, pz + 3.5, snap);
    };
    const hero = (speed = 0) => ctx.placeHero(px, 0, pz, 0, speed);
    const look = () => { hero(phase === 'walk' ? 2.2 : 0); camSet(false); };
    const puffAt = (c, n) => kit.puff(new THREE.Vector3(px, 0.2, pz + 0.4), c, n, { spread: 0.6, up: 1.1, life: 0.9 });
    // falling snow: one Points cloud that wraps around the walker (cheap, one draw call); it streaks sideways in a gust
    const SN = 160, snPos = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) { snPos[i * 3] = (ctx.rnd() - 0.5) * 16; snPos[i * 3 + 1] = ctx.rnd() * 7; snPos[i * 3 + 2] = (ctx.rnd() - 0.3) * 18; }
    const snGeo = new THREE.BufferGeometry(); snGeo.setAttribute('position', new THREE.BufferAttribute(snPos, 3));
    const snT = kit.canvasTex(16, 16, x => { const g = x.createRadialGradient(8, 8, 0, 8, 8, 8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 16, 16); });
    const snow = new THREE.Points(snGeo, kit.track(new THREE.PointsMaterial({ size: 0.26, map: snT, transparent: true, depthWrite: false, color: '#ffffff' }))); snow.name = 'letter-snow'; root.add(snow);
    const fail = (why, tag) => { if (tag) ctx.miss(tag);
      if (ctx.grace(why + ' This first slip does not count — try again.')) { st(); bounce = 0.25; return; }
      miss++; ctx.msg(why, 'bad', 1.1); ctx.flash('bad'); ctx.sfx('miss'); puffAt('#c8e0f0', 10); bounce = 0.28; st();
      if (miss >= MISS && !ended) { ended = true; pend = { t: 0.9, f: () => ctx.lose('The icy creeks were too much this time. Washington and Gist kept going — you can too. Try again!') }; }
    };
    camSet(true); hero(); st();
    return {
      get phase() { return phase; },   // read by the test harness only
      start() { st(); ctx.msg('Follow Gist along the packed-snow path!', 'info', 1.6); ctx.actLabel('Steer toward the fort', isTouch(ctx) ? '◀ ▶' : 'A/S'); },
      bot(lose) {
        if (pend || ended) return {};
        if (phase === 'fort') return { press: true };
        if (phase === 'slide') { const nx = STUMPS.find(s => !s.hit && s.z > pz - 0.3 && s.z < pz + 6); if (nx && Math.abs(nx.x - px) < 1.1) return { x: nx.x >= px ? 1 : -1 }; return { x: px > 0.5 ? 1 : px < -0.5 ? -1 : 0 }; }
        if (phase === 'ford') { const z = zone(), c = (z[0] + z[1]) / 2; return { press: Math.abs(nd - c) < zW() * 0.25 }; }   // even the careless walker fords well; the cold is what beats her
        if (lose) return { x: -1 }; return { x: px > 0.25 ? 1 : px < -0.25 ? -1 : 0 };   // careless: wanders into the deep snow
      },
      action() {
        if (ended || pend) return;
        if (phase === 'ford') {
          const z = zone();
          if (nd >= z[0] && nd <= z[1]) {
            ctx.msg(['Made it across!', 'Good ford!', 'On to the next creek!'][ci % 3], 'good', 0.9);
            ctx.flash('good'); ctx.sfx('splash'); puffAt('#8fd4e8', 14); gistWave = 1.2; ci++; bounce = 0.2;
            phase = 'walk'; nd = 0; nv = 1;   // v4.0: after the third creek you walk (and toboggan) on to the fort instead of cutting straight to it
            gist.position.z = (CREEKS[ci] || FORT) + 1.6; ctx.actLabel('Steer toward the fort', isTouch(ctx) ? '◀ ▶' : 'A/S');
            st();
          } else fail(nd < z[0] ? 'Too soon! The ice is still thin.' : 'Too late — the current caught you!', nd < z[0] ? 'soon' : 'late');
          return;
        }
        if (phase === 'fort') {
          ended = true; talk = 1; ctx.sfx('door'); cmdr.userData.armR.rotation.x = -0.6;
          ctx.msg('🎩 “Welcome to Fort Le Boeuf, Major Washington.”', 'info', 1.8);
          const finish = ok => { cmdr.userData.armR.rotation.x = -1.1; ctx.sfx(ok ? 'hit' : 'bad'); if (ok) { ctx.flash('good'); kit.puff(new THREE.Vector3(0, 1.2, FZ), '#ffd700', 16, { spread: 0.5, up: 1.4, life: 1.1 }); } else ctx.miss('rude');
            ctx.msg('🎩 “I will send your letter to my governor in Canada. But we will not leave.”', 'info', 2.0);
            pend = { t: 1.8, f: () => ctx.win(ok
              ? 'You deliver the letter <b>firmly and courteously</b>. The commandant, Legardeur de Saint-Pierre, reads it and <b>politely refuses</b> to leave. You carry his written reply back to Governor Dinwiddie: a faithful delivery and report, just as Washington did in 1753.'
              : 'Your rude words changed nothing: the commandant still <b>politely refused</b> to leave, and the French kept the fort. You carry his written reply back to Governor Dinwiddie. Washington himself stayed firm but courteous.') }; };
          pend = { t: 1.0, f: () => { if (!ctx.gate({ q: 'The French commandant receives you politely. How do you deliver Governor Dinwiddie\'s letter?', a: ['Deliver the letter firmly and courteously', 'Order the French out by force', 'Throw the letter over the wall and run'], why: 'Washington had only a few men. His job was to deliver the letter, be polite, watch the fort carefully and bring back an answer.', cost: 'The commandant frowns, but his answer is the same.', done: finish })) finish(true); } };
          st();
        }
      },
      update(dt, inp) {
        t += dt; bounce = Math.max(0, bounce - dt); gistWave = Math.max(0, gistWave - dt); breathT -= dt;
        { const a = snGeo.attributes.position.array, wx = gustDir * GUST * 3.2; for (let i = 0; i < SN; i++) { let y = a[i * 3 + 1] - dt * 1.1; let x = a[i * 3] + (wx + Math.sin(t + i) * 0.3) * dt; if (y < 0) y += 7; if (x - px > 8) x -= 16; if (x - px < -8) x += 16; let z = a[i * 3 + 2]; if (z < pz - 5) z += 18; a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; } snGeo.attributes.position.needsUpdate = true; }
        if (talk > 0 && cmdr.userData.armR) cmdr.rotation.y = Math.PI + Math.sin(t * 2) * 0.08;   // the commandant shifts as he speaks
        if (gist.userData.armR) gist.userData.armR.rotation.x = lerp(gist.userData.armR.rotation.x, gistWave > 0 ? -2.2 : -0.3, dt * 8);
        if (pend) { pend.t -= dt; if (pend.t <= 0) { const f = pend.f; pend = null; f(); } look(); return; }
        if (ended) return;
        if (phase === 'walk') { ctx.meter(null);
          pz += WALK * (Math.abs(px) > 1.55 ? 0.55 : 1) * dt; px = clamp(px - (inp.x || 0) * 4.3 * dt + gustDir * GUST * dt, -2.4, 2.4);
          // deep snow (off the packed strip) is slow going. Gusts: telegraphed by a whoosh and sideways snow, then a steady push you steer against
          gustT -= dt; if (gustT <= 0 && gustLeft <= 0) { gustDir = ctx.rnd() < 0.5 ? -1 : 1; gustLeft = 1.6; gustT = GUST_GAP + ctx.rnd() * 1.5; ctx.sfx('wind'); ctx.msg('💨 Gust from the ' + (gustDir > 0 ? 'left' : 'right') + '!', 'info', 0.9); }
          if (gustLeft > 0) { gustLeft -= dt; if (gustLeft <= 0) gustDir = 0; }
          // deep snow off the packed strip drains warmth; the path warms you back up slowly
          if (Math.abs(px) > 1.55) { warm = Math.max(0, warm - DRAIN * dt); slipT += dt; if (slipT > 0.5 && breathT <= 0) { puffAt('#ffffff', 3); breathT = 0.3; } }
          else { warm = Math.min(1, warm + 0.12 * dt); slipT = 0; }
          if (warm <= 0) { fail('Too cold! Gist pulls you back onto the packed path.', 'cold'); px = 0; warm = 0.5; }
          stepT += dt; if (stepT > 0.42) { stepT = 0; ctx.sfx('snow'); }
          if (ci < 3 && pz >= CREEKS[ci] - 0.35) { phase = 'ford'; nd = 0; nv = 1; pz = CREEKS[ci] - 0.2; ctx.actLabel('Ford the creek'); ctx.prompt(isTouch(ctx) ? 'Tap Ford the creek — when the needle is in the green.' : 'Press E to ford the creek — when the needle is in the green.', 2.8); ctx.sfx('wind'); }
          if (ci >= 3 && !slid && pz >= SL0) { phase = 'slide'; slid = true; sv = 5; sx = 0; sled.visible = true; ctx.actLabel('Steer the toboggan', isTouch(ctx) ? '◀ ▶' : 'A/S'); ctx.sfx('wind');
            ctx.msg('🛷 A snow-country toboggan hauls the packs down the slope. Steer round the stumps!', 'info', 2.6); ctx.prompt('Toboggan: an Algonquian word. Northeastern peoples hauled loads over snow on them.', 3.4);
            if (neonNightOn()) { neon = startLetterNeon(ctx, { SL0, SL1, STUMPS, packedRun, stumpMeshes, snow, slopeLab }); neon.burst(px, 0.4, pz, 'boost'); } }
          if (ci >= 3 && pz >= FORT - 0.4) { phase = 'fort'; pz = FORT - 0.2; ctx.actLabel('Deliver the letter'); ctx.prompt(isTouch(ctx) ? 'Tap Deliver the letter to the commandant.' : 'Press E to deliver the letter to the commandant.', 3.2); }
        } else if (phase === 'slide') {
          sx = clamp(sx + ((-(inp.x || 0)) - sx) * Math.min(1, dt * 7.5), -1, 1);
          sv = Math.min(master ? 11.5 : easy ? 8.5 : 10, sv + (easy ? 2.4 : 3.2) * dt);   // a push downhill: speed builds up
          px = clamp(px + sx * 5.2 * dt * (0.6 + sv / 20), -2.3, 2.3); pz += sv * dt;
          for (const s of STUMPS) if (!s.hit && Math.abs(s.z - pz) < 0.7 && Math.abs(s.x - px) < 0.85) { s.hit = true; sv = Math.max(3.2, sv * 0.45); warm = Math.max(0.2, warm - (easy ? 0.12 : 0.25)); ctx.miss('stump'); ctx.msg('Bump! A stump cost you speed and warmth.', 'bad', 1.0); ctx.flash('bad'); ctx.sfx('miss'); ctx.feel.startShake(0.12, 0.09); ctx.feel.startHitStop(); puffAt('#ffffff', 10); bounce = 0.25; if (neon) neon.burst(s.x, 0.5, s.z, 'near'); }
          if (pz >= SL1) { phase = 'walk'; sled.visible = false; for (const m of stumpMeshes) m.visible = false; sv = 0; sx = 0; stopNeon(); ctx.actLabel('Steer toward the fort', isTouch(ctx) ? '◀ ▶' : 'A/S'); ctx.msg('Off the toboggan: on foot to the fort!', 'good', 1.2); ctx.sfx('hit'); }
        } else if (phase === 'ford') {
          const sp = (ci === 0 ? 0.48 : ci >= 2 ? 0.7 : 0.58) * (easy ? 0.85 : 1);
          nd += nv * sp * dt; if (nd > 1) { nd = 1; nv = -1; } if (nd < 0) { nd = 0; nv = 1; }
          ctx.meter(nd, { zone: zone(), label: 'too soon ← ford the creek → too late' });
        } else ctx.meter(null);
        // a little bounce on success/miss so the action feels physical within 100 ms
        const yOff = bounce > 0 ? Math.sin(bounce * 28) * 0.08 : 0;
        if (phase === 'slide') { const roll = rollSp.step(dt, -sx * 0.22), pitch = pitchSp.step(dt, bounce > 0 ? -0.12 : 0.05);
          sled.position.set(px, 0.04 + yOff, pz); sled.rotation.set(pitch, 0, roll); ctx.placeHero(px, 0.16 + yOff, pz - 0.6, 0, 0); spray.step(dt, px, 0.15, pz - 1.0, sv); }
        lines.update(px, 0, pz, phase === 'slide' ? clamp(sv / 11, 0, 1) : 0, t);
        if (neon) neon.update(dt, { x: px, y: 0.12, z: pz - 1.05, yaw: 0, speed: sv, speed01: clamp(sv / 11, 0, 1), time: t, quiet: !!(ctx.rm && ctx.rm()) });
        if (phase !== 'slide') ctx.placeHero(px, yOff, pz, 0, phase === 'walk' ? 2.2 : 0);
        camSet(false);
        const camZ = (ctx.L && ctx.L.cam && ctx.L.cam.position && root && typeof root.worldToLocal === 'function')
          ? root.worldToLocal(ctx.L.cam.position.clone()).z
          : (pz - 6.2);
        slopeLab.visible = camZ < SL0 - 0.5;
        st();
        if (ctx.rnd() < dt * 0.15) ctx.sfx('wind');
      },
      dispose() { stopNeon(); if (sc) sc.background = oldBg; },
    };
  }
};
