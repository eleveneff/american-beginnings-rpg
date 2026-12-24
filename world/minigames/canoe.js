// Mini-game s4 · Run the Rapids (birchbark canoe). v3.15.0 rebuild, modelled on Princess Prep's Missouri canoe (Captain
// Adventure arch-interior.js: vertex-coloured birch hull with gum seams, a marked rapids stretch with foam and a speed boost,
// knock-aside rock hits, a stroke tied to distance) and made an action run: a Wendat and Algonquin fur convoy carries beaver
// packs DOWN the Ottawa River toward the French trading place below the Lachine Rapids (Champlain, 1611).
// Run two smaller rapids through the dark downstream V, catch eddies to gum the seams, portage around the Lachine Rapids (E),
// and survive telegraphed arrow volleys from a rival war party (❗ + bow draw → red ring locks → arrows fly): steer out of the
// ring or press E to duck behind the packs. Hits only cost fur packs, bark or time. No one is hurt; no gore.
// History: birchbark canoes (Wendat, Algonquin, Innu); the Ottawa River fur route; portages; the Beaver Wars, when
// Haudenosaunee war parties ambushed fur convoys (worst in the 1640s). The game squeezes the raids into one trip (fact text says so).
import { THREE, P, BOX, CYL, SPH, CONE, clamp, lerp, person } from './lib.js';
import { makeRunner, scrollStrip } from './runner.js';
import { chaseCam, turnRoll } from './feel.js';
import { makeSpring, makeSpray, makeSpeedLines, makeRipples, swellRoll } from './ride.js';

export default {
  title: 'Run the Rapids', icon: '🛶', era: 'New France · 1610s–1640s', act: 'Duck / Portage',
  intro: 'Every summer <b>Wendat</b> and <b>Algonquin</b> paddlers carried packs of <b>beaver pelts</b> in light <b>birchbark canoes</b> down the <b>Ottawa River</b> to trade with the French on the St. Lawrence. Rapids and rival war parties made it dangerous.',
  how: 'Steer with <kbd>A</kbd> / <kbd>S</kbd> (or ◀ ▶). In rapids, aim for the <b>dark V</b>. Catch an <b>eddy</b> to patch the bark. When an archer shows <b>❗</b> and a <b>red ring</b> locks on you, steer out or press <kbd>E</kbd> to <b>duck</b>. At the yellow <b>Lachine</b> sign, press <kbd>E</kbd> to <b>portage</b>.',
  tryit: 'Steer with <kbd>A</kbd> / <kbd>S</kbd>. See ❗ and a red ring? Steer out or press <kbd>E</kbd> to duck. At the yellow sign press <kbd>E</kbd> to portage.',
  hint: 'Watch the bank for ❗. When the red ring locks on the water, slide out of it, or press E to duck if rocks are in the way. In white water, aim for the smooth dark V. Press E at the Lachine sign.',
  master: true,   // v3.15
  masterNote: 'two archers per volley, a shorter draw, arrows in the rapids too, and a faster river',
  recap: { arrow: 'Arrows hit a fur pack. When the red ring locks on, steer out of it or press E to duck.', rock: 'Scraped a rock. In white water, aim for the smooth dark V between the rocks.', falls: 'Tried to paddle the Lachine Rapids. Press E at the yellow sign to portage around them.' },
  fact: 'French ships could not get past the <b>Lachine Rapids</b> near today\'s Montreal, so paddlers <b>portaged</b>: they unloaded and carried canoes and packs along a trail around the white water. Native traders brought <b>beaver pelts</b> and traded them for French <b>iron axes, kettles, knives, cloth and glass beads</b>. As the fur trade grew, the nations fought over it (the <b>Beaver Wars</b>), and <b>Haudenosaunee</b> war parties ambushed Wendat, Algonquin and French fur convoys on the Ottawa River, while their rivals raided back. Each side was defending its people and its trade. (This game squeezes the danger into one trip; the worst raids came in the 1640s.)',
  build(ctx) {
    const { kit, root, easy, master } = ctx;
    const SPEED = easy ? 7.5 : master ? 9.4 : 8.5, DIST = easy ? 470 : master ? 560 : 520, PACKS = easy ? 6 : 4, HULL = easy ? 5 : 3;
    const DRAW = easy ? 1.2 : master ? 0.7 : 0.9, FLY = 0.7, RR = 1.15, GAP = easy ? [6.5, 8.5] : master ? [3.4, 4.6] : [4.2, 5.8];
    const RAPS = [[0.24, 0.36], [0.52, 0.64]], LAC = 0.82, W = 3.2;
    ctx.heroVisible(true); ctx.isolate();
    const banks = [];
    const basin = new THREE.Mesh(new THREE.CircleGeometry(80, 24), kit.mat({ color: '#3d5a2c' })); basin.rotation.x = -Math.PI / 2; basin.position.y = -0.06; root.add(basin);
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 160), kit.mat({ color: '#2f5f7c' })); bed.rotation.x = -Math.PI / 2; bed.position.set(0, 0.0, 60); root.add(bed);   // the river channel cuts through the forest floor
    for (const sd of [-1, 1]) { const b = scrollStrip(ctx, { w: 4, z0: -12, z1: 60, rep: 9, y: 0.24, draw: (x, w, h) => { x.fillStyle = '#4a6a34'; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.fillStyle = ['#3a5a2a', '#5a7a3e', '#6a6a4a', '#2e4a24'][i % 4]; x.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 4 + Math.random() * 10); } } }); b.mesh.position.x = sd * 7.6; banks.push(b); }
    // water: painted ripples + streaks (after the Missouri canoe's paintCurrent), and a white-water strip that fades in at rapids
    const river = scrollStrip(ctx, { w: 10, z0: -12, z1: 36, rep: 5, y: 0.06, opacity: 0.75, draw: (x, w, h) => {
      x.clearRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const a = (i * 73) % w, b = (i * 41) % h; x.fillStyle = 'rgba(220,245,240,.22)'; x.beginPath(); x.ellipse(a, b, 4, 16, 0, 0, Math.PI * 2); x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 3; for (let i = 0; i < 22; i++) { const a = Math.random() * w, b = Math.random() * h; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 8, b + 10, a, b + 22 + Math.random() * 20); x.stroke(); } } });
    const foam = scrollStrip(ctx, { w: 9.4, z0: -12, z1: 36, rep: 4, y: 0.1, opacity: 0.99, draw: (x, w, h) => {
      x.clearRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const a = Math.random() * w, b = Math.random() * h, r = 6 + Math.random() * 16; x.fillStyle = 'rgba(255,255,255,' + (0.35 + Math.random() * 0.4) + ')'; x.beginPath(); x.ellipse(a, b, r, r * 0.45, Math.random(), 0, Math.PI * 2); x.fill(); } } });
    foam.mesh.material.transparent = true; foam.mesh.material.depthWrite = false; foam.mesh.material.opacity = 0;
    const uRiverTime = { value: 0 }, uRiverRapids = { value: 0 };
    if (river.mesh.material && typeof river.mesh.material.onBeforeCompile === 'function') {
      river.mesh.material.customProgramCacheKey = () => 'ab-canoe-water-v3';
      river.mesh.material.onBeforeCompile = (shader) => {
        shader.uniforms.uRiverTime = uRiverTime;
        shader.uniforms.uRiverRapids = uRiverRapids;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vAbRiverUv;')
          .replace('#include <uv_vertex>', '#include <uv_vertex>\nvAbRiverUv = uv;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uRiverTime;\nuniform float uRiverRapids;\nvarying vec2 vAbRiverUv;')
          .replace('#include <map_fragment>', '#include <map_fragment>\nfloat shore = smoothstep(0.22, 0.0, vAbRiverUv.x) + smoothstep(0.78, 1.0, vAbRiverUv.x);\nfloat spd = 2.4 + uRiverRapids * 2.2;\nfloat ripA = 0.5 + 0.5 * sin(vAbRiverUv.y * 14.0 - uRiverTime * spd + sin(vAbRiverUv.x * 9.0) * 1.2);\nfloat ripB = 0.5 + 0.5 * sin(vAbRiverUv.x * 11.0 + vAbRiverUv.y * 10.0 - uRiverTime * (spd * 0.7));\nfloat rip = mix(ripA, ripB, 0.45);\nfloat crest = uRiverRapids * smoothstep(0.62, 0.95, 0.5 + 0.5 * sin(vAbRiverUv.y * 12.0 - uRiverTime * 4.2 + sin(vAbRiverUv.x * 7.5 + vAbRiverUv.y * 4.8) * 1.4)) * 0.32;\nfloat glint = max(0.0, 1.0 - abs(vAbRiverUv.x - 0.5) * 1.8) * smoothstep(0.72, 0.98, 0.5 + 0.5 * sin(vAbRiverUv.y * 15.0 - uRiverTime * 3.0 + vAbRiverUv.x * 6.0)) * 0.15;\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.98, 1.0), clamp(shore * rip * 0.24 + smoothstep(0.60, 0.92, rip) * (0.06 + 0.14 * uRiverRapids) + crest + glint, 0.0, 0.58));');
      };
    }
    const ownedTex = [];
    for (const s of [river, foam, ...banks]) if (s && s.mesh && s.mesh.material && s.mesh.material.map) ownedTex.push(s.mesh.material.map);
    // the canoe: one vertex-coloured birch hull (bark tones, dark gum seams every third rib, dark gunwales)
    const birch = () => { const pos = [], col = [], idx = [], N = 16; for (let i = 0; i <= N; i++) { const t = i / N, z = (t - 0.5) * 4.6, end = Math.sin(Math.PI * t), beam = end * 0.56, keel = 0.06 + (1 - end) * 0.28, gun = 0.42 + (1 - end) * 0.34, seam = i % 3 === 0 ? 0.72 : 1;
        pos.push(0, keel, z, -beam * 0.75, gun * 0.45, z, beam * 0.75, gun * 0.45, z, -beam, gun, z, beam, gun, z);
        col.push(0.55 * seam, 0.44 * seam, 0.28 * seam, 0.86 * seam, 0.78 * seam, 0.6 * seam, 0.9 * seam, 0.82 * seam, 0.64 * seam, 0.26, 0.16, 0.08, 0.24, 0.14, 0.07); }
      for (let i = 0; i < N; i++) { const a = i * 5; idx.push(a, a + 5, a + 1, a + 1, a + 5, a + 6, a, a + 2, a + 5, a + 2, a + 7, a + 5, a + 1, a + 6, a + 3, a + 3, a + 6, a + 8, a + 2, a + 4, a + 7, a + 4, a + 9, a + 7); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    const canoe = new THREE.Group(); const hull = new THREE.Group(); canoe.add(hull);
    const bark = new THREE.Mesh(birch(), kit.mat({ vertexColors: true, side: THREE.DoubleSide })); bark.castShadow = true; hull.add(bark);
    hull.add(kit.mesh([P(BOX(0.1, 0.36, 0.26), '#e2d2ae', 0, 0.72, 2.3, 0.35), P(BOX(0.1, 0.36, 0.26), '#e2d2ae', 0, 0.72, -2.3, -0.35), P(BOX(0.96, 0.03, 0.06), '#8a6238', 0, 0.42, 1.0), P(BOX(0.96, 0.03, 0.06), '#8a6238', 0, 0.42, -1.0)]));
    // fur packs (bundles of beaver pelts tied with cord), one per pack left
    const packs = []; for (let i = 0; i < PACKS; i++) { const z = 0.75 - (i >> 1) * 0.42, x = (i & 1) ? 0.17 : -0.17, m = kit.mesh([P(BOX(0.3, 0.26, 0.36), i % 3 ? '#5a3a22' : '#6a4428', 0, 0, 0), P(BOX(0.32, 0.03, 0.05), '#c8b088', 0, 0.02, 0.06), P(BOX(0.04, 0.27, 0.38), '#c8b088', 0, 0, 0)]); m.position.set(x, 0.42 + (i >= 4 ? 0.24 : 0), z - (i >= 4 ? 0.4 : 0)); hull.add(m); packs.push(m); }
    const pads = []; for (const [z, c] of [[1.75, '#7a4a2a'], [-1.75, '#4a5a3a']]) { const p = person(kit, { coat: c, skin: '#a8724a', hair: '#1a120a', pants: '#5a3a24' }); p.position.set(0, -0.08, z); p.scale.setScalar(0.92); const pd = kit.mesh([P(CYL(0.025, 0.025, 1.4, 5), '#8a6238', 0, 0, 0), P(BOX(0.16, 0.42, 0.03), '#8a6238', 0, -0.8, 0)]); pd.position.set(0, 0.95, 0.25); p.add(pd); p.userData.pd = pd; hull.add(p); pads.push(p); }
    root.add(canoe); kit.ink(canoe);
    const wake = []; for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 3), kit.basic({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(i ? 0.5 : -0.5, 0.1, -3.8); m.rotation.z = i ? -0.2 : 0.2; canoe.add(m); wake.push(m); }
    // v4.1 ride feel (three-vehicle-ride-feel + three-water-and-sky skills): stroke ripples (one pooled InstancedMesh), bow spray in white
    // water, speed streaks only in the rapids, and a damped wobble on the hull after a rock or log (k 40, c 8).
    const ripples = makeRipples(kit, root, { n: 12, life: 1.2, opacity: 0.5 }), spray = makeSpray(kit, { color: '#f4fbff', gap: 0.06, n: 2 }), streaks = makeSpeedLines(kit, root, { n: 28, spread: 4.5, reach: 12 }), wob = makeSpring(40, 8);
    const stuck = new THREE.Group(); hull.add(stuck);   // arrows that thudded into packs or bark stay there (max 8)
    const arrowGeo = () => kit.mesh([P(CYL(0.018, 0.018, 0.95, 4), '#8a6a3a', 0, 0, 0, Math.PI / 2), P(CONE(0.04, 0.12, 4), '#5a5a5a', 0, 0, 0.52, Math.PI / 2), P(BOX(0.01, 0.08, 0.16), '#e8e0d0', 0, 0.03, -0.42), P(BOX(0.08, 0.01, 0.16), '#c84a2a', 0, 0.03, -0.42)]);
    // props
    const geoRock = (s = 1) => { const g = new THREE.Group(); g.add(kit.mesh([P(new THREE.DodecahedronGeometry(0.75 * s, 0), '#7d7a74', 0, 0.15, 0, 0.3, 0.5, 0, 1, 0.7, 1), P(new THREE.DodecahedronGeometry(0.4 * s, 0), '#8e8b84', 0.5 * s, 0.05, 0.3, 0.1, 1, 0)])); const f = new THREE.Mesh(new THREE.RingGeometry(0.8 * s, 1.15 * s, 16), kit.basic({ color: '#fff', transparent: true, opacity: 0.6, depthWrite: false })); f.rotation.x = -Math.PI / 2; f.position.y = 0.11; g.add(f); return g; };
    const geoLog = () => kit.mesh([P(CYL(0.22, 0.22, 2.4, 8), '#5a3e24', 0, 0.06, 0, 0, 0, Math.PI / 2), P(CYL(0.2, 0.2, 0.02, 8), '#b08a5a', 1.21, 0.06, 0, 0, 0, Math.PI / 2), P(BOX(0.08, 0.08, 0.6), '#4a3220', 0.4, 0.2, 0.2, 0, 0.8)]);
    const geoSpruce = s => kit.mesh([P(CYL(0.12, 0.16, 1.2, 5), '#4a3220', 0, 0.6, 0), P(CONE(1.0 * s, 2.4 * s, 7), '#1f4a2e', 0, 1.9 * s, 0), P(CONE(0.75 * s, 1.8 * s, 7), '#2a5a36', 0, 2.8 * s, 0), P(CONE(0.45 * s, 1.2 * s, 7), '#2f6a3a', 0, 3.5 * s, 0)]);
    const geoBank = () => kit.mesh([P(new THREE.DodecahedronGeometry(1.6, 1), '#55663a', 0, -0.55, 0, 0, 0.4, 0, 1.3, 0.45, 1.1), P(new THREE.DodecahedronGeometry(0.5, 0), '#7a776f', (Math.random() - 0.5) * 2, 0.05, 0.6, 0.3, 1, 0, 1, 0.7, 1)], { cast: false });
    const geoSign = () => { const g = kit.mesh([P(BOX(0.12, 2.4, 0.12), '#5a3a1e', 0, 1.2, 0), P(BOX(1.3, 1.3, 0.08), '#e8c040', 0, 2.2, 0, 0, 0, Math.PI / 4), P(BOX(0.16, 0.6, 0.1), '#2a1a0a', 0, 2.3, -0.02), P(BOX(0.16, 0.16, 0.1), '#2a1a0a', 0, 1.82, -0.02)]); const l = kit.label('Lachine Rapids · portage', { size: 1.5, bg: 'rgba(60,40,10,.85)', color: '#ffe9a8' }); l.position.set(0, 3.3, 0); g.add(l); return g; };
    const wave = kit.basic({ color: '#ffffff', transparent: true, opacity: 0.85 }), vMat = kit.basic({ color: '#0b2536', transparent: true, opacity: 0.82, depthWrite: false });
    const geoWaves = n => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.3 + Math.random() * 0.3, 0.45, 5), wave); m.position.set((Math.random() - 0.5) * 1.6, 0.14, (Math.random() - 0.5) * 1.2); g.add(m); } return g; };
    const geoV = () => { const s = new THREE.Shape(); s.moveTo(-0.9, 1.6); s.lineTo(0, -1.2); s.lineTo(0.9, 1.6); s.lineTo(0.45, 1.6); s.lineTo(0, 0.2); s.lineTo(-0.45, 1.6); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), vMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.14; m.scale.setScalar(1.3); m.renderOrder = 3; return m; };
    const geoFalls = () => { const g = new THREE.Group(); for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.35 + Math.random() * 0.35, 0.6 + Math.random() * 0.5, 5), wave); m.position.set((i % 11 - 5) * 0.85 + Math.random() * 0.3, 0.2, (i / 11 | 0) * 1.4); g.add(m); } for (const x of [-3.2, -1.1, 1.3, 3.4]) { const r = geoRock(1.2); r.position.set(x, 0, 1.2 + Math.random()); g.add(r); } return g; };
    const geoEddy = () => { const g = new THREE.Group(); const t = kit.canvasTex(128, 128, (x, w) => { x.clearRect(0, 0, w, w); x.strokeStyle = 'rgba(230,250,255,.75)'; x.lineWidth = 5; for (let r = 14; r < 60; r += 13) { x.beginPath(); x.arc(64, 64, r, 0.3 * r, 0.3 * r + 4.2); x.stroke(); } }); ownedTex.push(t);
      const d = new THREE.Mesh(new THREE.CircleGeometry(1.0, 20), kit.basic({ map: t, transparent: true, depthWrite: false, color: '#bff4ff' })); d.rotation.x = -Math.PI / 2; d.position.y = 0.12; g.add(d); g.userData.swirl = d; return g; };
    const geoPost = () => { const g = kit.mesh([P(BOX(3.2, 0.12, 1.4), '#8a6a44', 0, 0.3, 0), P(CYL(0.08, 0.08, 1.2, 5), '#5a3a1e', -1.4, 0, 0.5), P(CYL(0.08, 0.08, 1.2, 5), '#5a3a1e', 1.4, 0, 0.5), P(CONE(1.3, 1.8, 4), '#e8e0c8', 2.6, 1.2, 2.6, 0, Math.PI / 4), P(CONE(1.1, 1.6, 4), '#ded4b8', 0.6, 1.1, 3.8, 0, Math.PI / 4), P(CYL(0.05, 0.05, 4.2, 5), '#5a3a1e', -1.2, 2.1, 1.6), P(BOX(1.3, 0.85, 0.03), '#f4f2ea', -0.55, 3.75, 1.6)]); const l = kit.label('French trading place · 1611', { size: 2.6, bg: 'rgba(20,40,70,.85)', color: '#fff' }); l.position.set(0, 4.8, 1.6); g.add(l); return g; };
    // archers of a rival war party: two pooled figures on sculpted bluff mounds with quiver, bow, and ❗ telegraph
    const geoMound = () => kit.mesh([P(new THREE.DodecahedronGeometry(1.15, 0), '#5f6f3e', 0, -0.1, 0, 0, 0.3, 0, 1.35, 0.58, 1.1), P(new THREE.DodecahedronGeometry(0.65, 0), '#827c72', 0.55, -0.12, 0.35, 0.2, 0.8, 0, 1.1, 0.55, 0.9)], { cast: false });
    const mounds = [0, 1].map(() => { const m = geoMound(); m.visible = false; root.add(m); return m; });
    const archers = [0, 1].map(() => { const a = person(kit, { coat: '#9c6e44', skin: '#9a6a44', hair: '#1a120a', pants: '#5a3a24' }); a.scale.setScalar(1.38);
      const bow = kit.mesh([P(new THREE.TorusGeometry(0.44, 0.028, 5, 12, Math.PI * 0.92), '#6a3e1e', 0, 0, 0, 0, Math.PI / 2, Math.PI / 2 + 0.15), P(CYL(0.008, 0.008, 0.84, 3), '#f0e8d6', 0, 0, -0.05)]); bow.position.set(0, -0.42, 0.06); a.userData.armL.add(bow);
      const quiver = kit.mesh([P(CYL(0.08, 0.065, 0.48, 6), '#6b4222', 0.12, 0.98, -0.22, 0.22, 0, -0.28), P(BOX(0.03, 0.12, 0.08), '#d4502e', 0.18, 1.24, -0.26)]); a.add(quiver);
      const fx = kit.label('❗', { size: 1.85, bg: 'rgba(205,36,20,.92)', color: '#fff' }); fx.position.set(0, 2.25, 0); a.add(fx); a.userData.fx = fx; a.visible = false; root.add(a); kit.ink(a); return a; });
    const ringMat = () => kit.basic({ color: '#ff3a2a', transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
    const rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(RR - 0.18, RR, 28), ringMat()); m.rotation.x = -Math.PI / 2; m.position.y = 0.16; m.visible = false; root.add(m); return m; });
    const missRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.78, 22), kit.basic({ color: '#eafaff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    missRing.rotation.x = -Math.PI / 2; missRing.position.y = 0.14; missRing.visible = false; root.add(missRing); let missRingT = 0;
    const dotMat = kit.basic({ color: '#ff7a3a', transparent: true, opacity: 0.9 }), dots = []; for (let i = 0; i < 20; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), dotMat); d.visible = false; root.add(d); dots.push(d); }
    const flyers = []; for (let i = 0; i < 6; i++) { const m = arrowGeo(); m.visible = false; root.add(m); flyers.push(m); }
    let packsLeft = PACKS, hull0 = HULL, hullN = HULL, ended = false, sT = 1.2, dT = 0, eT = 4, rowT = 0, pt = 0, paddled = false;
    let lacPhase = 0, signIt = null, fallsIt = null, portW = false, portT = 0, PORT = 3.4, carryX = 0, postIt = null, gateCost = 0;
    let gx0 = 0, duckT = 0, duckCD = 0, vT = 0, vol = null, nVol = 0, rapK = 0, lastRap = -1, dodges = 0, hits = 0, boostT = 0, eddyCombo = 0, lastEddyDist = -999, vBoostT = 0;
    const R = makeRunner(ctx, { W, speed: SPEED, lat: 5.5, player: canoe, py: () => 0, pr: 0.5, lean: 0.6,
      spawn(dt, sp, R) {
        sT -= dt; dT -= dt; eT -= dt; rowT -= dt; const ahead = R.dist + 30, inRapAhead = RAPS.findIndex(([a, b]) => ahead > a * DIST && ahead < b * DIST);
        if (lacPhase === 0 && R.dist >= LAC * DIST - 30) { lacPhase = 1; signIt = R.add(geoSign(), { x: 5.9, z: 30, y: 0.24, kind: 'deco' }); fallsIt = R.add(geoFalls(), { x: 0, z: 46, kind: 'deco' }); portW = true;
          if (!ctx.gate({ q: 'The <b>Lachine Rapids</b> are just ahead. Why did canoe convoys <b>portage</b> (carry their canoes and packs) around them?', a: ['The rapids were too wild and rocky to paddle through safely', 'The French charged a toll to paddle through them', 'The river froze solid there every summer'], why: 'The St. Lawrence drops steeply over rocks at Lachine, near today\'s Montreal. Even French ships had to stop below them. Paddlers unloaded and carried their light birchbark canoes and packs along a trail around the white water.', cost: 'The current pushed you toward the bank while you thought it over (−3 s).', done: ok => { if (!ok) gateCost += 3; cue(); } })) cue(); }
        if (lacPhase >= 1 && !postIt && R.dist >= DIST - 34) postIt = R.add(geoPost(), { x: 6.6, z: 34, y: 0.1, kind: 'deco' });
        const quiet = portW || portT > 0 || R.dist > DIST - 30;
        if (inRapAhead >= 0 && !quiet) {   // white water: rock rows with one safe gap marked by a dark downstream V
          if (inRapAhead !== lastRap) { lastRap = inRapAhead; ctx.msg('🌊 Rapids! Aim for the dark V.', 'info', 2.0); ctx.sfx('water'); }
          if (rowT <= 0) { rowT = easy ? 1.05 : master ? 0.78 : 0.88; const gx = gx0 = clamp(gx0 + (ctx.rnd() - 0.5) * 2.6, -1.8, 1.8), off = master ? 1.95 : 2.1;
            for (const x of [gx - off, gx + off, gx - off - 1.9, gx + off + 1.9]) if (Math.abs(x) <= W + 0.3) R.add(geoRock(0.95), { x, z: 33, r: 0.66, kind: 'bad', what: 'rock' });
            R.add(geoV(), { x: gx, z: 32.2, kind: 'deco', vee: true }); R.add(geoWaves(4), { x: gx, z: 35, kind: 'deco' }); }
        } else if (sT <= 0 && !quiet) { sT = (easy ? 1.6 : master ? 1.1 : 1.3) + ctx.rnd() * 0.6; const x = (ctx.rnd() - 0.5) * 6; const log = ctx.rnd() < 0.3;
          R.add(log ? geoLog() : geoRock(), { x, z: 33, r: log ? 1.1 : 0.7, kind: 'bad', what: log ? 'log' : 'rock', bob: log ? 0.04 : 0 }); }
        if (eT <= 0 && inRapAhead < 0 && !quiet) { eT = 6 + ctx.rnd() * 3; const sd = ctx.rnd() < 0.5 ? 1 : -1; R.add(geoEddy(), { x: sd * (W - 0.4), z: 33, r: 0.75, kind: 'good', what: 'eddy' }); R.add(geoRock(0.8), { x: sd * (W + 1.4), z: 34.4, kind: 'deco' }); }
        if (dT <= 0) { dT = 0.55 + ctx.rnd() * 0.5; const side = ctx.rnd() < 0.5 ? 1 : -1; R.add(geoBank(), { x: side * 6.8, z: 35, y: 0.2, kind: 'deco' }); R.add(geoSpruce(0.8 + ctx.rnd() * 0.6), { x: side * (7.0 + ctx.rnd() * 1.5), z: 35, y: 0.3, kind: 'deco' }); }
      },
      onBad(it) { kit.puff(new THREE.Vector3(it.x, 0.3, 0.6), '#ffffff', 12, { spread: 0.9, up: 1.6 }); R.vx += (R.px >= it.x ? -1 : 1) * 3.4; wob.v += (R.px >= it.x ? 1 : -1) * 2.8; if (ctx.feel) { ctx.feel.startHitStop(0.05); ctx.feel.startShake(0.14, 0.09); } ctx.sfx('splash');
        if (ctx.grace((it.what === 'log' ? 'Thunk! A log.' : 'Scrape! A rock.') + ' Steer for open water. This first one does not count.')) { st(); return; }
        hullN--; ctx.miss('rock'); ctx.msg(it.what === 'log' ? 'Thunk! A log dents the bark.' : 'Scrape! The rock tears the bark.', 'bad', 1.1); ctx.flash('bad'); },
      onGood(it) { if (it.what === 'eddy') { const was = hullN; hullN = Math.min(hull0, hullN + 1); boostT = 1.5; eddyCombo = (R.dist - lastEddyDist < 95) ? eddyCombo + 1 : 1; lastEddyDist = R.dist; ctx.msg(was < hullN ? ('🌀 Eddy x' + eddyCombo + '! Patched bark (+1 🛶) & boost!') : ('🌀 Eddy x' + eddyCombo + '! Speed boost!'), 'good', 1.6); ctx.sfx('ok'); kit.puff(new THREE.Vector3(R.px, 0.3, 0.4), '#bff4ff', 12, { spread: 0.9, up: 1.2 }); if (ctx.feel) ctx.feel.markOk(0.25); } },
    });
    const st = () => ctx.status('🎒 ' + Math.max(0, packsLeft) + ' · 🛶 ' + '❤️'.repeat(Math.max(0, hullN)) + ' · ' + Math.min(100, Math.round(R.dist / (DIST + gateCost * SPEED) * 100)) + '%' + (eddyCombo > 1 ? ' · 🌀x' + eddyCombo : '') + (boostT > 0 || vBoostT > 0 ? ' · ⚡' : '') + (portW ? ' · ⚠️ Lachine!' : rapK > 0.5 ? ' · 🌊' : ''));
    const cue = () => { ctx.actLabel('Portage the canoe'); ctx.prompt('Press E to portage: carry the canoe around the Lachine Rapids.', 3.2); ctx.msg('⚠️ The Lachine Rapids! Press E to portage.', 'info', 2.4); };
    for (let z = -8; z < 34; z += 1.4) { const side = (Math.round(z / 1.4) % 2) ? 1 : -1; R.add(geoBank(), { x: side * 6.8, z, y: 0.2, kind: 'deco' }); R.add(geoSpruce(1), { x: side * 7.4, z: z + 0.5, y: 0.3, kind: 'deco' }); }
    ctx.cam(0, 3.8, -7.2, 0, 0.8, 9, true);
    // a volley: draw (archer ❗, ring tracks the canoe) → lock + fly (ring red, dotted arc, arrows) → land
    const bez = (a, b, h, k, o) => o.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + Math.sin(Math.PI * k) * h, lerp(a.z, b.z, k));
    const startVolley = () => { nVol++; const two = master && nVol > 1, sd = ctx.rnd() < 0.5 ? 1 : -1; vol = { ph: 'draw', t: 0, n: two ? 2 : 1, ring: [], a: [] };
      for (let i = 0; i < vol.n; i++) { const a = archers[i], elev = 0.45 + (i % 2) * 0.45; a.visible = true; a.position.set((i ? -sd : sd) * 5.8, elev, 18 + i * 3); mounds[i].visible = true; mounds[i].position.set((i ? -sd : sd) * 5.8, elev - 0.15, 18 + i * 3); a.userData.fx.visible = true; rings[i].visible = true; rings[i].material.opacity = 0.3; vol.a.push(a); vol.ring.push(R.px); }
      ctx.msg('❗ War party on the bank! Watch the red ring.', 'bad', 1.6); ctx.sfx('warn'); };
    const ringTarget = i => { if (i === 0) return R.px; const lead = R.px + clamp(R.vx * 0.8, -2.4, 2.4); const o = Math.abs(lead - R.px) < 1.8 ? R.px + (R.px > 0 ? -2.3 : 2.3) : lead; return clamp(o, -W, W); };
    const endVolley = () => { if (!vol) return; for (const a of vol.a) a.visible = false; mounds.forEach(m => m.visible = false); rings.forEach(r => r.visible = false); dots.forEach(d => d.visible = false); flyers.forEach(f => f.visible = false); vol = null; vT = GAP[0] + ctx.rnd() * (GAP[1] - GAP[0]); };
    const pin = (onPack) => { if (stuck.children.length >= 8) return; const m = arrowGeo(); const s = stuck.children.length; m.position.set(onPack ? ((s & 1) ? 0.12 : -0.12) : ((s & 1) ? 0.5 : -0.5), onPack ? 0.75 : 0.5, (onPack ? 0.6 : -0.4) - s * 0.18); m.rotation.set(onPack ? -0.9 : -0.6, (s & 1) ? -0.5 : 0.5, 0); stuck.add(m); };
    const land = i => { const x = vol.ring[i], inRing = Math.abs(R.px - x) < RR + 0.3 && portT <= 0;
      if (!inRing) { kit.puff(new THREE.Vector3(x, 0.2, 0.4), '#ffffff', 10, { spread: 0.7, up: 1.3 }); missRing.position.set(x, 0.14, 0.4); missRingT = 0.55; ctx.sfx('splash'); if (i === vol.n - 1 && !vol.hit) { dodges++; ctx.msg(['Dodged!', 'Out of the ring!', 'Missed us!'][dodges % 3], 'good', 0.9); if (ctx.feel) ctx.feel.markOk(0.2); } return; }
      if (duckT > 0) { pin(false); ctx.sfx('thunk'); ctx.msg('Thunk! The arrows hit the bark. Everyone ducked in time.', 'good', 1.2); if (ctx.feel) ctx.feel.startShake(0.08, 0.04); return; }
      vol.hit = true; pin(true); ctx.sfx('thunk'); kit.puff(new THREE.Vector3(R.px, 0.9, 0.5), '#6a4428', 10, { spread: 0.5, up: 1 }); if (ctx.feel) { ctx.feel.startHitStop(0.06); ctx.feel.startShake(0.14, 0.09); }
      if (ctx.grace('Thunk! Arrows hit a pack. When the red ring locks, steer out or press E to duck. This one does not count.')) return;
      hits++; packsLeft--; ctx.miss('arrow'); const pk = packs[packsLeft]; if (pk) { pk.visible = false; kit.puff(pk.getWorldPosition(new THREE.Vector3()), '#5a3a22', 8, { spread: 0.4, up: 0.6 }); } ctx.msg('Thunk! A fur pack is pinned and lost overboard.', 'bad', 1.4); ctx.flash('bad'); };
    const stepVolley = (dt, sp) => {
      if (!vol) { if (!quietNow() && (rapK < 0.3 || master) && R.dist > 35) { vT -= dt; if (vT <= 0) startVolley(); } return; }
      vol.t += dt; vol.a.forEach((a, i) => { a.position.z -= sp * dt; mounds[i].position.z = a.position.z; a.rotation.y = Math.atan2(R.px - a.position.x, -a.position.z); });
      if (vol.ph === 'draw') { const k = clamp(vol.t / DRAW, 0, 1);
        vol.a.forEach((a, i) => { a.userData.armL.rotation.x = -1.5 * Math.min(1, k * 2); a.userData.armR.rotation.x = -1.5 * Math.min(1, k * 2) + k * 0.6; a.userData.fx.scale.setScalar(1 + 0.25 * Math.sin(vol.t * 18)); vol.ring[i] = ringTarget(i); rings[i].position.set(vol.ring[i], 0.16, 0.3); { const from = new THREE.Vector3(a.position.x, 1.9, a.position.z), to = new THREE.Vector3(vol.ring[i], 0.4, 0.3), show = clamp((k - 0.35) / 0.5, 0, 1); for (let d = 0; d < 10; d++) { const dd = dots[i * 10 + d]; bez(from, to, 2.2, (d + 1) / 11, dd.position); dd.visible = (d + 1) / 11 <= show; } } rings[i].material.opacity = 0.25 + 0.35 * k; rings[i].scale.setScalar(1.25 - 0.25 * k); });
        if (vol.t >= DRAW) { vol.ph = 'fly'; vol.t = 0; ctx.sfx('whoosh'); vol.a.forEach((a, i) => { a.userData.fx.visible = false; a.userData.armR.rotation.x = -0.6; rings[i].material.opacity = 0.85; rings[i].scale.setScalar(1); }); } }
      if (vol.ph === 'fly') { const k = clamp(vol.t / FLY, 0, 1), o = new THREE.Vector3(), nx = new THREE.Vector3();
        vol.a.forEach((a, i) => { const from = new THREE.Vector3(a.position.x, 1.9, a.position.z), to = new THREE.Vector3(vol.ring[i], 0.4, 0.3);
          for (let d = 0; d < 10; d++) { const dd = dots[i * 10 + d]; bez(from, to, 2.2, (d + 1) / 11, dd.position); dd.visible = (d + 1) / 11 > k; }
          for (let j = 0; j < 3; j++) { const f = flyers[i * 3 + j], kk = clamp(k - j * 0.06, 0, 1); f.visible = kk > 0 && kk < 1; bez(from, to, 2.2, kk, o); o.x += (j - 1) * 0.35; bez(from, to, 2.2, Math.min(1, kk + 0.03), nx); nx.x += (j - 1) * 0.35; f.position.copy(o); f.lookAt(nx); } });
        rings.forEach((r, i) => { if (i < vol.n) r.material.opacity = 0.6 + 0.35 * Math.sin(vol.t * 30); });
        if (vol.t >= FLY + 0.12) { for (let i = 0; i < vol.n; i++) land(i); endVolley(); } }
    };
    const quietNow = () => portW || portT > 0 || R.dist > DIST - 25 || ended;
    vT = 2.0;
    return {
      dispose() { for (const t of ownedTex) if (t && t.dispose) t.dispose(); ownedTex.length = 0; },
      peek() { return { vol: vol ? vol.ph : '', vt: vol ? vol.t : 0, rap: rapK, port: portT > 0, portW, dist: R.dist, eddyCombo, boostT }; },   // test hook for shots
      start() { st(); ctx.actLabel('Duck', 'E'); ctx.prompt('Steer with A/S. Watch the banks for ❗: steer out of the red ring, or press E to duck.', 3.4); ctx.msg('Down the Ottawa River!', 'info', 1.4); },
      bot(lose) {
        if (!lose && portW && fallsIt && !fallsIt.dead && fallsIt.z < 24) return { press: true };
        if (vol && portT <= 0) { const i = vol.ring.findIndex(x => Math.abs(x - R.px) < RR + 0.7);
          if (lose) { const x = vol.ring[0], dx = x - R.px; return { x: Math.abs(dx) < 0.25 ? 0 : (dx > 0 ? -1 : 1) }; }
          if (i >= 0 && vol.ph === 'fly' && vol.t > FLY - 0.5 && duckT <= 0 && duckCD <= 0) return { press: true };
          const clear = !R.objs.some(it => !it.dead && !it.hitDone && it.kind === 'bad' && it.z > -0.5 && it.z < 9);
          if (i >= 0 && rapK < 0.3 && duckT <= 0 && clear) { const x = vol.ring[i]; let tx = x + (R.px >= x ? 1 : -1) * (RR + 1.0); if (Math.abs(tx) > W) tx = x - Math.sign(tx) * (RR + 1.0); const dx = tx - R.px; return { x: dx > 0 ? -1 : 1 }; } }
        return R.bot(false);
      },
      action() { if (ended) return;
        if (portW && portT <= 0) { portW = false; portT = PORT; carryX = R.px >= 0 ? 1 : -1; ctx.msg('🎒 Portage! Carry the canoe and packs along the trail.', 'good', 2); ctx.sfx('wood'); ctx.actLabel('Duck', 'E'); st(); return; }
        if (portT > 0 || duckCD > 0) return; duckT = 0.9; duckCD = 1.15; ctx.sfx('click'); },
      update(dt, inp) {
        if (ended) return;
        pt += dt; if (duckT > 0) duckT -= dt; if (duckCD > 0) duckCD -= dt; if (boostT > 0) boostT = Math.max(0, boostT - dt); if (vBoostT > 0) vBoostT = Math.max(0, vBoostT - dt);
        const inRap = RAPS.some(([a, b]) => R.dist > a * DIST - 2 && R.dist < b * DIST + 4); rapK = lerp(rapK, inRap ? 1 : 0, Math.min(1, dt * 2.8));
        if (inRap && portT <= 0) { for (const it of R.objs) if (!it.dead && it.vee && !it.vScored && Math.abs(it.z) < 1.2 && Math.abs(it.x - R.px) < 1.1) { it.vScored = true; vBoostT = 0.65; kit.puff(new THREE.Vector3(R.px, 0.25, 1.4), '#dff8ff', 8, { spread: 0.7, up: 0.9 }); ctx.sfx('ok'); } }
        if (missRingT > 0) { missRingT = Math.max(0, missRingT - dt); const k = 1 - missRingT / 0.55; missRing.visible = true; missRing.scale.setScalar(0.6 + k * 2.0); missRing.material.opacity = Math.max(0, (1 - k) * 0.85); } else missRing.visible = false;
        R.speed = SPEED * (1 + 0.42 * rapK) * (boostT > 0 ? 1.35 : 1) * (vBoostT > 0 ? 1.22 : 1) * (duckT > 0 ? 0.7 : 1) * (portT > 0 ? 0.55 : 1) * (portT > 0 || duckT > 0 ? 1 : 1 + 0.05 * Math.sin(pt * (5 + 3 * rapK) - 0.6));   // v4.1 + unified boost surge
        const d0 = R.dist; R.update(dt, portT > 0 || duckT > 0 ? { x: 0, y: 0 } : inp); const sp = (R.dist - d0) / Math.max(dt, 1e-4);
        if (!window.__videoPause) { uRiverTime.value = pt; river.tick(R.dist); foam.tick(R.dist * 1.15); }
        uRiverRapids.value = rapK; banks.forEach(b => b.tick(R.dist)); foam.mesh.material.opacity = 0.72 * rapK; st();
        for (const it of R.objs) if (!it.dead && it.what === 'eddy') it.obj.userData.swirl.rotation.z += dt * 2.2;
        stepVolley(dt, sp);
        // portage: canoe flipped overhead, walked along the bank trail; then back in the water
        let k = 0; if (portT > 0) { portT -= dt; k = clamp(Math.min(portT, PORT - portT) * 2, 0, 1); }
        hull.position.x = k * (carryX * 6.4 - R.px);
        hull.rotation.z = k * Math.PI + (k > 0 ? 0 : wob.step(dt, 0)); pads.forEach((p, i) => { p.position.y = -0.08 + k * 1.23; p.rotation.z = -k * Math.PI; if (k > 0) { p.userData.armL.rotation.x = p.userData.armR.rotation.x = -k * 2.6; p.userData.pd.visible = k < 0.5; } else p.userData.pd.visible = true; });
        if (k <= 0) pads.forEach((p, i) => { const a = pt * (5 + 3 * rapK) + i * 1.3, sd = (Math.floor(pt * (5 + 3 * rapK) / Math.PI / 2) % 2) ? 1 : -1; const crouch = duckT > 0 ? 1 : 0;
          p.userData.pd.position.x = 0.35 * sd; p.userData.pd.rotation.x = crouch ? 1.2 : Math.sin(a) * 0.7; p.userData.armR.rotation.x = p.userData.armL.rotation.x = crouch ? -0.3 : -0.6 + Math.sin(a) * 0.5; p.position.y = -0.08 - crouch * 0.45; p.rotation.x = crouch * 0.5; });
        const bob = ctx.wave(R.px, 0, 'fresh') + rapK * 0.12 * Math.sin(pt * 9);
        hull.position.y = k > 0 ? k * 1.4 : bob; hull.rotation.x = k > 0 ? 0 : rapK * 0.07 * Math.sin(pt * 7);
        ctx.placeHero(R.px + hull.position.x, (k > 0 ? 0.24 * k + (bob - 0.2) * (1 - k) : bob - 0.2) - (duckT > 0 ? 0.55 : 0), k > 0 ? 0.2 : -0.55, 0, k > 0 ? 2.5 : 0);
        wake.forEach(w => w.material.opacity = k > 0 ? 0 : 0.22 + 0.2 * (R.speed / SPEED) + 0.25 * rapK + 0.08 * Math.sin(pt * 6));
        // v4.1: lean into the steer, a swell roll that grows in white water (+-1.3 deg calm, about +-2.5 in rapids), and a floor 1.6 m over the water
        { const port = ctx.portrait(); chaseCam(ctx, { x: (R.px + hull.position.x) * (port ? 0.45 : 0.8), y: bob, speed: R.speed, top: SPEED * 1.6, behind: port ? 10.5 : 7.4, height: port ? 5.4 : 3.8, look: 12, lookY: 0.9, fov0: port ? 66 : 58, fovKick: 14, minY: 1.6,
          roll: k > 0 ? 0 : turnRoll(clamp(-R.vx / 5.5, -1, 1), R.speed / SPEED, 0.06) + swellRoll(pt, 0.02 + 0.014 * rapK, 1.1) + rapK * 0.012 * Math.sin(pt * 6.5) }); }   // fixed frequencies: amplitude alone grows, so no phase jump
        { const hit = k <= 0 && duckT <= 0 && Math.sin(pt * (5 + 3 * rapK)) > 0.92; if (hit && !paddled) { ctx.sfx('paddle'); const sd = (Math.floor(pt * (5 + 3 * rapK) / Math.PI / 2) % 2) ? 1 : -1; for (const z of [1.75, -1.75]) ripples.spawn(R.px + sd * 0.75, 0.12, z + 0.2, 0.9 + 0.4 * rapK); } paddled = hit; }
        ripples.step(dt, -sp * dt);   // rings drift back with the river
        if (k <= 0 && rapK > 0.4) spray.step(dt, R.px, 0.35, 2.4, sp);
        streaks.update(R.px, 0.1, 0, rapK > 0.3 && k <= 0 ? 0.6 + 0.4 * rapK : 0, pt);
        if (fallsIt && !fallsIt.dead && !fallsIt.passed && fallsIt.z < 1.2) { fallsIt.passed = true;
          if (portW) { portW = false; ctx.actLabel('Duck', 'E'); kit.puff(new THREE.Vector3(R.px, 0.3, 0.6), '#fff', 16, { spread: 1.2, up: 2.2 }); ctx.sfx('splash'); if (ctx.feel) ctx.feel.startShake(0.2, 0.12);
            if (ctx.grace('Whoa! The Lachine Rapids nearly swamp the canoe. Next time press E at the yellow sign. This one does not count.')) st();
            else { hullN--; packsLeft--; const pk = packs[packsLeft]; if (pk) pk.visible = false; ctx.miss('falls'); ctx.msg('Swamped! A pack washed away and the bark tore. Portage next time!', 'bad', 2); ctx.flash('bad'); } } }
        if (packsLeft <= 0) { ended = true; endVolley(); return ctx.lose('Every fur pack was lost to the arrows. Watch the bank for ❗, then steer out of the red ring or press E to duck.'); }
        if (hullN <= 0) { ended = true; endVolley(); return ctx.lose('The rocks tore the birchbark. In white water, aim for the dark V between the rocks.'); }
        if (R.dist >= DIST + gateCost * SPEED) { ended = true; endVolley(); return ctx.win('You brought ' + packsLeft + ' pack' + (packsLeft === 1 ? '' : 's') + ' of beaver pelts to the French trading place below the Lachine Rapids! They will trade for iron kettles, axes and cloth.'); }
      },
    };
  }
};
