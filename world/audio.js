// world/audio.js — v3.6 master sound bus.
// Ambience, footsteps, UI and mini-game stingers share one Web Audio graph, one mute, and one volume.
// Settings live in localStorage key americanBeginningsRPG_sound (never in the progress save).
// Silent until a user gesture unlocks the context (iOS/WebKit rule). A one-time first-run prompt
// asks Sound on or off. Quiet test mode (__world.quiet) stays silent and never shows the prompt.
const KEY = 'americanBeginningsRPG_sound';
const MG_KEY = 'abrpg-mg-mute'; // pre-v3.6 mini-game mute; migrated once
const MG_MUTE_KEY = 'ab_mg_mute'; // kept in sync with world/minigames/sfx.js

let ac = null, master = null, sfxG = null, ambG = null, duckG = null;
let unlocked = false, asked = false, on = true, vol = 0.8, held = false;
let amb = null, ambSid = null, ducking = false, footT = 0, lastUi = 0, askTimer = 0, inited = false;

function quiet() { return !!(window.__world && window.__world.quiet); }
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      asked = !!d.asked; on = d.on !== false; vol = typeof d.vol === 'number' ? Math.max(0, Math.min(1, d.vol)) : 0.8;
      return;
    }
    // migrate the old session mini-game mute if the new key has never been written
    try { if (sessionStorage.getItem(MG_KEY) === '1') { asked = true; on = false; save(); } } catch (e) { }
  } catch (e) { }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ asked: true, on: !!on, vol })); } catch (e) { }
}
function silenced() { return quiet() || !on || !asked || !unlocked || document.hidden; }
function ctx() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.28 * vol; master.connect(ac.destination);
    duckG = ac.createGain(); duckG.gain.value = 1; duckG.connect(master);
    ambG = ac.createGain(); ambG.gain.value = 0; ambG.connect(duckG);
    sfxG = ac.createGain(); sfxG.gain.value = 1; sfxG.connect(master);
  }
  return ac;
}
function applyVol() { if (master && ac) master.gain.setTargetAtTime(0.28 * vol, ac.currentTime, 0.05); }

export function unlock() {
  if (quiet()) return;
  // v4.2 (Gemini audit of v4.1, #3): never create or resume the AudioContext before the player has touched or typed anything
  // (Chrome warns about it). Browsers without navigator.userActivation keep the old behaviour.
  const ua = typeof navigator !== 'undefined' && navigator.userActivation; if (ua && !ua.hasBeenActive && !ua.isActive) return;
  try {
    ctx();
    if (ac.state === 'suspended') ac.resume();
    unlocked = true;
    if (asked && on && ambSid && !amb) startAmbience(ambSid);
  } catch (e) { }
}

function env(node, dest, t, dur, v, a = 0.01) {
  const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur); node.connect(g); g.connect(dest); node.start(t); node.stop(t + dur + 0.03);
}
function beep(freq, dur, type = 'sine', v = 0.7, slide, dest) {
  if (silenced()) return; try {
    const a = ctx(), t = a.currentTime, o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur); env(o, dest || sfxG, t, dur, v);
  } catch (e) { }
}
function noise(dur, v = 0.4, freq = 800, type = 'bandpass', dest) {
  if (silenced()) return; try {
    const a = ctx(), t = a.currentTime, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = type === 'bandpass' ? 0.8 : 0.4;
    src.connect(f); env(f, dest || sfxG, t, dur, v, 0.015);
  } catch (e) { }
}

const SFX = {
  hit: () => beep(740, 0.11, 'triangle', 0.7),
  miss: () => beep(196, 0.16, 'square', 0.35, 110),
  win: () => { beep(523, 0.12, 'triangle', 0.6); setTimeout(() => beep(659, 0.12, 'triangle', 0.6), 90); setTimeout(() => beep(784, 0.22, 'triangle', 0.7), 180); },
  lose: () => beep(220, 0.28, 'sawtooth', 0.3, 110),
  whoosh: () => noise(0.22, 0.35, 1200),
  splash: () => noise(0.22, 0.42, 600),
  thunk: () => beep(130, 0.1, 'sine', 0.7),
  click: () => beep(720, 0.04, 'square', 0.22),
  ok: (p = 1) => { const f = Math.max(0.9, Math.min(1.5, Number(p) || 1)); beep(523 * f, 0.08, 'triangle', 0.55); setTimeout(() => beep(784 * f, 0.12, 'triangle', 0.6), 70); },
  bad: () => beep(196, 0.16, 'square', 0.32, 110),
  fire: () => noise(0.28, 0.22, 400),
  hoof: () => beep(90, 0.07, 'sine', 0.45),
  wind: () => noise(0.35, 0.18, 900),
  paddle: () => noise(0.12, 0.28, 500),
  warn: () => beep(392 * (0.94 + Math.random() * 0.12), 0.12, 'triangle', 0.45),
  scoop: () => { noise(0.12, 0.3, 700 * (0.93 + Math.random() * 0.14)); beep(620 * (0.93 + Math.random() * 0.14), 0.08, 'sine', 0.4); },
  jump: () => { const j = 0.94 + Math.random() * 0.12; beep(300 * j, 0.1, 'sine', 0.4, 520 * j); },
  ring: () => { const j = 0.98 + Math.random() * 0.04; beep(659 * j, 0.09, 'sine', 0.4); setTimeout(() => beep(880 * j, 0.14, 'sine', 0.45), 70); },
  card: () => beep(480 * (0.93 + Math.random() * 0.14), 0.06, 'triangle', 0.25),
  star: () => { const j = 0.98 + Math.random() * 0.04; beep(784 * j, 0.08, 'sine', 0.45); setTimeout(() => beep(1046 * j, 0.16, 'sine', 0.5), 80); },
  door: () => { const j = 0.93 + Math.random() * 0.14; beep(180 * j, 0.08, 'sine', 0.4); noise(0.1, 0.2, 400 * j, 'lowpass'); },
  grass: () => noise(0.07, 0.16, 900 * (0.93 + Math.random() * 0.14), 'bandpass'),
  snow: () => noise(0.08, 0.14, 1400 * (0.93 + Math.random() * 0.14), 'highpass'),
  wood: () => beep(140 * (0.92 + Math.random() * 0.16), 0.06, 'sine', 0.28),
  dirt: () => noise(0.07, 0.15, 500 * (0.93 + Math.random() * 0.14), 'lowpass'),
  water: () => noise(0.1, 0.2, 700 * (0.93 + Math.random() * 0.14), 'bandpass'),
};

const lastPlay = {};   // v4.0 (Gemini #32): the same cue within 50 ms is dropped, so a button mash cannot stack a dozen oscillators
export function play(name, arg) {
  if (silenced() || !name) return;
  const tn = (typeof performance !== 'undefined' ? performance.now() : Date.now()); if (tn - (lastPlay[name] || -1e9) < 50) return; lastPlay[name] = tn;
  try { SFX[name] && SFX[name](arg); } catch (e) { }
}

export function foot(surface, dt, moving) {
  if (!moving) { footT = 0; return; }
  footT += dt;
  const gap = surface === 'water' ? 0.62 : surface === 'snow' ? 0.52 : 0.42;
  if (footT < gap) return;
  footT = 0;
  play(SFX[surface] ? surface : 'dirt');
}

function noiseLoop(type, freq, q, dest, v) {
  const a = ctx(), n = a.sampleRate * 2, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.5;
  const g = a.createGain(); g.gain.value = v;
  src.connect(f); f.connect(g); g.connect(dest); src.start();
  return { src, f, g };
}
function pulse(isAlive, fn, lo, hi) {
  let to = 0;
  const tick = () => { if (!isAlive()) return; if (!silenced()) { try { fn(); } catch (e) { } } to = setTimeout(tick, lo + Math.random() * (hi - lo)); };
  to = setTimeout(tick, lo + Math.random() * (hi - lo));
  return () => clearTimeout(to);
}

function buildAmbience(sid) {
  const dest = ambG, stops = [], subTimers = [];
  let alive = true;
  const isAlive = () => alive;
  const later = (fn, ms) => { const id = setTimeout(() => { if (alive && !silenced()) try { fn(); } catch (e) { } }, ms); subTimers.push(id); };
  const add = (node) => {
    stops.push(() => {
      try { node.src && node.src.stop(); } catch (e) { }
      try { node.src && node.src.disconnect(); } catch (e) { }
      try { node.f && node.f.disconnect(); } catch (e) { }
      try { node.g && node.g.disconnect(); } catch (e) { }
    });
  };
  const chirp = (freq) => { const a = ctx(), t = a.currentTime, o = a.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * (0.7 + Math.random() * 0.5), t + 0.12); env(o, dest, t, 0.14 + Math.random() * 0.08, 0.07 + Math.random() * 0.05); };
  const creak = (freq) => { const a = ctx(), t = a.currentTime, o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(freq, t); o.frequency.linearRampToValueAtTime(freq * 0.7, t + 0.35); env(o, dest, t, 0.4, 0.04, 0.05); };
  const bell = (freq, dur = 0.7, v = 0.035) => { beep(freq, dur, 'sine', v, freq * 0.996, dest); beep(freq * 2.0, dur * 0.45, 'triangle', v * 0.28, freq * 1.99, dest); };
  if (sid === 's1') {
    add(noiseLoop('lowpass', 280, 0.4, dest, 0.22));
    add(noiseLoop('bandpass', 900, 0.6, dest, 0.08));
    stops.push(pulse(isAlive, () => creak(90 + Math.random() * 40), 1800, 4200));
    stops.push(pulse(isAlive, () => noise(0.04, 0.04, 2200 + Math.random() * 800, 'bandpass', dest), 650, 2100));
    stops.push(pulse(isAlive, () => beep(1480 + Math.random() * 420, 0.22, 'sine', 0.018, 1240, dest), 5200, 9800));
  } else if (sid === 's2') {
    add(noiseLoop('bandpass', 500, 0.5, dest, 0.12));
    add(noiseLoop('lowpass', 220, 0.4, dest, 0.08));
    stops.push(pulse(isAlive, () => chirp(1800 + Math.random() * 1400), 700, 2200));
    stops.push(pulse(isAlive, () => { const f = 392 + Math.random() * 40; beep(f, 0.42, 'sine', 0.025, f * 1.01, dest); later(() => beep(f * 1.5, 0.48, 'sine', 0.02, f * 1.49, dest), 280); }, 7000, 13000));
  } else if (sid === 's3') {
    add(noiseLoop('lowpass', 240, 0.35, dest, 0.2));
    add(noiseLoop('bandpass', 700, 0.5, dest, 0.12));
    stops.push(pulse(isAlive, () => creak(120 + Math.random() * 50), 2200, 5000));
    stops.push(pulse(isAlive, () => noise(0.45, 0.065, 300 + Math.random() * 140, 'lowpass', dest), 2400, 5200));
  } else if (sid === 's4') {
    add(noiseLoop('lowpass', 260, 0.4, dest, 0.16));
    add(noiseLoop('bandpass', 800, 0.5, dest, 0.08));
    stops.push(pulse(isAlive, () => chirp(1400 + Math.random() * 800), 1400, 3200));
    stops.push(pulse(isAlive, () => noise(0.4, 0.06, 400, 'lowpass', dest), 3000, 7000));
  } else if (sid === 's5') {
    add(noiseLoop('lowpass', 230, 0.4, dest, 0.14));
    stops.push(pulse(isAlive, () => chirp(1600 + Math.random() * 1200), 900, 2600));
    stops.push(pulse(isAlive, () => creak(150), 4000, 8000));
  } else if (sid === 's6') {
    add(noiseLoop('lowpass', 200, 0.35, dest, 0.1));
    add(noiseLoop('bandpass', 600, 0.4, dest, 0.06));
    stops.push(pulse(isAlive, () => chirp(1500 + Math.random() * 1000), 1200, 3000));
    stops.push(pulse(isAlive, () => noise(0.25, 0.05, 350, 'lowpass', dest), 2500, 6000));
    stops.push(pulse(isAlive, () => bell(587, 0.65, 0.022), 9500, 15500));
  } else if (sid === 's7') {
    add(noiseLoop('lowpass', 180, 0.4, dest, 0.14));
    stops.push(pulse(isAlive, () => chirp(1200 + Math.random() * 800), 1600, 4000));
    stops.push(pulse(isAlive, () => beep(70, 0.18, 'sine', 0.08, 55, dest), 2200, 3800));
  } else if (sid === 's8') {
    add(noiseLoop('lowpass', 250, 0.35, dest, 0.16));
    add(noiseLoop('bandpass', 500, 0.5, dest, 0.08));
    stops.push(pulse(isAlive, () => creak(110 + Math.random() * 40), 1800, 4500));
    stops.push(pulse(isAlive, () => noise(0.5, 0.07, 300, 'lowpass', dest), 2000, 5000));
    stops.push(pulse(isAlive, () => bell(440, 0.85, 0.024), 9000, 15000));
  } else {
    add(noiseLoop('lowpass', 200, 0.4, dest, 0.1));
    stops.push(pulse(isAlive, () => chirp(1700 + Math.random() * 1100), 800, 2400));
    stops.push(pulse(isAlive, () => bell(784, 0.75, 0.032), 8000, 14000));
    stops.push(pulse(isAlive, () => { beep(100, 0.06, 'sine', 0.07, null, dest); later(() => beep(90, 0.06, 'sine', 0.06, null, dest), 160); later(() => beep(1175, 0.24, 'triangle', 0.025, 1318, dest), 380); }, 5000, 11000));
  }
  return {
    stop() {
      if (!alive) return;
      alive = false;
      for (const id of subTimers) clearTimeout(id);
      subTimers.length = 0;
      for (const s of stops) try { s(); } catch (e) { }
    }
  };
}

export function startAmbience(sid) {
  ambSid = sid || null;
  stopAmbience(false);
  if (!sid || silenced() || !unlocked) return;
  try {
    ctx();
    amb = buildAmbience(sid);
    const t = ac.currentTime;
    ambG.gain.cancelScheduledValues(t); ambG.gain.setValueAtTime(ambG.gain.value, t); ambG.gain.linearRampToValueAtTime(0.55, t + 1.1);
  } catch (e) { }
}
export function stopAmbience(clearSid = true) {
  if (clearSid) ambSid = null;
  if (!amb) { if (ambG && ac) ambG.gain.setTargetAtTime(0, ac.currentTime, 0.08); return; }
  try {
    const dying = amb; amb = null;
    if (ac && ambG) { const t = ac.currentTime; ambG.gain.cancelScheduledValues(t); ambG.gain.setValueAtTime(ambG.gain.value, t); ambG.gain.linearRampToValueAtTime(0, t + 0.45); }
    setTimeout(() => { try { dying.stop(); } catch (e) { } }, 500);
  } catch (e) { }
}

export function setDuck(onDuck) {
  ducking = !!onDuck;
  if (!duckG || !ac) return;
  const t = ac.currentTime;
  duckG.gain.cancelScheduledValues(t); duckG.gain.setValueAtTime(duckG.gain.value, t);
  duckG.gain.linearRampToValueAtTime(ducking ? 0.12 : 1, t + 0.25);
}
export function tickDuck() {
  if (typeof document === 'undefined') return;
  let playing = false;
  try { for (const m of document.querySelectorAll('video, audio')) if (!m.paused && !m.ended && m.readyState > 2) { playing = true; break; } } catch (e) { }
  if (playing !== ducking) setDuck(playing);
}

function syncMgMute() {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(MG_MUTE_KEY, on ? '0' : '1'); }
  catch (e) { console.warn('[audio] syncMgMute', e); }
}
export function setOn(v) { on = !!v; asked = true; save(); syncMgMute(); applyMute(); if (on) { unlock(); if (ambSid) startAmbience(ambSid); } else stopAmbience(false); syncButtons(); }
export function setMuted(m) { setOn(!m); }
export function setVol(v) { vol = Math.max(0, Math.min(1, +v || 0)); save(); applyVol(); }

function applyMute() { if (master && ac) master.gain.setTargetAtTime(on && asked && !quiet() ? 0.28 * vol : 0, ac.currentTime, 0.05); }

export function syncButtons() {
  const label = !asked ? '🔊 Sound' : (on ? '🔊 Sound' : '🔇 Muted');
  const title = !asked ? 'Choose whether sound is on' : (on ? 'Sound is on — tap to mute' : 'Sound is off — tap to turn on');
  for (const id of ['w-mute', 'btn-sound', 'mg-mute']) {
    const b = document.getElementById(id); if (!b) continue;
    if (id === 'mg-mute' || id === 'w-mute') { b.textContent = on && asked ? '🔊' : '🔇'; } else { b.textContent = label; }
    b.title = title; b.setAttribute('aria-pressed', asked && !on ? 'true' : 'false');
  }
  const sl = document.getElementById('snd-vol'); if (sl) sl.value = String(Math.round(vol * 100));
}

export function toggle() {
  unlock();
  if (!asked) { showPrompt(); return; }
  setOn(!on);
}

function promptHtml() {
  return '<div id="snd-ask" role="dialog" aria-label="Sound"><div class="snd-ask-in">' +
    '<h3>🔊 Sound?</h3>' +
    '<p>Would you like sound on while you explore? You can change this any time with the Sound button.</p>' +
    '<label class="snd-vol-row">Volume <input id="snd-vol-ask" type="range" min="0" max="100" value="' + Math.round(vol * 100) + '"></label>' +
    '<div class="snd-ask-btns"><button type="button" class="btn" data-snd="on">Sound on</button>' +
    '<button type="button" class="btn alt" data-snd="off">Sound off</button></div></div></div>';
}
function clearWorldHeld() {   // JOH-107: drop held walk keys / stick while the sound prompt is up, and again when it closes
  try { if (window.__world && typeof window.__world.clearHeld === 'function') window.__world.clearHeld(); }
  catch (e) { console.warn('[audio] clearHeld', e); }
}
export function showPrompt() {
  if (window.__abrpgCharSelect) return;   // v4.3.0: the character screen has its own inline Sound On/Off choice
  if (quiet() || asked || document.getElementById('snd-ask')) return;
  const w = document.createElement('div'); w.innerHTML = promptHtml(); const el = w.firstChild; document.body.appendChild(el);
  clearWorldHeld();
  const choose = (v) => { const sl = document.getElementById('snd-vol-ask'); if (sl) vol = Math.max(0, Math.min(1, sl.value / 100)); el.remove(); clearWorldHeld(); setOn(v); };
  el.querySelector('[data-snd="on"]').onclick = () => choose(true);
  el.querySelector('[data-snd="off"]').onclick = () => choose(false);
  const sl = document.getElementById('snd-vol-ask'); if (sl) sl.oninput = () => { vol = sl.value / 100; applyVol(); };
}
export function maybeAsk() {
  if (quiet() || asked) return;
  if (askTimer) return;
  // v4.1: never pop the sound prompt while a finger or mouse button is held (a drag-and-drop card in flight would land on the
  // prompt's full-screen backdrop and be lost); wait for the release, then ask.
  const fire = () => { askTimer = 0; if (quiet() || asked) return; if (window.__abrpgCharSelect) { askTimer = setTimeout(fire, 700); return; } if (held) { askTimer = setTimeout(fire, 700); return; } showPrompt(); };
  askTimer = setTimeout(fire, 2500);
}

export function helpHtml() {
  return '<div class="snd-help"><label>🔊 Volume <input id="snd-vol" type="range" min="0" max="100" value="' + Math.round(vol * 100) + '"></label>' +
    '<button type="button" class="btn small" id="snd-help-mute">' + (on ? 'Mute' : 'Unmute') + '</button></div>';
}
export function bindHelp(root) {
  if (!root) return;
  const sl = root.querySelector('#snd-vol'); if (sl) sl.oninput = () => setVol(sl.value / 100);
  const b = root.querySelector('#snd-help-mute'); if (b) b.onclick = (e) => { e.preventDefault(); toggle(); b.textContent = on ? 'Mute' : 'Unmute'; };
}

function onUiClick(e) {
  const t = e.target && e.target.closest && e.target.closest('button, .choice, .chip, .btn, .act-card');
  if (!t || t.closest('#snd-ask, #snd-vol, #snd-vol-ask, #w-mute, #btn-sound, #mg-mute, #snd-help-mute')) return;
  const now = performance.now(); if (now - lastUi < 80) return; lastUi = now;
  if (t.classList.contains('choice') || t.closest('.vcheck')) return; // quiz handlers play ok/bad themselves
  play('click');
}

function ensureButtons() {
  if (!document.getElementById('btn-sound')) {
    const tb = document.getElementById('topbar');
    if (tb) { const b = document.createElement('button'); b.id = 'btn-sound'; b.className = 'chip'; b.type = 'button'; b.title = 'Sound on/off'; b.textContent = '🔊 Sound'; tb.appendChild(b); }
  }
  const tools = document.getElementById('w-tools');
  if (tools && !document.getElementById('w-mute')) {
    const b = document.createElement('button'); b.id = 'w-mute'; b.className = 'chip'; b.type = 'button'; b.title = 'Sound on/off'; b.textContent = '🔊 Sound'; tools.appendChild(b);
  }
  const bind = (id) => { const b = document.getElementById(id); if (b && !b._snd) { b._snd = true; b.addEventListener('click', (e) => { e.preventDefault(); e.currentTarget.blur(); toggle(); }); } };
  bind('btn-sound'); bind('w-mute');
  syncButtons();
}

export function init() {
  if (inited) { ensureButtons(); return; }
  inited = true; load();
  const gest = () => { unlock(); maybeAsk(); };
  window.addEventListener('pointerdown', gest, { capture: true });
  window.addEventListener('pointerdown', () => { held = true; }, { capture: true });
  for (const k of ['pointerup', 'pointercancel']) window.addEventListener(k, () => { held = false; }, { capture: true });
  window.addEventListener('keydown', gest, { capture: true });
  window.addEventListener('touchstart', gest, { capture: true, passive: true });
  document.addEventListener('click', onUiClick, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ambG && ac) ambG.gain.setTargetAtTime(0, ac.currentTime, 0.08); } else if (asked && on && ambSid) startAmbience(ambSid); });
  ensureButtons();
  maybeAsk();
  // expose for classic screens / tests
  window.ABAudio = api;
}

const api = {
  init, unlock, play, foot, startAmbience, stopAmbience, setDuck, tickDuck,
  setOn, setMuted, setVol, toggle, maybeAsk, showPrompt, syncButtons, helpHtml, bindHelp, ensureButtons,
  get muted() { return !on; }, get enabled() { return !!on; }, get volume() { return vol; }, get ready() { return asked; }, get unlocked() { return unlocked; }, get ambience() { return ambSid; },
};
export default api;
