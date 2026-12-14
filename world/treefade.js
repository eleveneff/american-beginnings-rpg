// world/treefade.js — v3.5.0: trees that stand between the follow camera and Abigail shrink toward the ground (and ease back), so a canopy or trunk
// never hides her. The camera ignores canopies (so it never pumps in and out); this keeps her readable instead. Works on the levels' own
// tree InstancedMeshes (elms, maples, oaks, pines, birches, palms, laurels, spruces, conifers, trees, cypress): a per-instance scale on
// the instance matrix, nothing new to draw, no colliders touched (a shrunk tree still blocks her). Cheap: only trees near the camera-to-hero
// line are tested each frame, and the buffer is re-uploaded only while something is changing.
import * as THREE from 'three';
const NAMES = /^(elms|maples|oaks|pines|birches|palms|laurels|spruces|conifers|trees|cypress)$/;
const MIN_K = 0.16;
export function enhanceTreeFade({ lvl, getCam, getFocus }) {
  const meshes = []; lvl.scene.traverse(o => { if (!o.isInstancedMesh || o.userData.ink || !NAMES.test(o.name || '')) return;
    o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, H = bb.max.y - bb.min.y; if (H < 3.5) return;
    const a = o.instanceMatrix.array, n = o.count, base = new Float32Array(a.subarray(0, n * 16)), k = new Float32Array(n).fill(1), x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n), r = new Float32Array(n), h = new Float32Array(n);
    const W = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2;
    for (let i = 0; i < n; i++) { const b = i * 16, sc = Math.hypot(base[b], base[b + 1], base[b + 2]); x[i] = base[b + 12]; y[i] = base[b + 13]; z[i] = base[b + 14]; r[i] = W * sc; h[i] = H * sc; }
    meshes.push({ o, n, base, k, x, y, z, r, h }); });
  const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const out = { count: meshes.reduce((s, m) => s + m.n, 0), shrunk: 0, meshes: meshes.length, data: meshes };
  out.update = dt => {
    const cam = getCam && getCam(), f = getFocus && getFocus(); if (!cam || !f || !meshes.length) return;
    const hx = f.x, hz = f.z, hy = (f.y || 0) + 1.25, cx = cam.position.x, cz = cam.position.z, cy = cam.position.y, dx = cx - hx, dz = cz - hz, L2 = dx * dx + dz * dz || 1e-6;
    const ease = Math.min(1, (dt || 0.016) * 9); let shrunk = 0;
    for (const m of meshes) { let dirty = false; const a = m.o.instanceMatrix.array;
      for (let i = 0; i < m.n; i++) {
        let tgt = 1; const ex = m.x[i] - hx, ez = m.z[i] - hz;
        if (ex * ex + ez * ez < 900) {   // only trees within 30 m of her
          const t = (ex * dx + ez * dz) / L2;
          if (t > 0.04 && t < 1.2) { const px = hx + dx * t - m.x[i], pz = hz + dz * t - m.z[i], q2 = px * px + pz * pz, rr = m.r[i] + 1.1, line = hy + (cy - hy) * Math.min(1, t);   // v4.1 (audit #25): squared test first
            if (q2 < rr * rr && line < m.y[i] + m.h[i] * 1.02) { const d = Math.sqrt(q2); tgt = MIN_K + (1 - MIN_K) * sm(m.r[i] * 0.45, m.r[i] + 1.1, d); } } }
        const k0 = m.k[i]; if (Math.abs(tgt - k0) < 0.004 && (tgt === 1 ? k0 === 1 : true)) { if (k0 < 1) shrunk++; continue; }
        let k1 = k0 + (tgt - k0) * ease; if (Math.abs(tgt - k1) < 0.01) k1 = tgt; m.k[i] = k1; if (k1 < 1) shrunk++;
        const b = i * 16; for (let j = 0; j < 3; j++) { a[b + j] = m.base[b + j] * k1; a[b + 4 + j] = m.base[b + 4 + j] * k1; a[b + 8 + j] = m.base[b + 8 + j] * k1; }
        dirty = true; }
      if (dirty) m.o.instanceMatrix.needsUpdate = true; }
    out.shrunk = shrunk; };
  return out;
}
