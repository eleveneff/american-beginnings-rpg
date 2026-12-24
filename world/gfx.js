// world/gfx.js — adapted copy of /workspace/shared/graphics-kit/helpers/gfx.js (Princess Explorer v3.6.6), 2026-10-31.
// AB changes (see /workspace/abrpg-design/graphics-kit-review.md §2):
//  • own key 'americanBeginningsRPG_gfx' (never inside the progress save); button '#gfx-mode' lives in the walk HUD;
//  • Auto caps the pixel ratio at 1.5 (2 only in High); Low = one 1024 hard (PCF) sun shadow, no ink outlines, pixel ratio 1 (v2.6: shadows kept so props don't float);
//  • ACES tone mapping at a modest exposure ~0.98 with a cooler Ice Age sun (#ffe9d0), cool fill + hemisphere;
//  • follow-shadow box ±25 m, snapped to shadow texels (unchanged from the kit);
//  • adaptive DPR reports slow streaks to onSlow() so the world can offer Classic mode (never forced).
// v3.5.0: one sun vector for the shadow light, the sky disc and the sky bloom (elevation about 42°, was 56°: longer shadows read better; the 47 m offset is unchanged)
export const SUN_OFFSET = [30, 32, 19];
export const GFX_KEY = 'americanBeginningsRPG_gfx';
export function readGfxMode() { let m = 'auto'; try { m = localStorage.getItem(GFX_KEY) || 'auto'; } catch (e) { } return ['auto', 'high', 'low'].includes(m) ? m : 'auto'; }
export function createGfx({ THREE, renderer, scene, sun, hemi, getFocus, isTouch, toon, chars, sparks, onSlow, onApply }) {
  const rawDPR = window.devicePixelRatio || 1;
  const phone = !!(isTouch && isTouch()) || Math.min(screen.width || 9999, screen.height || 9999) < 600;
  const st = { mode: readGfxMode(), dpr: renderer.getPixelRatio(), cap: 1.5, floor: 0.75, acc: 0, n: 0, slowFor: 0, changes: 0, shadowSize: 2048, phone, shadows: true };

  // ---- 1: tone mapping + light rebalance (cooler than the kit's pastel castle)
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98;
  if (hemi) { hemi.color.set('#e4eefc'); hemi.groundColor.set('#9a8f74'); hemi.intensity = 1.1; }
  sun.color.set('#ffe9d0'); sun.intensity = 2.0;
  const fill = new THREE.DirectionalLight('#c9dcff', 0.4); fill.position.set(-30, 18, -25); scene.add(fill);

  // ---- 2: shadow box follows the hero
  const HALF = 25, OFF = new THREE.Vector3(...SUN_OFFSET);
  Object.assign(sun.shadow.camera, { left: -HALF, right: HALF, top: HALF, bottom: -HALF, near: 1, far: 110 });
  sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2.0;
  scene.add(sun.target);
  const texel = () => (2 * HALF) / st.shadowSize;
  function follow() {
    const f = getFocus(); if (!f) return;
    const s = texel(), x = Math.round(f.x / s) * s, z = Math.round(f.z / s) * s;
    sun.target.position.set(x, f.y || 0, z); sun.position.set(x + OFF.x, (f.y || 0) + OFF.y, z + OFF.z); sun.target.updateMatrixWorld();
  }
  function setShadowSize(n) {
    if (st.shadowSize === n && sun.shadow.mapSize.x === n) return; st.shadowSize = n; sun.shadow.mapSize.set(n, n);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  function setDPR(d) { d = Math.round(Math.max(st.floor, Math.min(st.cap, d)) * 100) / 100; if (d === st.dpr) return; st.dpr = d; renderer.setPixelRatio(d); renderer.setSize(window.innerWidth, window.innerHeight, false); st.changes++; }
  function setShadows(on) { st.shadows = on; renderer.shadowMap.enabled = on; sun.castShadow = on; }
  let degMode = null;
  // v4.1 (Gemini audit #7): materials only need a recompile when the shadow state they were built for changes (shadows on/off or the
  // shadow type). Before, every apply() and every Auto step re-flagged every material in the scene, so each one recompiled for nothing.
  let shadowKey = null;
  function recompile() { renderer.shadowMap.needsUpdate = true; const k = renderer.shadowMap.enabled + '|' + renderer.shadowMap.type; if (k === shadowKey) return; shadowKey = k; scene.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; }); }
  function apply() {
    if (st.mode === 'high') { st.cap = Math.min(rawDPR, 2); st.floor = st.cap; setShadows(true); setShadowSize(2048); sun.shadow.radius = 2.0; renderer.shadowMap.type = THREE.PCFShadowMap; }
    else if (st.mode === 'low') { st.cap = 1; st.floor = Math.min(1, rawDPR) * 0.75; setShadows(true); setShadowSize(1024); sun.shadow.radius = 1.0; renderer.shadowMap.type = THREE.PCFShadowMap; }   // v2.6: Low keeps one 1024 hard shadow (grounding); drops ink, extras, DPR
    else { st.cap = Math.min(rawDPR, 1.5); const tablet = !!(isTouch && isTouch()) && Math.min(window.innerWidth, window.innerHeight) >= 600; st.floor = Math.min(tablet ? 1.0 : 0.75, st.cap);   // v3.5.0: a standard iPad never drops below pixel ratio 1.0 (phones keep 0.75)
    setShadows(true); setShadowSize(phone ? 1024 : 2048); sun.shadow.radius = phone ? 1.5 : 2.0; renderer.shadowMap.type = THREE.PCFShadowMap; }
    // v2.3: a step-down sticks for this visit (coming back from a lesson panel used to reset it and re-run the slow ramp)
    st.dpr = renderer.getPixelRatio();   // the Classic background may have changed it behind our back
    if (degMode !== st.mode) { degMode = st.mode; st.deg = 0; setDPR(st.cap); } else if (st.mode === 'auto' && st.deg) { setDPR(st.floor); reDeg(); } else setDPR(st.cap);
    st.slowFor = 0; st.skip = 1; fxCache = null; wasPausedAuto = false; savedDeg = null;
    recompile();
    setEffects();
    inkT = 0;
    const b = document.getElementById('gfx-mode'); if (b) b.textContent = '✨ ' + ({ auto: 'Auto', high: 'High', low: 'Low' })[st.mode];
    if (onApply) onApply(st);
  }
  // v4.1 (audit #26): the motes and cloud roots are found once per apply() (a level build adds them) instead of a whole-scene traverse each step
  let fxCache = null;
  function fxRefs() { if (!fxCache || fxCache.some(o => !o.parent)) { fxCache = []; scene.traverse(o => { if (o.name === 'gfx-motes' || o.name === 'clouds') fxCache.push(o); }); } return fxCache; }
  function setEffects() {
    // v3.9.1: Auto also steps post effects (motes off at deg 1+) and can hide the cloud card at deg 3. Gameplay is unchanged.
    const motes = st.mode !== 'low' && !(st.deg >= 1);
    const clouds = !(st.deg >= 3);   // one merged card; only drop it at the last Auto step
    for (const o of fxRefs()) { if (o.name === 'gfx-motes') o.visible = motes; else o.visible = clouds; }
  }
  function reDeg() {
    if (st.deg >= 1) { renderer.shadowMap.type = THREE.PCFShadowMap; setShadowSize(1024); }
    if (st.deg >= 2) setShadows(false);
    if (st.deg >= 3) inkPass();
    setEffects();
  }
  let inkT = 0; const inkOn = () => st.mode !== 'low' && !(st.deg >= 3);
  // v4.1 (audit #7): the 1 s ink pass skips a character whose ink state and child count are unchanged; a state change, a forced
  // call (a rebuilt hero or new gear) or every 5th pass still does the full decorate, so new meshes always get their outline.
  let inkLast = null, inkFull = 0; const inkSeen = new WeakMap();
  function inkPass(force) { if (!toon || !chars) return; const on = inkOn(), full = force === true || on !== inkLast || --inkFull <= 0; if (full) { inkLast = on; inkFull = 5; }
    for (const c of chars()) { if (!c) continue; const sig = c.children.length; if (!full && inkSeen.get(c) === sig) continue; inkSeen.set(c, sig); if (on) toon.decorate(c, { width: 0.012, rimMin: 0.18 }); toon.setVisible(c, on); } }
  let wasPausedAuto = false, savedDeg = null;
  function frame(dt, pauseAuto) {
    follow(); if (sparks) sparks.step(dt || 0);
    inkT -= dt || 0; if (inkT <= 0) { inkT = 1; inkPass(); }
    if (pauseAuto) {
      if (!wasPausedAuto) { wasPausedAuto = true; savedDeg = st.deg || 0; st.acc = 0; st.n = 0; }
      return;   // v2.3: do not let isolated minigame frames degrade Auto DPR/deg or gfx-motes
    }
    if (wasPausedAuto) {
      wasPausedAuto = false;
      st.acc = 0; st.n = 0; st.slowFor = 0;
      st.skip = Math.max(st.skip || 0, 2);   // settle grace after Esc/Quit before judging Auto FPS again
      if (savedDeg !== null && (st.deg || 0) !== savedDeg) { st.deg = savedDeg; reDeg(); recompile(); }
      else setEffects();
      savedDeg = null;
      return;
    }
    if (!(dt > 0) || dt > 0.25) return;   // v2.3: a one-off stall (shader compile, tab switch) is not a slow device
    st.acc += dt; st.n++;
    if (st.acc < 1.5) return;
    const avg = st.acc / st.n, span = st.acc; st.acc = 0; st.n = 0;
    if (st.skip > 0) { st.skip--; return; }   // v2.3: let a change settle (recompiles) before judging it
    if (st.mode === 'auto') {
      if (avg > 1 / 40) setDPR(st.dpr - 0.25);
      else if (avg < 1 / 56 && st.dpr < st.cap) setDPR(st.dpr + 0.125);
      // v2.2: still slow at the DPR floor → step features down once each (hard shadows, no shadows, no ink); never back up in this visit.
      // v2.3: thresholds per step (24 / 13 / 10 fps) so a playable 13–24 fps keeps shadows and ink outlines.
      const need = [24, 13, 10][st.deg || 0];
      if ((st.deg || 0) < 3 && avg > 1 / need && st.dpr <= st.floor + 0.001) {
        st.deg = (st.deg || 0) + 1; reDeg(); st.skip = 1;
        recompile();
        st.changes++;
      }
    }
    // under 20 fps at the floor (or in Low / High) for 10 s → offer Classic once
    if (avg > 1 / 20 && st.dpr <= st.floor + 0.001) { st.slowFor += span; if (st.slowFor >= 10 && onSlow) { onSlow(1 / avg); st.slowFor = -1e9; } }
    else if (st.slowFor > 0) st.slowFor = 0;
  }
  function setMode(m) { st.mode = m; try { localStorage.setItem(GFX_KEY, m); } catch (e) { } apply(); }
  function cycle() { setMode(({ auto: 'high', high: 'low', low: 'auto' })[st.mode]); }
  function dispose() {
    if (fill.parent) fill.parent.remove(fill);
    if (sun.target && sun.target.parent) sun.target.parent.remove(sun.target);
    if (sun.shadow && sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    fxCache = null;
  }
  apply(); follow();
  function pauseAuto() {
    if (!wasPausedAuto) { wasPausedAuto = true; savedDeg = st.deg || 0; }
    st.acc = 0; st.n = 0; st.slowFor = 0;
  }
  return { frame, pauseAuto, inkPass: () => inkPass(true), setEffects, setMode, cycle, follow, dispose, st, fill, apply, get mode() { return st.mode; }, get dpr() { return renderer.getPixelRatio(); } };
}
