#!/usr/bin/env node
/* v4.4.0: writes assets/video/<key>.srt and .vtt sidecars from GAME_CONTENT.videos (cueTimes + cues), in the same format as the
   Level 9 files: each caption starts 0.5 s after its cueTime and ends 0.3 s before the next caption (the last one ends 0.2 s before
   the file ends). Bold markers (**) are removed. Usage, from the repo root:
     node tools/gen-captions.js                 # every video with an mp4 and no sidecar yet
     node tools/gen-captions.js s9-decision ... # just these keys (overwrites) */
const fs = require('fs'), vm = require('vm'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const ctx = { window: {}, console }; ctx.window = ctx; vm.createContext(ctx);
for (const m of html.matchAll(/src="(content\/[^"]+\.js)"/g)) vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8') + '\n;this.GAME_CONTENT = GAME_CONTENT;', ctx, { filename: m[1] });
const V = ctx.GAME_CONTENT.videos, dir = path.join(root, 'assets/video');
const want = process.argv.slice(2);
const keys = want.length ? want : Object.keys(V).filter(k => fs.existsSync(path.join(dir, k + '.mp4')) && !fs.existsSync(path.join(dir, k + '.srt')));
const fmt = (t, sep) => { const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + sep + String(ms % 1000).padStart(3, '0'); };
let n = 0;
for (const k of keys) {
  const v = V[k], f = path.join(dir, k + '.mp4');
  if (!v || !fs.existsSync(f)) { console.error('skip ' + k + ': no entry or no mp4'); process.exitCode = 1; continue; }
  if (!v.cueTimes || v.cueTimes.length !== v.cues.length) { console.error('skip ' + k + ': cueTimes and cues differ'); process.exitCode = 1; continue; }
  const dur = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
  const rows = v.cues.map((c, i) => { const a = v.cueTimes[i] + 0.5, b = i + 1 < v.cues.length ? v.cueTimes[i + 1] + 0.2 : dur - 0.2;
    return { a, b: Math.max(b, a + 1), t: c.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim() }; });
  fs.writeFileSync(path.join(dir, k + '.srt'), rows.map((r, i) => (i + 1) + '\n' + fmt(r.a, ',') + ' --> ' + fmt(r.b, ',') + '\n' + r.t + '\n').join('\n'));
  fs.writeFileSync(path.join(dir, k + '.vtt'), 'WEBVTT\n\n' + rows.map(r => fmt(r.a, '.') + ' --> ' + fmt(r.b, '.') + '\n' + r.t + '\n').join('\n'));
  n++;
}
console.log('captions written for ' + n + ' video(s)');
