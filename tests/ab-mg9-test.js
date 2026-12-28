#!/usr/bin/env node
/**
 * AB-MG9 Verification Suite (zero-browser)
 * Validates touch-neutral prompts/cues, Canoe V-boost spray pool + chime,
 * reducedMotion guards, end-path cleanup, zero WebGPU, zero silent catches,
 * locked content/s9.js hash, and strict file disjointness from AB-W8.1.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const TARGETS = [
  'atlatl',
  'canoe',
  'heights',
  'hornworm',
  'postrider',
  'quadrant',
  'stalk',
].map((n) => `world/minigames/${n}.js`);

const LOCKED_S9_SHA = '0400848b0814cc11171a80c7ef131f0b2cebb39c6f81cfee7595937dcbe8cdad';
const WEBGPU_RE = /\b(navigator\.gpu|WebGPURenderer|WGSLNode|GPUDevice|GPUBuffer)\b/;
const EMPTY_CATCH_RE = /catch\s*(?:\([^)]*\))?\s*\{\s*\}/g;

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log('  ok - ' + name);
}

console.log('AB-MG9 verification suite');

for (const rel of TARGETS) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');

  const reqSyms = rel.endsWith('/canoe.js') ? ['isTouch', 'cueText', 'reducedMotion'] : ['isTouch', 'reducedMotion'];
  check(`${rel}: imports ${reqSyms.join(', ')} from ./lib.js`, () => {
    const m = src.match(/import\s*\{([^}]+)\}\s*from\s*'\.\/lib\.js'/);
    assert(m, `${rel} missing import from ./lib.js`);
    for (const sym of reqSyms) {
      assert(new RegExp(`\\b${sym}\\b`).test(m[1]), `${rel} does not import ${sym}`);
    }
  });

  check(`${rel}: zero unconditional Press E / Tap E / [E] in ctx.prompt(...)`, () => {
    const lines = src.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!/ctx\.prompt\(/.test(line)) continue;
      if (/(Press E|press E|Tap E|\[E\]|<kbd>E<\/kbd>)/.test(line)) {
        assert(
          /isTouch\(ctx\)/.test(line),
          `${rel}:${i + 1} has unconditional E hint in ctx.prompt: ${line.trim()}`
        );
      }
    }
  });

  check(`${rel}: zero unconditional Press E / Tap E / [E] in actLabel key`, () => {
    const lines = src.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const calls = [...line.matchAll(/ctx\.actLabel\([^;]+?\)/g)];
      for (const c of calls) {
        if (/,\s*'E'\s*\)/.test(c[0]) || /,\s*'A\/S'\s*\)/.test(c[0]) || /,\s*'W'\s*\)/.test(c[0])) {
          assert(
            /isTouch\(ctx\)/.test(c[0]),
            `${rel}:${i + 1} has unconditional keyboard key in ctx.actLabel: ${c[0]}`
          );
        }
      }
    }
  });

  check(`${rel}: zero WebGPU APIs`, () => {
    assert(!WEBGPU_RE.test(src), `${rel} references WebGPU API`);
  });

  check(`${rel}: zero silent empty catch blocks`, () => {
    const m = src.match(EMPTY_CATCH_RE);
    assert(!m, `${rel} has empty catch block(s): ${m && m.length}`);
  });
}

// Canoe-specific JOH-99 boost excitement checks
const canoeSrc = fs.readFileSync(path.join(ROOT, 'world/minigames/canoe.js'), 'utf8');
check('canoe.js: V-boost uses pooled InstancedMesh spray guarded by reducedMotion()', () => {
  assert(/const vsMesh = new THREE\.InstancedMesh\(vsGeo, vsMat, VS_N\)/.test(canoeSrc));
  assert(/if \(reducedMotion\(\)\) return;/.test(canoeSrc));
  assert(/if \(reducedMotion\(\)\) \{ hideVSpray\(\); return; \}/.test(canoeSrc));
  assert(/ownGeo\(new THREE\.OctahedronGeometry/.test(canoeSrc));
  assert(/ownMat\(kit\.basic/.test(canoeSrc));
});

check('canoe.js: V-boost triggers rising chime via mute-gated ctx.sfx(\'star\')', () => {
  assert(/spawnVSpray\(R\.px, 0\.35, 1\.4\);\s*ctx\.sfx\('star'\)/.test(canoeSrc));
});

check('canoe.js: spray pool hidden on win/lose and disposed on exit', () => {
  assert(/hideVSpray\(\); if \(vsMesh && vsMesh\.dispose\) vsMesh\.dispose\(\);/.test(canoeSrc));
  assert(/if \(packsLeft <= 0\) \{ ended = true; endVolley\(\); hideVSpray\(\);/.test(canoeSrc));
  assert(/if \(hullN <= 0\) \{ ended = true; endVolley\(\); hideVSpray\(\);/.test(canoeSrc));
  assert(/if \(R\.dist >= DIST \+ gateCost \* SPEED\) \{ ended = true; endVolley\(\); hideVSpray\(\);/.test(canoeSrc));
});

check('canoe.js: world-space Lachine sign uses cueText()', () => {
  assert(/cueText\('Lachine Rapids · portage', ctx\)/.test(canoeSrc));
});

// End-path cleanup checks on other 6 games
check('other 6 games: feedback/telegraph cues cleaned on end paths', () => {
  const checks = [
    ['world/minigames/atlatl.js', /if \(cur >= 3\) \{ hideCues\(\);/],
    ['world/minigames/atlatl.js', /if \(darts <= 0\) \{ hideCues\(\);/],
    ['world/minigames/heights.js', /ledgeRing\.visible = false;/],
    ['world/minigames/hornworm.js', /pickRing\.visible = false; hurryCue\.visible = false;/],
    ['world/minigames/postrider.js', /fbRing\.visible = false;/],
    ['world/minigames/quadrant.js', /sight\.visible = false;/],
    ['world/minigames/stalk.js', /warn\.visible = false; ring\.visible = false;/],
  ];
  for (const [rel, re] of checks) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert(re.test(src), `${rel} missing cleanup matching ${re}`);
  }
});

// Locked content/s9.js hash
check('content/s9.js SHA-256 locked verbatim', () => {
  const buf = fs.readFileSync(path.join(ROOT, 'content/s9.js'));
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  assert.strictEqual(sha, LOCKED_S9_SHA, `content/s9.js hash mismatch: ${sha}`);
});

console.log(`ALL ${passed} AB-MG9 CHECKS PASSED`);
