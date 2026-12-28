// Mini-game s3 · Sail the Trade Winds (1492). Steer the Santa María into gusts of wind to keep the sails full; slide around
// calm patches. A date counter runs from 9 Sept (land lost from sight) to 2 a.m. 12 Oct (land sighted from the Pinta).
import { THREE, P, BOX, CYL, SPH, CONE, clamp, rng, isTouch } from './lib.js';
import { makeRunner, scrollStrip } from './runner.js';
import { chaseCam, rubber, turnRoll } from './feel.js';
import { swellRoll } from './ride.js';

const START = Date.UTC(1492, 8, 9), END = Date.UTC(1492, 9, 12);
const RUDDER_LAMBDA = 8.0, ROLL_LAMBDA = 5.0, WIND_LAMBDA = 7.0;
const damp = (cur, tgt, lambda, dt) => cur + (tgt - cur) * (1 - Math.exp(-lambda * Math.max(0, dt)));
const SIGNS = [   // [fraction of the trip, message]
  [0.24, '🌿 Mid-September: floating seaweed everywhere! (the Sargasso Sea)'],
  [0.84, '🐦 Oct 7: flocks of birds fly southwest. Columbus turns to follow them.'],
  [0.95, '🌿 Oct 11: a green branch with berries floats by. Land must be near!'],
];
const PILL_CSS = 'display:inline-flex;align-items:center;gap:.22rem;padding:.08rem .46rem;border-radius:999px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.25;border:1.5px solid ';
function compassLabel(deg) {
  const d = ((Math.round(deg) % 360) + 360) % 360;
  const dir = d >= 282 ? 'WNW' : d <= 258 ? 'WSW' : 'W';
  return `${d}° ${dir}`;
}
function attachHullWakeShader(mat, wakeU) {
  mat.customProgramCacheKey = () => 'ab-tradewinds-hull-wake-v3';
  mat.onBeforeCompile = shader => {
    shader.uniforms.uWakeShipX = wakeU.shipX;
    shader.uniforms.uWakeSpeed = wakeU.speed;
    shader.uniforms.uWakeTime = wakeU.time;
    shader.uniforms.uWakeYaw = wakeU.yaw;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWakeXZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWakeXZ = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uWakeShipX;\nuniform float uWakeSpeed;\nuniform float uWakeTime;\nuniform float uWakeYaw;\nvarying vec2 vWakeXZ;')
      .replace('#include <opaque_fragment>', [
        '#include <opaque_fragment>',
        'float wDz = -vWakeXZ.y;', // world -z: positive behind stern (camera side), negative toward bow (+z)
        'float wBend = clamp(uWakeYaw, -0.35, 0.35) * max(0.0, wDz + 2.6) * 0.48;',
        'float wDx = vWakeXZ.x - uWakeShipX - wBend;',
        'float wAdx = abs(wDx);',
        // Crisp Kelvin V-arms flaring clearly outside the ±1.45 hull beam and centered Wind-in-the-sails bar
        'float wArmZ = max(0.0, wDz + 3.2);',
        'float wHalf = 1.48 + wArmZ * 0.40;',
        'float wEdge = abs(wAdx - wHalf);',
        'float wSpan = smoothstep(-3.6, -2.0, wDz) * (1.0 - smoothstep(5.8, 10.8, wDz));',
        'float wRipple = 0.72 + 0.28 * sin(wDz * 4.4 - uWakeTime * 8.2 + wAdx * 2.4);',
        'float wCrest = (1.0 - smoothstep(0.0, 0.34, wEdge)) * wSpan * wRipple;',
        'float wApron = (1.0 - smoothstep(0.22, 0.85, wEdge)) * wSpan * 0.46;',
        // Port/starboard bow-shoulder spray flaring visibly past hull flanks (z ≈ +1.4..+4.6, |x| ≈ 1.35..3.05)
        'float wBowZ = wDz + 3.1;', // 0 at world z = +3.1
        'float wBowCurve = 1.45 + max(0.0, wBowZ + 1.1) * 0.46;',
        'float wBowEdge = abs(wAdx - wBowCurve);',
        'float wBowMask = smoothstep(-1.5, -0.45, wBowZ) * (1.0 - smoothstep(1.3, 2.5, wBowZ));',
        'float wBowRipple = 0.78 + 0.22 * sin(wBowZ * 7.0 - uWakeTime * 10.5 + wAdx * 3.0);',
        'float wBowSpray = (1.0 - smoothstep(0.0, 0.44, wBowEdge)) * wBowMask * wBowRipple;',
        // Side-hull whitewater wash just outside the flanks (world z ∈ [-2.8, +2.6], |x| ≈ 1.42..2.25)
        'float wSideMask = smoothstep(-2.8, -1.2, wDz) * (1.0 - smoothstep(2.0, 3.6, wDz));',
        'float wSideWash = (1.0 - smoothstep(0.0, 0.48, abs(wAdx - 1.68))) * wSideMask * (0.68 + 0.32 * sin(wDz * 5.8 - uWakeTime * 9.0)) * 0.62;',
        // Tight foaming stern wake bars visible on either side behind the hull
        'float wSternBars = (1.0 - smoothstep(0.7, 2.15, wAdx)) * smoothstep(2.4, 3.4, wDz) * (1.0 - smoothstep(5.4, 8.8, wDz)) * (0.5 + 0.5 * sin(wDz * 5.4 - uWakeTime * 9.4)) * 0.68;',
        'float wSpeedGain = 0.62 + 0.38 * clamp(uWakeSpeed, 0.0, 1.0);',
        'float wFroth = clamp((wApron + wSideWash * 0.5 + wSternBars * 0.55) * wSpeedGain, 0.0, 1.0);',
        'float wPeak = clamp((wCrest * 1.28 + wBowSpray * 1.24 + wSideWash * 0.74 + wSternBars * 0.78) * wSpeedGain, 0.0, 1.0);',
        'float wAlphaMask = max(wPeak, wFroth * 0.82);',
        'vec3 wTint = mix(vec3(0.72, 0.94, 1.0), vec3(0.985, 0.998, 1.0), smoothstep(0.18, 0.62, wPeak));',
        'gl_FragColor.rgb = mix(gl_FragColor.rgb, wTint, clamp(wAlphaMask * 1.12, 0.0, 1.0));',
        'gl_FragColor.a = max(gl_FragColor.a, clamp(wAlphaMask * 0.95, 0.0, 0.95));',
      ].join('\n'));
  };
  mat.needsUpdate = true;
}

export default {
  title: 'Sail the Trade Winds', icon: '⛵', era: 'Columbus · 1492', act: 'Steer west',
  intro: 'In 1492 <b>Columbus</b> sailed west with three ships: the <b>Santa María</b>, the <b>Pinta</b> and the <b>Niña</b>. Steady winds from the east, the <b>trade winds</b>, pushed them across the Atlantic.',
  how: 'Steer with <kbd>A</kbd> / <kbd>S</kbd> (or ◀ ▶) into the <b>💨 wind gusts</b> to keep your sails full. Go around the glassy <b>calm patches</b>. If the wind runs out, the crew wants to turn back!',
  tryit: 'Steer with <kbd>A</kbd> / <kbd>S</kbd> into the pale wind gusts. Go around the dark calm patches.',
  hint: 'Keep the wind bar from running out: steer early toward each gust, and slide around the smooth, dark calm patches.',
  fact: 'At about <b>2 a.m. on October 12, 1492</b>, sailor <b>Rodrigo de Triana</b> on the <b>Pinta</b> sighted land: an island the Taíno called <b>Guanahani</b>, which Columbus named <b>San Salvador</b>. Columbus said he had seen a light earlier that night, and he claimed the <b>10,000-maravedí</b> reward the crown had offered to the first person to see land.',
  build(ctx) {
    const { kit, root, easy } = ctx, LEN = easy ? 62 : 58, DECAY = easy ? 0.045 : 0.06;
    ctx.heroVisible(true); ctx.isolate();
    const wakeU = { shipX: { value: 0 }, speed: { value: 0.65 }, time: { value: 0 }, yaw: { value: 0 } };
    const sea = scrollStrip(ctx, { w: 14, z0: -12, z1: 34, rep: 4, y: 0.05, opacity: 0.45, draw: (x, w, h) => {
      const wr = rng(1492); x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 2.5; for (let i = 0; i < 30; i++) { const a = wr() * w, b = wr() * h; x.beginPath(); x.arc(a, b, 10 + wr() * 10, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } } });
    // JOH-66: crisp V-shaped hull wake rendered directly on the sea strip via onBeforeCompile (zero extra draw calls)
    attachHullWakeShader(sea.mesh.material, wakeU);
    // a small nao (Santa María): hull, castles, three masts, square sails
    const ship = new THREE.Group(), sails = [];
    ship.add(kit.mesh([P(SPH(1, 12, 8), '#6a4526', 0, 0.35, 0, 0, 0, 0, 1.45, 0.95, 4.2), P(BOX(2.7, 0.3, 7.2), '#8a6238', 0, 1.15, 0), P(BOX(2.7, 1.1, 1.9), '#6a4526', 0, 1.7, -2.9), P(BOX(2.8, 0.12, 2.0), '#4a2e18', 0, 2.3, -2.9),
      P(BOX(2.2, 0.8, 1.3), '#6a4526', 0, 1.5, 3.0), P(BOX(2.8, 0.25, 7.6), '#3e2614', 0, 0.75, 0), P(CYL(0.1, 0.13, 7.4, 6), '#4a2e18', 0, 4.6, 0.3), P(CYL(0.07, 0.09, 4.6, 6), '#4a2e18', 0, 3.4, 2.7),
      P(CYL(0.06, 0.08, 4.2, 6), '#4a2e18', 0, 3.6, -2.7), P(CYL(0.05, 0.05, 3.6, 5), '#4a2e18', 0, 1.6, 4.9, 1.1), P(CYL(0.04, 0.04, 4.2, 5), '#3e2614', 0, 7.4, 0.3, 0, 0, Math.PI / 2), P(CYL(0.04, 0.04, 3.4, 5), '#3e2614', 0, 5.1, 2.7, 0, 0, Math.PI / 2)]));
    const sailGeo = (w, h) => { const g = new THREE.PlaneGeometry(w, h, 6, 4); return g; };
    for (const [w, h, y, z] of [[3.8, 3.2, 5.7, 0.3], [2.9, 2.4, 3.8, 2.7]]) { const m = new THREE.Mesh(sailGeo(w, h), kit.mat({ color: '#f2ead6', side: THREE.DoubleSide })); m.position.set(0, y, z + 0.1); m.castShadow = true; m.userData.base = m.geometry.attributes.position.array.slice(); ship.add(m); sails.push(m); }
    const lat = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 6.2, -2.4), new THREE.Vector3(0, 2.2, -1.4), new THREE.Vector3(0, 2.6, -3.9)]), kit.mat({ color: '#efe6d0', side: THREE.DoubleSide })); lat.geometry.computeVertexNormals(); ship.add(lat);
    root.add(ship); kit.ink(ship);
    // Castile-and-León style flag (quartered red and gold) and two distinct caravels alongside the nao
    const flagTex = kit.canvasTex(64, 48, (x, w, h) => { x.fillStyle = '#c8202a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8c040'; x.fillRect(0, 0, w/2, h/2); x.fillRect(w/2, h/2, w/2, h/2); });
    const flagMat = kit.mat({ map: flagTex, side: THREE.DoubleSide }), flagGeo = new THREE.PlaneGeometry(0.7, 0.5);
    const flag = () => new THREE.Mesh(flagGeo, flagMat);
    const caravel = (lateenMain, scale) => {
      const g = new THREE.Group();
      g.add(kit.mesh([P(SPH(1, 10, 6), '#6a4526', 0, 0.28, 0, 0, 0, 0, 0.95, 0.7, 2.7), P(BOX(1.7, 0.55, 1.0), '#6a4526', 0, 1.05, -1.9), P(CYL(0.07, 0.09, 4.6, 6), '#4a2e18', 0, 3.0, 0.15), P(CYL(0.055, 0.07, 3.4, 6), '#4a2e18', 0, 2.5, -1.7)]));
      if (lateenMain) { const s = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.4), kit.mat({ color: '#efe6d0', side: THREE.DoubleSide })); s.position.set(0, 2.9, 0.25); s.rotation.y = 0.45; g.add(s); }
      else { const s = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.1), kit.mat({ color: '#efe6d0', side: THREE.DoubleSide })); s.position.set(0, 3.2, 0.25); g.add(s); }
      const miz = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.6), kit.mat({ color: '#efe6d0', side: THREE.DoubleSide })); miz.position.set(0, 2.4, -1.55); miz.rotation.y = 0.55; g.add(miz);
      const fl = flag(); fl.position.set(0.15, 5.1, 0.15); g.add(fl); kit.ink(g); g.scale.setScalar(scale || 1); return g;
    };
    const pinta = caravel(false, 1.05); pinta.position.set(-11, 0, 14); root.add(pinta);
    const nina = caravel(true, 0.85); nina.position.set(12, 0, 8); root.add(nina);
    // diegetic ship/landfall beacon labels via kit.label (lib.js provides kit.label rather than kit.sign)
    const pintaLab = kit.label('Pinta', { size: 0.85, bg: 'rgba(11,23,43,.8)', color: '#fff4c2', font: 'bold 34px Trebuchet MS, sans-serif' });
    pintaLab.position.set(0, 6.2, 0.15); pinta.add(pintaLab);
    const ninaLab = kit.label('Niña', { size: 0.85, bg: 'rgba(11,23,43,.8)', color: '#fff4c2', font: 'bold 34px Trebuchet MS, sans-serif' });
    ninaLab.position.set(0, 6.2, 0.15); nina.add(ninaLab);
    const smFlag = flag(); smFlag.position.set(0.2, 8.2, 0.3); ship.add(smFlag);
    const gustTex = kit.canvasTex(128, 64, (x, w, h) => { x.strokeStyle = '#fff'; x.lineCap = 'round'; for (const [y, l] of [[16, 90], [32, 110], [48, 80]]) { x.lineWidth = 7; x.beginPath(); x.moveTo(10, y); x.lineTo(10 + l * 0.7, y); x.arc(10 + l * 0.7, y - 8, 8, Math.PI / 2, -Math.PI, true); x.stroke(); } });
    const geoGust = () => { const s = new THREE.Sprite(kit.track(new THREE.SpriteMaterial({ map: gustTex, color: '#bff4ff', transparent: true, depthWrite: false }))); s.scale.set(2.4, 1.2, 1); const g = new THREE.Group(); g.add(s); s.position.y = 2.2; return g; };
    const calmMat = kit.basic({ color: '#1d4e6a', transparent: true, opacity: 0.55, depthWrite: false });
    const geoCalm = () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1.6, 20), calmMat); m.rotation.x = -Math.PI / 2; m.scale.set(1, 1.5, 1); m.position.y = 0.09; const g = new THREE.Group(); g.add(m); return g; };
    const geoWeed = () => kit.mesh([P(SPH(0.5, 6, 4), '#b8962e', 0, 0.05, 0, 0, 0, 0, 1.8, 0.2, 1), P(SPH(0.4, 6, 4), '#9a7a24', 0.9, 0.05, 0.4, 0, 0, 0, 1.4, 0.2, 1), P(SPH(0.4, 6, 4), '#c0a040', -0.7, 0.05, -0.3, 0, 0, 0, 1.2, 0.2, 1.3)], { cast: false });
    const geoBirds = () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const b = kit.mesh([P(BOX(0.6, 0.04, 0.12), '#2a2a2a', 0, 0, 0, 0, 0, 0.3), P(BOX(0.6, 0.04, 0.12), '#2a2a2a', -0.5, 0, 0, 0, 0, -0.3)], { cast: false }); b.position.set(i * 0.9 - 2, 7 + (i % 3) * 0.6, i % 2 * 1.2); g.add(b); } return g; };
    const geoBranch = () => kit.mesh([P(CYL(0.04, 0.05, 1.6, 5), '#5a3a1e', 0, 0.1, 0, 0, 0, Math.PI / 2), P(SPH(0.25, 6, 4), '#3e8a34', 0.4, 0.2, 0), P(SPH(0.2, 6, 4), '#4a9a3a', -0.3, 0.2, 0.1), P(SPH(0.06, 5, 4), '#c0242a', 0.5, 0.35, 0.1), P(SPH(0.06, 5, 4), '#c0242a', 0.3, 0.38, -0.1)], { cast: false });
    const land = new THREE.Group(); land.add(kit.mesh([P(SPH(1, 14, 6), '#d8c890', 0, -0.3, 0, 0, 0, 0, 16, 1.4, 5), P(SPH(1, 12, 6), '#3e7a3a', 0, 0.2, 1, 0, 0, 0, 12, 2.6, 3.5), P(CYL(0.12, 0.16, 3.4, 5), '#6a4a2a', -3, 2, 0), P(CONE(1.6, 0.7, 7), '#2e7a32', -3, 3.8, 0), P(CYL(0.12, 0.16, 3.0, 5), '#6a4a2a', 4, 1.8, 0.5), P(CONE(1.5, 0.6, 7), '#2e7a32', 4, 3.4, 0.5)]));
    const landLab = kit.label('Guanahani · Oct 12, 1492', { size: 1.5, bg: 'rgba(11,35,28,.88)', color: '#ffe9a8', font: 'bold 36px Trebuchet MS, sans-serif' });
    landLab.position.set(0, 5.4, 0.5); land.add(landLab);
    land.visible = false; root.add(land); kit.ink(land);
    let wind = 1, windShown = 1, rudder = 0, shipYaw = 0, shipRoll = 0, sT = 0.6, ended = false, si = 0;
    const R = makeRunner(ctx, { W: 3.6, speed: easy ? 7.5 : 8.5, lat: 4.3, player: ship, py: () => 0, pr: 1.0, lean: 0.5,
      spawn(dt, sp, R) {
        const f = R.t / LEN;
        if (f > 0.97) { if (!land.visible) { land.visible = true; land.position.set(0, 0, 34); } land.position.z = Math.max(20, land.position.z - sp * dt * 0.5); return; }
        if (si < SIGNS.length && f >= SIGNS[si][0]) { const [, m] = SIGNS[si]; const k = si++; ctx.msg(m, 'info', 3.2);
          if (k === 0) for (let i = 0; i < 8; i++) R.add(geoWeed(), { x: (ctx.rnd() - 0.5) * 12, z: 22 + i * 3, kind: 'deco' });
          if (k === 1) R.add(geoBirds(), { x: 0, z: 30, kind: 'deco' });
          if (k === 2) R.add(geoBranch(), { x: R.px + 2.2, z: 30, kind: 'deco', bob: 0.06 }); }
        sT -= dt; if (sT <= 0) { sT = (easy ? 0.95 : 1.05) + ctx.rnd() * 0.5; const x = (ctx.rnd() - 0.5) * 7.2;
          if (ctx.rnd() < 0.62 || R.t < 3) R.add(geoGust(), { x, z: 33, r: 0.9, kind: 'good', bob: 0.25 }); else R.add(geoCalm(), { x, z: 33, r: 1.2, rz: 1.6, kind: 'bad', jumpable: false }); }
      },
      onGood(it) { wind = Math.min(1, wind + (easy ? 0.3 : 0.25)); kit.puff(new THREE.Vector3(it.x, 2.5, 0.5), '#dff8ff', 8, { up: 0.6, grav: 0 }); ctx.msg('💨 Full sails!', 'good', 0.6); ctx.sfx('wind'); },
      onBad() { wind = Math.max(0, wind - 0.22); ctx.msg('😶 Calm water: the sails go slack.', 'bad', 1); },
    });
    R.bumpT = 0;
    const date = () => { const d = new Date(START + (END - START) * clamp(R.t / LEN, 0, 1)); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); };
    const st = () => {
      const d = date(), pct = Math.round(clamp(windShown, 0, 1) * 100);
      const wBorder = pct < 20 ? '#ff6b5a' : pct < 45 ? '#ffd45a' : '#56e8ff';
      const wColor = pct < 20 ? '#ffd0c9' : pct < 45 ? '#fff0b3' : '#d8fbff';
      const deg = 270 - shipYaw * (180 / Math.PI) * 0.85;
      const pills = `<span style="${PILL_CSS}#7aa7d6;background:#0b172b;color:#f4f8ff">📅 ${d}, 1492</span> ` +
        `<span style="${PILL_CSS}${wBorder};background:#0b172b;color:${wColor}">💨 ${pct}%</span> ` +
        `<span style="${PILL_CSS}#ffe07a;background:#0b172b;color:#fff4c2">🧭 ${compassLabel(deg)}</span>`;
      ctx.status(pills);
      if (!ended) ctx.meter(wind, { fill: true, zone: [0, 0.2], label: '💨 Wind in the sails' });
    };
    ctx.placeHero(0, 1.3, -1.2, 0); ctx.cam(0, 6.5, -12.5, 0, 2.6, 10, true);
    ctx.actLabel(isTouch(ctx) ? 'Steer with ◀ ▶' : 'Steer with A / S', isTouch(ctx) ? '◀ ▶' : 'A/S');
    let pt = 0, grumbled = false;
    return {
      start() { st(); ctx.actLabel('Steer into the gusts', isTouch(ctx) ? '◀ ▶' : 'A/S'); ctx.prompt(isTouch(ctx) ? 'Steer with ◀/▶ into the pale wind gusts. Go around the dark calm patches to reach Guanahani.' : 'Steer with A/S into the pale wind gusts. Go around the dark calm patches to reach Guanahani.', 3.4); ctx.msg('Land drops out of sight. Sail west with the trade winds!', 'info', 2.4); },
      bot: lose => R.bot(lose),
      action() { ctx.msg(isTouch(ctx) ? 'Use ◀ ▶ to steer into the gusts.' : 'Use A / S (or ◀ ▶) to steer into the gusts. You do not need E on this crossing.', 'info', 1.6); },
      idle(dt) { pt += dt; ship.position.y = Math.sin(pt * 1.4) * 0.08; wakeU.time.value = pt; wakeU.speed.value = 0.35; },
      update(dt, inp) {
        if (ended) return; pt += dt;
        R.bumpT = 0; R.speed = (easy ? 7.5 : 8.5) * (0.45 + 0.55 * wind);
        R.update(dt, inp); sea.tick(R.dist);
        wind = Math.max(0, wind - DECAY * dt);
        windShown = damp(windShown, wind, WIND_LAMBDA, dt);
        // JOH-66: frame-rate-independent exponential rudder damping 1 - exp(-λ·dt)
        rudder = damp(rudder, clamp(-inp.x, -1, 1), RUDDER_LAMBDA, dt);
        const targetYaw = clamp(-R.vx * 0.048, -0.22, 0.22) + rudder * 0.055;
        const targetRoll = clamp(R.vx * 0.045, -0.2, 0.2) + swellRoll(pt, 0.025, 0.55);
        shipYaw = damp(shipYaw, targetYaw, RUDDER_LAMBDA, dt);
        shipRoll = damp(shipRoll, targetRoll, ROLL_LAMBDA, dt);
        const top = (easy ? 7.5 : 8.5);
        wakeU.shipX.value = R.px; wakeU.speed.value = clamp(R.speed / top, 0, 1); wakeU.time.value = pt; wakeU.yaw.value = shipYaw;
        st();
        const bob = ctx.wave(R.px, 0, 'salt');
        ship.rotation.x = Math.sin(pt * 1.3) * 0.02; ship.rotation.y = shipYaw; ship.rotation.z = shipRoll; ship.position.y = bob;
        // v4.1 (kit v1.1/1.2): lean into the steer plus a slow Atlantic swell roll; the camera never drops below 2.5 m over the sea
        chaseCam(ctx, { x: R.px, y: bob, speed: R.speed, top, behind: 12, height: 6.3, look: 14, lookY: 2.4, fov0: 60, fovKick: 8, minY: 2.5, roll: turnRoll(clamp(-R.vx / 4.3, -1, 1), R.speed / top, 0.05) + swellRoll(pt, 0.02, 0.6) });
        for (const [s, want] of [[pinta, 12], [nina, 8]]) {
          const nudge = rubber(want - s.position.z, R.t, R.speed, { dead: 2.5, maxGap: 8, cap: 0.22, start: 2.5 });
          s.position.z += nudge * R.speed * dt;
          s.position.y = ctx.wave(s.position.x, s.position.z, 'salt');
        }
        for (const s of sails) { const a = s.geometry.attributes.position, b = s.userData.base, puff = 0.25 + 0.55 * windShown; for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], w = s.geometry.parameters.width / 2, h = s.geometry.parameters.height / 2; a.setZ(i, puff * (1 - (x / w) ** 2) * (1 - 0.6 * (y / h) ** 2) + Math.sin(pt * 3 + y) * 0.03 * (1 - windShown)); } a.needsUpdate = true; }
        ctx.placeHero(R.px, 1.3 + ship.position.y, -1.2, 0);
        if (wind < 0.2 && !grumbled) { grumbled = true; ctx.msg('😟 The crew grumbles... catch some wind!', 'bad', 1.8); } if (wind > 0.35) grumbled = false;
        if (wind <= 0) { ended = true; ctx.sfx('miss'); return ctx.lose('The wind died, and the tired crew wanted to turn back. On the real voyage, Columbus kept sailing west.'); }
        if (R.t >= LEN) { ended = true; ctx.msg('🏝️ ¡Tierra! Land!', 'good', 2); ctx.flash('good'); return ctx.win('Oct 12, 1492, about 2 a.m.: Rodrigo de Triana on the Pinta sighted land — Guanahani, which Columbus named San Salvador.'); }
      },
    };
  }
};
