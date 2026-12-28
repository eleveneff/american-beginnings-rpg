// Mini-game s1 · Atlatl Dart Throw. Two taps per dart: stop the swinging aim line on the target, then stop the power
// needle in the green. Three practice targets (8, 11, 14 m). History: Ice Age hunters in the Americas threw darts with an
// atlatl (spear-thrower); the bow and arrow came into common use in most of North America thousands of years later.
import { THREE, P, BOX, CYL, SPH, CONE, clamp, lerp, tuftGeo, rockGeo, rng, isTouch, cueText, reducedMotion } from './lib.js';

const MIN_BEVEL = 0.025; // JOH-66: chamfered low-poly floor for spears, atlatl, and target frames

// Box-projected UVs in local space so merged chamfered wood/stone parts keep canvas maps intact without stretching.
function boxProjectUV(geo, scale = 1.0) {
  const pos = geo.attributes.position, norm = geo.attributes.normal;
  if (!norm) geo.computeVertexNormals();
  const nAttr = geo.attributes.normal, uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nAttr.getX(i)), ny = Math.abs(nAttr.getY(i)), nz = Math.abs(nAttr.getZ(i));
    if (ny >= nx && ny >= nz) { uvs[i * 2] = x * scale; uvs[i * 2 + 1] = z * scale; }
    else if (nx >= nz) { uvs[i * 2] = z * scale; uvs[i * 2 + 1] = y * scale; }
    else { uvs[i * 2] = x * scale; uvs[i * 2 + 1] = y * scale; }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}
function pUV(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, jitter = 0.06, uvScale = 1.0, r = rng(157)) {
  const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
  const n = g.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color(color), t = new THREE.Color();
  for (let i = 0; i < n; i += 3) {
    const j = 1 + (r() - 0.5) * 2 * jitter;
    t.setRGB(clamp(c.r * j, 0, 1), clamp(c.g * j, 0, 1), clamp(c.b * j, 0, 1));
    for (let k = 0; k < 3 && i + k < n; k++) col.set([t.r, t.g, t.b], (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  g.applyMatrix4(m); g.computeVertexNormals();
  return boxProjectUV(g, uvScale);
}
function mergeUV(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), norm = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of list) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    norm.set(g.attributes.normal.array, o * 3);
    col.set(g.attributes.color.array, o * 3);
    uv.set(g.attributes.uv.array, o * 2);
    o += c; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}
function chamferBox(w, h, d, bevel = MIN_BEVEL) {
  const b = Math.min(bevel, Math.min(w, h, d) * 0.25);
  const hw = Math.max(0.002, w / 2 - b), hh = Math.max(0.002, h / 2 - b);
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh); s.lineTo(hw, -hh); s.lineTo(hw, hh); s.lineTo(-hw, hh); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.004, d - b * 2), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 });
  g.center();
  return g;
}
function spearPointGeo(bevel = MIN_BEVEL) {
  const s = new THREE.Shape();
  s.moveTo(0, 0.19); s.lineTo(0.055, -0.02); s.lineTo(0, -0.07); s.lineTo(-0.055, -0.02); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelThickness: bevel * 0.72, bevelSize: bevel * 0.65, bevelSegments: 1, curveSegments: 1 });
  g.center(); g.rotateX(Math.PI / 2);
  return g;
}
function makeWoodTex(kit) {
  const r = rng(131);
  return kit.canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#ece6da'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 42; i++) {
      const lx = r() * w;
      x.strokeStyle = i % 3 ? 'rgba(92,62,36,0.16)' : 'rgba(60,38,20,0.22)';
      x.lineWidth = 1 + r() * 2.2;
      x.beginPath(); x.moveTo(lx, 0);
      x.bezierCurveTo(lx + (r() - 0.5) * 6, h * 0.33, lx + (r() - 0.5) * 6, h * 0.66, lx + (r() - 0.5) * 4, h);
      x.stroke();
    }
    for (let i = 0; i < 3; i++) {
      x.strokeStyle = 'rgba(72,46,24,0.14)'; x.lineWidth = 1.4;
      x.beginPath(); x.ellipse(r() * w, r() * h, 4 + r() * 5, 10 + r() * 8, 0, 0, Math.PI * 2); x.stroke();
    }
  });
}
function makeStoneTex(kit) {
  const r = rng(149);
  return kit.canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#e8e7e2'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      x.fillStyle = i % 2 ? 'rgba(85,82,78,0.14)' : 'rgba(255,255,250,0.22)';
      x.beginPath(); x.arc(r() * w, r() * h, 1.5 + r() * 4.5, 0, Math.PI * 2); x.fill();
    }
    for (let i = 0; i < 18; i++) {
      x.strokeStyle = 'rgba(60,56,52,0.12)'; x.lineWidth = 1.2;
      const y = r() * h; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y + (r() - 0.5) * 14); x.stroke();
    }
  });
}

export default {
  title: 'Atlatl Dart Throw', icon: '🎯', era: 'Beringia & the first Americans · Ice Age', act: 'Throw the dart',
  intro: 'Hunters in the Ice Age Americas threw darts with an <b>atlatl</b> (AT-lat-ul), a <b>spear-thrower</b>. Its hook holds the end of the dart and works like a longer arm, so the dart flies faster and farther than a throw by hand.',
  how: 'Press <kbd>E</kbd> to stop the swinging aim line on the glowing target, then <kbd>E</kbd> again when the needle is in the <b>green</b>. Hit all 3 targets.',
  tryit: 'Press <kbd>E</kbd> when the aim line points at the glowing hide, then <kbd>E</kbd> again in the green.',
  hint: 'Stop the aim line when it points right at the glowing ring. Then wait for the needle to reach the green part of the bar: green is the right strength for this target.',
  fact: 'People used the atlatl for thousands of years. Hunters tied sharp stone points to the tips of their darts. The <b>bow and arrow</b> came into common use in most of North America much later.',
  build(ctx) {
    const { kit, root, easy } = ctx;
    const DARTS = easy ? 10 : 7, SWEEP = easy ? 3.4 : 2.5, PWR = easy ? 2.3 : 1.7, RAD = easy ? 1.25 : 0.9, TOL = easy ? 1.7 : 1.15;
    const HX = 0, HZ = -1.5, tgts = [];
    ctx.isolate();
    const woodTex = makeWoodTex(kit); woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
    const stoneTex = makeStoneTex(kit); stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping;
    const woodMat = kit.mat({ vertexColors: true, map: woodTex });
    const stoneMat = kit.mat({ vertexColors: true, map: stoneTex });
    const uvRnd = rng(157);
    const pv = (geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, jit = 0.06, uvS = 1.0) => pUV(geo, c, x, y, z, rx, ry, rz, sx, sy, sz, jit, uvS, uvRnd);
    // v4.0 graphics (kit v1.1): instanced tufts and rounded rocks round the play area (own RNG stream, +-6% jitter, spare slots parked at y=-100)
    { const okc = (x, z) => !(Math.abs(x) < 12 && z > -6 && z < 34); kit.clutter(root, { geo: tuftGeo('#b09c5a', '#d8c888', 0.5), n: 120, box: [-42, 42, -30, 52], ok: okc, y: 0, scale: [0.8, 1.6], rnd: rng(91) });
      kit.clutter(root, { geo: rockGeo(0.5, '#9a948a', 4), n: 16, box: [-42, 42, -30, 52], ok: okc, y: 0, scale: [0.6, 1.6], cast: true, rnd: rng(92) }); }
    // own tundra floor + snow mountains so level props (and any leftover signs) cannot leak into the range
    const land = [];
    land.push(P(BOX(90, 0.5, 90), '#c8c29a', 0, -0.25, 10, 0, 0, 0, 1, 1, 1, 0.04));
    for (let i = 0; i < 8; i++) { const x = -28 + i * 8, h = 10 + (i % 3) * 4; land.push(P(new THREE.ConeGeometry(7 + (i % 2) * 2, h, 5), '#e8eef4', x, h * 0.35, 28 + (i % 2) * 3)); land.push(P(new THREE.ConeGeometry(5, h * 0.55, 5), '#f4f7fb', x + 2, h * 0.55, 30)); }
    for (let i = 0; i < 40; i++) { const x = (ctx.rnd() - 0.5) * 28, z = ctx.rnd() * 22 - 2; land.push(P(CONE(0.16, 0.35 + ctx.rnd() * 0.3, 4), ['#a8a060', '#8a9a50', '#c4b888'][i % 3], x, 0.15, z)); }
    root.add(kit.mesh(land, { cast: false, recv: true }));
    // ---- period targets (not modern bullseyes): 0 hide-wrapped grass bundle, 1 stone cairn, 2 brush-and-hide frame
    const dists = [8, 11, 14];
    const hideTex = kit.canvasTex(128, 128, (x, w, h) => { const hr = rng(163); x.fillStyle = '#c9a46a'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(90,50,20,.25)'; for (let i = 0; i < 30; i++) { x.beginPath(); x.ellipse(hr()*w, hr()*h, 8+hr()*18, 4+hr()*8, hr(), 0, 6.3); x.fill(); } x.strokeStyle = '#8a3b22'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 28, 0, 6.3); x.stroke(); });
    dists.forEach((d, i) => {
      const x = (ctx.rnd() - 0.5) * (i === 0 ? 2 : 4.4), z = HZ + d, y = ctx.gy(x, z);
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(HX - x, HZ - z) + Math.PI;
      if (i === 0) { // hide bundle on two chamfered stakes, ochre ring painted on the hide
        g.add(kit.mesh(mergeUV([
          pv(CYL(0.055, 0.068, 1.7, 6), '#6b4a2a', -0.45, 0.85, 0, 0, 0, 0.08, 1, 1, 1, 0.06, 1.6),
          pv(CYL(0.055, 0.068, 1.7, 6), '#6b4a2a', 0.45, 0.85, 0, 0, 0, -0.08, 1, 1, 1, 0.06, 1.6),
          pv(chamferBox(0.15, 0.1, 0.15, MIN_BEVEL), '#4f351e', -0.51, 1.7, 0, 0, 0, 0.08, 1, 1, 1, 0.05, 2.0),
          pv(chamferBox(0.15, 0.1, 0.15, MIN_BEVEL), '#4f351e', 0.51, 1.7, 0, 0, 0, -0.08, 1, 1, 1, 0.05, 2.0),
          pv(SPH(0.7, 10, 8), '#c9a46a', 0, 1.15, 0, 0, 0, 0, 1.05, 0.85, 0.35, 0.06, 1.2),
          pv(CONE(0.14, 0.55, 5), '#b9a24a', -0.45, 1.55, 0, 0, 0, 0.4, 1, 1, 1, 0.06, 1.4),
          pv(CONE(0.12, 0.45, 5), '#a8943e', 0.4, 1.58, 0, 0, 0, -0.35, 1, 1, 1, 0.06, 1.4),
        ]), { mat: woodMat }));
        const hide = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), kit.mat({ map: hideTex })); hide.position.set(0, 1.15, 0.24); g.add(hide);
      } else if (i === 1) { // cairn of river stones with box-projected stone UVs and a chamfered backing hide flap
        g.add(kit.mesh(mergeUV([
          pv(new THREE.DodecahedronGeometry(0.45, 0), '#8a8780', 0, 0.28, 0, 0.2, 0.4, 0, 1.3, 0.7, 1, 0.06, 1.4),
          pv(new THREE.DodecahedronGeometry(0.32, 0), '#7a7670', -0.25, 0.55, 0.05, 0.4, 1, 0, 1, 1, 1, 0.06, 1.5),
          pv(new THREE.DodecahedronGeometry(0.28, 0), '#9a9488', 0.22, 0.58, 0, 0.2, 0.5, 0, 1, 1, 1, 0.06, 1.5),
          pv(new THREE.DodecahedronGeometry(0.22, 0), '#6a6660', 0, 0.88, 0, 0.5, 0.2, 0, 1, 1, 1, 0.06, 1.6),
          pv(chamferBox(0.76, 0.6, 0.09, MIN_BEVEL), '#b8945a', 0, 1.05, 0.27, 0.1, 0, 0, 1, 1, 1, 0.04, 1.5),
        ]), { mat: stoneMat }));
      } else { // brush pile on a chamfered timber frame
        g.add(kit.mesh(mergeUV([
          pv(CYL(0.055, 0.068, 1.5, 6), '#6b4a2a', -0.5, 0.75, 0, 0, 0, 0, 1, 1, 1, 0.06, 1.6),
          pv(CYL(0.055, 0.068, 1.5, 6), '#6b4a2a', 0.5, 0.75, 0, 0, 0, 0, 1, 1, 1, 0.06, 1.6),
          pv(chamferBox(1.24, 0.1, 0.12, MIN_BEVEL), '#5a3a1e', 0, 1.47, 0, 0, 0, 0, 1, 1, 1, 0.05, 1.8),
          pv(CONE(0.2, 0.8, 5), '#8a9a40', -0.3, 1.1, 0.1, 0.4, 0, 0, 1, 1, 1, 0.06, 1.4),
          pv(CONE(0.18, 0.7, 5), '#a8a050', 0.25, 1.15, 0.05, -0.3, 0, 0, 1, 1, 1, 0.06, 1.4),
          pv(CONE(0.16, 0.6, 5), '#7a8a38', 0, 1.0, 0.15, 0, 0, 0, 1, 1, 1, 0.06, 1.4),
          pv(chamferBox(0.9, 0.74, 0.08, MIN_BEVEL), '#c9a46a', 0, 1.05, 0.22, 0.08, 0, 0, 1, 1, 1, 0.04, 1.5),
        ]), { mat: woodMat }));
      }
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.2, 32), kit.basic({ color: '#3ee0b0', transparent: true, opacity: 0.8, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.06; g.add(glow);
      // AB-W7b diegetic distance sign above each target (auto-disposed via kit.dispose())
      const cue = kit.label(d + ' m', { size: 0.78, bg: 'rgba(34,26,18,.84)', color: '#ffe6a8' }); cue.position.set(0, 2.25, 0); cue.visible = i === 0; g.add(cue);
      kit.ink(g); root.add(g); tgts.push({ g, x, z, d: Math.hypot(x - HX, z - HZ), glow, cue, hit: false });
    });
    // hide rack with a marked hide (not a blank board) and a pile of spare darts
    const hideFace = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), kit.mat({ map: hideTex, side: THREE.DoubleSide }));
    const campG = new THREE.Group();
    campG.add(kit.mesh(mergeUV([
      pv(CYL(0.055, 0.06, 1.6, 6), '#5a3a1e', -0.6, 0.8, 0, 0, 0, 0, 1, 1, 1, 0.06, 1.6),
      pv(CYL(0.055, 0.06, 1.6, 6), '#5a3a1e', 0.6, 0.8, 0, 0, 0, 0, 1, 1, 1, 0.06, 1.6),
      pv(chamferBox(1.42, 0.1, 0.12, MIN_BEVEL), '#5a3a1e', 0, 1.52, 0, 0, 0, 0, 1, 1, 1, 0.05, 1.8),
      pv(CYL(0.02, 0.02, 1.8, 5), '#8a6238', -3.8, 0.06, 1.0, 0, 0.2, Math.PI / 2, 1, 1, 1, 0.05, 2.0),
      pv(CYL(0.02, 0.02, 1.8, 5), '#8a6238', -3.8, 0.1, 1.1, 0, 0.3, Math.PI / 2, 1, 1, 1, 0.05, 2.0),
    ]), { mat: woodMat }));
    hideFace.position.set(0, 1.0, 0.04); campG.add(hideFace);
    campG.position.set(4.4, ctx.gy(4.4, -1.2), 2.4); root.add(campG); kit.ink(campG);
    // aim line on the ground + parabolic trajectory sightline cue (single Points draw call, pre-allocated buffer)
    const aimMat = kit.basic({ color: '#ffe680', transparent: true, opacity: 0.85, depthWrite: false });
    const aim = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1), aimMat); aim.geometry.translate(0, 0.5, 0); aim.rotation.x = -Math.PI / 2;
    const aimG = new THREE.Group(); aimG.position.set(HX, ctx.gy(HX, HZ) + 0.08, HZ); aimG.add(aim); root.add(aimG);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 3), aimMat); tip.rotation.x = Math.PI / 2; aimG.add(tip);
    const ARC_N = 16, arcPos = new Float32Array(ARC_N * 3), arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPos, 3));
    const arcDotTex = kit.canvasTex(64, 64, (x, w, h) => {
      const cx = w / 2, cy = h / 2, r = w * 0.44;
      const g = x.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.62, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.86, 'rgba(255,255,255,0.4)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    });
    const arcMat = kit.track(new THREE.PointsMaterial({ color: '#ffe680', map: arcDotTex, alphaTest: 0.05, size: 0.28, sizeAttenuation: true, transparent: true, opacity: 0.92, depthWrite: false }));
    const arcPts = new THREE.Points(arcGeo, arcMat); arcPts.frustumCulled = false; root.add(arcPts);
    // the atlatl + dart in her throwing hand (chamfered with MIN_BEVEL = 0.025, box-projected wood UVs)
    const arm = new THREE.Group(); arm.position.set(HX - 0.32, ctx.gy(HX, HZ) + 1.2, HZ); root.add(arm);
    const atl = kit.mesh(mergeUV([
      pv(chamferBox(0.068, 0.056, 0.64, MIN_BEVEL), '#7a5230', 0, 0, 0.2, 0, 0, 0, 1, 1, 1, 0.05, 2.4),
      pv(chamferBox(0.065, 0.1, 0.08, MIN_BEVEL), '#5a3a1e', 0, 0.055, 0.5, 0, 0, 0, 1, 1, 1, 0.05, 2.4),
      pv(chamferBox(0.09, 0.088, 0.12, MIN_BEVEL), '#4a2a14', 0, 0, -0.08, 0, 0, 0, 1, 1, 1, 0.05, 2.4),
    ]), { mat: woodMat });
    arm.add(atl);
    const dartGeo = () => kit.mesh(mergeUV([
      pv(CYL(0.02, 0.02, 1.8, 6), '#9a7040', 0, 0, 0, Math.PI / 2, 0, 0, 1, 1, 1, 0.05, 2.2),
      pv(chamferBox(0.06, 0.06, 0.09, MIN_BEVEL), '#5a3a1e', 0, 0, 0.87, 0, 0, 0, 1, 1, 1, 0.04, 3.0),
      pv(spearPointGeo(MIN_BEVEL), '#e8e2d0', 0, 0, 1.0, 0, 0, 0, 1, 1, 1, 0.04, 3.0),
      pv(chamferBox(0.026, 0.11, 0.22, MIN_BEVEL * 0.6), '#d04a2a', 0, 0.04, -0.8, 0, 0, 0, 1, 1, 1, 0.05, 2.5),
      pv(chamferBox(0.11, 0.026, 0.22, MIN_BEVEL * 0.6), '#3a3a3a', 0, 0.0, -0.8, 0, 0, 0, 1, 1, 1, 0.05, 2.5),
    ]), { mat: woodMat });
    const held = dartGeo(); held.position.set(0, 0.06, 0.55); arm.add(held);
    let phase = 'aim', t = 0, ang = 0, pwr = 0, darts = DARTS, cur = 0, fly = null; const flown = []; let pend = null, pendingThrow = false;
    const rm = reducedMotion;
    const hitRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 24), kit.basic({ color: '#ffe680', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); hitRing.rotation.x = -Math.PI / 2; hitRing.visible = false; root.add(hitRing);
    let ringT = 0;
    const hideCues = () => { arcPts.visible = false; hitRing.visible = false; ringT = 0; };
    const tg = () => tgts[cur];
    const zoneFor = T => { const lo = (T.d - TOL - 5) / 13, hi = (T.d + TOL - 5) / 13; return [clamp(lo, 0, 1), clamp(hi, 0, 1)]; };
    const st = () => ctx.status('🎯 Target ' + Math.min(3, cur + 1) + '/3 · 🪶 Darts ' + darts);
    const updateArc = (dist, a, colorHex) => {
      const fx = HX - 0.32, fy = ctx.gy(HX, HZ) + 1.26, fz = HZ + 0.6;
      const ex = HX + Math.sin(a) * dist, ez = HZ + Math.cos(a) * dist, ey = ctx.gy(ex, ez) + 0.9;
      const arcH = 1.2 + Math.hypot(ex - fx, ez - fz) * 0.1;
      for (let i = 0; i < ARC_N; i++) {
        const k = i / (ARC_N - 1);
        arcPos[i * 3] = lerp(fx, ex, k);
        arcPos[i * 3 + 1] = lerp(fy, ey, k) + Math.sin(k * Math.PI) * arcH;
        arcPos[i * 3 + 2] = lerp(fz, ez, k);
      }
      arcGeo.attributes.position.needsUpdate = true;
      arcMat.color.set(colorHex);
      arcPts.visible = true;
    };
    ctx.placeHero(HX + 0.15, ctx.gy(HX, HZ), HZ - 0.1, 0);
    ctx.cam(HX + 1.5, ctx.gy(HX, HZ) + 2.7, HZ - 5.2, HX - 0.4, 0.9, HZ + 9, true);
    tgts.forEach((T, i) => T.glow.visible = i === 0);
    function doThrow() {
      if (phase !== 'power') return; pendingThrow = false;
      phase = 'throw'; t = 0; darts--; st(); ctx.meter(null); ctx.sfx('whoosh'); arcPts.visible = false;
      if (!rm() && ctx.feel && ctx.feel.startShake) ctx.feel.startShake(0.045, 0.025);
      const d = 5 + pwr * 13, a = ang, from = arm.localToWorld(new THREE.Vector3(0, 0.06, 0.6)); root.worldToLocal(from);
      const T = tg(); const along = (T.x - HX) * Math.sin(a) + (T.z - HZ) * Math.cos(a), lat = Math.abs(-(T.x - HX) * Math.cos(a) + (T.z - HZ) * Math.sin(a));
      const hit = lat < RAD && Math.abs(d - T.d) < TOL + 0.1;
      const end = hit ? new THREE.Vector3(HX + Math.sin(a) * (along - 0.2), T.g.position.y + 1.05, HZ + Math.cos(a) * (along - 0.2)) : new THREE.Vector3(HX + Math.sin(a) * d, 0, HZ + Math.cos(a) * d);
      if (!hit) end.y = ctx.gy(end.x, end.z) + 0.25;
      held.visible = false; const m = dartGeo(); root.add(m); m.position.copy(from);
      fly = { m, from, end, dur: 0.45 + from.distanceTo(end) * 0.028, k: 0, hit, T, arc: 1.2 + from.distanceTo(end) * 0.1 }; flown.push(m);
    }
    return {
      start() { st(); ctx.actLabel('Stop the aim'); ctx.prompt(isTouch(ctx) ? 'Tap to stop the aim line on the glowing target.' : 'Press E to stop the aim line on the glowing target.', 3.0); ctx.msg('Aim at target 1', 'info', 1.4); },
      bot(lose) {   // test autoplayer: when would a careful kid press? (lose: throws way off target)
        if (pend || fly) return {};
        const T = tg(); if (!T) return {};
        if (lose) return { press: phase === 'aim' ? Math.abs(ang - Math.atan2(T.x - HX, T.z - HZ)) > 0.25 : phase === 'power' };
        if (phase === 'aim') return { press: Math.abs(ang - Math.atan2(T.x - HX, T.z - HZ)) < 0.03 };
        if (phase === 'power') { const z = zoneFor(T); return { press: Math.abs(pwr - (z[0] + z[1]) / 2) < 0.03 }; }
        return {};
      },
      idle(dt) { t += dt; aimG.rotation.y = Math.sin(t * 1.3) * 0.3; arcPts.visible = false; },
      action() {
        if (phase === 'aim') { phase = 'power'; t = 0; pendingThrow = false; ctx.actLabel('Throw the dart'); ctx.prompt(isTouch(ctx) ? 'Tap to throw when the needle is in the green.' : 'Press E to throw when the needle is in the green.', 3.0); return; }
        if (phase === 'power') {
          const z = zoneFor(tg());
          if (!(pwr >= z[0] && pwr <= z[1]) && ctx.feel && ctx.feel.pressedWithin(0.15)) { pendingThrow = true; return; }
          doThrow();
        }
      },
      update(dt) {
        t += dt;
        if (pend) { pend.t -= dt; if (pend.t <= 0) { const f = pend.f; pend = null; f(); } }
        if (phase === 'aim') { const sw = SWEEP + (cur === 0 ? 0.6 : 0); ang = Math.sin(t * Math.PI * 2 / sw) * 0.42; aimG.rotation.y = ang; const T = tg(), len = clamp(T.d, 6, 15), aligned = Math.abs(ang - Math.atan2(T.x - HX, T.z - HZ)) < 0.08; aim.scale.y = len; tip.position.set(0, 0, len); T.glow.material.color.set(aligned ? '#ffe680' : '#3ee0b0'); aimMat.color.set(aligned ? '#3ee0b0' : '#ffe680'); updateArc(len, ang, aligned ? '#3ee0b0' : '#ffe680'); }
        if (phase === 'power') { const pw = PWR + (cur === 0 ? 0.4 : 0); pwr = 0.5 - 0.5 * Math.cos(t * Math.PI * 2 / pw); const z = zoneFor(tg()), inZ = pwr >= z[0] && pwr <= z[1]; ctx.meter(pwr, { zone: z, label: 'Power' }); arm.rotation.x = -0.4 * pwr; updateArc(5 + pwr * 13, ang, inZ ? '#3ee0b0' : '#ffad55'); if (pendingThrow) { if (inZ) doThrow(); else if (!(ctx.feel && ctx.feel.pressedWithin(0.15))) doThrow(); } }
        if (phase === 'throw' && fly) {
          fly.k = Math.min(1, fly.k + dt / fly.dur); const k = fly.k;
          const p = new THREE.Vector3().lerpVectors(fly.from, fly.end, k); p.y += Math.sin(k * Math.PI) * fly.arc;
          const q = new THREE.Vector3().lerpVectors(fly.from, fly.end, Math.min(1, k + 0.02)); q.y += Math.sin(Math.min(1, k + 0.02) * Math.PI) * fly.arc;
          fly.m.position.copy(p); if (k < 1) { const w = root.localToWorld(q.clone()); fly.m.lookAt(w); }
          arm.rotation.x = lerp(arm.rotation.x, 0.9, Math.min(1, dt * 14));
          if (k >= 1) {
            const f = fly; fly = null;
            if (f.hit) { f.T.hit = true; if (!rm()) { ringT = 0.45; hitRing.position.set(f.T.x, f.T.g.position.y + 0.09, f.T.z); hitRing.visible = true; hitRing.scale.setScalar(0.9); if (ctx.feel) { if (ctx.feel.startHitStop) ctx.feel.startHitStop(0.055); if (ctx.feel.startShake) ctx.feel.startShake(0.07, 0.045); } } kit.puff(f.end, '#e8d9a8', 10, { spread: 0.7, up: 1.2 }); ctx.msg(['Hit!', 'Great shot!', 'True!'][cur], 'good'); ctx.flash('good'); ctx.sfx('hit'); f.T.glow.visible = false; if (f.T.cue) f.T.cue.visible = false; cur++; }
            else { if (!rm() && ctx.feel && ctx.feel.startShake) ctx.feel.startShake(0.09, 0.06); kit.puff(f.end, '#b7a07a', 6, { spread: 0.4, up: 0.9 }); ctx.msg(Math.abs(5 + pwr * 13 - f.T.d) > TOL ? (5 + pwr * 13 < f.T.d ? 'Too short!' : 'Too far!') : 'Missed: aim closer!', 'bad'); ctx.flash('bad'); ctx.sfx('miss'); if (ctx.grace('The dart missed. Watch the glowing target — this first miss does not count.')) darts++; }
            pend = { t: 0.75, f: () => {
              if (cur >= 3) { hideCues(); return ctx.win('You hit all 3 targets with ' + (DARTS - darts) + ' darts.'); }
              if (darts <= 0) { hideCues(); return ctx.lose('Out of darts! You hit ' + cur + ' of 3 targets.'); }
              tgts.forEach((T, i) => { T.glow.visible = i === cur; if (T.cue) T.cue.visible = i === cur; }); held.visible = true; arm.rotation.x = 0; phase = 'aim'; t = 0; st(); ctx.actLabel('Stop the aim'); ctx.prompt(isTouch(ctx) ? 'Tap to stop the aim line on the glowing target.' : 'Press E to stop the aim line on the glowing target.', 2.6);
            } };
          }
        }
        if (ringT > 0) { ringT = Math.max(0, ringT - dt); const k = 1 - ringT / 0.45; hitRing.scale.setScalar(0.9 + k * 2.1); hitRing.material.opacity = (1 - k) * 0.9; if (ringT <= 0) hitRing.visible = false; }
        for (const T of tgts) if (T.glow.visible) T.glow.material.opacity = rm() ? 0.8 : 0.55 + 0.3 * Math.sin(performance.now() / 180);
      },
    };
  }
};
