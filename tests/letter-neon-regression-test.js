#!/usr/bin/env node
/**
 * JOH-160 Winter Mission Toboggan (Neon Night) regression test — zero-browser Node.
 * Covers:
 *   1. Toggle & localStorage fallback (working, missing, throwing getItem, throwing setItem)
 *   2. Color restore precision (cloned THREE.Color for lights, renderer clear color, snow, slopeLab)
 *   3. Chute cyan/magenta edge enhancement (+0 extra draws, emissiveMap wired, FrontSide)
 *   4. Close-view trail brightness/width dial-down
 *   5. #mg-card letter-intro class cleanup on card()/hideCard()
 *   6. Runtime slope label test: executes letter.js build()/update() with arena offset z=-64, verifies visible true -> false -> true on retry
 *   7. Full lifecycle: natural end, mid-slide exit, failed run, and 5 retry enter/exit cycles
 *   8. Phone-portrait #topbar .chip >= 48px CSS check
 *   9. Locked content/s9.js SHA-256 unchanged
 *
 * Note: Physical iPad 1194x834 visual & touch verification remains hardware-only.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const LOCKED_S9 = '0400848b0814cc11171a80c7ef131f0b2cebb39c6f81cfee7595937dcbe8cdad';

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }

function makeMockThree() {
  class Color {
    constructor(r = 1, g = 1, b = 1) {
      this.isColor = true;
      if (g === undefined && b === undefined && typeof r === 'number') {
        this.setHex(r);
      } else if (typeof r === 'string') {
        const hex = parseInt(r.replace('#', ''), 16);
        this.setHex(Number.isFinite(hex) ? hex : 0xffffff);
      } else {
        this.r = r; this.g = g; this.b = b;
      }
    }
    setHex(h) {
      this.r = ((h >> 16) & 255) / 255;
      this.g = ((h >> 8) & 255) / 255;
      this.b = (h & 255) / 255;
      return this;
    }
    getHex() {
      const r = Math.max(0, Math.min(255, Math.round(this.r * 255)));
      const g = Math.max(0, Math.min(255, Math.round(this.g * 255)));
      const b = Math.max(0, Math.min(255, Math.round(this.b * 255)));
      return (r << 16) | (g << 8) | b;
    }
    clone() { return new Color(this.r, this.g, this.b); }
    copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
    multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; }
  }
  class Vector3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    clone() { return new Vector3(this.x, this.y, this.z); }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
    applyMatrix4() { return this; }
  }
  class Quaternion {
    constructor() { this.x = 0; this.y = 0; this.z = 0; this.w = 1; }
    copy(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; }
  }
  class Object3D {
    constructor() {
      this.position = new Vector3();
      this.rotation = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
      this.quaternion = new Quaternion();
      this.scale = { x: 1, y: 1, z: 1, set(x, y, z) { this.x = x; this.y = y; this.z = z; }, setScalar(s) { this.x = this.y = this.z = s; } };
      this.children = [];
      this.parent = null;
      this.visible = true;
      this.matrix = {};
      this.matrixWorld = {};
    }
    add(c) { this.children.push(c); c.parent = this; }
    remove(c) { this.children = this.children.filter((x) => x !== c); if (c.parent === this) c.parent = null; }
    updateMatrix() {}
    traverse(fn) { fn(this); for (const c of this.children) if (c.traverse) c.traverse(fn); }
  }
  class BufferAttribute {
    constructor(arr, itemSize) { this.array = arr; this.itemSize = itemSize; this.needsUpdate = false; }
  }
  let disposedGeos = 0, disposedMats = 0, disposedTex = 0;
  class BufferGeometry {
    constructor() { this.attributes = {}; this.disposed = false; }
    setAttribute(k, v) { this.attributes[k] = v; }
    setIndex(idx) { this.index = idx; }
    rotateX() { return this; }
    dispose() { if (!this.disposed) { this.disposed = true; disposedGeos++; } }
  }
  class PlaneGeometry extends BufferGeometry { constructor(w, h) { super(); this.w = w; this.h = h; } }
  class BoxGeometry extends BufferGeometry {}
  class BaseMaterial {
    constructor(opts = {}) {
      Object.assign(this, opts);
      if (this.color && typeof this.color === 'number') this.color = new Color(this.color);
      else if (this.color && typeof this.color === 'string') this.color = new Color(this.color);
      else if (!this.color) this.color = new Color(0xffffff);
      if (typeof this.emissive === 'number') this.emissive = new Color(this.emissive);
      this.disposed = false;
      this.needsUpdate = false;
    }
    dispose() { if (!this.disposed) { this.disposed = true; disposedMats++; } }
  }
  class MeshLambertMaterial extends BaseMaterial {}
  class MeshBasicMaterial extends BaseMaterial {}
  class MeshPhongMaterial extends BaseMaterial {}
  class Mesh extends Object3D {
    constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; }
  }
  class InstancedMesh extends Mesh {
    constructor(geo, mat, count) {
      super(geo, mat);
      this.count = count;
      this.instanceMatrix = { needsUpdate: false };
      this.instanceColor = { needsUpdate: false };
    }
    setMatrixAt() {}
    setColorAt() {}
  }
  class Fog { constructor(color, near, far) { this.color = color; this.near = near; this.far = far; } }
  class CanvasTexture {
    constructor(canvas) {
      this.image = canvas;
      this.wrapS = 0; this.wrapT = 0;
      this.repeat = { x: 1, y: 1, set(x, y) { this.x = x; this.y = y; } };
      this.needsUpdate = false;
      this.disposed = false;
    }
    dispose() { if (!this.disposed) { this.disposed = true; disposedTex++; } }
  }
  return {
    Color, Vector3, Quaternion, Object3D, BufferAttribute, BufferGeometry,
    PlaneGeometry, BoxGeometry, MeshLambertMaterial, MeshBasicMaterial,
    MeshPhongMaterial, Mesh, InstancedMesh, Fog, CanvasTexture,
    FrontSide: 0, DoubleSide: 2, AdditiveBlending: 2, MixOperation: 1,
    ClampToEdgeWrapping: 1001, RepeatWrapping: 1000,
    EquirectangularReflectionMapping: 303, SRGBColorSpace: 'srgb',
    stats: () => ({ disposedGeos, disposedMats, disposedTex })
  };
}

function loadNeonModules(opts = {}) {
  const ops = [];
  const makeCtx2D = () => ({
    fillStyle: '',
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect(x, y, w, h) { ops.push({ fillStyle: this.fillStyle, x, y, w, h }); }
  });
  const doc = opts.document || {
    createElement(tag) {
      if (tag === 'canvas') return { width: 512, height: 512, getContext: () => makeCtx2D() };
      return {
        type: '', id: '', className: '', textContent: '',
        attrs: {},
        setAttribute(k, v) { this.attrs[k] = v; },
        addEventListener() {}
      };
    },
    getElementById: () => null
  };
  const sandbox = {
    console,
    Math,
    Object,
    Array,
    Float32Array,
    Number,
    Boolean,
    document: doc
  };
  if ('localStorage' in opts) sandbox.localStorage = opts.localStorage;
  vm.createContext(sandbox);

  const fxSrc = read('world/minigames/neon-fx.js').replace(/export\s+/g, '');
  vm.runInContext(fxSrc, sandbox, { filename: 'neon-fx.js' });

  let neonSrc = read('world/minigames/letter-neon.js')
    .replace(/import\s*\{[^}]+\}\s*from\s*'\.\/neon-fx\.js';/, '')
    .replace(/export\s+/g, '');
  vm.runInContext(neonSrc, sandbox, { filename: 'letter-neon.js' });

  return { mod: sandbox, ops };
}

function makeLightScene(THREE) {
  const host = new THREE.Object3D();
  host.fog = new THREE.Fog(0xa9b6c6, 10, 80);
  host.background = new THREE.Color(0xa9b6c6);
  // Intentionally sub-8-bit precision float RGB values (cannot round-trip cleanly via 8-bit hex)
  const hemi = new THREE.Object3D();
  hemi.isLight = true; hemi.isHemisphereLight = true;
  hemi.color = new THREE.Color(0.50123, 0.70345, 0.90567);
  hemi.groundColor = new THREE.Color(0.20111, 0.30222, 0.40333);
  hemi.intensity = 0.92;
  const dir = new THREE.Object3D();
  dir.isLight = true; dir.isDirectionalLight = true;
  dir.color = new THREE.Color(0.88123, 0.84234, 0.79345);
  dir.intensity = 1.35;
  host.add(hemi);
  host.add(dir);
  return { host, hemi, dir };
}

function makeRenderer(THREE) {
  let clearColor = new THREE.Color(0.12345, 0.23456, 0.34567);
  let clearAlpha = 0.85;
  return {
    toneMapping: 4,
    toneMappingExposure: 1.15,
    shadowMap: { enabled: true },
    getClearColor(target) { return target.copy(clearColor); },
    getClearAlpha() { return clearAlpha; },
    setClearColor(c, a) {
      clearColor = (c && typeof c === 'object' && c.isColor) ? c.clone() : new THREE.Color(c);
      clearAlpha = a;
    },
    peekClear: () => ({ color: clearColor, alpha: clearAlpha })
  };
}

function makeSpec(THREE, root) {
  const origGeo = new THREE.BoxGeometry();
  const origMat = new THREE.MeshLambertMaterial({ color: 0xe6eef6 });
  const packedRun = new THREE.Mesh(origGeo, origMat);
  packedRun.name = 'letter-packed-run';
  packedRun.position.set(0, 0.045, 45);
  root.add(packedRun);

  const stumpMat = new THREE.MeshLambertMaterial({ color: 0x5a3e24 });
  const stumpMeshes = [0, 1].map(() => { const m = new THREE.Mesh(origGeo, stumpMat); root.add(m); return m; });

  const snow = new THREE.Object3D();
  snow.material = { color: new THREE.Color(0.95123, 0.96234, 0.97345), size: 0.26 };
  const slopeLab = new THREE.Object3D();
  slopeLab.material = { color: new THREE.Color(0.98123, 0.92234, 0.80345) };

  return {
    spec: { SL0: 33, SL1: 57, STUMPS: [], packedRun, stumpMeshes, snow, slopeLab },
    origGeo, origMat, stumpMat
  };
}

let fails = 0;
function check(name, fn) {
  try { fn(); console.log('  ok -', name); }
  catch (err) { fails++; console.error('  FAIL -', name, err && err.message ? err.message : err); }
}

console.log('=== JOH-160 letter-neon regression test ===');

check('1. localStorage fallback works when missing, throwing getItem, or throwing setItem', () => {
  // Missing localStorage
  {
    const { mod } = loadNeonModules({});
    assert.strictEqual(mod.neonNightOn(), false);
    mod.setNeonNight(true);
    assert.strictEqual(mod.neonNightOn(), true);
    mod.setNeonNight(false);
    assert.strictEqual(mod.neonNightOn(), false);
  }
  // Throwing getItem
  {
    const ls = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); } };
    const { mod } = loadNeonModules({ localStorage: ls });
    assert.strictEqual(mod.neonNightOn(), false);
    mod.setNeonNight(true);
    assert.strictEqual(mod.neonNightOn(), true);
  }
  // Throwing setItem (QuotaExceededError) while getItem returns null
  {
    const ls = { getItem: () => null, setItem() { throw new Error('QuotaExceededError'); } };
    const { mod } = loadNeonModules({ localStorage: ls });
    assert.strictEqual(mod.neonNightOn(), false);
    mod.setNeonNight(true);
    assert.strictEqual(mod.neonNightOn(), true);
  }
  // Working localStorage persists across fresh toggles
  {
    const store = {};
    const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
    const { mod } = loadNeonModules({ localStorage: ls });
    mod.setNeonNight(true);
    assert.strictEqual(store['americanBeginningsRPG_letterNeonNight'], '1');
    assert.strictEqual(mod.neonNightOn(), true);
    mod.setNeonNight(false);
    assert.strictEqual(store['americanBeginningsRPG_letterNeonNight'], '0');
    assert.strictEqual(mod.neonNightOn(), false);
  }
});

check('2. Color restore preserves float RGB precision for lights, clear color, snow, slopeLab', () => {
  const THREE = makeMockThree();
  const { mod } = loadNeonModules({ localStorage: undefined });
  const root = new THREE.Object3D();
  const { host, hemi, dir } = makeLightScene(THREE);
  const renderer = makeRenderer(THREE);
  const { spec } = makeSpec(THREE, root);

  const origHemiR = hemi.color.r, origHemiG = hemi.color.g, origHemiB = hemi.color.b;
  const origGroundR = hemi.groundColor.r, origGroundG = hemi.groundColor.g, origGroundB = hemi.groundColor.b;
  const origDirR = dir.color.r, origDirG = dir.color.g, origDirB = dir.color.b;
  const origClear = renderer.peekClear().color.clone();
  const origSnowR = spec.snow.material.color.r;
  const origLabR = spec.slopeLab.material.color.r;

  const neon = mod.startLetterNeon({ THREE, root, renderer, L: { lvl: { scene: host }, cam: null } }, spec);
  assert.notStrictEqual(hemi.color.r, origHemiR, 'neon must restyle hemi light');
  neon.stop();

  assert.strictEqual(hemi.color.r, origHemiR, 'hemi color.r exact float restored');
  assert.strictEqual(hemi.color.g, origHemiG, 'hemi color.g exact float restored');
  assert.strictEqual(hemi.color.b, origHemiB, 'hemi color.b exact float restored');
  assert.strictEqual(hemi.groundColor.r, origGroundR, 'hemi groundColor.r exact float restored');
  assert.strictEqual(hemi.groundColor.g, origGroundG, 'hemi groundColor.g exact float restored');
  assert.strictEqual(hemi.groundColor.b, origGroundB, 'hemi groundColor.b exact float restored');
  assert.strictEqual(dir.color.r, origDirR, 'dir color.r exact float restored');
  assert.strictEqual(dir.color.g, origDirG, 'dir color.g exact float restored');
  assert.strictEqual(dir.color.b, origDirB, 'dir color.b exact float restored');
  assert.strictEqual(renderer.peekClear().color.r, origClear.r, 'renderer clear color.r exact float restored');
  assert.strictEqual(renderer.peekClear().color.g, origClear.g, 'renderer clear color.g exact float restored');
  assert.strictEqual(renderer.peekClear().color.b, origClear.b, 'renderer clear color.b exact float restored');
  assert.strictEqual(renderer.peekClear().alpha, 0.85, 'renderer clear alpha restored');
  assert.strictEqual(spec.snow.material.color.r, origSnowR, 'snow color.r exact float restored');
  assert.strictEqual(spec.slopeLab.material.color.r, origLabR, 'slopeLab color.r exact float restored');
});

check('3. Chute edges enhanced with emissiveMap cyan/magenta rails (+0 extra draws)', () => {
  const THREE = makeMockThree();
  const { mod, ops } = loadNeonModules({});
  const root = new THREE.Object3D();
  const { host } = makeLightScene(THREE);
  const { spec } = makeSpec(THREE, root);
  const countBefore = root.children.length;

  const neon = mod.startLetterNeon({ THREE, root, L: { lvl: { scene: host } } }, spec);
  assert.strictEqual(spec.packedRun.name, 'letter-neon-chute');
  assert.ok(spec.packedRun.material.emissiveMap, 'emissiveMap wired on chute material');
  assert.strictEqual(spec.packedRun.material.shininess, 64);
  assert.ok(ops.some((o) => o.fillStyle === '#3cf6ff' && o.w >= 12), 'crisp cyan rail painted');
  assert.ok(ops.some((o) => o.fillStyle === '#ff3dce' && o.w >= 12), 'crisp magenta rail painted');
  // Chute itself adds 0 extra meshes (only fx.trail + fx.sparks added by neon-fx)
  assert.strictEqual(root.children.length - countBefore, 2, 'only trail + sparks added (+0 chute draws)');
  neon.stop();
});

check('4. Trail glow dialed down for close-view history caption readability', () => {
  const THREE = makeMockThree();
  const { mod } = loadNeonModules({});
  const root = new THREE.Object3D();
  const { host } = makeLightScene(THREE);
  const { spec } = makeSpec(THREE, root);

  const neon = mod.startLetterNeon({ THREE, root, L: { lvl: { scene: host } } }, spec);
  assert.ok(neon.fx.trail.material.opacity <= 0.4, 'trail opacity dialed down (got ' + neon.fx.trail.material.opacity + ')');
  assert.ok(neon.fx.theme.trailWidth <= 1.0, 'trailWidth slimmed (got ' + neon.fx.theme.trailWidth + ')');
  neon.stop();
});

check('5. #mg-card letter-intro class is cleared on card() and hideCard()', () => {
  const idx = read('world/minigames/index.js');
  assert.ok(
    idx.includes("function card(html, btns) {\n  const c = $('mg-card'); c.hidden = false; c.classList.remove('letter-intro');"),
    'card() clears letter-intro before rendering pause/win/loss/gate cards'
  );
  assert.ok(
    idx.includes("function hideCard() { const c = $('mg-card'); c.hidden = true; c.classList.remove('letter-intro');"),
    'hideCard() clears letter-intro when closing card'
  );
  assert.ok(
    idx.includes("$('mg-card').classList.toggle('letter-intro', !!m.neonNight);"),
    'intro() still toggles letter-intro on for Winter Mission'
  );
});

check('6. Slope label hides at runtime once arena-local camera passes SL0 - 0.5 (and resets on retry)', () => {
  const THREE = makeMockThree();
  class PointsMaterial extends THREE.MeshBasicMaterial {}
  class Points extends THREE.Object3D {
    constructor(geo, mat) { super(); this.geometry = geo; this.material = mat; }
  }
  THREE.PointsMaterial = PointsMaterial;
  THREE.Points = Points;

  const makeMockKit = (labels) => ({
    label(text) {
      const lab = new THREE.Object3D();
      lab.text = text;
      lab.material = { color: new THREE.Color(0xffffff) };
      labels.push(lab);
      return lab;
    },
    mesh() { return new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial({})); },
    clutter() {},
    puff() {},
    canvasTex() { return new THREE.CanvasTexture({ width: 16, height: 16 }); },
    track(x) { return x; }
  });

  const runLetterWithArena = (arenaPos, camWorldZ) => {
    const labels = [];
    const root = new THREE.Object3D();
    root.position.set(arenaPos[0], arenaPos[1], arenaPos[2]);
    root.worldToLocal = (v) => new THREE.Vector3(v.x - root.position.x, v.y - root.position.y, v.z - root.position.z);

    const cam = { position: new THREE.Vector3(arenaPos[0], 3.2, camWorldZ), fov: 58 };
    const sceneObj = new THREE.Object3D();
    sceneObj.background = new THREE.Color(0x000000);

    const ctx = {
      kit: makeMockKit(labels),
      root,
      easy: false,
      master: false,
      L: { cam, lvl: { scene: sceneObj } },
      isolate() {},
      portrait: () => false,
      cam(x, y, z) { cam.position.set(arenaPos[0] + x, y, arenaPos[2] + z); },
      setFov(f) { cam.fov = f; },
      roll() {},
      placeHero() {},
      status() {},
      msg() {},
      actLabel() {},
      prompt() {},
      meter() {},
      flash() {},
      sfx() {},
      miss() {},
      grace: () => false,
      win() {},
      lose() {},
      gate: () => false,
      rnd: () => 0.5,
      rm: () => false,
      feel: { startShake() {}, startHitStop() {} }
    };

    const letterSrc = read('world/minigames/letter.js')
      .replace(/^import[\s\S]*?;/gm, '')
      .replace(/export\s+default\s+/, 'globalThis.__letterDef = ');
    const sandbox = {
      console, Math, Object, Array, Float32Array, Number, Boolean,
      THREE,
      P: (...a) => a,
      BOX: (...a) => a,
      CYL: (...a) => a,
      SPH: (...a) => a,
      CONE: (...a) => a,
      clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
      lerp: (a, b, t) => a + (b - a) * t,
      person: () => { const p = new THREE.Object3D(); p.userData = { armR: new THREE.Object3D() }; return p; },
      tuftGeo: () => new THREE.BufferGeometry(),
      rockGeo: () => new THREE.BufferGeometry(),
      rng: () => () => 0.5,
      isTouch: () => false,
      chasePose: () => ({ x: 0, y: 2.9, z: -6.2, lx: 0, ly: 0.7, lz: 9, fov: 58 }),
      turnRoll: () => 0,
      makeToboggan: () => new THREE.Object3D(),
      makeSpeedLines: () => ({ update() {} }),
      makeSpray: () => ({ step() {} }),
      makeSpring: () => ({ step: () => 0 }),
      neonNightOn: () => false,
      startLetterNeon: () => ({ burst() {}, update() {}, stop() {} }),
      globalThis: null
    };
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(letterSrc, sandbox, { filename: 'letter.js' });

    const game = sandbox.__letterDef.build(ctx);
    const slopeLab = labels.find((l) => l.text && l.text.includes('Toboggan Slope'));
    assert.ok(slopeLab, 'slopeLab label created by letter.js build()');
    return { game, slopeLab, ctx, cam, arenaPos };
  };

  // Real Winter Mission arena offset from world/minigames/index.js: arena: [-14, -64, 0]
  const arena = [-14, 0, -64];
  const { game, slopeLab, ctx, cam } = runLetterWithArena(arena, -40);
  assert.strictEqual(slopeLab.visible, true, 'slopeLab starts visible on build');

  // Step 1: camera before SL0 - 0.5 (world z = -40 -> local z = 24 < 32.5)
  game.update(0.016, { x: 0 });
  assert.strictEqual(slopeLab.visible, true, 'slopeLab stays visible before passing SL0 (local z < 32.5)');

  // Step 2: walk/advance past SL0 so camSet() places camera at local z >= 32.5
  // Override cam() temporarily to mimic live mid-slide world z = -28.55 (local z = 35.45) from review
  ctx.cam = () => { cam.position.set(-14, 2.9, -28.55); };
  game.update(0.016, { x: 0 });
  assert.strictEqual(slopeLab.visible, false, 'slopeLab hides once arena-local camZ (35.45) >= SL0 - 0.5 (32.5)');

  // Step 3: dispose and rebuild (retry) -> slopeLab is visible again
  game.dispose();
  const retry = runLetterWithArena(arena, -40);
  assert.strictEqual(retry.slopeLab.visible, true, 'slopeLab resets to visible=true on retry build');
  retry.game.update(0.016, { x: 0 });
  assert.strictEqual(retry.slopeLab.visible, true, 'slopeLab visible before slope on retry');
  retry.game.dispose();
});

check('7. Five retry enter/exit cycles & mid-slide exit clean up cleanly (JOH-144 standard)', () => {
  const THREE = makeMockThree();
  const { mod } = loadNeonModules({});
  const root = new THREE.Object3D();
  const { host } = makeLightScene(THREE);
  const renderer = makeRenderer(THREE);
  const { spec, origGeo, origMat, stumpMat } = makeSpec(THREE, root);
  const baseChildren = root.children.length;

  for (let cycle = 1; cycle <= 5; cycle++) {
    const neon = mod.startLetterNeon({ THREE, root, renderer, L: { lvl: { scene: host } } }, spec);
    neon.burst(0, 0.4, 34, 'boost');
    neon.update(0.016, { x: 0, y: 0.12, z: 34, yaw: 0, speed: 6, speed01: 0.55, time: cycle * 0.1, quiet: false });
    // Calling stop() twice simulates mid-slide exit followed by dispose()
    neon.stop();
    neon.stop();
    assert.strictEqual(root.children.length, baseChildren, 'cycle ' + cycle + ': no leaked scene children');
    assert.strictEqual(spec.packedRun.geometry, origGeo, 'cycle ' + cycle + ': packedRun geometry restored');
    assert.strictEqual(spec.packedRun.material, origMat, 'cycle ' + cycle + ': packedRun material restored');
    assert.strictEqual(spec.packedRun.name, 'letter-packed-run', 'cycle ' + cycle + ': packedRun name restored');
    assert.strictEqual(spec.stumpMeshes[0].material, stumpMat, 'cycle ' + cycle + ': stump material restored');
    assert.strictEqual(renderer.toneMappingExposure, 1.15, 'cycle ' + cycle + ': exposure restored');
  }
  const st = THREE.stats();
  assert.ok(st.disposedGeos >= 5, 'chute geometries disposed across 5 cycles (got ' + st.disposedGeos + ')');
  assert.ok(st.disposedTex >= 10, 'track/env textures disposed across 5 cycles (got ' + st.disposedTex + ')');
});

check('8. Natural end & failed-run paths wired to stopNeon() cleanly in letter.js', () => {
  const letter = read('world/minigames/letter.js');
  // Mid-slide exit & natural end at SL1
  assert.ok(letter.includes('if (pz >= SL1) { phase = \'walk\'; sled.visible = false; for (const m of stumpMeshes) m.visible = false; sv = 0; sx = 0; stopNeon();'), 'natural slide end stops neon');
  // Failed run & dispose()
  assert.ok(letter.includes('dispose() { stopNeon(); if (sc) sc.background = oldBg; }'), 'dispose() stops neon on failed run / exit');
  assert.ok(letter.includes('if (miss >= MISS && !ended)'), 'failed run triggers lose cleanly');
});

check('9. Phone-portrait #topbar .chip min-height is >= 48px', () => {
  const css = read('style.css');
  const m = css.match(/@media \(max-width:600px\)\{[\s\S]*?#topbar \.chip\{([^}]+)\}/);
  assert.ok(m, 'found @media (max-width:600px) #topbar .chip rule');
  const mh = m[1].match(/min-height:\s*(\d+)px/);
  assert.ok(mh && Number(mh[1]) >= 48, 'expected #topbar .chip min-height >= 48px, got ' + (mh ? mh[0] : 'none'));
});

check('10. content/s9.js SHA-256 stays locked', () => {
  assert.strictEqual(sha256(fs.readFileSync(path.join(ROOT, 'content/s9.js'))), LOCKED_S9);
});

if (fails) {
  console.error('LETTER NEON REGRESSION TEST FAILED (' + fails + ')');
  process.exit(1);
}
console.log('LETTER NEON REGRESSION TEST PASSED (10/10; note: physical iPad 1194x834 remains hardware-only)');
