// world/contact-shadow.js — v3.10 cheap instanced contact shadows (soft dark discs)
// under Abigail and every NPC. One InstancedMesh, one draw call, no extra lights.
import * as THREE from 'three';

function discTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  r.addColorStop(0, 'rgba(0,0,0,0.55)'); r.addColorStop(0.45, 'rgba(0,0,0,0.28)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
}

export function enhanceContactShadows({ lvl, getFocus, getHero, groundH }) {
  const scene = lvl && lvl.scene; if (!scene) return { update() {}, dispose() {}, count: 0 };
  const people = (lvl.people && lvl.people.placed) || [];
  const MAX = Math.min(40, people.length + 1);
  const geo = new THREE.PlaneGeometry(1, 1);
  const mat = new THREE.MeshBasicMaterial({ map: discTex(), color: 0x000000, transparent: true, opacity: 0.9, depthWrite: false, fog: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.name = 'contact-shadows'; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.userData.noMerge = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = false; mesh.receiveShadow = false;
  scene.add(mesh);
  const dummy = new THREE.Object3D();
  const gh = groundH || ((x, z) => 0);
  function place(i, x, y, z, sx, sz) {
    dummy.position.set(x, y + 0.025, z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(sx, sz, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  function sync() {
    let n = 0;
    const f = getFocus && getFocus();
    const hero = getHero && getHero();
    if (f) {
      const y = (typeof f.y === 'number' ? f.y : gh(f.x, f.z));
      const s = (hero && hero.height ? hero.height : 1.5) * 0.42;
      place(n++, f.x, y, f.z, s, s * 0.72);
    }
    for (const p of people) {
      if (n >= MAX) break;
      const s = (p.h || 1.55) * 0.40 * (p.s || 1);
      place(n++, p.x, p.y, p.z, s, s * 0.72);
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; return n;
  }
  sync();
  const out = { count: mesh.count, draws: 1, mesh };
  // v4.1 (Gemini audit #15): every frame only the hero's disc (slot 0) moves and only its 16 floats are uploaded; the NPC discs are
  // re-placed (full upload) only when an NPC's x/z/y actually changed. Most crowds stand still, so most frames upload 64 bytes, not 2.5 KB.
  const last = new Float32Array(people.length * 3); const snap = () => { people.forEach((p, i) => { last[i * 3] = p.x; last[i * 3 + 1] = p.y; last[i * 3 + 2] = p.z; }); }; snap();
  const moved = () => { for (let i = 0; i < people.length; i++) { const p = people[i]; if (p.x !== last[i * 3] || p.y !== last[i * 3 + 1] || p.z !== last[i * 3 + 2]) return true; } return false; };
  const ranged = typeof mesh.instanceMatrix.addUpdateRange === 'function';
  out.update = () => {
    const f = getFocus && getFocus();
    if (!f || moved() || !ranged) { out.count = sync(); snap(); return; }
    const hero = getHero && getHero(), y = (typeof f.y === 'number' ? f.y : gh(f.x, f.z)), s = (hero && hero.height ? hero.height : 1.5) * 0.42;
    place(0, f.x, y, f.z, s, s * 0.72); mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, 16); mesh.instanceMatrix.needsUpdate = true;
  };
  out.dispose = () => { mesh.removeFromParent(); geo.dispose(); mat.map && mat.map.dispose(); mat.dispose(); };
  return out;
}
