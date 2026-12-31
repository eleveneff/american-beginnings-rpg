// world/minigames/index.js — v2.9 "Mini-games along the way": 2 short, hands-on 3D games per level, each at its own
// signposted ring beside a path. world.js has three one-line hooks (ensureBuilt → attach + ringDefs, step → step,
// useRing → action); everything else lives here. A game's arena is built when she starts it and disposed when she leaves.
// Stars go through ABRPG.miniGame (app.js): 10 ⭐ the first win, 2 ⭐ practice replays (3 a day) — never farmable.
// While a game runs: L.pos stays on the ring (so the save / pagehide spot is always walkable), the hero model is moved
// into the arena and put back on exit, and the camera is driven here and snapped back with placeCamera on exit.
import * as THREE from 'three';
import { makeKit, rng, reducedMotion } from './lib.js';
import { makeSfx } from './sfx.js';
import { makeFeel, BUFFER_S, COYOTE_S, HITSTOP_S, SHAKE_S } from './feel.js';
import { waveHeight } from '../terrain.js';
import { attachNeonNightToggle } from './letter-neon.js';

// ---- registry: where each game's ring and arena are. arena = [x, z, yaw]: local +z (yaw 0 = world +z) points into the
// play area, so the camera looks along it from the road side. water: arena sits on the water surface.
export const REG = {
  s1: [
    { id: 'atlatl', file: 'atlatl', title: 'Atlatl Dart Throw', icon: '🎯', station: 'herds', ring: [21.9, 17.8], arena: [25.5, 12.3, 2.36] },
    { id: 'stalk', file: 'stalk', title: 'Stalk the Caribou', icon: '🦌', station: 'herds', ring: [25.5, 26], arena: [38, 27, -1.83] },
  ],
  s2: [
    { id: 'salmon', file: 'salmon', title: 'Salmon Dip-Net', icon: '🐟', station: 'nw', ring: [17.2, 30.5], arena: [13.2, 33, -1.0] },
    { id: 'pueblo', file: 'pueblo', title: 'Build a Pueblo Wall', icon: '🧱', station: 'sw', ring: [21.3, -20], arena: [26.8, -16.5, 0.85] },
  ],
  s3: [
    { id: 'quadrant', file: 'quadrant', title: 'Sight the North Star', icon: '⭐', station: 'tower', ring: [-67.5, 49.5], arena: [-65, 46, 2.5], water: true },
    { id: 'tradewinds', file: 'tradewinds', title: 'Sail the Trade Winds', icon: '⛵', station: 'pier', ring: [-31.5, 26.5], arena: [-38, 2, 1.31], water: true },
  ],
  s4: [
    { id: 'canoe', file: 'canoe', title: 'Run the Rapids', icon: '🛶', station: 'landing', ring: [-17, 39.5], arena: [-26, 48, -Math.PI / 2], water: true },
    { id: 'adobe', file: 'adobe', title: 'Make Adobe Bricks', icon: '🧱', station: 'santafe', ring: [39.0, -22.6], arena: [35.5, -21.4, 2.3] },
  ],
  s5: [
    { id: 'palisade', file: 'palisade', title: 'Raise the Palisade', icon: '🪵', station: 'jamestown', ring: [-12.5, -20.2], arena: [-9.2, -17.6, 2.2] },
    { id: 'hornworm', file: 'hornworm', title: 'Hornworm Patrol', icon: '🐛', station: 'fields', ring: [7.8, -4.0], arena: [5.6, -0.2, -0.7] },
  ],
  s6: [
    { id: 'bucket', file: 'bucket', title: "Franklin's Bucket Brigade", icon: '🪣', station: 'philadelphia', ring: [-11.0, 19.5], arena: [-10.7, 25.3, 0.4] },
    { id: 'postrider', file: 'postrider', title: 'Ride the Post Road', icon: '✉️', station: 'williamsburg', ring: [18.3, -15.9], arena: [28.5, -15.6, 1.31] },
  ],
  s7: [
    { id: 'letter', file: 'letter', title: "Washington's Winter Mission", icon: '✉️', station: 'farm', ring: [-14, -58], arena: [-14, -64, 0] },
    { id: 'heights', file: 'heights', title: 'Scale the Heights of Abraham', icon: '⛰️', station: 'gate', ring: [14, 66], arena: [20, 66, 1.2] },
  ],
  s8: [
    { id: 'teaparty', file: 'teaparty', title: 'The Boston Tea Party', icon: '🫖', station: 'griffins', ring: [-28, 22], arena: [-36, 22, Math.PI / 2] },
    { id: 'homespun', file: 'homespun', title: 'Spin Homespun', icon: '🧶', station: 'longwharf', ring: [-28, -34], arena: [-22, -34, -Math.PI / 2] },
  ],
  s9: [
    { id: 'midnight', file: 'midnight', title: 'The Midnight Ride', icon: '🐎', station: 'lexington', ring: [-6, -57], arena: [-4, -70, 0], signSide: -1 },   // v4.4.0 (Gemini v4.3 audit #3): moved 6.8 m up the road onto Lexington Green, 6 m from the Who Rode horse ring (was 3.5 m)
    { id: 'bunker', file: 'bunker', title: 'Hold the Hill', icon: '⛰️', station: 'bunkerhill', ring: [12, 2], arena: [20, 2, Math.PI / 2] },
  ],
};
// levels whose games are switched on (shipped in batches; the other files are present but unused until listed here)
export const LIVE = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9'];
const PAY = { first: 10, practice: 2, perDay: 3 };   // mirrored from app.js (for the intro card text only)

const MAX_DT = 0.05;
const FIXED_DT = 1 / 60;
let A = null, S = null, cssOn = false, cssLink = null, lastLvl = null, sfx = null, returnClassic = null, returnArcade = false, chromeOn = false, lifecycleOn = false;
let mgStreak = 0, lastMgKey = null, irisT = null, burstT = null;
const games = {};   // loaded modules, by file
const $ = id => document.getElementById(id);
const motionOk = () => !reducedMotion() && !window.__videoPause;
function makeGuardedFeel() {
  const f = makeFeel();
  const origShake = f.startShake.bind(f), origHitStop = f.startHitStop.bind(f);
  f.startShake = (s, amp) => { if (reducedMotion()) return; origShake(s, amp); };
  f.startHitStop = (s) => { if (reducedMotion()) return; origHitStop(s); };
  return f;
}

function ensureAttached() {
  if (!cssOn) {
    cssOn = true;
    const href = new URL('./mg.css', import.meta.url).href;
    if (!cssLink && document.head && document.head.querySelector) {
      cssLink = document.head.querySelector('link[rel="stylesheet"][href="' + href + '"]') || null;
    }
    if (!cssLink) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      document.head.appendChild(l);
      cssLink = l;
    } else if (!cssLink.parentNode) {
      document.head.appendChild(cssLink);
    }
    if (!sfx) sfx = makeSfx();
    ensureUi();
    window.addEventListener('keydown', onKey, true);
    guardChrome(true);
    guardLifecycle(true);
  }
}

export function attach(api) {
  A = api;
  ensureAttached();
  window.__mg = hook;
}
export const active = () => !!S;
export const needs3d = () => !!(S && (S.phase === 'play' || S.phase === 'attract'));
export const allGames = () => LIVE.flatMap(sid => (REG[sid] || []).map(g => ({ sid, id: g.id, title: g.title, icon: g.icon, station: g.station })));

// ring defs for one level (called while the level is being built)
export function ringDefs(sid) {
  if (S) abort();
  return (LIVE.includes(sid) && REG[sid] || []).map(g => ({
    id: 'mg-' + sid + '-' + g.id, mg: true, x: g.ring[0], z: g.ring[1], station: g.station, icon: g.icon, scored: false,
    text: null, label: () => { const rec = window.ABRPG && window.ABRPG.miniGameRec ? window.ABRPG.miniGameRec(sid, g.id) : null; const bt = rec && rec.bestTime > 0 ? ' · ⏱ ' + rec.bestTime.toFixed(1) + 's' : ''; const mm = rec && rec.masterWon ? ' 🏅' : ''; return 'Mini-game: ' + g.title + (won(sid, g.id) ? ' ✅' : '') + mm + bt; },
    act: () => openEntry(sid, g), state: () => won(sid, g.id) ? 'mgwon' : 'mg'
  }));
}
function won(sid, id) { try { const r = window.ABRPG && window.ABRPG.miniGameRec && window.ABRPG.miniGameRec(sid, id); return !!(r && r.won); } catch (e) { return false; } }

// ---- per-frame: signs + ring tint always; the whole game while a session is open ----
const TINT = { mg: '#3ee0b0', mgwon: '#a6f0d8' };
export function step(dt, raw) {
  const L = A.L; if (!L.lvl) return false;
  if (L.lvl !== lastLvl) { lastLvl = L.lvl; if (S && S.lvl !== L.lvl) exit(true); }
  if (L.zone === 'out' && !L.lvl._mgSigns) signs(L);
  for (const r of L.lvl.rings) if (r.def.mg) { L.mods.B.setRingState(r, r.def.state()); if (r._mgTint !== r.state) { r._mgTint = r.state; r.disc.material.color.set(TINT[r.state]); r.beam.material.color.set(TINT[r.state]); } }
  // rings (and their floating icons) would sit in the game camera's view: hide them while a game is open
  const vis = !S; if (L.lvl._mgVis !== vis) { L.lvl._mgVis = vis; for (const r of L.lvl.rings) if (r.group) { if (!vis) { r._mgWas = r.group.visible; r.group.visible = false; } else if (r._mgWas !== undefined) { r.group.visible = r._mgWas; r._mgWas = undefined; } } }
  if (S && S.hidden) for (const o of S.hidden) o.visible = false; // labels re-show themselves per frame
  if (!S) return false;
  if (L.phase !== 'active') return true;
  if (L.lvl.update) L.lvl.update(raw, L.pos);
  // v3.6 attract: a silent demo after 25 s idle on the intro card (skipped in quiet tests)
  if (S.phase === 'intro' && !quiet()) { S.idleT = (S.idleT || 0) + dt; if (S.idleT > 25 && S.game) startAttract(); }
  else if (S.phase !== 'attract') S.idleT = 0;
  const cdt = Math.min(Math.max(0, Number(dt) || 0), MAX_DT);
  const feel = S.feel, gdt = feel ? feel.tick(cdt) : cdt;
  let inp = readInput();
  if (S.phase === 'attract' && S.game && S.game.bot) { try { inp = Object.assign({ x: 0, y: 0, act: false }, S.game.bot(false) || {}); } catch (e) { inp = readInput(); } }
  S.inp = inp;
  if (S.game && (S.phase === 'play' || S.phase === 'attract') && gdt > 0) {
    S.fixedAcc = Math.min((S.fixedAcc || 0) + gdt, MAX_DT);
    try {
      while (S.fixedAcc >= FIXED_DT - 1e-6) {
        S.fixedAcc = Math.max(0, S.fixedAcc - FIXED_DT);
        S.t += FIXED_DT;
        S.game.update(FIXED_DT, inp);
        if (inp) inp.act = false;
        if (!S || (S.phase !== 'play' && S.phase !== 'attract')) break;
      }
    } catch (e) { console.error('[mg]', e); if (S.phase === 'attract') stopAttract(); else fail('Oops, something went wrong. Try again!'); }
  }
  else if (S.game && S.game.idle && S.phase !== 'play' && S.phase !== 'attract') try { S.game.idle(cdt); } catch (e) { console.warn('minigame:idle', e); }
  if (S.kit && gdt > 0) S.kit.tickPuffs(gdt);
  if (L.hero && S.heroOn) L.hero.animate(cdt, S.heroSpeed || 0);
  // camera: ease toward the game's target (damp ~0.12 s), then a short shake that never moves the HUD
  if (S.camT) { const k = S.camSnap ? 1 : 1 - Math.exp(-cdt * (1 / 0.12)); S.camSnap = false; S.camP.lerp(S.camT.p, k); S.camL.lerp(S.camT.l, k); L.cam.position.copy(S.camP); const sh = feel && feel.offset(); if (sh) L.cam.position.x += sh.x, L.cam.position.y += sh.y, L.cam.position.z += sh.z; L.cam.lookAt(S.camL); S.roll = (S.roll || 0) + ((S.rollT || 0) - (S.roll || 0)) * Math.min(1, cdt * 5); if (Math.abs(S.roll) > 1e-4) L.cam.rotateZ(S.roll); if (L.camPos) L.camPos.copy(L.cam.position); }
  if (S.fov != null && L.cam) { const cur = L.cam.fov, tgt = S.fov; if (Math.abs(cur - tgt) > 0.05) { L.cam.fov = cur + (tgt - cur) * Math.min(1, cdt * 4); L.cam.updateProjectionMatrix(); } }
  if (inp) inp.act = false; return true;
}
export function action() { if (!S) return; if (S.phase === 'play') press(); else if (S.cardPrimary) S.cardPrimary(); }

function readInput() {
  const k = A.keys, j = A.joy; let x = 0, y = 0;
  if (k.has('f')) y += 1; if (k.has('b')) y -= 1; if (k.has('r')) x += 1; if (k.has('l')) x -= 1; x += j.x || 0; y += j.y || 0;
  return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), act: S && S.inp ? S.inp.act : false };
}
function press() { if (!S) return; if (S.phase === 'attract') { stopAttract(true); return; } if (S.phase !== 'play') return; S.inp = S.inp || {}; S.inp.act = true; S.presses = (S.presses || 0) + 1; if (S.feel) S.feel.press(); if (S.game && S.game.action) try { S.game.action(); } catch (e) { console.error(e); } const b = $('mg-act'); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 120); }

// ---- signposts beside each mini-game ring ----
function signs(L) {
  L.lvl._mgSigns = true; const defs = L.lvl.rings.filter(r => r.def.mg); if (!defs.length) return;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const r of defs) {
    const g = REG[L.sid].find(q => 'mg-' + L.sid + '-' + q.id === r.def.id); if (!g) continue;
    const ay = g.arena[2] + Math.PI, side = g.signSide || 1, so = L.sid === 's9' ? 2.35 : 1.9, sx = r.def.x + Math.cos(ay) * so * side, sz = r.def.z - Math.sin(ay) * so * side;   // v4.2 (audit #5): Level 9 signs stand 2.35 m from the ring, clear of the horse rings. v3.4.3: signSide -1 puts the sign on the other side of the ring (the Midnight Ride sign stood on the Level 9 start spot)
    const root = new THREE.Group(); root.name = 'mg-sign:' + g.id; root.position.set(sx, A.supportY(sx, sz), sz); root.rotation.y = ay;
    const kit = { list: [] };
    const box = (w, h, d, c, x, y, z) => { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); b.translate(x, y, z); const n = b.attributes.position.count, col = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) { const j = 0.93 + 0.14 * ((i / 6 | 0) % 3) / 2; col.set([cc.r * j, cc.g * j, cc.b * j], i * 3); } b.setAttribute('color', new THREE.BufferAttribute(col, 3)); b.deleteAttribute('uv'); kit.list.push(b); };
    box(0.14, 1.43, 0.14, '#6b4a2a', 0, 0.715, 0);   // v4.2 (audit #2): the post ends just under the board (bottom 1.425) instead of poking through the sign faces
    box(1.7, 0.85, 0.08, '#8a6238', 0, 1.85, 0); box(1.84, 0.1, 0.12, '#5a3a1e', 0, 2.31, 0);
    const geo = mergeList(kit.list); const m = new THREE.Mesh(geo, mat); m.castShadow = true; root.add(m);
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.save(); x.scale(256 / 320, 128 / 160);
    x.fillStyle = '#f1e2bd'; x.fillRect(0, 0, 320, 160); x.strokeStyle = '#5a3a1e'; x.lineWidth = 8; x.strokeRect(4, 4, 312, 152);
    x.fillStyle = '#2a7a5a'; x.font = 'bold 30px Trebuchet MS, sans-serif'; x.textAlign = 'center'; x.fillText('🎮 MINI-GAME', 160, 46);
    x.fillStyle = '#2a1d0e'; let fs = 34; x.font = 'bold ' + fs + 'px Trebuchet MS, sans-serif'; while (x.measureText(g.title).width > 296 && fs > 18) { fs -= 2; x.font = 'bold ' + fs + 'px Trebuchet MS, sans-serif'; } x.fillText(g.title, 160, 98);
    x.font = '34px serif'; x.fillText(g.icon, 160, 142); x.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.78), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.4 })); face.position.set(0, 1.85, 0.045); root.add(face);   // v4.0: lit from within a little so a board facing away from the sun still reads
    const back = face.clone(); back.position.z = -0.045; back.rotation.y = Math.PI; root.add(back);
    if (L.toon && L.toon.decorate) try { L.toon.decorate(root, { rim: false, width: 0.02 }); } catch (e) { console.warn('minigame:toon-decorate', e); }
    L.lvl.scene.add(root);
  }
}
function mergeList(list) { let n = 0; for (const g of list) n += g.attributes.position.count; const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0; for (const g of list) { pos.set(g.attributes.position.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); } const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.computeVertexNormals(); return out; }

// ---- UI ----
function ensureUi() {
  if (!$('mg-ui')) {
    const d = document.createElement('div'); d.id = 'mg-ui'; d.hidden = true;
    d.innerHTML = '<div id="mg-top"><span class="mg-t" id="mg-title"></span><span class="mg-s" id="mg-status"></span><button id="mg-hint" type="button" title="Hint (H)">💡 Hint</button><button id="mg-mute" class="mut" type="button" title="Sound on/off">🔊</button><button id="mg-quit" class="q" type="button" title="Quit">✖ Quit</button></div>' +
      '<div id="mg-meter" hidden></div><div id="mg-prompt" hidden></div><div id="mg-flash" hidden></div><div id="mg-iris" hidden aria-hidden="true"></div><div id="mg-burst" hidden aria-hidden="true"></div><div id="mg-msg" hidden></div><button id="mg-act" type="button" hidden></button><div id="mg-attract" hidden><button type="button" id="mg-attract-go">▶ Play</button><span>Demo</span></div><div id="mg-card" hidden></div>';
    document.body.appendChild(d);
    $('mg-hint').onclick = () => hint(); $('mg-quit').onclick = () => quit();
    $('mg-mute').onclick = () => toggleMute();
  }
  const act = $('mg-act');
  if (act) {
    act.removeEventListener('pointerdown', onActPointerDown);
    act.removeEventListener('click', onActClick);
    act.addEventListener('pointerdown', onActPointerDown);
    act.addEventListener('click', onActClick);   // keyboard-activated click only (pointer already handled)
  }
  syncMute();
}
const isTouchUI = () => !!(A && A.L && A.L.touch);
function touchText(s) {
  if (!isTouchUI() || !s) return s || '';
  return String(s)
    .replace(/\s*<kbd>Esc<\/kbd>/gi, '')
    .replace(/press\s+<kbd>E<\/kbd>\s+or\s+<kbd>Space<\/kbd>\s*\(or the ✋ button\)/gi, 'tap the button')
    .replace(/press\s+<kbd>E<\/kbd>\s+or\s+<kbd>Space<\/kbd>/gi, 'tap')
    .replace(/press\s+E\s+or\s+Space/gi, 'tap')
    .replace(/tap\s+<kbd>E<\/kbd>\s+fast/gi, 'tap fast')
    .replace(/tap\s+<kbd>E<\/kbd>/gi, 'tap')
    .replace(/\bPress\s+<kbd>E<\/kbd>/g, 'Tap')
    .replace(/\bpress\s+<kbd>E<\/kbd>/g, 'tap')
    .replace(/then\s+<kbd>E<\/kbd>\s+again/gi, 'then tap again')
    .replace(/\s*<kbd>E<\/kbd>/gi, '')
    .replace(/\bPress\s+E\b/g, 'Tap')
    .replace(/\bpress\s+E\b/g, 'tap')
    .replace(/\btap\s+E\s+fast\b/gi, 'tap fast')
    .replace(/<kbd>W<\/kbd>\s*<kbd>[AZ]<\/kbd>\s*<kbd>[AZ]<\/kbd>\s*<kbd>S<\/kbd>\s*\(or (?:the )?arrows\)/gi, 'the touch pad')
    .replace(/<kbd>W<\/kbd>\s*<kbd>[AZ]<\/kbd>\s*<kbd>[AZ]<\/kbd>\s*<kbd>S<\/kbd>/gi, 'the touch pad')
    .replace(/\bW\s*Z\s*A\s*S\b/g, 'the touch pad')
    .replace(/Hold\s+<kbd>W<\/kbd>\s*\(▲\)/gi, 'Hold ▲')
    .replace(/Hold\s+W\s*\(▲\)/gi, 'Hold ▲')
    .replace(/creep in with W\b/gi, 'creep in with ▲')
    .replace(/<kbd>A<\/kbd>\s*(?:\/|and)\s*<kbd>S<\/kbd>\s*\(or (?:◀ ▶|the arrows)\)/gi, '◀ ▶')
    .replace(/<kbd>A<\/kbd>\s*\/\s*<kbd>S<\/kbd>/gi, '◀ ▶')
    .replace(/\bA\s*\/\s*S\b/g, '◀ ▶')
    .replace(/\bA\s+or\s+S\b/g, '◀ ▶')
    .replace(/\bDo not mash the key\./gi, 'Do not mash the button.')
    .replace(/\bpress just before it gets there\./gi, 'tap just before it gets there.')
    .replace(/You do not need E on this crossing\./gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,!?:;])/g, '$1')
    .replace(/([.!?]\s+)tap\b/g, '$1Tap')
    .replace(/^tap\b/, 'Tap')
    .trim();
}
function hint() { if (!S) return; S.hints = (S.hints || 0) + 1; msg('💡 ' + touchText(S.mod.hint || 'Take your time!'), 'info', 5); }
let msgT = null;
function msg(t, cls = '', secs = 1.1) { const m = $('mg-msg'); m.hidden = false; m.className = cls; m.innerHTML = t; m.style.animation = 'none'; void m.offsetWidth; m.style.animation = ''; clearTimeout(msgT); msgT = setTimeout(() => { m.hidden = true; }, secs * 1000); }
function meter(v, o) {
  const el = $('mg-meter'); if (v == null) { el.hidden = true; el._k = ''; return; }
  el.hidden = false; o = o || {};
  const k = JSON.stringify([o.zone, o.zone2, o.label, o.fill]); if (el._k !== k) { el._k = k;
    el.innerHTML = (o.zone2 ? '<div class="z2" style="left:' + o.zone2[0] * 100 + '%;width:' + (o.zone2[1] - o.zone2[0]) * 100 + '%"></div>' : '') + (o.zone ? '<div class="z" style="left:' + o.zone[0] * 100 + '%;width:' + (o.zone[1] - o.zone[0]) * 100 + '%"></div>' : '') + (o.fill ? '<div class="f"></div>' : '<div class="n"></div>') + '<div class="lb">' + (o.label || '') + '</div>'; }
  const c = el.firstChild && el.querySelector(o.fill ? '.f' : '.n'); if (o.fill) c.style.width = Math.max(0, Math.min(1, v)) * 100 + '%'; else c.style.left = Math.max(0, Math.min(1, v)) * 100 + '%';
}
function status(h) { const el = $('mg-status'); if (el._h !== h) { el._h = h; el.innerHTML = h; } }
function actLabel(t, key) {
  const el = $('mg-act');
  const rawK = key !== undefined ? key : (isTouchUI() ? 'tap' : 'E');
  const k = isTouchUI() && (rawK === 'E' || rawK === 'A/S') ? (rawK === 'A/S' ? '◀ ▶' : 'tap') : rawK;
  const h = (k ? '<span class="k">' + k + '</span>' : '') + (t || '');
  if (el._h !== h) { el._h = h; el.innerHTML = h; }
  el.hidden = !t && !k;
}
function prompt(t, secs) {
  const el = $('mg-prompt'); if (!t) { el.hidden = true; clearTimeout(el._t); return; }
  el.hidden = false; el.innerHTML = t; clearTimeout(el._t);
  if (secs) el._t = setTimeout(() => { el.hidden = true; }, secs * 1000);
}
function flash(cls) { const el = $('mg-flash'); el.hidden = false; el.className = cls || ''; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; el.className = ''; }, 400); if (S && S.feel && (cls === 'good' || cls === 'bad')) { S.feel.startShake(cls === 'bad' ? 0.11 : 0.07, cls === 'bad' ? 0.1 : 0.055); if (cls === 'good') S.feel.startHitStop(3 / 60); } }
function syncMute() { if (window.ABAudio) { if (sfx && sfx.syncMuteFromBus) sfx.syncMuteFromBus(); window.ABAudio.syncButtons(); const b = $('mg-mute'); if (b) { b.textContent = window.ABAudio.muted ? '🔇' : '🔊'; b.title = window.ABAudio.muted ? 'Sound is off — tap to turn on' : 'Sound is on — tap to mute'; } return; } const b = $('mg-mute'); if (!b || !sfx) return; b.textContent = sfx.mute ? '🔇' : '🔊'; b.title = sfx.mute ? 'Sound is off — tap to turn on' : 'Sound is on — tap to mute'; }
function toggleMute() { if (window.ABAudio) { window.ABAudio.toggle(); syncMute(); return; } if (!sfx) return; sfx.setMute(!sfx.mute); syncMute(); }
function quiet() { return !!(window.__world && window.__world.quiet); }
function firstPlay() { try { const r = window.ABRPG && window.ABRPG.miniGameRec && window.ABRPG.miniGameRec(S.sid, S.g.id); return !(r && r.plays); } catch (e) { return true; } }
function playSfx(n) { if (S && S.attract) return; if (window.ABAudio && window.ABAudio.ready) window.ABAudio.play(n); else if (sfx) sfx.play(n); }
function playSfxEdge(k, on, n) { if (S && S.attract) return false; return sfx && sfx.playEdge ? sfx.playEdge(k, on, n) : false; }

// Block Map / Classic / Market / Character / Parent while a session is open (stuck-session bug).
function chromeEvent(e) {
  if (!S) return;
  const t = e.target && e.target.closest && e.target.closest('#topbar, #w-mode, #w-arcade, #btn-home, #btn-inv, #btn-market, #btn-report, #w-back');
  if (!t) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (S.phase === 'play') pause();
  else if (S.phase === 'intro' || S.phase === 'won' || S.phase === 'lost' || S.phase === 'pause' || S.phase === 'gate') { /* already on a card */ }
}
function onActPointerDown(e) { e.preventDefault(); press(); }
function onActClick(e) { if (e.detail === 0) press(); }
function guardChrome(on) {
  if (on && !chromeOn) { chromeOn = true; document.addEventListener('click', chromeEvent, true); document.addEventListener('pointerdown', chromeEvent, true); }
  else if (!on && chromeOn) { chromeOn = false; document.removeEventListener('click', chromeEvent, true); document.removeEventListener('pointerdown', chromeEvent, true); }
}
function resetAccum() { if (S) S.fixedAcc = 0; }
/**
 * Lifecycle pause/resume contract:
 * - Leaving (pagehide / visibilitychange hidden) clears S.fixedAcc and pauses active play.
 * - Returning (pageshow / visibilitychange visible) clears S.fixedAcc and intentionally leaves
 *   the Pause card up rather than auto-resuming, so players are never ambushed mid-timing cue
 *   after switching tabs or apps; they explicitly tap Resume (or press E) when ready.
 */
function onPageHide() { resetAccum(); if (S && S.phase === 'play') pause(); }
function onPageShow() { resetAccum(); }
function onVisibilityChange() {
  if (typeof document !== 'undefined' && document.hidden) { resetAccum(); if (S && S.phase === 'play') pause(); }
  else { resetAccum(); }
}
function guardLifecycle(on) {
  if (on && !lifecycleOn) {
    lifecycleOn = true;
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisibilityChange);
  } else if (!on && lifecycleOn) {
    lifecycleOn = false;
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  }
}
/**
 * Fully tears down singleton mini-game listeners and removes mg.css.
 * Normal exit() intentionally keeps them mounted for instant re-open; if a host
 * calls disposeListeners() explicitly, open() and attach() re-mount them via ensureAttached().
 */
export function disposeListeners() {
  clearTimeout(irisT); irisT = null;
  clearTimeout(burstT); burstT = null;
  if ($('mg-iris')) { $('mg-iris').hidden = true; $('mg-iris').className = ''; }
  if ($('mg-burst')) { $('mg-burst').hidden = true; $('mg-burst').innerHTML = ''; }
  const act = $('mg-act');
  if (act) {
    act.removeEventListener('pointerdown', onActPointerDown);
    act.removeEventListener('click', onActClick);
  }
  window.removeEventListener('keydown', onKey, true);
  guardChrome(false);
  guardLifecycle(false);
  if (cssLink) {
    if (cssLink.parentNode && cssLink.parentNode.removeChild) cssLink.parentNode.removeChild(cssLink);
    else if (cssLink.remove) cssLink.remove();
    cssLink = null;
  }
  cssOn = false;
}

function playIris() {
  const el = $('mg-iris');
  if (!el) return;
  clearTimeout(irisT); irisT = null;
  if (!motionOk()) { el.hidden = true; el.className = ''; return; }
  el.hidden = false; el.className = ''; void el.offsetWidth; el.className = 'in';
  irisT = setTimeout(() => { el.hidden = true; el.className = ''; irisT = null; }, 380);
}

function playStarBurst() {
  const el = $('mg-burst');
  if (!el) return;
  clearTimeout(burstT); burstT = null;
  if (!motionOk()) { el.hidden = true; el.innerHTML = ''; return; }
  const spots = [[12,18],[88,20],[10,48],[90,46],[16,78],[84,78],[32,12],[68,12]];
  el.innerHTML = spots.map((p, idx) => '<span class="mb-s" style="left:' + p[0] + '%;top:' + p[1] + '%;animation-delay:' + (idx * 35) + 'ms">' + (idx % 2 ? '⭐' : '✦') + '</span>').join('');
  el.hidden = false;
  burstT = setTimeout(() => { el.hidden = true; el.innerHTML = ''; burstT = null; }, 1200);
}

function card(html, btns) {
  const c = $('mg-card'); c.hidden = false; c.classList.remove('letter-intro');
  c.innerHTML = '<div class="in" role="dialog">' + html + '<div class="btns">' + btns.map((b, i) => '<button type="button" class="btn ' + (b.cls || '') + '" data-i="' + i + '">' + b.t + '</button>').join('') + '</div></div>';
  c.querySelectorAll('button').forEach(b => b.onclick = () => btns[+b.dataset.i].f());
  S.cardPrimary = btns[0].f; S.cardBack = (btns.find(b => b.back) || btns[btns.length - 1]).f;
  $('mg-act').hidden = true; $('mg-meter').hidden = true;
}
function hideCard() { const c = $('mg-card'); c.hidden = true; c.classList.remove('letter-intro'); if (S) { S.cardPrimary = null; S.cardBack = null; } }

function onKey(e) {
  if (!S || !A || A.L.phase !== 'active') return;
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  const go = e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space';
  if (!$('mg-card').hidden) {
    if (S.phase === 'gate' && S.gateQ && /^Digit[1-4]$/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); const k = +e.code.slice(5) - 1; if (k < S.gateQ.order.length) S.gatePick(k); return; }
    if (go || e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (go && t && t.tagName === 'BUTTON' && t.closest('#mg-card') && e.code !== 'KeyE') { t.click(); return; } (go ? S.cardPrimary : S.cardBack) && (go ? S.cardPrimary() : S.cardBack()); }
    else if (/^(Key[WASDZ]|Arrow)/.test(e.code)) { e.stopImmediatePropagation(); }
    return;
  }
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (S.phase === 'play') pause(); else quit(); return; }
  if (e.code === 'KeyH') { e.preventDefault(); e.stopImmediatePropagation(); hint(); return; }
  if (go) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) press(); }
}

function startAttract() {
  if (!S || S.phase !== 'intro' || quiet()) return;
  hideCard(); S.attract = true; setTier('journeyman'); S.phase = 'again'; build(); S.phase = 'attract'; S.t = 0; S.graced = true;
  $('mg-top').hidden = false; $('mg-act').hidden = true; const a = $('mg-attract'); if (a) a.hidden = false;
  status('Demo'); if (S.game && S.game.start) try { S.game.start(); } catch (e) { console.warn('minigame:attract-start', e); }
}
function loopAttract() { if (!S || !S.attract) return; S.phase = 'again'; build(); S.phase = 'attract'; S.t = 0; S.graced = true; if (S.game && S.game.start) try { S.game.start(); } catch (e) { console.warn('minigame:attract-loop', e); } }
function stopAttract(thenPlay) {
  const a = $('mg-attract'); if (a) a.hidden = true;
  if (!S) return; S.attract = false; S.idleT = 0;
  if (thenPlay) { S.phase = 'again'; play(); } else { if (S.game) { try { S.game.dispose && S.game.dispose(); } catch (e) { console.warn('minigame:attract-dispose', e); } } intro(); }
}

// ---- v3.13 rails: tiers, history gate, recap ----
// Apprentice = the old easy mode (ctx.easy stays a boolean alias); Journeyman = default; Master opens after the first win.
// No tier changes pay: every win still goes through ABRPG.miniGame (10 ⭐ first, 2 ⭐ practice, 3 a day).
function setTier(t) { if (!S) return; if (t === 'master' && !(masterOpen() && S.mod && S.mod.master)) t = 'journeyman'; S.tier = t; S.easy = t === 'apprentice'; }
function masterOpen() { return !!(S && won(S.sid, S.g.id)); }
function tierTitle() { if (!S) return; $('mg-title').textContent = S.mod.icon + ' ' + S.mod.title + (S.tier === 'master' ? ' · 🏅' : S.tier === 'apprentice' ? ' · 🐢' : ''); }
function recapHtml(winCard) {
  const r = S.mod.recap || {}, tags = Object.keys(S.misses || {}).filter(k => r[k]).sort((a, b) => S.misses[b] - S.misses[a]).slice(0, winCard ? 2 : 3);
  if (!tags.length) return winCard && Object.keys(r).length ? '<p class="recap">📋 Clean run, no slips!</p>' : '';
  return '<div class="recap"><b>📋 Coach\'s notes</b>' + tags.map(k => '<div>• ' + r[k] + (S.misses[k] > 1 ? ' <span>×' + S.misses[k] + '</span>' : '') + '</div>').join('') + '</div>';
}
// gate({ q, a: [right, wrong, wrong?], why, cost, done(ok) }): pauses play into a card once per run. Attract / quiet tests
// auto-answer right (window.__mgGates = true forces it on for targeted tests). A wrong answer costs something, never a lock.
function gate(q) {
  if (!S || S.gated || S.phase !== 'play' && S.phase !== 'attract') return false; S.gated = true;
  const auto = S.attract || (quiet() && !window.__mgGates);
  if (auto) { try { q.done && q.done(true); } catch (e) { console.warn('minigame:gate-auto', e); } return true; }
  const order = q.a.map((t, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(S.ctx.rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  S.phase = 'gate'; prompt(null); A.clearHeld(); S.gateQ = { q, order };
  const pick = k => { if (!S || S.phase !== 'gate') return; const ok = order[k] === 0; S.gateQ = null;
    if (!ok) S.misses.gate = (S.misses.gate || 0) + 1;
    card('<h3>' + (ok ? '✅ Right!' : '❌ Not quite') + '</h3><p>' + (ok ? '' : 'The answer: <b>' + q.a[0] + '</b>. ') + (q.why || '') + '</p>' + (!ok && q.cost ? '<p class="pay">' + q.cost + '</p>' : ''),
      [{ t: touchText('▶ Keep going <kbd>E</kbd>'), f: () => { hideCard(); if (!S) return; S.phase = 'play'; $('mg-act').hidden = false; A.clearHeld(); try { q.done && q.done(ok); } catch (e) { console.error(e); } } }]);
    playSfx(ok ? 'hit' : 'miss'); };
  card('<h3>📜 History check</h3><p>' + q.q + '</p>', order.map((o, k) => ({ t: (k + 1) + '. ' + q.a[o], cls: 'alt gate', f: () => pick(k) })));
  S.cardPrimary = S.cardBack = () => msg(isTouchUI() ? 'Tap an answer.' : 'Tap an answer (or press 1–' + order.length + ').', 'info', 1.4);
  S.gatePick = pick; return true;
}

// ---- session ----
export function open(sid, id, opts) {
  ensureAttached();
  const g = (LIVE.includes(sid) && REG[sid] || []).find(q => q.id === id);
  return g ? openEntry(sid, g, opts) : undefined;
}
async function openEntry(sid, g, opts) {
  const L = A.L; if (S || L.phase !== 'active') return;
  if (opts && opts.returnArcade) returnArcade = true;
  else if (opts && opts.fromClassic) returnClassic = sid;
  const isArcade = !!(opts && opts.arcade);
  const mgKey = sid + ':' + g.id;
  if (lastMgKey !== mgKey) { mgStreak = 0; lastMgKey = mgKey; }
  S = { sid, g, lvl: L.lvl, phase: 'load', fails: 0, easy: false, tier: 'journeyman', misses: {}, graced: false, arcade: isArcade, camP: L.cam.position.clone(), camL: new THREE.Vector3(), camT: null, feel: makeGuardedFeel(), fov0: L.cam.fov, fov: L.cam.fov, idleT: 0, attract: false, fixedAcc: 0, rewardEmitted: false, _hostSnap: null };
  const fwd = new THREE.Vector3(); L.cam.getWorldDirection(fwd); S.camL.copy(L.cam.position).addScaledVector(fwd, 10);
  document.body.classList.add('mg-on'); $('mg-ui').hidden = false; $('mg-top').hidden = true; A.clearHeld(); if (sfx) { sfx.unlock(); syncMute(); }
  try { S.mod = games[g.file] || (games[g.file] = (await import('./' + g.file + '.js')).default); }
  catch (e) { console.error('[mg] load', e); if (isArcade && window.ABRPG && window.ABRPG.refundArcade) { try { window.ABRPG.refundArcade(sid, g.id, g.title, 'load-error'); } catch (re) { console.error(re); } } exit(); A.toast(isArcade ? 'Sorry, that mini-game would not load. Your ⭐ ' + PAY.first + ' was refunded.' : 'Sorry, that mini-game would not load. Try again later.'); return; }
  if (!S) return;
  if (isArcade && window.ABRPG && window.ABRPG.clearArcadeCharge) window.ABRPG.clearArcadeCharge(sid, g.id);
  build(); intro();
}
function suspendHostWorld(keep = [], drop = []) {
  if (!S || !A || !A.L || !A.L.lvl) return false;
  const L = A.L, scene = L.lvl.scene, rend = A.renderer, cam = L.cam;
  if (!S._hostSnap) {
    const clearColor = rend && rend.getClearColor && typeof THREE.Color === 'function' ? rend.getClearColor(new THREE.Color()) : null;
    S._hostSnap = {
      fog: scene ? scene.fog : undefined,
      bg: scene ? scene.background : undefined,
      clearColor: clearColor ? clearColor.clone() : null,
      clearAlpha: rend && rend.getClearAlpha ? rend.getClearAlpha() : null,
      exposure: rend && rend.toneMappingExposure !== undefined ? rend.toneMappingExposure : null,
      shadow: rend && rend.shadowMap ? { enabled: rend.shadowMap.enabled, auto: rend.shadowMap.autoUpdate } : null,
      camPos: cam && cam.position ? cam.position.clone() : null,
      camQuat: cam && cam.quaternion ? cam.quaternion.clone() : null,
      camFov: cam ? cam.fov : null,
      focus: typeof document !== 'undefined' ? document.activeElement : null,
      children: [],
    };
  }
  if (!S.hidden && scene && scene.children) {
    S.hidden = [];
    for (const o of scene.children) {
      if (o === S.root || o.isLight || o.isCamera || (L.hero && o === L.hero.root)) continue;
      const nm = o.name || '';
      if ((/^(sky|sea|sea-floor)$/.test(nm) && !drop.includes(nm)) || keep.includes(nm)) continue;
      o._mgIso = o.visible; o._mgLay = o.layers ? o.layers.mask : 0;
      o.visible = false; if (o.layers) o.layers.mask = 0;
      S.hidden.push(o);
      S._hostSnap.children.push({ o, vis: o._mgIso, mask: o._mgLay });
    }
  }
  if (rend && rend.shadowMap && S._sh == null) {
    S._sh = { enabled: rend.shadowMap.enabled, auto: rend.shadowMap.autoUpdate };
    rend.shadowMap.enabled = false; rend.shadowMap.autoUpdate = false;
  }
  return true;
}
function restoreHostWorld() {
  if (!S || !A || !A.L || !A.L.lvl) return false;
  const L = A.L, scene = L.lvl.scene, rend = A.renderer, cam = L.cam, snap = S._hostSnap;
  const sameLvl = S.lvl === L.lvl;
  if (S.hidden) {
    for (const o of S.hidden) { o.visible = o._mgIso; if (o.layers) o.layers.mask = o._mgLay; }
    S.hidden = null;
  }
  if (snap) {
    // Only restore level-owned environment, renderer shadowMap, and camera state if we are still on the same level.
    if (sameLvl) {
      if (scene && snap.fog !== undefined) scene.fog = snap.fog;
      if (scene && snap.bg !== undefined) scene.background = snap.bg;
      if (rend && snap.clearColor && rend.setClearColor) rend.setClearColor(snap.clearColor, snap.clearAlpha != null ? snap.clearAlpha : 1);
      if (rend && snap.exposure != null) rend.toneMappingExposure = snap.exposure;
      if (cam && snap.camPos) cam.position.copy(snap.camPos);
      if (cam && snap.camQuat) cam.quaternion.copy(snap.camQuat);
      if (cam && snap.camFov != null) { cam.fov = snap.camFov; if (cam.updateProjectionMatrix) cam.updateProjectionMatrix(); }
      if (rend && rend.shadowMap && snap.shadow) { rend.shadowMap.enabled = snap.shadow.enabled; rend.shadowMap.autoUpdate = snap.shadow.auto; }
    }
    if (snap.focus && snap.focus.isConnected && typeof snap.focus.focus === 'function') { try { snap.focus.focus(); } catch (e) { /* focus unavailable */ } }
    S._hostSnap = null;
  }
  if (sameLvl && S._sh && rend && rend.shadowMap) { rend.shadowMap.enabled = S._sh.enabled; rend.shadowMap.autoUpdate = S._sh.auto; }
  S._sh = null;
  return true;
}
function build() {
  const L = A.L, g = S.g, m = S.mod;
  if (S.root) teardown();
  const [ax, az, yaw] = g.arena;
  const ay = g.water ? L.mods.B.WATER_Y : A.supportY(ax, az);
  const root = new THREE.Group(); root.name = 'mg-arena:' + g.id; root.position.set(ax, ay, az); root.rotation.y = yaw; L.lvl.scene.add(root); root.updateMatrixWorld(true);
  S.root = root; S.heroOn = true; S.heroSpeed = 0;
  const ctx = S.ctx = {
    THREE, L, root, sid: S.sid, easy: S.easy, tries: S.fails, tier: S.tier, master: S.tier === 'master', rnd: rng((Date.now() & 0xffff) + 7), water: !!g.water, renderer: A.renderer,
    gy: (lx, lz) => { if (g.water) return 0; const w = root.localToWorld(new THREE.Vector3(lx, 0, lz)); return A.supportY(w.x, w.z) - ay; },
    hero: L.hero,
    placeHero(lx, ly, lz, lyaw = 0, speed = 0) { const h = L.hero; if (!h) return; const w = root.localToWorld(new THREE.Vector3(lx, ly, lz)); h.root.position.copy(w); h.root.rotation.y = yaw + lyaw; S.heroSpeed = speed; },
    heroVisible(on) { if (L.hero) L.hero.root.visible = on; S.heroOn = on; },
    cam(px, py, pz, lx, ly, lz, snap) { const p = root.localToWorld(new THREE.Vector3(px, py, pz)), l = root.localToWorld(new THREE.Vector3(lx, ly, lz)); S.camT = { p, l }; if (snap) S.camSnap = true; },
    setFov(f) { S.fov = f; },
    roll(r) { S.rollT = r || 0; },   // kit v1.1: camera roll target in radians; eased in the camera step and cleared on exit
    wave(lx, lz, kind = 'salt') { const w = root.localToWorld(new THREE.Vector3(lx, 0, lz)); return waveHeight(w.x, w.z, (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000, kind); },
    feel: S.feel,
    rm: reducedMotion,
    isTouch: () => isTouchUI(),
    cueText: (label, key = 'E') => (isTouchUI() ? label : (label + ' · ' + key)),
    sfxEdge: (edgeKey, active, name) => playSfxEdge(edgeKey, active, name),
    feelSpec: { BUFFER_S, COYOTE_S, HITSTOP_S, SHAKE_S },
    suspendHostWorld: (keep = [], drop = []) => suspendHostWorld(keep, drop),
    restoreHostWorld: () => restoreHostWorld(),
    // open-sea / night games: hide the level's own scenery (lights, sky and the hero stay) until the game closes
    isolate(keep = [], drop = []) { suspendHostWorld(keep, drop); },
    status, meter, msg, actLabel, prompt, flash,
    // v3.13 rails: tagged misses for the recap card, and one multiple-choice history gate per run
    miss(tag) { if (!S || S.attract || !tag) return; S.misses[tag] = (S.misses[tag] || 0) + 1; },
    gate(q) { return gate(q); },
    sfx: (n) => playSfx(n),
    portrait: () => window.innerWidth <= 500 || window.innerHeight > window.innerWidth * 1.05,
    tutorial: () => !!(S && S.tut && S.t < (S.tutT || 0)),
    grace(why) { if (!S || S.graced) return false; S.graced = true; msg(why || 'Almost! That one does not count — try again.', 'info', 1.8); playSfx('warn'); flash('bad'); return true; },
    win: (summary) => win(summary), lose: (why) => fail(why),
  };
  ctx.kit = S.kit = makeKit(ctx);
  S.game = m.build(ctx);
  root.updateMatrixWorld(true);
}
function teardown() {
  if (!S || !S.root) return;
  try { S.game && S.game.dispose && S.game.dispose(); } catch (e) { console.warn('minigame:dispose', e); }
  try { S.kit && S.kit.dispose(); } catch (e) { console.warn('minigame:kit-dispose', e); }
  restoreHostWorld();
  if (S.root.parent) S.root.parent.remove(S.root); S.root = null; S.game = null; S.kit = null;
}
const starBal = () => { try { const st = window.ABRPG && window.ABRPG.state ? window.ABRPG.state() : null; return st && st.stars ? st.stars.balance : 0; } catch (e) { return 0; } };
function replayArcade() {
  if (!S || !S.arcade) { again(); return; }
  if (starBal() < PAY.first) { A.toast('Need ⭐ ' + PAY.first + ' to play again!'); return; }
  try {
    if (!window.ABRPG || !window.ABRPG.chargeArcade || !window.ABRPG.chargeArcade(S.sid, S.g.id, S.mod.title)) {
      A.toast('Need ⭐ ' + PAY.first + ' to play again!'); return;
    }
  } catch (e) { console.error(e); A.toast('Could not start Arcade replay.'); return; }
  try {
    again();
    if (window.ABRPG && window.ABRPG.clearArcadeCharge) window.ABRPG.clearArcadeCharge(S.sid, S.g.id);
  } catch (e) {
    console.error(e);
    if (window.ABRPG && window.ABRPG.refundArcade) window.ABRPG.refundArcade(S.sid, S.g.id, S.mod.title, 'replay-error');
    A.toast('Could not restart that mini-game. Your ⭐ ' + PAY.first + ' was refunded.');
  }
}
const payLine = () => { if (S && S.arcade) return 'Arcade play · ⭐ ' + PAY.first + ' entry (0 ⭐ payout · practice quota unchanged).'; const r = window.ABRPG && window.ABRPG.miniGameRec ? window.ABRPG.miniGameRec(S.sid, S.g.id) : null;
  return r && r.won ? '✅ You won this one before. Replays pay ' + PAY.practice + ' ⭐ (' + r.practiceLeft + ' left today).' : 'Win it once for <b>' + PAY.first + ' ⭐</b>. Replays pay ' + PAY.practice + ' ⭐ (up to ' + PAY.perDay + ' a day).'; };
function intro() {
  const m = S.mod; S.phase = 'intro'; $('mg-title').textContent = m.icon + ' ' + m.title;
  const unl = masterOpen(), btns = [{ t: touchText('▶ Play <kbd>E</kbd>'), f: () => { setTier(S.easy ? 'apprentice' : 'journeyman'); play(); } }];
  if (unl && m.master) btns.push({ t: '🏅 Master', cls: 'alt', f: () => { setTier('master'); S.phase = 'again'; play(); } });
  btns.push({ t: touchText(S.arcade ? '🕹️ Back to Arcade <kbd>Esc</kbd>' : 'Not now <kbd>Esc</kbd>'), cls: 'alt', back: true, f: () => exit() });
  const rec = window.ABRPG && window.ABRPG.miniGameRec ? window.ABRPG.miniGameRec(S.sid, S.g.id) : null;
  const bestParts = [];
  if (rec && rec.bestTime > 0) bestParts.push('⏱ Best: <b>' + rec.bestTime.toFixed(1) + 's</b>');
  if (rec && rec.masterWon) bestParts.push('🏅 <b>Master medal</b>');
  const bestLine = bestParts.length ? '<p class="tier">' + bestParts.join(' · ') + '</p>' : '';
  const tl = !m.master ? '' : unl ? '<p class="tier">🏅 <b>Master</b> is open: ' + (m.masterNote || 'tighter and tougher') + '. Same stars.</p>' : '<p class="tier">🔒 Win once to open 🏅 <b>Master</b>.</p>';
  card('<h3>' + m.icon + ' ' + m.title + '</h3><div class="era">' + m.era + '</div><p>' + m.intro + '</p><p class="how">🎮 ' + touchText(m.how) + '</p>' + bestLine + tl + '<p class="pay">' + payLine() + '</p>', btns);
  $('mg-card').classList.toggle('letter-intro', !!m.neonNight);
  if (m.neonNight) attachNeonNightToggle();
}
function play() {
  hideCard(); if (S.phase === 'again' || (S.phase !== 'intro' && S.phase !== 'pause')) build(); S.phase = 'play'; S.t = 0; S.fixedAcc = 0; S.rewardEmitted = false; S.presses = 0; S.ctx.easy = S.easy; S.ctx.tier = S.tier; S.ctx.master = S.tier === 'master'; S.graced = false; S.misses = {}; S.gated = false; if (sfx && sfx.resetEdges) sfx.resetEdges();
  $('mg-top').hidden = false; $('mg-act').hidden = false; actLabel(S.mod.act || 'Go'); status(''); A.clearHeld();
  S.tut = !quiet() && firstPlay() && !S.easy; S.tutT = S.tut ? 4.8 : 0;
  playIris();
  if (S.game.start) S.game.start();
  if (S.tut && S.mod.tryit) prompt('👋 Try it: ' + touchText(S.mod.tryit), 4.8);
  else if (S.tut) prompt('👋 Try it: ' + touchText(S.mod.how || 'Follow the hint on the screen.'), 4.8);
  if (S.easy) msg('🐢 Easy mode', 'info', 1.6); else if (S.tier === 'master') msg('🏅 Master', 'info', 1.6);
  tierTitle();
  if (sfx) sfx.unlock();
}
function pause() {
  if (!S || S.phase !== 'play') return;
  S.phase = 'pause'; S.fixedAcc = 0; prompt(null); meter(null); A.clearHeld();
  if (S.game && S.game.onPause) { try { S.game.onPause(); } catch (e) { console.warn('[mg] onPause', e); } }
  card('<h3>⏸ Paused</h3><p>' + (isTouchUI() ? 'Your game is waiting. Tap Resume to continue, or Quit to leave.' : 'Your game is waiting. Press <kbd>E</kbd> to resume, or leave with <kbd>Esc</kbd>.') + '</p>',
    [{ t: touchText('▶ Resume <kbd>E</kbd>'), f: unpause }, { t: touchText(S.arcade ? '🕹️ Back to Arcade <kbd>Esc</kbd>' : 'Quit <kbd>Esc</kbd>'), cls: 'alt', back: true, f: () => exit() }]);
}
function unpause() {
  if (!S || S.phase !== 'pause') return;
  hideCard(); S.phase = 'play'; S.fixedAcc = 0; $('mg-top').hidden = false; $('mg-act').hidden = false; actLabel(S.mod.act || 'Go'); A.clearHeld();
  if (S.game && S.game.onResume) { try { S.game.onResume(); } catch (e) { console.warn('[mg] onResume', e); } }
}
const resume = unpause;
function win(summary) {
  if (!S || (S.phase !== 'play' && S.phase !== 'attract')) return;
  if (S.attract) { loopAttract(); return; } S.phase = 'won'; meter(null); $('mg-act').hidden = true;
  try { S.game && S.game.onEnd && S.game.onEnd(); } catch (e) { console.warn('[mg] onEnd', e); }
  // Best-time scoring uses simulation time (S.t in FIXED_DT = 1/60s steps, clamped at MAX_DT = 0.05s)
  // rather than wall-clock time so slow frames, hitstop, or tab pauses never skew personal bests.
  const winTime = S.t > 0 ? Math.round(S.t * 10) / 10 : 0;
  const winOpts = { arcade: !!S.arcade, timeSec: winTime, master: S.tier === 'master' };
  let res = null;
  if (!S.rewardEmitted) {
    S.rewardEmitted = true;
    try { res = window.ABRPG.miniGame(S.sid, S.g.id, S.mod.title, winOpts); } catch (e) { console.error(e); }
  }
  const pay = S.arcade ? '<p class="pay">Arcade play · ⭐ ' + PAY.first + ' entry (0 ⭐ payout · practice quota unchanged)</p>' : !res ? '' : res.first ? '<p class="big">+' + res.stars + ' ⭐ for your first win!</p>' : res.stars ? '<p class="big">+' + res.stars + ' ⭐ practice stars</p>' : '<p class="pay">No more practice stars today, but you can always play for fun.</p>';
  mgStreak++;
  const isReplayWin = !!(res && (S.arcade ? res.arcadeWins > 1 : !res.first));
  const streakHtml = (isReplayWin || mgStreak >= 2) ? '<div class="mg-streak-banner">🔥 ' + mgStreak + '-win streak!' + (isReplayWin ? ' · Replay victory' : '') + '</div>' : '';
  S.lastWin = res; msg('🎉 You did it!', 'good', 1.4); flash('good'); playSfx('win'); prompt(null);
  if (isReplayWin) playStarBurst();
  setTimeout(() => { if (!S || S.phase !== 'won') return;
    let btns;
    if (S.arcade) {
      btns = [];
      if (starBal() >= PAY.first) btns.push({ t: '🔁 Play Again (⭐ ' + PAY.first + ')', f: () => replayArcade() });
      btns.push({ t: touchText('🕹️ Back to Arcade <kbd>Esc</kbd>'), cls: btns.length ? 'alt' : '', back: true, f: () => exit() });
    } else {
      btns = [{ t: touchText('▶ Keep exploring <kbd>E</kbd>'), back: true, f: () => exit() }, { t: '🔁 Play again', cls: 'alt', f: again }];
      if (S.tier !== 'master' && S.mod.master) btns.push({ t: '🏅 Try Master', cls: 'alt', f: () => { setTier('master'); again(); } });
    }
    const meta = [];
    if (winTime > 0) meta.push('⏱ ' + winTime.toFixed(1) + 's' + (res && res.newBestTime ? ' <b>(New best!)</b>' : (res && res.bestTime > 0 ? ' (Best: ' + res.bestTime.toFixed(1) + 's)' : '')));
    if (S.tier === 'master') meta.push(res && res.newMaster ? '🏅 <b>Master medal earned!</b>' : '🏅 Master cleared');
    const metaHtml = meta.length ? '<p class="tier">' + meta.join(' · ') + '</p>' : '';
    card('<h3>🎉 ' + S.mod.title + ': you did it!' + (S.tier === 'master' ? ' 🏅' : '') + '</h3>' + streakHtml + (summary ? '<p>' + summary + '</p>' : '') + metaHtml + recapHtml(true) + pay + '<p>📜 ' + S.mod.fact + '</p>', btns); }, 1100);
}
function fail(why) {
  if (!S || (S.phase !== 'play' && S.phase !== 'attract')) return;
  if (S.attract) { loopAttract(); return; } S.phase = 'lost'; S.fails++; mgStreak = 0; meter(null); $('mg-act').hidden = true;
  try { S.game && S.game.onEnd && S.game.onEnd(); } catch (e) { console.warn('[mg] onEnd', e); }
  msg('😅 So close!', 'bad', 1.2); flash('bad'); playSfx('lose'); prompt(null);
  setTimeout(() => { if (!S || S.phase !== 'lost') return;
    let btns;
    if (S.arcade) {
      btns = [];
      if (starBal() >= PAY.first) btns.push({ t: '🔁 Play Again (⭐ ' + PAY.first + ')', f: () => replayArcade() });
      btns.push({ t: touchText('🕹️ Back to Arcade <kbd>Esc</kbd>'), cls: btns.length ? 'alt' : '', back: true, f: () => exit() });
    } else {
      btns = [{ t: touchText('🔁 Try again <kbd>E</kbd>'), f: again }];
      if (S.fails >= 2 && !S.easy) btns.push({ t: '🐢 Try easy mode', cls: 'alt', f: () => { setTier('apprentice'); again(); } });
      if (S.tier === 'master') btns.push({ t: '⚒ Journeyman', cls: 'alt', f: () => { setTier('journeyman'); again(); } });
      btns.push({ t: touchText('Back to exploring <kbd>Esc</kbd>'), cls: 'alt', back: true, f: () => exit() });
    }
    card('<h3>😅 So close!</h3><p>' + (why || 'Give it another go.') + '</p>' + recapHtml(false) + (S.arcade ? '<p class="pay">Arcade play · ⭐ ' + PAY.first + ' entry</p>' : '') + (S.fails >= 2 ? '<p class="how">💡 ' + touchText(S.mod.hint) + '</p>' : '') + (!S.arcade && S.fails >= 2 && !S.easy ? '<p class="pay">Easy mode still pays the same stars.</p>' : ''), btns); }, 900);
}
function again() { hideCard(); S.phase = 'again'; build(); play(); }
function quit() { if (!S) return; if (S.phase === 'play' || S.phase === 'intro' || S.phase === 'pause' || S.phase === 'attract' || S.phase === 'gate') { mgStreak = 0; exit(); } }
export function abort() {   // JOH-106: host fail / exitLevel / palette — tear down without Classic/Arcade return side effects
  if (!S) return;
  returnClassic = null; returnArcade = false;
  exit(true);
}
export function exit(silent) {
  if (!S) return; const L = A.L; const sameLvl = S.lvl === L.lvl; const back = returnClassic; returnClassic = null; const backArc = returnArcade; returnArcade = false; mgStreak = 0; lastMgKey = null;
  clearTimeout(irisT); irisT = null; clearTimeout(burstT); burstT = null;
  teardown(); hideCard(); meter(null); prompt(null); $('mg-msg').hidden = true; $('mg-flash').hidden = true; if ($('mg-iris')) { $('mg-iris').hidden = true; $('mg-iris').className = ''; } if ($('mg-burst')) { $('mg-burst').hidden = true; $('mg-burst').innerHTML = ''; } $('mg-ui').hidden = true; $('mg-top').hidden = true; $('mg-act').hidden = true; if ($('mg-attract')) $('mg-attract').hidden = true;
  if (L.cam && S.fov0 != null && sameLvl) { L.cam.fov = S.fov0; L.cam.updateProjectionMatrix(); }
  document.body.classList.remove('mg-on');
  if (L.hero) { L.hero.root.visible = true; L.hero.root.position.copy(L.pos); L.hero.root.rotation.y = L.yaw; }
  S = null; A.clearHeld();
  if (!silent) try { A.snapCam(); } catch (e) { console.warn('minigame:snapCam', e); }
  if (backArc && sameLvl && A.returnArcade) { try { A.returnArcade(); } catch (e) { console.warn(e); } }
  else if (back && sameLvl && A.returnClassic) { try { A.returnClassic(back); } catch (e) { console.warn(e); } }
}

// ---- test hook (tests/minigames-test.js) ----
const hook = {
  get active() { return !!S; }, get phase() { return S ? S.phase : null; }, get id() { return S ? S.g.id : null; }, get attract() { return !!(S && S.attract); }, get feel() { return S && S.feel; }, needs3d: () => !!(S && (S.phase === 'play' || S.phase === 'attract')),
  get easy() { return S ? S.easy : null; }, get tier() { return S ? S.tier : null; }, get misses() { return S ? Object.assign({}, S.misses) : null; }, get gate() { return S && S.gateQ ? S.gateQ.order.map(o => S.gateQ.q.a[o]) : null; }, answer: (right) => { if (!S || !S.gateQ) return false; const k = S.gateQ.order.indexOf(0); S.gatePick(right ? k : (k + 1) % S.gateQ.order.length); return true; }, setTier: t => setTier(t), masterOpen: () => masterOpen(), get fails() { return S ? S.fails : null; },
  reg: REG, L: () => A && A.L, ctx: () => S && S.ctx, game: () => S && S.game, live: LIVE,
  open: (sid, id, opts) => open(sid, id, opts),
  play: () => S && S.phase === 'intro' && play(), press, quit, exit: () => exit(), pause, unpause,
  resume, suspendHostWorld, restoreHostWorld,
  step: (dt = 1 / 60) => step(Math.min(Math.max(0, Number(dt) || 0), MAX_DT), Math.min(Math.max(0, Number(dt) || 0), MAX_DT)),
  forceTimeout: () => { if (!S || S.phase !== 'play') return false; if (S.game && S.game.forceTimeout) { S.game.forceTimeout(); step(FIXED_DT, FIXED_DT); return true; } fail('(timeout)'); return true; },
  forceWin: () => { if (!S || S.phase !== 'play') return false; if (S.game && S.game.forceWin) { S.game.forceWin(); return true; } win('(test)'); return true; },
  getDebugState: () => ({
    active: !!S,
    phase: S ? S.phase : null,
    id: S ? S.g.id : null,
    sid: S ? S.sid : null,
    tier: S ? S.tier : null,
    easy: S ? S.easy : null,
    t: S ? S.t : 0,
    fixedAcc: S ? (S.fixedAcc || 0) : 0,
    maxDt: MAX_DT,
    presses: S ? (S.presses || 0) : 0,
    hints: S ? (S.hints || 0) : 0,
    fails: S ? (S.fails || 0) : 0,
    rewardEmitted: !!(S && S.rewardEmitted),
    rewardCap: PAY.first,
    hostSuspended: !!(S && S._hostSnap),
    reducedMotion: reducedMotion(),
    touch: isTouchUI(),
    game: S && S.game ? (S.game.getDebugState ? S.game.getDebugState() : (S.game.peek ? S.game.peek() : null)) : null,
  }),
  cheatWin: () => S && S.phase === 'play' && win('(test)'), cheatLose: () => S && S.phase === 'play' && fail('(test)'),
  card: () => { const c = $('mg-card'); return c.hidden ? null : c.innerText; }, primary: () => S && S.cardPrimary && S.cardPrimary(), back: () => S && S.cardBack && S.cardBack(),
};
