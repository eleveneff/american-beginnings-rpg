/**
 * JOH-108 — Stop Space/Enter on focused #w-obj from also firing Use.
 * Pure-Node behavioral + static checks (zero browser required).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const LOCKED_S9_SHA = '0400848b0814cc11171a80c7ef131f0b2cebb39c6f81cfee7595937dcbe8cdad';

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok - ' + name);
}

console.log('=== American Beginnings RPG · JOH-108 Test ===');

const worldSrc = fs.readFileSync(path.join(ROOT, 'world.js'), 'utf8');

function extractObjKeydownHandler(src) {
  const m = src.match(/obj\.addEventListener\("keydown",\s*(e\s*=>\s*\{[^\n]+\})\);/);
  assert(m, 'could not locate #w-obj keydown listener in world.js');
  return m[1];
}

function extractWindowKeydownBlock(src) {
  const start = src.indexOf('const HUD_CTRL_SEL =');
  const end = src.indexOf('window.addEventListener("keyup"', start);
  assert(start >= 0 && end > start, 'could not locate HUD_CTRL_SEL / window keydown block in world.js');
  return src.slice(start, end);
}

function makeObjHarness() {
  let toggles = 0;
  let captured = null;
  const obj = {
    addEventListener(type, fn) {
      if (type === 'keydown') captured = fn;
    },
  };
  const expr = extractObjKeydownHandler(worldSrc);
  const ctx = { obj, toggleObj: () => { toggles++; } };
  vm.runInNewContext('obj.addEventListener("keydown", ' + expr + ');', ctx, { filename: 'world.js:#w-obj' });
  assert(typeof captured === 'function', '#w-obj handler must register');
  return {
    fire(key) {
      const ev = {
        key,
        prevented: false,
        stopped: false,
        preventDefault() { this.prevented = true; },
        stopPropagation() { this.stopped = true; },
      };
      captured(ev);
      return ev;
    },
    get toggles() { return toggles; },
  };
}

function makeTarget(matchesSel) {
  return {
    tagName: 'DIV',
    isContentEditable: false,
    closest(sel) {
      return matchesSel(sel) ? this : null;
    },
  };
}

function makeWindowHarness() {
  let useCalls = 0;
  let captured = null;
  const win = {
    addEventListener(type, fn) {
      if (type === 'keydown') captured = fn;
    },
  };
  const ctx = {
    window: win,
    document: { getElementById: () => ({ classList: { contains: () => false } }) },
    L: { phase: 'active', cardOpen: false },
    KEYMAP: { KeyW: 'f', ArrowUp: 'f', KeyZ: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyS: 'r', ArrowRight: 'r' },
    keys: new Set(),
    shiftHeld: false,
    sprintAuto: false,
    walkLocked: () => false,
    closeCard: () => {},
    resume: () => {},
    useRing: () => { useCalls++; },
  };
  const code = extractWindowKeydownBlock(worldSrc);
  vm.runInNewContext(code, ctx, { filename: 'world.js:window-keydown' });
  assert(typeof captured === 'function', 'window keydown handler must register');
  return {
    fire(codeKey, target, repeat) {
      const ev = {
        code: codeKey,
        key: codeKey === 'Space' ? ' ' : codeKey,
        target,
        repeat: !!repeat,
        prevented: false,
        preventDefault() { this.prevented = true; },
      };
      captured(ev);
      return ev;
    },
    get useCalls() { return useCalls; },
  };
}

check('#w-obj keydown stops propagation and toggles on Enter and Space', () => {
  const h = makeObjHarness();
  const enter = h.fire('Enter');
  assert.strictEqual(enter.prevented, true, 'Enter must call preventDefault()');
  assert.strictEqual(enter.stopped, true, 'Enter must call stopPropagation()');
  assert.strictEqual(h.toggles, 1, 'Enter must toggle objective banner');

  const space = h.fire(' ');
  assert.strictEqual(space.prevented, true, 'Space must call preventDefault()');
  assert.strictEqual(space.stopped, true, 'Space must call stopPropagation()');
  assert.strictEqual(h.toggles, 2, 'Space must toggle objective banner');

  const other = h.fire('e');
  assert.strictEqual(other.prevented, false, 'other keys must not preventDefault()');
  assert.strictEqual(other.stopped, false, 'other keys must not stopPropagation()');
  assert.strictEqual(h.toggles, 2, 'other keys must not toggle objective banner');
});

check('window keydown ignores Enter/Space when target is #w-obj or HUD control', () => {
  const h = makeWindowHarness();
  const hudTargets = [
    { name: '#w-obj', match: s => s.includes('#w-obj') },
    { name: 'descendant of #w-obj', match: s => s.includes('#w-obj') },
    { name: 'button', match: s => s.includes('button') },
    { name: 'a[href]', match: s => s.includes('a[href]') },
    { name: 'select', match: s => s.includes('select') },
    { name: '[role="button"]', match: s => s.includes('[role="button"]') },
    { name: '[tabindex="0"]', match: s => s.includes('[tabindex]:not([tabindex="-1"])') },
  ];
  for (const t of hudTargets) {
    const el = makeTarget(t.match);
    const e1 = h.fire('Space', el);
    const e2 = h.fire('Enter', el);
    assert.strictEqual(e1.prevented, false, t.name + ' Space must not preventDefault');
    assert.strictEqual(e2.prevented, false, t.name + ' Enter must not preventDefault');
  }
  assert.strictEqual(h.useCalls, 0, 'useRing() must never fire for Space/Enter on HUD controls');
});

check('window keydown still fires useRing() for Space/Enter on world canvas and body', () => {
  const h = makeWindowHarness();
  const canvas = makeTarget(() => false);
  canvas.tagName = 'CANVAS';
  const body = makeTarget(() => false);
  body.tagName = 'BODY';

  const e1 = h.fire('Space', canvas);
  assert.strictEqual(e1.prevented, true, 'Space on canvas must preventDefault');
  assert.strictEqual(h.useCalls, 1, 'Space on canvas must call useRing()');

  const e2 = h.fire('Enter', body);
  assert.strictEqual(e2.prevented, true, 'Enter on body must preventDefault');
  assert.strictEqual(h.useCalls, 2, 'Enter on body must call useRing()');

  const e3 = h.fire('Space', canvas, true);
  assert.strictEqual(e3.prevented, true, 'repeat Space on canvas must still preventDefault');
  assert.strictEqual(h.useCalls, 2, 'repeat Space must not re-fire useRing()');

  const e4 = h.fire('KeyE', canvas);
  assert.strictEqual(e4.prevented, true, 'KeyE on canvas must preventDefault');
  assert.strictEqual(h.useCalls, 3, 'KeyE on canvas must call useRing()');
});

check('window keydown ignores non-Element targets safely without throwing', () => {
  const h = makeWindowHarness();
  const e1 = h.fire('Space', null);
  assert.strictEqual(e1.prevented, true);
  assert.strictEqual(h.useCalls, 1);

  const e2 = h.fire('Enter', { tagName: 'DIV', isContentEditable: false });
  assert.strictEqual(e2.prevented, true);
  assert.strictEqual(h.useCalls, 2);
});

check('guardrail: content/s9.js SHA-256 matches locked checksum verbatim', () => {
  const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'content/s9.js'))).digest('hex');
  assert.strictEqual(sha, LOCKED_S9_SHA, 'content/s9.js hash mismatch: ' + sha);
});

check('guardrail: world.js contains zero WebGPU APIs', () => {
  assert(!/navigator\.gpu|WebGPURenderer|GPUDevice|requestAdapter/.test(worldSrc), 'WebGPU API detected in world.js');
});

console.log('\nResult: ' + passed + ' passed, 0 failed');
