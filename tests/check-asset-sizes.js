#!/usr/bin/env node
/**
 * Standalone asset-size guard for American Beginnings RPG.
 *
 * Usage:
 *   node tests/check-asset-sizes.js
 *   node tests/check-asset-sizes.js --tree-json /path/to/github-tree.json
 *
 * Fails (exit 1) when:
 *   - Any tracked file under shots-harness/ exists.
 *   - Any non-allowlisted tracked file exceeds MAX_BYTES (default: 5 MiB).
 *
 * Uses `git ls-files` in git repos (shallow-clone safe; ignores untracked/gitignored
 * local screenshot dumps) and falls back to a working-tree walk outside git.
 *
 * Intentionally standalone so tests/fast-precheck.js remains untouched during
 * parallel JOH-99 work. Wire into tests/fast-precheck.js after JOH-99 merges.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const MAX_BYTES = 5 * 1024 * 1024; // 5 MiB

// Paths temporarily allowlisted pending Option A (R2/S3) vs. Option B (720p re-encode).
const ALLOWLIST_PREFIXES = [
  'assets/video/',
];

// Directories skipped when falling back to a raw working-tree walk.
const WALK_SKIP_DIRS = new Set(['.git', 'node_modules']);

// Forbidden directory prefixes that must never be tracked/committed again.
const FORBIDDEN_PREFIXES = [
  'shots-harness/',
];

function normalizePosix(p) {
  return p.split(path.sep).join('/').replace(/^\.\//, '');
}

function isAllowlisted(relPath) {
  return ALLOWLIST_PREFIXES.some((prefix) => relPath.startsWith(prefix));
}

function isForbidden(relPath) {
  return FORBIDDEN_PREFIXES.some((prefix) => relPath.startsWith(prefix));
}

function collectFromTreeJson(jsonPath) {
  const raw = fs.readFileSync(jsonPath, 'utf8');
  const data = JSON.parse(raw);
  const tree = Array.isArray(data) ? data : (data.tree || []);
  const entries = [];
  for (const item of tree) {
    if (item.type && item.type !== 'blob') continue;
    if (typeof item.path !== 'string') continue;
    entries.push({
      path: normalizePosix(item.path),
      size: typeof item.size === 'number' ? item.size : 0,
    });
  }
  return { entries, sourceLabel: 'tree JSON (' + jsonPath + ')', skippedSparse: 0 };
}

function collectFromGitTracked(rootDir) {
  const out = execFileSync('git', ['ls-files', '-z'], {
    cwd: rootDir,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  const relPaths = out.split('\0').filter(Boolean);
  const entries = [];
  let skippedSparse = 0;
  for (const rawRel of relPaths) {
    const rel = normalizePosix(rawRel);
    const abs = path.join(rootDir, rawRel);
    let size = 0;
    try {
      const st = fs.lstatSync(abs);
      if (st.isFile()) size = st.size;
    } catch (err) {
      // Sparse-checkout omitted file: keep path for forbidden-prefix check.
      skippedSparse++;
    }
    entries.push({ path: rel, size });
  }
  return { entries, sourceLabel: 'git tracked files', skippedSparse };
}

function collectFromWorkingTree(rootDir) {
  const entries = [];
  function walk(dir) {
    const names = fs.readdirSync(dir);
    for (const name of names) {
      if (WALK_SKIP_DIRS.has(name)) continue;
      const abs = path.join(dir, name);
      let st;
      try {
        st = fs.lstatSync(abs);
      } catch (err) {
        continue;
      }
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) {
        walk(abs);
      } else if (st.isFile()) {
        entries.push({
          path: normalizePosix(path.relative(rootDir, abs)),
          size: st.size,
        });
      }
    }
  }
  walk(rootDir);
  return { entries, sourceLabel: 'working tree', skippedSparse: 0 };
}

function formatMiB(bytes) {
  return (bytes / (1024 * 1024)).toFixed(2) + ' MiB';
}

function main() {
  const args = process.argv.slice(2);
  let treeJsonPath = null;
  let ignoreForbidden = false;
  let forceFs = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--tree-json' && args[i + 1]) {
      treeJsonPath = args[++i];
    } else if (args[i] === '--allow-existing-shots-harness') {
      ignoreForbidden = true;
    } else if (args[i] === '--fs') {
      forceFs = true;
    } else if (args[i] === '--help' || args[i] === '-h') {
      console.log('Usage: node tests/check-asset-sizes.js [--tree-json <path>] [--fs] [--allow-existing-shots-harness]');
      process.exit(0);
    } else {
      console.error('Unknown argument: ' + args[i]);
      process.exit(2);
    }
  }

  let result;
  if (treeJsonPath) {
    result = collectFromTreeJson(path.resolve(treeJsonPath));
  } else if (forceFs) {
    result = collectFromWorkingTree(ROOT);
  } else {
    try {
      result = collectFromGitTracked(ROOT);
    } catch (err) {
      result = collectFromWorkingTree(ROOT);
    }
  }

  const { entries, sourceLabel, skippedSparse } = result;
  const forbiddenHits = [];
  const oversizedHits = [];
  const allowlistedBig = [];

  for (const entry of entries) {
    if (isForbidden(entry.path)) {
      if (!ignoreForbidden) forbiddenHits.push(entry);
      continue;
    }
    if (entry.size > MAX_BYTES) {
      if (isAllowlisted(entry.path)) {
        allowlistedBig.push(entry);
      } else {
        oversizedHits.push(entry);
      }
    }
  }

  const allowBytes = allowlistedBig.reduce((s, e) => s + e.size, 0);
  console.log(
    'check-asset-sizes: scanned ' + entries.length + ' files from ' + sourceLabel +
    ' (limit ' + formatMiB(MAX_BYTES) +
    ', allowlisted >5 MiB: ' + allowlistedBig.length + ' files / ' + formatMiB(allowBytes) +
    (skippedSparse ? ', sparse-omitted sizes: ' + skippedSparse : '') + ')'
  );

  if (forbiddenHits.length > 0) {
    console.error('FAIL  Forbidden directory files detected (' + forbiddenHits.length + '):');
    for (const hit of forbiddenHits.slice(0, 10)) {
      console.error('  - ' + hit.path + ' (' + formatMiB(hit.size) + ')');
    }
    if (forbiddenHits.length > 10) {
      console.error('  ... and ' + (forbiddenHits.length - 10) + ' more');
    }
  }

  if (oversizedHits.length > 0) {
    console.error('FAIL  Non-allowlisted files exceed ' + formatMiB(MAX_BYTES) + ' (' + oversizedHits.length + '):');
    oversizedHits.sort((a, b) => b.size - a.size);
    for (const hit of oversizedHits) {
      console.error('  - ' + hit.path + ' (' + formatMiB(hit.size) + ')');
    }
  }

  if (forbiddenHits.length > 0 || oversizedHits.length > 0) {
    process.exit(1);
  }

  console.log('PASS  No forbidden shots-harness/ files and no non-allowlisted files over ' + formatMiB(MAX_BYTES) + '.');
}

main();
