// Mini-game s6 · Post Rider. Gallop the post road, steer to grab letters, dodge ruts and stumps.
// History: in 1753 Benjamin Franklin and William Hunter became joint deputy postmasters general for the colonies.
import { THREE, P, M, BOX, CYL, SPH, CONE, clamp, person, isTouch, cueText, reducedMotion } from './lib.js';
import { makeRunner, scrollStrip } from './runner.js';
import { chaseCam, turnRoll } from './feel.js';

export default {
  title: 'Ride the Post Road', icon: '✉️', era: 'The Thirteen Colonies · 1753', act: 'Jump the stump',
  intro: 'In <b>1753</b> <b>Benjamin Franklin</b> became one of the two deputy postmasters general for the colonies. Post riders carried letters and newspapers between towns on horseback.',
  how: 'Steer with <kbd>A</kbd> / <kbd>S</kbd> (or ◀ ▶) to grab <b>✉️ letters</b>. Dodge mud ruts and stumps, or press <kbd>E</kbd> to jump them. Collect enough letters before you reach town!',
  tryit: 'Steer with <kbd>A</kbd> / <kbd>S</kbd> toward the letters. Press <kbd>E</kbd> to jump a stump or rut.',
  hint: 'Look ahead, not at the horse. Move early toward the letters, and slide around a stump before it gets close, or press E just before it to jump. You can bump 3 times.',
  fact: 'Franklin traveled the colonies to inspect post offices and post roads. He worked to make the mail faster and more regular, so colonists in different colonies could share news, newspapers and business letters.',
  build(ctx) {
    const { kit, root, easy } = ctx, NEED = easy ? 7 : 10, LIVES = easy ? 5 : 3, LEN = easy ? 60 : 55;
    ctx.heroVisible(false); ctx.isolate();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), kit.mat({ color: '#6f8a46' })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; root.add(ground);
    const road = scrollStrip(ctx, { w: 7.2, z0: -12, z1: 34, rep: 6, follow: false, y: 0.05, draw: (x, w, h) => {
      x.fillStyle = '#9b7a52'; x.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(80,58,34,.35)' : 'rgba(190,160,116,.35)'; x.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 6, 2 + Math.random() * 4); }
      x.fillStyle = 'rgba(70,50,28,.45)'; x.fillRect(w * 0.3, 0, 10, h); x.fillRect(w * 0.66, 0, 10, h); x.fillStyle = '#6f8a3c'; x.fillRect(0, 0, 14, h); x.fillRect(w - 14, 0, 14, h); } });
    // horse + rider
    const horse = new THREE.Group();
    const body = kit.mesh([P(CYL(0.36, 0.34, 1.5, 10), '#6b4126', 0, 1.25, 0, Math.PI / 2), P(CYL(0.16, 0.22, 0.8, 8), '#6b4126', 0, 1.7, 0.78, -0.75), P(BOX(0.24, 0.26, 0.56), '#5f391f', 0, 1.98, 1.14, 0.35),
      P(BOX(0.08, 0.5, 0.24), '#2a1a10', 0, 1.88, 0.66, -0.75), P(CONE(0.07, 0.2, 4), '#5f391f', 0.08, 2.18, 0.96), P(CONE(0.07, 0.2, 4), '#5f391f', -0.08, 2.18, 0.96), P(CYL(0.05, 0.1, 0.7, 5), '#2a1a10', 0, 1.15, -0.95, 0.6),
      P(BOX(0.74, 0.08, 0.56), '#3a2414', 0, 1.6, -0.05), P(BOX(0.22, 0.34, 0.36), '#7a5a2a', 0.42, 1.36, -0.25), P(BOX(0.22, 0.34, 0.36), '#7a5a2a', -0.42, 1.36, -0.25), P(BOX(0.24, 0.06, 0.3), '#b8b0a0', 0.43, 1.52, -0.25)]);
    horse.add(body); const legs = [];
    const legGeo = M([P(BOX(0.13, 0.95, 0.15), '#5f391f', 0, -0.48, 0), P(BOX(0.15, 0.1, 0.17), '#2a1a10', 0, -0.95, 0.01)]);
    for (const [x, z] of [[0.2, 0.55], [-0.2, 0.55], [0.2, -0.55], [-0.2, -0.55]]) { const l = new THREE.Group(); l.position.set(x, 1.0, z); l.add(kit.mesh(legGeo)); horse.add(l); legs.push(l); }
    const rider = person(kit, { coat: '#2f4a7a', pants: '#e0d6bd', hat: 'tricorn', skin: '#e2b48c' }); rider.position.set(0, 1.18, -0.05); rider.userData.armL.rotation.x = -0.9; rider.userData.armR.rotation.x = -0.9; horse.add(rider);
    root.add(horse); kit.ink(horse);
    const blob = kit.blob(0.9, 0.35); blob.scale.set(0.8, 1.6, 1); horse.add(blob); blob.position.y = 0.06;
    const rm = reducedMotion;
    const fbRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 20), kit.basic({ color: '#ffe680', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); fbRing.rotation.x = -Math.PI / 2; fbRing.visible = false; root.add(fbRing);
    let fbT = 0;
    const popRing = (x, color) => { if (rm()) return; fbT = 0.32; fbRing.position.set(x, 0.08, 0.2); fbRing.material.color.set(color); fbRing.material.opacity = 0.85; fbRing.scale.setScalar(0.8); fbRing.visible = true; };
    // things on the road
    const letterGeo = M([P(BOX(0.6, 0.42, 0.05), '#f2ead6', 0, 0, 0), P(CYL(0.08, 0.08, 0.04, 10), '#b3221a', 0, 0, 0.04, Math.PI / 2)]);
    const stumpGeo = M([P(CYL(0.32, 0.4, 0.5, 9), '#6a4a2a', 0, 0.25, 0), P(CYL(0.3, 0.3, 0.04, 9), '#c8a26c', 0, 0.51, 0), P(BOX(0.14, 0.12, 0.6), '#5a3a1e', 0.3, 0.06, 0.2, 0, 0.6)]);
    const rutGeo = M([P(CYL(0.62, 0.62, 0.04, 12), '#4a3420', 0, 0.06, 0, 0, 0, 0, 1, 1, 1.5), P(CYL(0.4, 0.4, 0.05, 10), '#5b5040', 0, 0.07, 0.1, 0, 0, 0, 1, 1, 1.4)]);
    const treeParts = (r, ox = 0, oz = 0) => [P(CYL(0.15, 0.2, 1.6, 6), '#5a3a1e', ox, 0.8, oz), P(CONE(1.3 * r, 2.6 * r, 7), '#2f6a32', ox, 2.3, oz), P(CONE(1.0 * r, 2.0 * r, 7), '#3a7a3a', ox, 3.2, oz)];
    const treeGeo = M(treeParts(1));
    const fenceGeo = M([P(BOX(0.1, 0.9, 0.1), '#7a5a3a', 0, 0.45, -1.6), P(BOX(0.1, 0.9, 0.1), '#7a5a3a', 0, 0.45, 1.6), P(BOX(0.08, 0.08, 3.4), '#8a6a44', 0, 0.75, 0, 0.1), P(BOX(0.08, 0.08, 3.4), '#8a6a44', 0, 0.42, 0, -0.08)]);
    const geoLetter = () => { const g = new THREE.Group(); g.add(kit.mesh(letterGeo, { cast: false })); g.add(kit.blob(0.35, 0.25)); g.children[1].position.y = -0.95; return g; };
    const geoStump = () => kit.mesh(stumpGeo);
    const geoRut = () => kit.mesh(rutGeo, { cast: false });
    const geoTree = (r) => { const m = kit.mesh(treeGeo); m.scale.setScalar(r); return m; };
    const geoFence = () => kit.mesh(fenceGeo);
    const town = new THREE.Group(); root.add(town); town.visible = false;
    town.add(kit.mesh([P(BOX(4, 3, 3), '#9a4a32', -4.5, 1.5, 0), P(CONE(3.0, 1.6, 4), '#4a3a32', -4.5, 3.8, 0, 0, Math.PI / 4), P(BOX(3.6, 2.6, 3), '#d8cbb0', 4.5, 1.3, 0), P(CONE(2.7, 1.4, 4), '#5a4a3a', 4.5, 3.3, 0, 0, Math.PI / 4), P(BOX(0.1, 3.2, 0.1), '#5a3a1e', -2.2, 1.6, -1.6), P(BOX(1.4, 0.7, 0.06), '#e8d9a8', -2.2, 2.8, -1.6)]));
    kit.ink(town);
    let got = 0, bumps = 0, spawnT = 0.8, decoT = 0, ended = false, n = 0;
    const R = makeRunner(ctx, { W: 2.5, speed: easy ? 9 : 10.5, lat: 6.2, player: horse, py: () => 0, pr: 0.4,
      spawn(dt, sp, R) {
        if (R.t > LEN - 4) { if (!town.visible) { town.visible = true; town.position.set(0, ctx.gy(0, 34), 34); } town.position.z -= sp * dt; return; }
        spawnT -= dt; decoT -= dt;
        if (spawnT <= 0) { n++; spawnT = (easy ? 1.15 : 0.95) + ctx.rnd() * 0.5;
          const x = (ctx.rnd() - 0.5) * 5, bad = ctx.rnd() < (easy ? 0.42 : 0.5) && R.t > 2.5;
          if (bad) { const st = ctx.rnd() < 0.5; R.add(st ? geoStump() : geoRut(), { x, z: 33, y: 0, r: st ? 0.4 : 0.55, kind: 'bad', what: st ? 'stump' : 'rut' }); }
          else R.add(geoLetter(), { x, z: 33, y: 1.0, r: 0.45, kind: 'good', bob: 0.12, spin: 2.2 }); }
        if (decoT <= 0) { decoT = 0.7 + ctx.rnd() * 0.8; const side = ctx.rnd() < 0.5 ? 1 : -1, x = side * (5.2 + ctx.rnd() * 3);
          R.add(ctx.rnd() < 0.3 ? geoFence() : geoTree(0.8 + ctx.rnd() * 0.5), { x, z: 34, y: 0, kind: 'deco' }); }
      },
      onGood(it) { got++; popRing(it.x, '#ffe680'); kit.puff(new THREE.Vector3(it.x, it.obj.position.y, 0.3), '#fff6d8', 8, { up: 1.4 }); ctx.msg('✉️ ' + got + '/' + NEED, 'good', 0.7); ctx.sfx('hit'); },
      onBad(it) { kit.puff(new THREE.Vector3(it.x, 0.3, 0.4), it.what === 'rut' ? '#5a4028' : '#9a7a4a', 10, { spread: 0.8, up: 1.2 }); if (ctx.grace((it.what === 'rut' ? 'Splash! A muddy rut.' : 'Bump! A stump.') + ' Steer around it or ' + (isTouch(ctx) ? 'tap' : 'press E') + ' to jump — this first bump does not count.')) return; bumps++; ctx.msg(it.what === 'rut' ? 'Splash! A muddy rut.' : 'Bump! A stump.', 'bad', 0.9); ctx.flash('bad'); ctx.sfx('miss'); },
    });
    // fill the roadside at the start so it is not empty
    const initTreeParts = [];
    for (let z = -6; z < 34; z += 2.2) { const side = (z * 7 | 0) % 2 ? 1 : -1, x = side * (5.2 + ((z * 13) % 3 + 3) % 3); initTreeParts.push(...treeParts(0.9, x, z)); }
    const initTrees = kit.mesh(initTreeParts); root.add(initTrees);
    const mile = kit.mesh([P(BOX(0.18, 1.6, 0.12), '#8a6a44', 0, 0.8, 0), P(BOX(0.85, 0.45, 0.08), '#d8c9a0', 0, 1.45, 0.04)]);
    const mileLab = kit.label('Phila. →', { size: 1.2, bg: 'rgba(40,30,15,.8)', color: '#f2ead6', font: 'bold 36px Trebuchet MS, sans-serif' }); mile.add(mileLab); mileLab.position.set(0, 2.15, 0);
    R.add(mile, { x: 4.2, z: 22, y: 0, kind: 'deco' });
    const st = () => ctx.status('✉️ ' + got + '/' + NEED + ' · ❤️ ' + Math.max(0, LIVES - bumps) + ' · 🏁 ' + Math.min(100, Math.round(R.t / LEN * 100)) + '%');
    ctx.cam(0, 3.6, -6.6, 0, 1.2, 9, true);
    let gal = 0, hoofed = false;
    return {
      start() { st(); ctx.actLabel('Jump the stump', isTouch(ctx) ? undefined : 'E'); ctx.prompt(isTouch(ctx) ? 'Steer with ◀/▶ toward the letters. Tap to jump a stump or rut.' : 'Steer with A/S toward the letters. Press E to jump a stump or rut.', 3.0); ctx.msg('Ride for Philadelphia!', 'info', 1.4); },
      bot: lose => R.bot(lose),
      action() { if (!ended && R.jump()) { popRing(R.px, '#ffffff'); kit.puff(new THREE.Vector3(R.px, 0.1, -0.6), '#b89a70', 6, { up: 0.8 }); ctx.sfx('jump'); } },
      update(dt, inp) {
        if (ended) return; R.update(dt, inp); road.tick(R.dist); if (initTrees.visible) { initTrees.position.z = -R.dist; if (R.dist > 44) initTrees.visible = false; } st();
        const top = easy ? 9 : 10.5;
        // v4.1 (kit v1.1): the camera leans into the steer (turnRoll on the eased lateral speed) with a light gallop bob
        chaseCam(ctx, { x: R.px, y: Math.abs(Math.sin(gal)) * 0.05, speed: R.speed, top, behind: 6.8, height: 3.5, look: 10, lookY: 1.25, fov0: 58, fovKick: 12, roll: turnRoll(clamp(-R.vx / 6.2, -1, 1), R.speed / top) });
        if (R.speed / top > 0.7 && ctx.rnd() < dt * 6) kit.puff(new THREE.Vector3(R.px, 0.08, -0.8), '#c8b080', 2, { spread: 0.35, up: 0.4, life: 0.4, size: 0.25 });
        gal += dt * 11; legs.forEach((l, i) => l.rotation.x = Math.sin(gal + (i < 2 ? 0 : Math.PI) + (i % 2) * 0.6) * 0.6); body.rotation.x = Math.sin(gal * 2) * 0.03;
        { const hit = Math.sin(gal) > 0.92; if (hit && !hoofed) ctx.sfx('hoof'); hoofed = hit; }
        if (fbT > 0) { fbT = Math.max(0, fbT - dt); const k = 1 - fbT / 0.32; fbRing.scale.setScalar(0.8 + k * 1.4); fbRing.material.opacity = (1 - k) * 0.85; if (fbT <= 0) fbRing.visible = false; }
        if (bumps >= LIVES + 0) { ended = true; fbRing.visible = false; return ctx.lose('Too many bumps! The mail bags need a gentler ride. You had ' + got + ' letters.'); }
        if (R.t >= LEN) { ended = true; fbRing.visible = false; return got >= NEED ? ctx.win('You delivered ' + got + ' letters to town!') : ctx.lose('You reached town with ' + got + ' letters. You need ' + NEED + '.'); }
      },
    };
  }
};
