// Mini-game s4 · Run the Rapids (birchbark canoe). v3.15.0 rebuild, modelled on Princess Prep's Missouri canoe (Captain
// Adventure arch-interior.js: curved riverFrame(u) channel, vertex-coloured birch hull with inner ribs & gum seams, a marked
// rapids stretch with foam and a speed boost, knock-aside rock hits, a stroke tied to distance) and made an action run: a Wendat
// and Algonquin fur convoy carries beaver packs DOWN the Ottawa River toward the French trading place below the Lachine Rapids
// (Champlain, 1611). Run two smaller rapids through the dark downstream V, catch eddies to gum the seams, portage around the
// Lachine Rapids (E), and survive telegraphed arrow volleys from a rival war party (❗ + bow draw → red ring locks → arrows fly):
// steer out of the ring or press E to duck behind the packs. Hits only cost fur packs, bark or time. No one is hurt; no gore.
// History: birchbark canoes (Wendat, Algonquin, Innu); the Ottawa River fur route; portages; the Beaver Wars, when
// Haudenosaunee war parties ambushed fur convoys (worst in the 1640s). The game squeezes the raids into one trip (fact text says so).
import { THREE, P, BOX, CYL, SPH, CONE, clamp, lerp, person, isTouch, cueText, reducedMotion } from './lib.js';
import { makeRunner } from './runner.js';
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

    // Track owned GPU resources for clean, idempotent disposal on exit (never touches ctx/hero assets).
    const ownedTex = new Set(), ownedGeo = new Set(), ownedMat = new Set();
    const ownTex = t => { if (t) ownedTex.add(t); return t; };
    const ownGeo = g => { if (g) ownedGeo.add(g); return g; };
    const ownMat = m => { if (m) ownedMat.add(m); return m; };
    const ownObj = o => {
      if (!o || typeof o.traverse !== 'function') return o;
      o.traverse(n => {
        if (n.geometry) ownedGeo.add(n.geometry);
        if (n.material) { if (Array.isArray(n.material)) n.material.forEach(m => m && ownedMat.add(m)); else ownedMat.add(n.material); }
      });
      return o;
    };

    // Curved river centerline frame (ported from CA arch-interior.js; anchored so riverFrame(0).x === 0 at the canoe).
    const riverFrame = (u) => {
      const x = Math.sin(u * 0.032) * 2.2;
      const x2 = Math.sin((u + 0.8) * 0.032) * 2.2;
      let fx = x2 - x, fz = 0.8;
      const len = Math.hypot(fx, fz) || 1;
      fx /= len; fz /= len;
      return { x, z: u, fx, fz, rx: -fz, rz: fx };
    };
    const makeRibbon = ({ z0, z1, seg, across, w, y, rep, colorFn }) => {
      const pos = [], uv = [], col = colorFn ? [] : null, idx = [];
      for (let i = 0; i <= seg; i++) {
        const ti = i / seg, u = z0 + (z1 - z0) * ti, f = riverFrame(u);
        for (let k = 0; k <= across; k++) {
          const tk = k / across, side = (tk - 0.5) * w;
          pos.push(f.x + f.rx * side, y, f.z + f.rz * side);
          uv.push(tk, ti * rep);
          if (col) { const c = colorFn(tk, u); col.push(c[0], c[1], c[2]); }
        }
      }
      const stride = across + 1;
      for (let i = 0; i < seg; i++) for (let k = 0; k < across; k++) {
        const a = i * stride + k;
        idx.push(a, a + 1, a + stride, a + 1, a + stride + 1, a + stride); // +Y upward winding
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return ownGeo(g);
    };

    const basin = new THREE.Mesh(ownGeo(new THREE.CircleGeometry(80, 24)), ownMat(kit.mat({ color: '#3d5a2c' })));
    basin.rotation.x = -Math.PI / 2; basin.position.y = -0.06; root.add(basin);

    // Curved riverbed cutting through the forest floor
    const bed = new THREE.Mesh(
      makeRibbon({ z0: -12, z1: 88, seg: 48, across: 2, w: 12.2, y: 0.0, rep: 1 }),
      ownMat(kit.mat({ color: '#2b5975' }))
    );
    root.add(bed);

    // Single merged sculpted vertex-colored bluff bank pair along riverFrame(u) (0 extra draws vs 2 flat scrollStrips).
    const bankGeo = (() => {
      const pos = [], col = [], idx = [];
      const profile = [
        [5.2, 0.02, 0.42, 0.46, 0.28],
        [6.8, 0.28, 0.34, 0.48, 0.22],
        [9.8, 1.15, 0.25, 0.40, 0.17],
        [13.4, 2.9, 0.33, 0.38, 0.24],
        [17.8, 5.2, 0.42, 0.49, 0.41],
      ];
      const steps = 44, cols = profile.length, z0 = -12, z1 = 76;
      for (const s of [-1, 1]) {
        const origin = pos.length / 3;
        for (let i = 0; i <= steps; i++) {
          const u = z0 + (z1 - z0) * (i / steps), f = riverFrame(u);
          for (let k = 0; k < cols; k++) {
            const p = profile[k];
            const wob = Math.sin(i * 0.62 + k) * (k >= 3 ? 0.48 : 0.10);
            const side = s * (p[0] + Math.sin(i * 0.37) * 0.28);
            pos.push(f.x + f.rx * side, p[1] + wob, f.z + f.rz * side);
            const haze = k >= 3 ? 0.68 - (k - 3) * 0.14 : 1;
            col.push(p[2] * haze + (1 - haze) * 0.46, p[3] * haze + (1 - haze) * 0.56, p[4] * haze + (1 - haze) * 0.62);
          }
        }
        for (let i = 0; i < steps; i++) for (let k = 0; k < cols - 1; k++) {
          const a = origin + i * cols + k;
          if (s > 0) idx.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
          else idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return ownGeo(g);
    })();
    const bankMesh = new THREE.Mesh(bankGeo, ownMat(kit.mat({ vertexColors: true, side: THREE.DoubleSide })));
    bankMesh.receiveShadow = true;
    root.add(bankMesh);

    // Water: curved ribbon with painted ripples + streaks and synced WebGL2 onBeforeCompile shader (uRiverScroll matches riverTex.offset.y).
    const RIVER_Z0 = -12, RIVER_Z1 = 58, RIVER_REP = 5, RIVER_PER = (RIVER_Z1 - RIVER_Z0) / RIVER_REP;
    const FOAM_REP = 4, FOAM_PER = (RIVER_Z1 - RIVER_Z0) / FOAM_REP;
    const riverTex = ownTex(kit.canvasTex(256, 256, (x, w, h) => {
      x.clearRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) { const a = (i * 73) % w, b = (i * 41) % h; x.fillStyle = 'rgba(220,245,240,.22)'; x.beginPath(); x.ellipse(a, b, 4, 16, 0, 0, Math.PI * 2); x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 3;
      for (let i = 0; i < 22; i++) { const a = Math.random() * w, b = Math.random() * h; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 8, b + 10, a, b + 22 + Math.random() * 20); x.stroke(); }
    }));
    riverTex.wrapS = riverTex.wrapT = THREE.RepeatWrapping;
    const riverMat = ownMat(kit.mat({ map: riverTex, transparent: true, opacity: 0.78, depthWrite: false }));
    const uRiverTime = { value: 0 }, uRiverScroll = { value: 0 }, uRiverRapids = { value: 0 };
    if (riverMat && typeof riverMat.onBeforeCompile === 'function') {
      riverMat.customProgramCacheKey = () => 'ab-canoe-water-v4';
      riverMat.onBeforeCompile = (shader) => {
        shader.uniforms.uRiverTime = uRiverTime;
        shader.uniforms.uRiverScroll = uRiverScroll;
        shader.uniforms.uRiverRapids = uRiverRapids;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vAbRiverUv;')
          .replace('#include <uv_vertex>', '#include <uv_vertex>\nvAbRiverUv = uv;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uRiverTime;\nuniform float uRiverScroll;\nuniform float uRiverRapids;\nvarying vec2 vAbRiverUv;')
          .replace('#include <map_fragment>', '#include <map_fragment>\nfloat shore = smoothstep(0.22, 0.0, vAbRiverUv.x) + smoothstep(0.78, 1.0, vAbRiverUv.x);\nfloat sv = (vAbRiverUv.y - uRiverScroll) * 6.2831853;\nfloat ripA = 0.5 + 0.5 * sin(sv * 2.0 + sin(vAbRiverUv.x * 9.0) * 1.2);\nfloat ripB = 0.5 + 0.5 * sin(vAbRiverUv.x * 11.0 + sv * 1.0);\nfloat rip = mix(ripA, ripB, 0.45);\nfloat crest = uRiverRapids * smoothstep(0.64, 0.95, 0.5 + 0.5 * sin(sv * 2.0 + sin(vAbRiverUv.x * 7.5 + sv * 0.5) * 1.3)) * 0.26;\nfloat glint = max(0.0, 1.0 - abs(vAbRiverUv.x - 0.5) * 1.8) * smoothstep(0.74, 0.98, 0.5 + 0.5 * sin(sv * 1.0 - uRiverTime * 1.6 + vAbRiverUv.x * 6.0)) * 0.13;\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.97, 1.0), clamp(shore * rip * 0.22 + smoothstep(0.62, 0.92, rip) * (0.05 + 0.11 * uRiverRapids) + crest + glint, 0.0, 0.46));');
      };
    }
    const riverMesh = new THREE.Mesh(
      makeRibbon({ z0: RIVER_Z0, z1: RIVER_Z1, seg: 56, across: 8, w: 10.6, y: 0.06, rep: RIVER_REP }),
      riverMat
    );
    riverMesh.receiveShadow = true;
    root.add(riverMesh);

    const foamTex = ownTex(kit.canvasTex(256, 256, (x, w, h) => {
      x.clearRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { const a = Math.random() * w, b = Math.random() * h, r = 6 + Math.random() * 16; x.fillStyle = 'rgba(255,255,255,' + (0.35 + Math.random() * 0.4) + ')'; x.beginPath(); x.ellipse(a, b, r, r * 0.45, Math.random(), 0, Math.PI * 2); x.fill(); }
    }));
    foamTex.wrapS = foamTex.wrapT = THREE.RepeatWrapping;
    const foamMat = ownMat(kit.mat({ map: foamTex, transparent: true, opacity: 0, depthWrite: false }));
    const foamMesh = new THREE.Mesh(
      makeRibbon({ z0: RIVER_Z0, z1: RIVER_Z1, seg: 48, across: 4, w: 9.8, y: 0.1, rep: FOAM_REP }),
      foamMat
    );
    root.add(foamMesh);

    // Birchbark canoe hull with inner cedar-ribbed lining (ported from CA minigames/kit/look.js barkHull(), scaled to AB 4.6 m).
    const barkHull = () => {
      const pos = [], col = [], idx = [], N = 16, n = 5;
      for (let i = 0; i <= N; i++) {
        const t = i / N, z = (t - 0.5) * 4.6, end = Math.sin(Math.PI * t), beam = end * 0.56;
        const keel = 0.06 + (1 - end) * 0.28, gun = 0.42 + (1 - end) * 0.34;
        const rib = i % 4 === 0 ? 0.78 : 1, seam = i % 3 === 0 ? 0.70 : 1;
        pos.push(0, keel, z, -beam * 0.75, gun * 0.45, z, beam * 0.75, gun * 0.45, z, -beam, gun, z, beam, gun, z);
        col.push(
          0.55 * seam * rib, 0.44 * seam * rib, 0.28 * seam * rib,
          0.86 * rib, 0.78 * rib, 0.60 * rib,
          0.90 * rib, 0.82 * rib, 0.64 * rib,
          0.26, 0.16, 0.08,
          0.24, 0.14, 0.07
        );
      }
      for (let i = 0; i < N; i++) {
        const a = i * n;
        idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1, a, a + 2, a + n, a + 2, a + n + 2, a + n, a + 1, a + n + 1, a + 3, a + 3, a + n + 1, a + n + 3, a + 2, a + 4, a + n + 2, a + 4, a + n + 4, a + n + 2);
      }
      const innerBase = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        const t = i / N, z = (t - 0.5) * 4.5, end = Math.sin(Math.PI * t), beam = end * 0.50;
        const keel = 0.10 + (1 - end) * 0.24, gun = 0.39 + (1 - end) * 0.31;
        const rib = i % 4 === 0 ? 0.50 : 1;
        pos.push(0, keel, z, -beam * 0.72, gun * 0.5, z, beam * 0.72, gun * 0.5, z, -beam * 0.94, gun, z, beam * 0.94, gun, z);
        // Higher inner-rib vs plank contrast so cedar ribs stay readable from chase camera height.
        col.push(
          0.40 * rib, 0.27 * rib, 0.14 * rib,
          0.48 * rib, 0.34 * rib, 0.19 * rib,
          0.48 * rib, 0.34 * rib, 0.19 * rib,
          0.26, 0.16, 0.08,
          0.26, 0.16, 0.08
        );
      }
      for (let i = 0; i < N; i++) {
        const b = innerBase + i * n;
        idx.push(b, b + 1, b + n, b + 1, b + n + 1, b + n, b, b + n, b + 2, b + 2, b + n, b + n + 2, b + 1, b + 3, b + n + 1, b + 3, b + n + 3, b + n + 1, b + 2, b + n + 2, b + 4, b + 4, b + n + 2, b + n + 4);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return ownGeo(g);
    };

    const canoe = new THREE.Group(); const hull = new THREE.Group(); canoe.add(hull);
    const bark = new THREE.Mesh(barkHull(), ownMat(kit.mat({ vertexColors: true, side: THREE.DoubleSide }))); bark.castShadow = true; hull.add(bark);
    hull.add(ownObj(kit.mesh([P(BOX(0.1, 0.36, 0.26), '#e2d2ae', 0, 0.72, 2.3, 0.35), P(BOX(0.1, 0.36, 0.26), '#e2d2ae', 0, 0.72, -2.3, -0.35), P(BOX(0.96, 0.03, 0.06), '#8a6238', 0, 0.42, 1.0), P(BOX(0.96, 0.03, 0.06), '#8a6238', 0, 0.42, -1.0)])));
    // fur packs (bundles of beaver pelts tied with cord), one per pack left
    const packs = []; for (let i = 0; i < PACKS; i++) { const z = 0.75 - (i >> 1) * 0.42, x = (i & 1) ? 0.17 : -0.17, m = ownObj(kit.mesh([P(BOX(0.3, 0.26, 0.36), i % 3 ? '#5a3a22' : '#6a4428', 0, 0, 0), P(BOX(0.32, 0.03, 0.05), '#c8b088', 0, 0.02, 0.06), P(BOX(0.04, 0.27, 0.38), '#c8b088', 0, 0, 0)])); m.position.set(x, 0.42 + (i >= 4 ? 0.24 : 0), z - (i >= 4 ? 0.4 : 0)); hull.add(m); packs.push(m); }
    const pads = []; for (const [z, c] of [[1.75, '#7a4a2a'], [-1.75, '#4a5a3a']]) { const p = person(kit, { coat: c, skin: '#a8724a', hair: '#1a120a', pants: '#5a3a24' }); p.position.set(0, -0.08, z); p.scale.setScalar(0.92); const pd = ownObj(kit.mesh([P(CYL(0.025, 0.025, 1.4, 5), '#8a6238', 0, 0, 0), P(BOX(0.16, 0.42, 0.03), '#8a6238', 0, -0.8, 0)])); pd.position.set(0, 0.95, 0.25); p.add(pd); p.userData.pd = pd; ownObj(p); hull.add(p); pads.push(p); }
    root.add(canoe); kit.ink(canoe);
    const wakeGeo = ownGeo(new THREE.PlaneGeometry(0.4, 3)), wakeMat = ownMat(kit.basic({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }));
    const wake = []; for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(wakeGeo, wakeMat); m.rotation.x = -Math.PI / 2; m.position.set(i ? 0.5 : -0.5, 0.1, -3.8); m.rotation.z = i ? -0.2 : 0.2; canoe.add(m); wake.push(m); }

    // v4.1 ride feel: stroke ripples (one pooled InstancedMesh — also reused for missed-arrow splashes at 0 extra draws), bow spray, speed streaks, damped wobble.
    const ripples = makeRipples(kit, root, { n: 12, life: 1.2, opacity: 0.5 }), spray = makeSpray(kit, { color: '#f4fbff', gap: 0.06, n: 2 }), streaks = makeSpeedLines(kit, root, { n: 28, spread: 4.5, reach: 12 }), wob = makeSpring(40, 8);
    const stuck = new THREE.Group(); hull.add(stuck);   // arrows that thudded into packs or bark stay there (max 8)
    const arrowGeo = () => ownObj(kit.mesh([P(CYL(0.018, 0.018, 0.95, 4), '#8a6a3a', 0, 0, 0, Math.PI / 2), P(CONE(0.04, 0.12, 4), '#5a5a5a', 0, 0, 0.52, Math.PI / 2), P(BOX(0.01, 0.08, 0.16), '#e8e0d0', 0, 0.03, -0.42), P(BOX(0.08, 0.01, 0.16), '#c84a2a', 0, 0.03, -0.42)]));

    // Shared props & single eddy texture/material/geometry (eliminates duplicate ownedTex per spawned eddy)
    const foamRingMat = ownMat(kit.basic({ color: '#fff', transparent: true, opacity: 0.6, depthWrite: false }));
    const rockWarnMat = ownMat(kit.basic({ color: '#ff5a4a', transparent: true, opacity: 0.58, depthWrite: false }));
    const geoRock = (s = 1, rapid = false) => { const g = new THREE.Group(); g.add(ownObj(kit.mesh([P(new THREE.DodecahedronGeometry(0.75 * s, 0), '#7d7a74', 0, 0.15, 0, 0.3, 0.5, 0, 1, 0.7, 1), P(new THREE.DodecahedronGeometry(0.4 * s, 0), '#8e8b84', 0.5 * s, 0.05, 0.3, 0.1, 1, 0)]))); const f = new THREE.Mesh(ownGeo(new THREE.RingGeometry(0.8 * s, 1.15 * s, 16)), rapid ? rockWarnMat : foamRingMat); f.rotation.x = -Math.PI / 2; f.position.y = 0.11; g.add(f); return g; };
    const geoLog = () => ownObj(kit.mesh([P(CYL(0.22, 0.22, 2.4, 8), '#5a3e24', 0, 0.06, 0, 0, 0, Math.PI / 2), P(CYL(0.2, 0.2, 0.02, 8), '#b08a5a', 1.21, 0.06, 0, 0, 0, Math.PI / 2), P(BOX(0.08, 0.08, 0.6), '#4a3220', 0.4, 0.2, 0.2, 0, 0.8)]));
    const geoSpruce = s => ownObj(kit.mesh([P(CYL(0.12, 0.16, 1.2, 5), '#4a3220', 0, 0.6, 0), P(CONE(1.0 * s, 2.4 * s, 7), '#1f4a2e', 0, 1.9 * s, 0), P(CONE(0.75 * s, 1.8 * s, 7), '#2a5a36', 0, 2.8 * s, 0), P(CONE(0.45 * s, 1.2 * s, 7), '#2f6a3a', 0, 3.5 * s, 0)]));
    const geoBank = () => ownObj(kit.mesh([P(new THREE.DodecahedronGeometry(1.6, 1), '#55663a', 0, -0.55, 0, 0, 0.4, 0, 1.3, 0.45, 1.1), P(new THREE.DodecahedronGeometry(0.5, 0), '#7a776f', (Math.random() - 0.5) * 2, 0.05, 0.6, 0.3, 1, 0, 1, 0.7, 1)], { cast: false }));
    const geoSign = () => { const g = ownObj(kit.mesh([P(BOX(0.12, 2.4, 0.12), '#5a3a1e', 0, 1.2, 0), P(BOX(1.3, 1.3, 0.08), '#e8c040', 0, 2.2, 0, 0, 0, Math.PI / 4), P(BOX(0.16, 0.6, 0.1), '#2a1a0a', 0, 2.3, -0.02), P(BOX(0.16, 0.16, 0.1), '#2a1a0a', 0, 1.82, -0.02)])); const l = kit.label(cueText('Lachine Rapids · portage', ctx), { size: 1.5, bg: 'rgba(60,40,10,.85)', color: '#ffe9a8' }); l.position.set(0, 3.3, 0); if (l.material && l.material.map) ownTex(l.material.map); ownObj(l); g.add(l); return g; };
    const wave = ownMat(kit.basic({ color: '#ffffff', transparent: true, opacity: 0.85 })), vMat = ownMat(kit.basic({ color: '#0b2536', transparent: true, opacity: 0.82, depthWrite: false }));
    const geoWaves = n => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(ownGeo(new THREE.ConeGeometry(0.3 + Math.random() * 0.3, 0.45, 5)), wave); m.position.set((Math.random() - 0.5) * 1.6, 0.14, (Math.random() - 0.5) * 1.2); g.add(m); } return g; };
    const vGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.9, 1.6); s.lineTo(0, -1.2); s.lineTo(0.9, 1.6); s.lineTo(0.45, 1.6); s.lineTo(0, 0.2); s.lineTo(-0.45, 1.6); return ownGeo(new THREE.ShapeGeometry(s)); })();
    const vChevMat = ownMat(kit.basic({ color: '#ffd24a', transparent: true, opacity: 0.9, depthWrite: false }));
    const vChevGeo = (() => { const s = new THREE.Shape(); s.moveTo(-0.48, 1.25); s.lineTo(0, -0.55); s.lineTo(0.48, 1.25); s.lineTo(0.26, 1.25); s.lineTo(0, 0.22); s.lineTo(-0.26, 1.25); return ownGeo(new THREE.ShapeGeometry(s)); })();
    const geoV = () => { const grp = new THREE.Group(); const m = new THREE.Mesh(vGeo, vMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.14; m.scale.setScalar(1.3); m.renderOrder = 3; grp.add(m); const c = new THREE.Mesh(vChevGeo, vChevMat); c.rotation.x = -Math.PI / 2; c.position.y = 0.155; c.scale.setScalar(1.3); c.renderOrder = 4; grp.add(c); return grp; };
    const geoFalls = () => { const g = new THREE.Group(); for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(ownGeo(new THREE.ConeGeometry(0.35 + Math.random() * 0.35, 0.6 + Math.random() * 0.5, 5)), wave); m.position.set((i % 11 - 5) * 0.85 + Math.random() * 0.3, 0.2, (i / 11 | 0) * 1.4); g.add(m); } for (const x of [-3.2, -1.1, 1.3, 3.4]) { const r = geoRock(1.2); r.position.set(x, 0, 1.2 + Math.random()); g.add(r); } return g; };
    const eddyTex = ownTex(kit.canvasTex(128, 128, (x, w) => { x.clearRect(0, 0, w, w); x.strokeStyle = 'rgba(230,250,255,.75)'; x.lineWidth = 5; for (let r = 14; r < 60; r += 13) { x.beginPath(); x.arc(64, 64, r, 0.3 * r, 0.3 * r + 4.2); x.stroke(); } }));
    const eddyMat = ownMat(kit.basic({ map: eddyTex, transparent: true, depthWrite: false, color: '#bff4ff' }));
    const eddyGeo = ownGeo(new THREE.CircleGeometry(1.0, 20));
    const geoEddy = () => { const g = new THREE.Group(); const d = new THREE.Mesh(eddyGeo, eddyMat); d.rotation.x = -Math.PI / 2; d.position.y = 0.12; g.add(d); g.userData.swirl = d; return g; };
    const geoPost = () => { const g = ownObj(kit.mesh([P(BOX(3.2, 0.12, 1.4), '#8a6a44', 0, 0.3, 0), P(CYL(0.08, 0.08, 1.2, 5), '#5a3a1e', -1.4, 0, 0.5), P(CYL(0.08, 0.08, 1.2, 5), '#5a3a1e', 1.4, 0, 0.5), P(CONE(1.3, 1.8, 4), '#e8e0c8', 2.6, 1.2, 2.6, 0, Math.PI / 4), P(CONE(1.1, 1.6, 4), '#ded4b8', 0.6, 1.1, 3.8, 0, Math.PI / 4), P(CYL(0.05, 0.05, 4.2, 5), '#5a3a1e', -1.2, 2.1, 1.6), P(BOX(1.3, 0.85, 0.03), '#f4f2ea', -0.55, 3.75, 1.6)])); const l = kit.label('French trading place · 1611', { size: 2.6, bg: 'rgba(20,40,70,.85)', color: '#fff' }); l.position.set(0, 4.8, 1.6); if (l.material && l.material.map) ownTex(l.material.map); ownObj(l); g.add(l); return g; };

    // Archers of a rival war party: two pooled figures on one batched InstancedMesh of bluff mounds (+1 DC total instead of +2)
    const moundProto = ownObj(kit.mesh([P(new THREE.DodecahedronGeometry(1.15, 0), '#5f6f3e', 0, -0.1, 0, 0, 0.3, 0, 1.35, 0.58, 1.1), P(new THREE.DodecahedronGeometry(0.65, 0), '#827c72', 0.55, -0.12, 0.35, 0.2, 0.8, 0, 1.1, 0.55, 0.9)], { cast: false }));
    const moundMesh = new THREE.InstancedMesh(ownGeo(moundProto.geometry), ownMat(moundProto.material), 2);
    moundMesh.visible = false; moundMesh.frustumCulled = false; root.add(moundMesh);
    const _m4 = new THREE.Matrix4(), _mPos = new THREE.Vector3(), _mQuat = new THREE.Quaternion(), _mScale = new THREE.Vector3(1, 1, 1);
    const setMound = (i, x, y, z, show) => {
      _mPos.set(x, show ? y : -40, z);
      _mScale.setScalar(show ? 1 : 0.001);
      _m4.compose(_mPos, _mQuat, _mScale);
      moundMesh.setMatrixAt(i, _m4);
      moundMesh.instanceMatrix.needsUpdate = true;
    };
    const archers = [0, 1].map(() => {
      const a = person(kit, { coat: '#9c6e44', skin: '#9a6a44', hair: '#1a120a', pants: '#5a3a24' }); a.scale.setScalar(1.38);
      const bow = ownObj(kit.mesh([P(new THREE.TorusGeometry(0.44, 0.028, 5, 12, Math.PI * 0.92), '#6a3e1e', 0, 0, 0, 0, Math.PI / 2, Math.PI / 2 + 0.15), P(CYL(0.008, 0.008, 0.84, 3), '#f0e8d6', 0, 0, -0.05)])); bow.position.set(0, -0.42, 0.06); a.userData.armL.add(bow);
      const quiver = ownObj(kit.mesh([P(CYL(0.08, 0.065, 0.48, 6), '#6b4222', 0.12, 0.98, -0.22, 0.22, 0, -0.28), P(BOX(0.03, 0.12, 0.08), '#d4502e', 0.18, 1.24, -0.26)])); a.add(quiver);
      const fx = kit.label('❗', { size: 1.85, bg: 'rgba(205,36,20,.92)', color: '#fff' }); fx.position.set(0, 2.25, 0); if (fx.material && fx.material.map) ownTex(fx.material.map); ownObj(fx); a.add(fx); a.userData.fx = fx; a.visible = false; ownObj(a); root.add(a); kit.ink(a); return a;
    });
    const ringGeo = ownGeo(new THREE.RingGeometry(RR - 0.18, RR, 28));
    const rings = [0, 1].map(() => { const m = new THREE.Mesh(ringGeo, ownMat(kit.basic({ color: '#ff3a2a', transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }))); m.rotation.x = -Math.PI / 2; m.position.y = 0.16; m.visible = false; root.add(m); return m; });
    const dotGeo = ownGeo(new THREE.SphereGeometry(0.12, 6, 4)), dotMat = ownMat(kit.basic({ color: '#ff7a3a', transparent: true, opacity: 0.9 })), dots = [];
    for (let i = 0; i < 20; i++) { const d = new THREE.Mesh(dotGeo, dotMat); d.visible = false; root.add(d); dots.push(d); }
    const flyers = []; for (let i = 0; i < 6; i++) { const m = arrowGeo(); m.visible = false; root.add(m); flyers.push(m); }
    // AB-MG9 (JOH-99): pooled InstancedMesh water-spray burst for clean V-boost hits (+1 DC total, reducedMotion-safe, disposed on exit).
    const VS_N = 12, vsGeo = ownGeo(new THREE.OctahedronGeometry(0.14, 0)), vsMat = ownMat(kit.basic({ color: '#e6f9ff', transparent: true, opacity: 0.9, depthWrite: false }));
    const vsMesh = new THREE.InstancedMesh(vsGeo, vsMat, VS_N);
    vsMesh.visible = false; vsMesh.frustumCulled = false; root.add(vsMesh);
    const vsData = Array.from({ length: VS_N }, () => ({ x: 0, y: -40, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 0.55 }));
    const _vsM4 = new THREE.Matrix4(), _vsPos = new THREE.Vector3(), _vsQuat = new THREE.Quaternion(), _vsScale = new THREE.Vector3();
    let vsActive = false;
    const hideVSpray = () => { vsActive = false; vsMesh.visible = false; for (let i = 0; i < VS_N; i++) vsData[i].life = 0; };
    const spawnVSpray = (x, y, z) => {
      if (reducedMotion()) return;
      vsActive = true; vsMesh.visible = true;
      for (let i = 0; i < VS_N; i++) {
        const a = (i / VS_N) * Math.PI * 2 + (ctx.rnd() - 0.5) * 0.35;
        const sp = 1.6 + ctx.rnd() * 1.4;
        const p = vsData[i];
        p.x = x; p.y = y; p.z = z;
        p.vx = Math.cos(a) * sp; p.vy = 2.4 + ctx.rnd() * 1.9; p.vz = Math.sin(a) * sp * 0.5 - 0.8;
        p.max = 0.42 + ctx.rnd() * 0.22; p.life = p.max;
      }
    };
    const stepVSpray = (dt) => {
      if (!vsActive) return;
      if (reducedMotion()) { hideVSpray(); return; }
      let alive = 0;
      for (let i = 0; i < VS_N; i++) {
        const p = vsData[i];
        if (p.life <= 0) { _vsPos.set(0, -40, 0); _vsScale.setScalar(0.001); _vsM4.compose(_vsPos, _vsQuat, _vsScale); vsMesh.setMatrixAt(i, _vsM4); continue; }
        p.life -= dt; p.vy -= 7.2 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const k = clamp(p.life / p.max, 0, 1);
        if (p.life > 0) alive++;
        _vsPos.set(p.x, p.y, p.z); _vsScale.setScalar(Math.max(0.001, 0.55 + (1 - k) * 0.85) * k);
        _vsM4.compose(_vsPos, _vsQuat, _vsScale); vsMesh.setMatrixAt(i, _vsM4);
      }
      vsMesh.instanceMatrix.needsUpdate = true;
      if (alive === 0) hideVSpray();
    };

    let packsLeft = PACKS, hull0 = HULL, hullN = HULL, ended = false, sT = 1.2, dT = 0, eT = 4, rowT = 0, pt = 0, paddled = false;
    const _puffPos = new THREE.Vector3();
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
            for (const x of [gx - off, gx + off, gx - off - 1.9, gx + off + 1.9]) if (Math.abs(x) <= W + 0.3) R.add(geoRock(0.95, true), { x, z: 33, r: 0.66, kind: 'bad', what: 'rock' });
            R.add(geoV(), { x: gx, z: 32.2, kind: 'deco', vee: true }); R.add(geoWaves(4), { x: gx, z: 35, kind: 'deco' }); }
        } else if (sT <= 0 && !quiet) { sT = (easy ? 1.6 : master ? 1.1 : 1.3) + ctx.rnd() * 0.6; const x = (ctx.rnd() - 0.5) * 6; const log = ctx.rnd() < 0.3;
          R.add(log ? geoLog() : geoRock(), { x, z: 33, r: log ? 1.1 : 0.7, kind: 'bad', what: log ? 'log' : 'rock', bob: log ? 0.04 : 0 }); }
        if (eT <= 0 && inRapAhead < 0 && !quiet) { eT = 6 + ctx.rnd() * 3; const sd = ctx.rnd() < 0.5 ? 1 : -1; R.add(geoEddy(), { x: sd * (W - 0.4), z: 33, r: 0.75, kind: 'good', what: 'eddy' }); R.add(geoRock(0.8), { x: sd * (W + 1.4), z: 34.4, kind: 'deco' }); }
        if (dT <= 0) { dT = 0.55 + ctx.rnd() * 0.5; const side = ctx.rnd() < 0.5 ? 1 : -1; R.add(geoBank(), { x: side * 6.8, z: 35, y: 0.2, kind: 'deco' }); R.add(geoSpruce(0.8 + ctx.rnd() * 0.6), { x: side * (7.0 + ctx.rnd() * 1.5), z: 35, y: 0.3, kind: 'deco' }); }
      },
      onBad(it) { kit.puff(new THREE.Vector3(it.x + riverFrame(it.z).x, 0.3, 0.6), '#ffffff', 12, { spread: 0.9, up: 1.6 }); R.vx += (R.px >= it.x ? -1 : 1) * 3.4; wob.v += (R.px >= it.x ? 1 : -1) * 2.8; if (ctx.feel) { ctx.feel.startHitStop(0.05); ctx.feel.startShake(0.14, 0.09); } ctx.sfx('splash');
        if (ctx.grace((it.what === 'log' ? 'Thunk! A log.' : 'Scrape! A rock.') + ' Steer for open water. This first one does not count.')) { st(); return; }
        hullN--; ctx.miss('rock'); ctx.msg(it.what === 'log' ? 'Thunk! A log dents the bark.' : 'Scrape! The rock tears the bark.', 'bad', 1.1); ctx.flash('bad'); },
      onGood(it) { if (it.what === 'eddy') { const was = hullN; hullN = Math.min(hull0, hullN + 1); boostT = 1.5; eddyCombo = (R.dist - lastEddyDist < 95) ? eddyCombo + 1 : 1; lastEddyDist = R.dist; ctx.msg(was < hullN ? ('🌀 Eddy x' + eddyCombo + '! Patched bark (+1 🛶) & boost!') : ('🌀 Eddy x' + eddyCombo + '! Speed boost!'), 'good', 1.6); ctx.sfx('ok'); kit.puff(new THREE.Vector3(R.px, 0.3, 0.4), '#bff4ff', 12, { spread: 0.9, up: 1.2 }); if (ctx.feel) ctx.feel.markOk(0.25); } },
    });
    const st = () => ctx.status('🎒 ' + Math.max(0, packsLeft) + ' · 🛶 ' + '❤️'.repeat(Math.max(0, hullN)) + ' · ' + Math.min(100, Math.round(R.dist / (DIST + gateCost * SPEED) * 100)) + '%' + (eddyCombo > 1 ? ' · 🌀×' + eddyCombo : '') + (boostT > 0 || vBoostT > 0 ? '⚡' : '') + (portW ? ' · ⚠️ Lachine!' : rapK > 0.5 ? ' · 🌊' : ''));
    const cue = () => { ctx.actLabel('Portage the canoe', isTouch(ctx) ? undefined : 'E'); ctx.prompt(isTouch(ctx) ? 'Tap to portage: carry the canoe around the Lachine Rapids.' : 'Press E to portage: carry the canoe around the Lachine Rapids.', 3.2); ctx.msg(isTouch(ctx) ? '⚠️ The Lachine Rapids! Tap to portage.' : '⚠️ The Lachine Rapids! Press E to portage.', 'info', 2.4); };
    for (let z = -8; z < 34; z += 1.4) { const side = (Math.round(z / 1.4) % 2) ? 1 : -1; const b = R.add(geoBank(), { x: side * 6.8, z, y: 0.2, kind: 'deco' }); b.obj.position.x = b.x + riverFrame(b.z).x; const t = R.add(geoSpruce(1), { x: side * 7.4, z: z + 0.5, y: 0.3, kind: 'deco' }); t.obj.position.x = t.x + riverFrame(t.z).x; }
    ctx.cam(0, 3.8, -7.2, 0, 0.8, 9, true);

    // A volley: draw (archer ❗, ring tracks the canoe) → lock + fly (ring red, dotted arc, arrows) → land
    const bez = (a, b, h, k, o) => o.set(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + Math.sin(Math.PI * k) * h, lerp(a.z, b.z, k));
    const startVolley = () => {
      nVol++; const two = master && nVol > 1, sd = ctx.rnd() < 0.5 ? 1 : -1;
      vol = { ph: 'draw', t: 0, n: two ? 2 : 1, ring: [], a: [] };
      moundMesh.visible = true;
      for (let i = 0; i < 2; i++) {
        if (i < vol.n) {
          const a = archers[i], elev = 0.45 + (i % 2) * 0.45, z = 18 + i * 3, bx = (i ? -sd : sd) * 5.8 + riverFrame(z).x;
          a.visible = true; a.position.set(bx, elev, z); setMound(i, bx, elev - 0.15, z, true);
          a.userData.fx.visible = true; rings[i].visible = true; rings[i].material.opacity = 0.3;
          vol.a.push(a); vol.ring.push(R.px);
        } else {
          setMound(i, 0, -40, 0, false);
        }
      }
      ctx.msg('❗ War party on the bank! Watch the red ring.', 'bad', 1.6); ctx.sfx('warn');
    };
    const ringTarget = i => { if (i === 0) return R.px; const lead = R.px + clamp(R.vx * 0.8, -2.4, 2.4); const o = Math.abs(lead - R.px) < 1.8 ? R.px + (R.px > 0 ? -2.3 : 2.3) : lead; return clamp(o, -W, W); };
    const endVolley = () => { if (!vol) return; for (const a of vol.a) a.visible = false; moundMesh.visible = false; rings.forEach(r => r.visible = false); dots.forEach(d => d.visible = false); flyers.forEach(f => f.visible = false); vol = null; vT = GAP[0] + ctx.rnd() * (GAP[1] - GAP[0]); };
    const pin = (onPack) => { if (stuck.children.length >= 8) return; const m = arrowGeo(); const s = stuck.children.length; m.position.set(onPack ? ((s & 1) ? 0.12 : -0.12) : ((s & 1) ? 0.5 : -0.5), onPack ? 0.75 : 0.5, (onPack ? 0.6 : -0.4) - s * 0.18); m.rotation.set(onPack ? -0.9 : -0.6, (s & 1) ? -0.5 : 0.5, 0); stuck.add(m); };
    const land = i => { const x = vol.ring[i], inRing = Math.abs(R.px - x) < RR + 0.3 && portT <= 0;
      if (!inRing) { kit.puff(new THREE.Vector3(x, 0.2, 0.4), '#ffffff', 10, { spread: 0.7, up: 1.3 }); ripples.spawn(x, 0.14, 0.4, 1.85); ctx.sfx('splash'); if (i === vol.n - 1 && !vol.hit) { dodges++; ctx.msg(['Dodged!', 'Out of the ring!', 'Missed us!'][dodges % 3], 'good', 0.9); if (ctx.feel) ctx.feel.markOk(0.2); } return; }
      if (duckT > 0) { pin(false); ctx.sfx('thunk'); ctx.msg('Thunk! The arrows hit the bark. Everyone ducked in time.', 'good', 1.2); if (ctx.feel) ctx.feel.startShake(0.08, 0.04); return; }
      vol.hit = true; pin(true); ctx.sfx('thunk'); kit.puff(new THREE.Vector3(R.px, 0.9, 0.5), '#6a4428', 10, { spread: 0.5, up: 1 }); if (ctx.feel) { ctx.feel.startHitStop(0.06); ctx.feel.startShake(0.14, 0.09); }
      if (ctx.grace('Thunk! Arrows hit a pack. When the red ring locks, steer out or ' + (isTouch(ctx) ? 'tap to duck' : 'press E to duck') + '. This one does not count.')) return;
      hits++; packsLeft--; ctx.miss('arrow'); const pk = packs[packsLeft]; if (pk) { pk.visible = false; kit.puff(pk.getWorldPosition(new THREE.Vector3()), '#5a3a22', 8, { spread: 0.4, up: 0.6 }); } ctx.msg('Thunk! A fur pack is pinned and lost overboard.', 'bad', 1.4); ctx.flash('bad'); };
    const stepVolley = (dt, sp) => {
      if (!vol) { if (!quietNow() && (rapK < 0.3 || master) && R.dist > 35) { vT -= dt; if (vT <= 0) startVolley(); } return; }
      vol.t += dt;
      vol.a.forEach((a, i) => {
        const nz = a.position.z - sp * dt;
        const oz = a.position.z;
        const baseX = a.position.x - riverFrame(oz).x;
        const nx = baseX + riverFrame(nz).x;
        a.position.x = nx; a.position.z = nz;
        setMound(i, nx, a.position.y - 0.15, nz, true);
        a.rotation.y = Math.atan2(R.px - nx, -nz);
      });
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
      dispose() {
        hideVSpray(); if (vsMesh && vsMesh.dispose) vsMesh.dispose();
        if (moundMesh && moundMesh.dispose) moundMesh.dispose();
        for (const t of ownedTex) if (t && t.dispose) t.dispose();
        for (const g of ownedGeo) if (g && g.dispose) g.dispose();
        for (const m of ownedMat) if (m && m.dispose) m.dispose();
        ownedTex.clear(); ownedGeo.clear(); ownedMat.clear();
      },
      peek() { return { vol: vol ? vol.ph : '', vt: vol ? vol.t : 0, rap: rapK, port: portT > 0, portW, dist: R.dist, eddyCombo, boostT, vBoostT, vsActive, uRiverScroll: uRiverScroll.value }; },   // test hook for shots & ripple-sync check
      start() { st(); ctx.actLabel('Duck', isTouch(ctx) ? undefined : 'E'); if (!isTouch(ctx)) ctx.prompt('Steer with <kbd>A</kbd>/<kbd>S</kbd>. Watch the banks for ❗: steer out of the red ring, or press <kbd>E</kbd> to duck.', 3.4); else ctx.prompt('Steer with ◀/▶. Watch the banks for ❗: steer out of the red ring, or tap to duck.', 3.4); ctx.msg('Down the Ottawa River!', 'info', 1.4); },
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
        if (portW && portT <= 0) { portW = false; portT = PORT; carryX = R.px >= 0 ? 1 : -1; ctx.msg('🎒 Portage! Carry the canoe and packs along the trail.', 'good', 2); ctx.sfx('wood'); ctx.actLabel('Duck', isTouch(ctx) ? undefined : 'E'); st(); return; }
        if (portT > 0 || duckCD > 0) return; duckT = 0.9; duckCD = 1.15; ctx.sfx('click'); },
      update(dt, inp) {
        // Intentional external capture/test pause hook (freezes river, foam, objects, eddies & archers cleanly)
        if (ended || (typeof window !== 'undefined' && window.__videoPause)) return;
        pt += dt; if (duckT > 0) duckT -= dt; if (duckCD > 0) duckCD -= dt; if (boostT > 0) boostT = Math.max(0, boostT - dt); if (vBoostT > 0) vBoostT = Math.max(0, vBoostT - dt);
        const inRap = RAPS.some(([a, b]) => R.dist > a * DIST - 2 && R.dist < b * DIST + 4); rapK = lerp(rapK, inRap ? 1 : 0, Math.min(1, dt * 2.8));
        if (inRap && portT <= 0) { for (const it of R.objs) if (!it.dead && it.vee && !it.vScored && Math.abs(it.z) < 1.2 && Math.abs(it.x - R.px) < 1.1) { it.vScored = true; vBoostT = 0.65; _puffPos.set(R.px, 0.25, 1.4); if (!reducedMotion()) kit.puff(_puffPos, '#dff8ff', 8, { spread: 0.7, up: 0.9 }); spawnVSpray(R.px, 0.35, 1.4); ctx.sfx('star'); ctx.msg('⚡ Clean V boost!', 'good', 0.9); } }
        R.speed = SPEED * (1 + 0.42 * rapK) * (boostT > 0 ? 1.35 : 1) * (vBoostT > 0 ? 1.22 : 1) * (duckT > 0 ? 0.7 : 1) * (portT > 0 ? 0.55 : 1) * (portT > 0 || duckT > 0 ? 1 : 1 + 0.05 * Math.sin(pt * (5 + 3 * rapK) - 0.6));   // v4.1 + unified boost surge
        const d0 = R.dist; R.update(dt, portT > 0 || duckT > 0 ? { x: 0, y: 0 } : inp); const sp = (R.dist - d0) / Math.max(dt, 1e-4);
        // Align visual X of scrolling objects onto the curved riverFrame(u) centerline while keeping logical it.x intact.
        for (const it of R.objs) if (!it.dead) { it.obj.position.x = it.x + riverFrame(it.z).x; if (it.what === 'eddy') it.obj.userData.swirl.rotation.z += dt * 2.2; }
        // Sync shader ripple phase directly to scrolling river UV offset (1:1 flow speed at all speeds/boosts).
        const rScroll = (R.dist / RIVER_PER) % 1;
        riverTex.offset.y = -rScroll;
        foamTex.offset.y = -((R.dist * 1.15 / FOAM_PER) % 1);
        uRiverScroll.value = rScroll;
        uRiverTime.value = pt;
        uRiverRapids.value = rapK;
        foamMat.opacity = 0.72 * rapK;
        st();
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
        { const port = ctx.portrait(); chaseCam(ctx, { x: (R.px + hull.position.x) * (port ? 0.45 : 0.8), y: bob, speed: R.speed, top: SPEED * 1.6, behind: port ? 10.5 : 7.4, height: port ? 5.4 : 3.8, look: 12, lookY: 0.9, fov0: port ? 66 : 58, fovKick: 14, minY: 1.6,
          roll: k > 0 ? 0 : turnRoll(clamp(-R.vx / 5.5, -1, 1), R.speed / SPEED, 0.06) + swellRoll(pt, 0.02 + 0.014 * rapK, 1.1) + rapK * 0.012 * Math.sin(pt * 6.5) }); }
        { const hit = k <= 0 && duckT <= 0 && Math.sin(pt * (5 + 3 * rapK)) > 0.92; if (hit && !paddled) { ctx.sfx('paddle'); const sd = (Math.floor(pt * (5 + 3 * rapK) / Math.PI / 2) % 2) ? 1 : -1; for (const z of [1.75, -1.75]) ripples.spawn(R.px + sd * 0.75, 0.12, z + 0.2, 0.9 + 0.4 * rapK); } paddled = hit; }
        ripples.step(dt, -sp * dt);   // rings drift back with the river
        stepVSpray(dt);
        if (k <= 0 && rapK > 0.4) spray.step(dt, R.px, 0.35, 2.4, sp);
        streaks.update(R.px, 0.1, 0, rapK > 0.3 && k <= 0 ? 0.6 + 0.4 * rapK : 0, pt);
        if (fallsIt && !fallsIt.dead && !fallsIt.passed && fallsIt.z < 1.2) { fallsIt.passed = true;
          if (portW) { portW = false; ctx.actLabel('Duck', isTouch(ctx) ? undefined : 'E'); kit.puff(new THREE.Vector3(R.px, 0.3, 0.6), '#fff', 16, { spread: 1.2, up: 2.2 }); ctx.sfx('splash'); if (ctx.feel) ctx.feel.startShake(0.2, 0.12);
            if (ctx.grace('Whoa! The Lachine Rapids nearly swamp the canoe. Next time ' + (isTouch(ctx) ? 'tap' : 'press E') + ' at the yellow sign. This one does not count.')) st();
            else { hullN--; packsLeft--; const pk = packs[packsLeft]; if (pk) pk.visible = false; ctx.miss('falls'); ctx.msg('Swamped! A pack washed away and the bark tore. Portage next time!', 'bad', 2); ctx.flash('bad'); } } }
        if (packsLeft <= 0) { ended = true; endVolley(); hideVSpray(); return ctx.lose('Every fur pack was lost to the arrows. Watch the bank for ❗, then steer out of the red ring or ' + (isTouch(ctx) ? 'tap' : 'press E') + ' to duck.'); }
        if (hullN <= 0) { ended = true; endVolley(); hideVSpray(); return ctx.lose('The rocks tore the birchbark. In white water, aim for the dark V between the rocks.'); }
        if (R.dist >= DIST + gateCost * SPEED) { ended = true; endVolley(); hideVSpray(); return ctx.win('You brought ' + packsLeft + ' pack' + (packsLeft === 1 ? '' : 's') + ' of beaver pelts to the French trading place below the Lachine Rapids! They will trade for iron kettles, axes and cloth.'); }
      },
    };
  }
};
