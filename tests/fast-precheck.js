#!/usr/bin/env node
/**
 * Fast zero-browser Node pre-check for American Beginnings RPG.
 *
 *   node tests/fast-precheck.js
 *
 * Runs in about 2 seconds. No Puppeteer / Chrome. GitHub Actions uses this as
 * the PR + main gate before any browser QA.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync, spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIR = new Set(['.git', 'vendor', 'node_modules', 'shots-harness', 'assets']);

function walkJs(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIR.has(name)) continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walkJs(p, out);
    else if (/\.(js|mjs)$/.test(name) && !/\.min\.js$/.test(name)) out.push(p);
  }
}

function runNode(args, label) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' });
  const ms = Date.now() - t0;
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  if (r.status !== 0) {
    console.error('FAIL  ' + label + ' (' + ms + ' ms, exit ' + r.status + ')');
    process.exit(r.status || 1);
  }
  console.log('  (' + label + ' ' + ms + ' ms)');
  return ms;
}

function looksLikeModule(src, file) {
  if (file.endsWith('.mjs')) return true;
  return /^\s*import\s/m.test(src) || /^\s*export\s/m.test(src);
}

const NODE_MAJOR = parseInt(process.versions.node.split('.')[0], 10) || 0;

function checkModuleFile(file) {
  return new Promise((resolve, reject) => {
    const useStdin = NODE_MAJOR < 20 && !file.endsWith('.mjs');
    const args = useStdin ? ['--input-type=module', '--check'] : ['--check', file];
    const child = spawn(process.execPath, args, { stdio: [useStdin ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
    if (useStdin) {
      child.stdin.on('error', () => {});
      child.stdin.end(fs.readFileSync(file));
    }
    let err = '';
    child.stderr.on('data', (d) => { err += d; });
    child.stdout.on('data', (d) => { err += d; });
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(path.relative(ROOT, file) + (err ? '\n' + err : '')));
    });
  });
}

async function mapPool(items, limit, fn) {
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      await fn(items[idx]);
    }
  });
  await Promise.all(workers);
}

async function syntaxCheck() {
  const files = [];
  walkJs(ROOT, files);
  files.sort();
  const t0 = Date.now();
  const modules = [];
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);
    if (looksLikeModule(src, file)) modules.push(file);
    else {
      try { new vm.Script(src, { filename: rel }); }
      catch (err) {
        console.error('FAIL  syntax ' + rel + ' -> ' + err.message);
        process.exit(1);
      }
    }
  }
  try {
    await mapPool(modules, 12, checkModuleFile);
  } catch (err) {
    console.error('FAIL  syntax ' + err.message);
    process.exit(1);
  }
  const ms = Date.now() - t0;
  console.log('=== syntax check ===');
  console.log('  ok - parsed ' + files.length + ' .js/.mjs files (vendor/ and *.min.js skipped)');
  console.log('  (syntax ' + ms + ' ms)');
  return ms;
}

async function main() {
  const tAll = Date.now();
  console.log('American Beginnings RPG · fast Node pre-check');
  await syntaxCheck();
  if (NODE_MAJOR >= 20) {
    runNode([path.join('tests', 'mesh-winding-check.js')], 'mesh-winding');
    runNode([path.join('tests', 'ring-overlap-check.js')], 'ring-overlap');
  } else {
    console.warn('SKIP  mesh-winding & ring-overlap (require Node >=20 ESM auto-detection; running v' + process.versions.node + ', CI uses Node 22)');
  }
  runNode([path.join('tests', 'joh-105-107-test.js')], 'joh-105-107');
  runNode([path.join('tests', 'joh-108-test.js')], 'joh-108');
  runNode([path.join('tests', 'joh-123-test.js')], 'joh-123');
  runNode([path.join('tests', 'canoe-followups-test.js')], 'canoe-followups');
  runNode([path.join('tests', 'w2-5-best-time-master-test.js')], 'w2-5-best-time-master');
  runNode([path.join('tests', 'save-fixtures-test.js')], 'save-fixtures');
  runNode([path.join('tests', 'funnel-smoke-test.js')], 'funnel-smoke');
  runNode([path.join('tests', 'arcade-test.js')], 'arcade');
  runNode([path.join('tests', 'video-check-pool-test.js')], 'video-check-pool');
  runNode([path.join('tests', 'ab-pr4-test.js')], 'ab-pr4');
  runNode([path.join('tests', 'ab-mg10-test.js')], 'ab-mg10');
  runNode([path.join('tests', 'ab-mg9-test.js')], 'ab-mg9');
  runNode([path.join('tests', 'ab-w8-test.js')], 'ab-w8');
  runNode([path.join('tests', 'paged-scrolls-test.js')], 'paged-scrolls');
  runNode([path.join('tests', 'neon-night-test.js')], 'neon-night');
  runNode([path.join('tests', 'letter-neon-regression-test.js')], 'letter-neon-regression');
  if (NODE_MAJOR >= 20) {
    runNode(['--import', './tests/three-hook.mjs', path.join('tests', 'game-kit-test.mjs')], 'game-kit HASHES');
  } else {
    console.warn('SKIP  game-kit HASHES (requires Node >=20; running v' + process.versions.node + ', CI uses Node 22)');
  }
  runNode([path.join('tests', 'check-asset-sizes.js')], 'asset-sizes');
  console.log('ALL FAST PRE-CHECKS PASSED' + (NODE_MAJOR < 20 ? ' (Node 18 subset; ESM import checks skipped)' : '') + ' in ' + (Date.now() - tAll) + ' ms');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
