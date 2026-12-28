// Mini-game s7 · Scale the Heights of Abraham, 1759. Row into the Anse au Foulon at night, then climb
// the narrow cliff path. History: Wolfe's soldiers found a poorly guarded path up the cliff on the night
// of 12–13 September 1759; at dawn they formed on the Plains of Abraham and defeated Montcalm. Both
// commanders were killed. The fall of Quebec ended French power in Canada and opened the continent;
// Britain's war debt and colonial officers like Washington were steps on the road to independence.
// v3.14: near the cove a French sentry on the dark bank (a lantern; voice only, no new people) calls "Qui vive?". The
// history gate: a Highland officer answers in French that they are provision boats (the attested ruse). Wrong = a miss.
import { THREE, P, BOX, CYL, SPH, CONE, clamp, lerp, person, tuftGeo, rockGeo, rng, isTouch, cueText, reducedMotion } from './lib.js';

export default {
  title: 'Scale the Heights of Abraham', icon: '⛰️', era: 'Quebec · 12–13 September 1759', act: 'Steer to the cove',
  intro: 'Quebec sits high on a <b>cliff</b> above the <b>St. Lawrence</b>. In the dark of <b>13 September 1759</b>, General <b>James Wolfe</b>’s soldiers drifted to a little cove, the <b>Anse au Foulon</b>, and climbed a narrow path. You go with them.',
  how: 'First, steer the boat with <kbd>A</kbd> / <kbd>S</kbd> and stay between the rocks to reach the cove. Then press <kbd>E</kbd> in the <b>green</b> to climb each ledge. Reach the top of the path.',
  tryit: 'Steer with <kbd>A</kbd> / <kbd>S</kbd> to keep the boat off the rocks. When you reach the cove, press <kbd>E</kbd> in the green to climb the first ledge.',
  hint: 'In the boat, steer through the gaps between the rocks. When the sentry calls out, remember the French were expecting supply boats. On the path, wait for the needle to enter the green, then press E. The first ledge is slower on purpose.',
  master: true,   // v3.14
  masterNote: 'rock pairs to thread, a faster boat and a faster needle higher up',
  recap: { rock: 'Hit a rock. Steer early toward the gap you can see.', sentry: 'The sentry grew suspicious. The answer was in French: provision boats.', soon: 'Climbed too soon. Wait for the needle to reach the green.', late: 'Climbed too late. Press as the needle enters the green.' },
  fact: 'British scouts found the path at the <b>Anse au Foulon</b> (Wolfe’s Cove). At dawn on <b>13 September 1759</b> the army formed on the <b>Plains of Abraham</b> and defeated the French. Both <b>Wolfe</b> and the French general <b>Montcalm</b> were killed. Quebec’s fall, and Montreal’s the next year, ended France as a power in Canada. Britain’s war debt, and the experience of colonial officers like Washington, were among the first steps toward American independence.',
  build(ctx) {
    const { kit, root, easy, master } = ctx, LEDGES = 6, MISS = easy ? 5 : 3, COVE = 22, ROW = easy ? 3.6 : master ? 4.8 : 4.4;
    ctx.isolate([], ['sky', 'sea', 'sea-floor']);
    // v4.0 graphics (kit v1.1): instanced tufts / rounded rocks round the play area (own RNG stream, +-6% jitter, spare slots at y=-100)
    { const okc = (x, z) => true; kit.clutter(root, { geo: rockGeo(0.5, '#6a6a64', 6), n: 10, box: [-30, 30, 26.8, 34], ok: okc, y: -0.05, scale: [0.6, 1.6], cast: true, rnd: rng(94) }); }
    const g = [];
    // night sky dome + bright river water slightly above a thin bank lip
    g.push(P(SPH(70, 16, 10), '#0b1830', 0, 20, 20, 0, 0, 0, 1, 0.7, 1));
    g.push(P(BOX(80, 0.4, 80), '#1a3040', 0, -0.35, 16)); // bank / river bed
    g.push(P(BOX(70, 0.08, 36), '#2f9ec8', 0, 0.08, 8));  // bright water, slightly above the lip
    // cliff wall on +x, grounded on stacked rounded boulders (not a floating box)
    for (let i = 0; i < 14; i++) g.push(P(SPH(1.3 + (i % 3) * 0.2, 8, 6), '#4a453c', 6.2 + (i % 2) * 0.4, 0.3, i * 2.4 - 2));
    g.push(P(BOX(10, 28, 70), '#5a5348', 11.5, 12, 18, 0, 0, 0, 1, 1, 1, 0.04));
    // narrow path cut into the cliff, starting at the cove
    for (let i = 0; i < 8; i++) g.push(P(BOX(1.6, 0.18, 2.4), '#6a6358', 5.4, 0.5 + i * 1.35, COVE + 1.2 + i * 1.7, 0, 0.15));
    // Plains silhouette at the top
    g.push(P(BOX(18, 0.3, 10), '#6e7a58', 4, 11.2, COVE + 16));
    g.push(P(BOX(8, 4.5, 2.5), '#6a5a4e', 8, 13.2, COVE + 20)); // city wall suggestion
    // rocks in the river (hazards), cleared off the landing
    const ROCKS = easy ? [[-3.2, 7], [3.4, 13]] : master ? [[-3.2, 6.5], [1.6, 6.5], [3.5, 11], [-1.3, 11], [-2.8, 16], [1.9, 16]] : [[-3.2, 6.5], [3.5, 11], [-2.8, 16]];
    ROCKS.forEach(([x, z]) => g.push(P(SPH(0.7, 7, 5), '#3a4248', x, 0.35, z, 0, 0, 0, 1, 0.7, 1.2)));
    root.add(kit.mesh(g, { cast: false, recv: true }));
    // stars
    // v3.14: stars as one Points cloud (was 18 meshes = 18 draw calls) so they can twinkle for free
    const sp3 = []; for (let i = 0; i < 40; i++) sp3.push(-24 + (i * 7.3) % 48, 9 + (i % 7) * 1.3, -8 - (i % 4) - (i > 17 ? 4 : 0));
    const stG = new THREE.BufferGeometry(); stG.setAttribute('position', new THREE.Float32BufferAttribute(sp3, 3));
    const stars = new THREE.Points(stG, kit.track(new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, color: '#e8eef8', transparent: true, depthWrite: false }))); root.add(stars);
    const glowT = kit.canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.3, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    // the French sentry: only a lantern glow on the dark bank above the cove (voice only)
    const lant = new THREE.Sprite(kit.track(new THREE.SpriteMaterial({ map: glowT, color: '#ffb84a', transparent: true, depthWrite: false }))); lant.position.set(5.6, 2.4, COVE - 1.5); lant.scale.setScalar(1.2); root.add(lant);
    // dawn: a pale glow behind the Plains that grows as she climbs
    const dawn = new THREE.Sprite(kit.track(new THREE.SpriteMaterial({ map: glowT, color: '#ffc890', transparent: true, depthWrite: false, opacity: 0 }))); dawn.position.set(6, 16, COVE + 34); dawn.scale.set(60, 22, 1); root.add(dawn);
    // boat (a bit undersized vs the river — scale judged from the gameplay camera)
    const boat = kit.mesh([P(BOX(1.5, 0.28, 3.4), '#6b4a2a', 0, 0.2, 0), P(BOX(1.2, 0.16, 0.2), '#5a3a1e', 0, 0.42, 1.5), P(BOX(0.08, 1.1, 0.08), '#3a2a1a', 0, 0.9, 0.2)]);
    kit.ink(boat); root.add(boat);
    const oar = kit.mesh([P(CYL(0.03, 0.03, 1.6, 5), '#5a3a1e', 0.7, 0.5, 0, 0, 0, 0.9)]); root.add(oar);
    // a redcoat ahead on the path who turns and waves on a good climb (mascot reaction)
    const scout = person(kit, { coat: '#b8302a', pants: '#e8e2d2', hat: 'tricorn', skin: '#e0c4a0' });
    scout.position.set(5.2, 0.6, COVE + 3.4); scout.rotation.y = Math.PI; scout.visible = false; root.add(scout);
    const rm = reducedMotion;
    const ledgeRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 20), kit.basic({ color: '#ffc466', transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide })); ledgeRing.rotation.x = -Math.PI / 2; ledgeRing.visible = false; root.add(ledgeRing);
    // AB-W7b diegetic station cues (auto-disposed via kit.dispose())
    const coveCue = kit.label('Anse au Foulon · Climb →', { size: 0.95, bg: 'rgba(20,32,52,.86)', color: '#ffe5a8' }); coveCue.position.set(3.2, 2.3, COVE + 0.6); root.add(coveCue);
    const sentryCue = kit.label('Qui vive?', { size: 0.85, bg: 'rgba(130,36,24,.88)', color: '#fff3d6' }); sentryCue.position.set(5.6, 3.6, COVE - 1.5); sentryCue.visible = false; root.add(sentryCue);

    let phase = 'row', bx = 0, bz = 0, miss = 0, led = 0, nd = 0, nv = 1, ended = false, pend = null, wave = 0, t = 0, bounce = 0, hitCool = 0, challenged = false, wakeT = 0, strokeT = 0;
    const zW = () => (led === 0 ? (easy ? 0.42 : 0.34) : led >= 4 ? (easy ? 0.3 : master ? 0.19 : 0.22) : (easy ? 0.34 : 0.26));
    const zone = () => { const c = 0.5, w = zW(); return [c - w / 2, c + w / 2]; };
    const st = () => ctx.status(phase === 'row' ? '🛶 Steer to the cove · ❄ ' + miss + '/' + MISS : '⛰️ ' + led + '/' + LEDGES + ' ledges · ❄ ' + miss + '/' + MISS);
    const camSet = snap => {
      const port = ctx.portrait();
      if (phase === 'row') ctx.cam(port ? 0.4 : 0.2, port ? 6.2 : 3.6, bz - (port ? 10 : 7.2), bx, 0.6, bz + 3, snap);
      else { const ly = 0.6 + led * 1.35, lz = COVE + 1.2 + led * 1.7; ctx.cam(port ? 2.2 : 3.6, ly + (port ? 3.8 : 2.4), lz - (port ? 7 : 4.6), 5.2, ly + 0.8, lz + 1.6, snap); }
    };
    const fail = (why, tag) => { if (tag) ctx.miss(tag); if (!rm() && ctx.feel && ctx.feel.startShake) ctx.feel.startShake(0.09, 0.06);
      if (ctx.grace(why + ' This first miss does not count — try again.')) { st(); bounce = 0.22; return; }
      miss++; ctx.msg(why, 'bad', 1.1); ctx.flash('bad'); ctx.sfx('miss'); bounce = 0.28; st();
      if (miss >= MISS && !ended) { ended = true; ledgeRing.visible = false; pend = { t: 0.9, f: () => ctx.lose('The path was too steep this time. Wolfe’s men kept climbing in the dark — you can too. Try again!') }; }
    };
    const placeBoat = () => { boat.position.set(bx, 0.12 + Math.sin(t * 3) * 0.03, bz); oar.position.set(bx, 0.4, bz); oar.rotation.z = Math.sin(t * 5) * 0.4; };
    camSet(true); ctx.placeHero(bx, 0.15, bz - 0.4, 0, 0); ctx.heroVisible(false);
    return {
      start() { st(); ctx.msg('Steer for the dark cove under the cliff!', 'info', 1.6); ctx.actLabel('Steer to the cove', isTouch(ctx) ? '◀ ▶' : 'A/S'); },
      bot(lose) {
        if (pend || ended) return {};
        if (phase === 'climb') { const z = zone(), c = (z[0] + z[1]) / 2; return { press: lose ? (nd < z[0] - 0.04 || nd > z[1] + 0.04) && nd > 0.08 && nd < 0.92 : Math.abs(nd - c) < zW() * 0.25 }; }
        // steer toward x=0, or into the nearest rock if losing
        if (lose) { const r = ROCKS.find(q => Math.abs(q[1] - bz) < 5 && q[1] > bz - 0.5) || ROCKS[0]; return { x: (bx - r[0]) > 0 ? -1 : 1 }; }
        // aim for the middle of the next gap (a rock pair on Master), otherwise mid-river
        const nz = ROCKS.filter(q => q[1] > bz - 0.5).reduce((m, q) => Math.min(m, q[1]), 99), row = ROCKS.filter(q => Math.abs(q[1] - nz) < 0.3);
        const tx = row.length === 2 && nz - bz < 7 ? (row[0][0] + row[1][0]) / 2 : 0;
        return { x: bx > tx + 0.2 ? 1 : bx < tx - 0.2 ? -1 : 0 };
      },
      action() {
        if (ended || pend || phase !== 'climb') return;
        const z = zone();
        if (nd >= z[0] && nd <= z[1]) {
          led++; ctx.msg(['Up you go!', 'Good hold!', 'On to the next ledge!'][led % 3], 'good', 0.8);
          if (!rm() && ctx.feel) { if (ctx.feel.startHitStop) ctx.feel.startHitStop(0.045); if (ctx.feel.startShake) ctx.feel.startShake(0.055, 0.032); }
          ctx.flash('good'); ctx.sfx('jump'); wave = 1.1; bounce = 0.2;
          kit.puff(new THREE.Vector3(5.2, 0.8 + led * 1.35, COVE + led * 1.7), '#d8c8a0', 8, { spread: 0.4, up: 0.8 });
          nd = 0; nv = 1; st();
          if (led >= LEDGES) { ended = true; ledgeRing.visible = false; pend = { t: 1.15, f: () => ctx.win('You reach the top as dawn breaks. Below is the St. Lawrence; ahead, the <b>Plains of Abraham</b>, where the battle that decided New France will be fought at sunrise.') }; }
          else ctx.prompt(isTouch(ctx) ? 'Tap to climb the next ledge — when the needle is in the green.' : 'Press E to climb the next ledge — when the needle is in the green.', 2.4);
        } else { fail(nd < z[0] ? 'Too soon — the foothold is still out of reach.' : 'Too late — the dirt crumbled under your boot!', nd < z[0] ? 'soon' : 'late'); kit.puff(new THREE.Vector3(5.0, 0.6 + led * 1.35, COVE + 0.8 + led * 1.7), '#8a7a60', 6, { spread: 0.3, up: -0.4 }); }
      },
      update(dt, inp) {
        t += dt; wave = Math.max(0, wave - dt); bounce = Math.max(0, bounce - dt);
        stars.material.opacity = rm() ? Math.max(0.2, 0.8 - led * 0.08) : 0.75 + Math.sin(t * 2.3) * 0.2 - led * 0.08; lant.material.opacity = rm() ? 0.85 : 0.8 + Math.sin(t * 9) * 0.15; dawn.material.opacity = lerp(dawn.material.opacity, led / LEDGES * 0.7, dt * 2);
        if (scout.userData.armR) scout.userData.armR.rotation.x = lerp(scout.userData.armR.rotation.x, wave > 0 ? -2.1 : -0.3, dt * 8);
        if (pend) { pend.t -= dt; if (pend.t <= 0) { const f = pend.f; pend = null; f(); } return; }
        if (ended) return;
        if (phase === 'row') {
                    bz += ROW * dt; bx = clamp(bx - (inp.x || 0) * 5.0 * dt, -4.2, 4.2);
          placeBoat();
          strokeT -= dt; if (strokeT <= 0) { strokeT = 0.63; ctx.sfx('paddle'); }
          wakeT -= dt; if (wakeT <= 0) { wakeT = 0.22; kit.puff(new THREE.Vector3(bx + (ctx.rnd() - 0.5) * 0.8, 0.2, bz + 1.6), '#cfe8f4', 2, { spread: 0.25, up: 0.5, life: 0.5 }); }
          // the sentry's challenge (history gate) just before the cove; a wrong answer is a miss, never a lock
          if (!challenged && bz >= COVE - 4.5) { challenged = true; sentryCue.visible = true; ctx.sfx('warn'); ctx.msg('🏮 From the dark bank: “Qui vive?” (Who goes there?)', 'info', 2.0); lant.scale.setScalar(1.8);
            ctx.gate({ q: 'A French sentry on the bank calls <b>“Qui vive?”</b> (“Who goes there?”). The French are expecting supply boats tonight. What does the Highland officer in your boat answer?', a: ['In French: “Provision boats! Keep quiet, the English will hear you.”', 'In English: “British soldiers! Surrender!”', 'Nothing. Row faster and hope.'], why: 'The French expected boats carrying food (provisions) that night. An officer who spoke French answered the sentry, and the boats slipped past to the cove.', cost: 'The sentry grows suspicious. That counts as a miss.', done: ok => { lant.scale.setScalar(1.2); sentryCue.visible = false; if (ok) ctx.msg('🏮 “Passez!” The sentry lets you by.', 'good', 1.4); else fail('The sentry is suspicious!', 'sentry'); } }); }
          ctx.placeHero(bx, 0.2, bz - 0.3, 0, 0);
          hitCool -= dt;
          if (hitCool <= 0) {
            for (const [rx, rz] of ROCKS) {
              if (Math.abs(bz - rz) < 0.8 && Math.abs(bx - rx) < 1.05) {
                kit.puff(new THREE.Vector3(bx, 0.4, bz), '#c8e0f0', 12, { spread: 0.7, up: 1.2 }); ctx.sfx('splash');
                fail('You struck a rock in the dark river!', 'rock'); bx = lerp(bx, 0, 0.7); bz += 1.2; hitCool = 1.1; break;
              }
            }
          }
          if (bz >= COVE - 0.4) {
            phase = 'climb'; bz = COVE; scout.visible = true; ctx.heroVisible(true);
            ctx.placeHero(5.0, 0.55, COVE + 0.6, 0.2, 0);
            ctx.actLabel('Climb the ledge'); ctx.prompt(isTouch(ctx) ? 'Tap to climb the first ledge — when the needle is in the green.' : 'Press E to climb the first ledge — when the needle is in the green.', 3.0);
            if (!rm() && ctx.feel && ctx.feel.startShake) ctx.feel.startShake(0.07, 0.04);
            coveCue.visible = false;
            ctx.msg('The boat is in. Now the path!', 'info', 1.4); ctx.sfx('hit'); nd = 0; nv = 1;
          }
        } else {
          const sp = (led === 0 ? 0.48 : led >= 4 ? 0.7 : 0.58) * (easy ? 0.85 : 1) * (master && led >= 3 ? 1.15 : 1);
          nd += nv * sp * dt; if (nd > 1) { nd = 1; nv = -1; } if (nd < 0) { nd = 0; nv = 1; }
          const cz = zone(), inZ = nd >= cz[0] && nd <= cz[1];
          ledgeRing.visible = true; ledgeRing.position.set(5.2, 0.66 + (led + 1) * 1.35, COVE + 1.2 + (led + 1) * 1.7); ledgeRing.material.color.set(inZ ? '#3ee0b0' : '#ffc466'); ledgeRing.material.opacity = rm() ? (inZ ? 0.9 : 0.5) : (inZ ? 0.8 + 0.2 * Math.sin(t * 14) : 0.48);
          ctx.meter(nd, { zone: cz, label: 'too soon ← climb the ledge → too late' });
          const ly = 0.55 + led * 1.35 + (bounce > 0 ? Math.sin(bounce * 28) * 0.08 : 0);
          ctx.placeHero(5.0, ly, COVE + 0.8 + led * 1.7, 0.15, 0);
          scout.position.set(5.3, 0.6 + Math.min(led + 1, LEDGES) * 1.35, COVE + 2.0 + Math.min(led + 1, LEDGES) * 1.7);
        }
        camSet(false); st();
      },
    };
  }
};
