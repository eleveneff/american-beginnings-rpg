// Optional Neon Night skin for Washington's Winter Mission toboggan.
// Visuals only: same course, collisions, timing, rewards, and history text.
// neon-fx.js is the Captain Adventure module (source SHA in that file's header).
import { createNeonFx, createNeonTheme, makeNeonTrackTexture, makeNeonEnvMap } from './neon-fx.js';

export const NEON_KEY = 'americanBeginningsRPG_letterNeonNight';

let memNeonNight = false;
let memFallback = false;

export function neonNightOn() {
  if (memFallback) return memNeonNight;
  try {
    if (typeof localStorage !== 'undefined' && localStorage) {
      return localStorage.getItem(NEON_KEY) === '1';
    }
  } catch (e) {
    memFallback = true;
    return memNeonNight;
  }
  return memNeonNight;
}

export function setNeonNight(on) {
  memNeonNight = !!on;
  try {
    if (typeof localStorage !== 'undefined' && localStorage) {
      localStorage.setItem(NEON_KEY, memNeonNight ? '1' : '0');
      memFallback = false;
    } else {
      memFallback = true;
    }
  } catch (e) {
    memFallback = true;
  }
}

export function attachNeonNightToggle() {
  const card = document.getElementById('mg-card');
  if (!card || card.hidden) return;
  const box = card.querySelector('.in');
  const btns = card.querySelector('.btns');
  if (!box || !btns || document.getElementById('mg-neon-night')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'mg-neon-night';
  btn.className = 'mg-neon';
  const paint = () => {
    const on = neonNightOn();
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.textContent = on ? 'Neon Night ✨ On' : 'Neon Night ✨ Off';
  };
  paint();
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    setNeonNight(!neonNightOn());
    paint();
  });
  box.insertBefore(btn, btns);
  card.classList.add('letter-intro');
}

function saveColor(c) {
  if (!c) return null;
  if (typeof c.clone === 'function') return c.clone();
  return typeof c.getHex === 'function' ? c.getHex() : null;
}

function restoreColor(target, saved) {
  if (!target || saved == null) return;
  if (typeof saved === 'object' && typeof target.copy === 'function') target.copy(saved);
  else if (typeof target.setHex === 'function') target.setHex(saved);
}

function saveLights(scene) {
  const saved = [];
  if (!scene) return saved;
  scene.traverse((o) => {
    if (!o || !o.isLight) return;
    saved.push({
      o,
      color: saveColor(o.color),
      ground: saveColor(o.groundColor),
      intensity: o.intensity
    });
  });
  return saved;
}

function restoreLights(saved) {
  for (const s of saved) {
    if (!s.o) continue;
    restoreColor(s.o.color, s.color);
    restoreColor(s.o.groundColor, s.ground);
    if (s.intensity != null) s.o.intensity = s.intensity;
  }
}

function boostChuteEdges(trackTex) {
  const img = trackTex && trackTex.image;
  if (!img || typeof img.getContext !== 'function') return;
  const g = img.getContext('2d');
  if (!g) return;
  const w = img.width || 512;
  const h = img.height || 512;
  // Soft cyan/magenta outer glow + crisp inner rails so chute edges read clearly (+0 draws).
  g.fillStyle = 'rgba(60, 246, 255, 0.35)';
  g.fillRect(0, 0, 34, h);
  g.fillStyle = '#3cf6ff';
  g.fillRect(8, 0, 14, h);
  g.fillStyle = 'rgba(255, 61, 206, 0.35)';
  g.fillRect(w - 34, 0, 34, h);
  g.fillStyle = '#ff3dce';
  g.fillRect(w - 22, 0, 14, h);
  trackTex.needsUpdate = true;
}

export function startLetterNeon(ctx, spec) {
  const THREE = ctx.THREE;
  const root = ctx.root;
  const host = (ctx.L && ctx.L.lvl && ctx.L.lvl.scene) || null;
  const camera = ctx.L && ctx.L.cam;
  const renderer = ctx.renderer || null;
  const packedRun = spec.packedRun;
  const stumpMeshes = spec.stumpMeshes || [];
  const snow = spec.snow;
  const slopeLab = spec.slopeLab;
  const lights = saveLights(host);
  const savedHost = host ? { fog: host.fog, background: host.background } : null;
  const savedExposure = renderer ? renderer.toneMappingExposure : null;
  const savedClear = renderer && typeof renderer.getClearColor === 'function' && THREE.Color
    ? {
        color: renderer.getClearColor(new THREE.Color()),
        alpha: typeof renderer.getClearAlpha === 'function' ? renderer.getClearAlpha() : 1
      }
    : null;
  const savedRunMat = packedRun ? packedRun.material : null;
  const savedRunGeo = packedRun ? packedRun.geometry : null;
  const savedRunPos = packedRun ? packedRun.position.clone() : null;
  let chuteGeo = null;
  const savedSnow = snow && snow.material ? { color: saveColor(snow.material.color), size: snow.material.size } : null;
  const savedLab = slopeLab && slopeLab.material ? { color: saveColor(slopeLab.material.color) } : null;
  const stumpSaved = stumpMeshes.map((m) => ({ m, mat: m.material }));

  const theme = createNeonTheme({ fogNear: 42, fogFar: 160, exposure: 1.0, trailWidth: 0.95, streakCount: 1, sparkCount: 36 });
  const fx = createNeonFx({ THREE, scene: root, camera, renderer, theme, streaks: false });
  fx.enter();
  // Dial down close-view trail glow so the history caption remains readable.
  if (fx.trail && fx.trail.material) {
    fx.trail.material.opacity = 0.34;
    if (fx.trail.material.color && typeof fx.trail.material.color.setHex === 'function') {
      fx.trail.material.color.setHex(0x28b8cc);
    }
  }
  if (host) {
    host.fog = new THREE.Fog(theme.palette.fog, theme.fogNear, theme.fogFar);
    host.background = new THREE.Color(theme.palette.zenith);
  }
  if (host) fx.restyleLights(host);

  const trackTex = makeNeonTrackTexture(THREE);
  if (trackTex) {
    trackTex.repeat.set(1, 8);
    boostChuteEdges(trackTex);
    trackTex.needsUpdate = true;
  }
  const envMap = makeNeonEnvMap(THREE);
  // Dim glass center with emissiveMap cyan/magenta edge rails (+0 extra draws).
  if (packedRun) {
    packedRun.material = fx.glossyFloorMaterial({
      color: 0x3b587a,
      map: trackTex || null,
      envMap: envMap || null,
      reflectivity: 0.42,
      shininess: 64,
      specular: 0x3a88aa,
      emissive: 0xffffff,
      emissiveIntensity: 0.72
    });
    if (trackTex) {
      packedRun.material.emissiveMap = trackTex;
      packedRun.material.needsUpdate = true;
    }
    // Box UVs hide the CA lane lips. A plane maps the cyan/magenta edges onto the chute.
    chuteGeo = new THREE.PlaneGeometry(5.2, spec.SL1 - spec.SL0);
    chuteGeo.rotateX(-Math.PI / 2);
    packedRun.geometry = chuteGeo;
    packedRun.position.set(0, 0.062, (spec.SL0 + spec.SL1) / 2);
    packedRun.name = 'letter-neon-chute';
  }

  // Cyan/magenta edge glow lives in the CA track texture lips, so the ride stays inside +5% draws.
  const glowMat = fx.emissiveMaterial({ color: 0xffd24a, emissive: 0xffd24a, emissiveIntensity: 0.85, side: THREE.FrontSide });
  stumpMeshes.forEach((m) => { m.material = glowMat; });

  if (snow && snow.material) {
    snow.material.color.setHex(0xe8fbff);
    snow.material.size = 0.34;
  }
  if (slopeLab && slopeLab.material) slopeLab.material.color.setHex(0xff86e0);

  let live = true;
  return {
    fx,
    burst(x, y, z, kind) { if (live) fx.burst(x, y, z, kind || 'near'); },
    update(dt, pose) {
      if (!live) return;
      fx.update(dt, pose);
    },
    stop() {
      if (!live) return;
      live = false;
      fx.exit();
      restoreLights(lights);
      if (host && savedHost) {
        host.fog = savedHost.fog;
        host.background = savedHost.background;
      }
      if (renderer && savedExposure != null) renderer.toneMappingExposure = savedExposure;
      if (renderer && savedClear && typeof renderer.setClearColor === 'function') {
        renderer.setClearColor(savedClear.color, savedClear.alpha);
      }
      if (packedRun && savedRunMat) {
        packedRun.material = savedRunMat;
        packedRun.name = 'letter-packed-run';
      }
      if (packedRun && savedRunGeo) packedRun.geometry = savedRunGeo;
      if (packedRun && savedRunPos) packedRun.position.copy(savedRunPos);
      if (chuteGeo) chuteGeo.dispose();
      stumpSaved.forEach((s) => { s.m.material = s.mat; });
      if (snow && snow.material && savedSnow) {
        restoreColor(snow.material.color, savedSnow.color);
        snow.material.size = savedSnow.size;
      }
      if (slopeLab && slopeLab.material && savedLab) restoreColor(slopeLab.material.color, savedLab.color);
      fx.dispose();
      if (trackTex) trackTex.dispose();
      if (envMap) envMap.dispose();
    }
  };
}
