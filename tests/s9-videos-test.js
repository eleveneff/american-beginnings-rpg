/* v3.11: Level 9 scroll 5 (Common Sense) joins scrolls 1-4 as a real narrated video; 6-7 are still fact tours. For these five Level 9 videos: the mp4 (R2/external URL with local fallback) and its in-repo .srt/.vtt exist, the file
   plays (metadata loads), duration covers the last cue, the captions sidecar has one cue per game cue starting 0.5 s after
   its cueTime, cueTimes rise, every cue is non-empty, and the lesson is wired (videoKey). Usage: NODE_PATH=... BASE=http://localhost:8891/ node tests/s9-videos-test.js */
const http = require('http'), https = require('https');
const H = require('./harness-lib'); const { assert } = H;
const VIDEO_CDN_BASE = 'https://pub-3ba7eb9b28d848aebd2cf99c1963b993.r2.dev/assets/video/';
const KEYS = ['s9-lexington', 's9-concord', 's9-second-congress', 's9-bunker-hill', 's9-common-sense', 's9-decision', 's9-declaration'];   // v4.4.0: scrolls 6-7 are real files
const headUrl = (url, hops = 0) => new Promise(res => {
  if (!url || hops > 5) return res({ status: 0, bytes: 0 });
  const lib = url.startsWith('https:') ? https : http;
  const req = lib.request(url, { method: 'HEAD', timeout: 15000 }, r => {
    if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location) {
      r.resume();
      return res(headUrl(new URL(r.headers.location, url).href, hops + 1));
    }
    r.resume();
    res({ status: r.statusCode || 0, bytes: +(r.headers['content-length'] || 0) });
  });
  req.on('timeout', () => { req.destroy(); res({ status: 0, bytes: 0 }); });
  req.on('error', () => res({ status: 0, bytes: 0 }));
  req.end();
});
const resolveVideoUrl = async (key, src, baseUrl) => {
  const localUrl = new URL('assets/video/' + key + '.mp4', baseUrl).href;
  const primary = src ? new URL(src, baseUrl).href : (VIDEO_CDN_BASE + key + '.mp4');
  const h = await headUrl(primary);
  if (h.status === 200) return { url: primary, status: h.status, bytes: h.bytes };
  if (primary !== localUrl) {
    const lh = await headUrl(localUrl);
    if (lh.status === 200) return { url: localUrl, status: lh.status, bytes: lh.bytes };
  }
  return { url: primary, status: h.status, bytes: h.bytes };
};
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.desk }); await t.fresh();
  const baseUrl = await t.p.evaluate(() => location.href);
  for (const k of KEYS) {
    const meta = await t.p.evaluate(key => {
      const V = GAME_CONTENT.videos[key];
      return { has: !!V, src: (V && V.src) || '' };
    }, k);
    const resolved = meta.has ? await resolveVideoUrl(k, meta.src, baseUrl) : { url: '', status: 0, bytes: 0 };
    const r = await t.p.evaluate(async ({ key, mp4Url, status, bytes }) => {
      const V = GAME_CONTENT.videos[key]; const o = { has: !!V };
      if (!V) return o;
      o.cues = V.cues.length; o.times = V.cueTimes.slice(); o.wired = GAME_CONTENT.sections.find(s => s.id === 's9').lessons.some(l => l.videoKey === key);
      o.qs = V.check.length; o.empty = V.cues.filter(c => !c.trim()).length;
      o.status = status; o.bytes = bytes;
      const srt = await (await fetch('assets/video/' + key + '.srt')).text(); const vtt = await (await fetch('assets/video/' + key + '.vtt')).text();
      const st = [...srt.matchAll(/(\d+):(\d+):(\d+),(\d+) --> /g)].map(m => +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000); o.srt = st; o.vttOk = vtt.startsWith('WEBVTT');
      o.dur = await new Promise(res => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => res(v.duration); v.onerror = () => res(-1); v.src = mp4Url; });
      return o;
    }, { key: k, mp4Url: resolved.url, status: resolved.status, bytes: resolved.bytes });
    assert(r.has && r.wired, k + ': in the game and wired to its lesson');
    assert(r.status === 200 && r.bytes > 2e6, k + ': mp4 served (' + (r.bytes / 1e6).toFixed(1) + ' MB)');
    assert(r.cues >= 6 && r.cues <= 12 && r.srt.length === r.cues && r.vttOk && r.empty === 0, k + ': ' + r.cues + ' cues, ' + r.srt.length + ' srt cues, vtt valid');
    assert(r.times.every((x, i) => i === 0 || x > r.times[i - 1]) && r.srt.every((x, i) => Math.abs(x - (r.times[i] + 0.5)) < 0.06), k + ': srt cues start 0.5 s after each cueTime');
    assert(r.dur > r.times[r.times.length - 1] + 4 && r.dur < (r.cues > 6 || k === 's9-decision' ? 180 : 90), k + ': plays, ' + r.dur.toFixed(1) + ' s covers the last cue (v4.4.0: the two long Level 9 videos must stay under 180 s)');
    assert(r.qs === 2, k + ': 2 check questions');
  }
  // Common Sense in the lesson panel: sound plays from a real click, every caption shows at its cueTime, the check opens at the end
  const idx = await t.p.evaluate(() => GAME_CONTENT.sections.find(s => s.id === 's9').lessons.findIndex(l => l.videoKey === 's9-common-sense'));
  await t.p.evaluate(i => ABRPG.lesson('s9', i), idx); await t.sleep(1500);
  assert(await t.p.$eval('.vslot', e => e.classList.contains('has-video')) && await t.p.$eval('.vslot .vplay', e => !e.hidden), 'Common Sense: real video slot with a "Play with sound" button');
  await t.p.click('.vslot .vplay'); await t.sleep(1800);
  const snd = await t.p.evaluate(() => { const vd = document.querySelector('.vslot video'); return { playing: !vd.paused, muted: vd.muted, bytes: vd.webkitAudioDecodedByteCount || 0 }; });
  assert(snd.playing && !snd.muted && snd.bytes > 0, 'Common Sense: plays unmuted, ' + snd.bytes + ' audio bytes decoded');
  const bad = await t.p.evaluate(async () => { const V = GAME_CONTENT.videos['s9-common-sense'], vd = document.querySelector('.vslot video'), out = []; vd.pause();
    for (let k = 0; k < V.cueTimes.length; k++) { vd.currentTime = V.cueTimes[k] + 0.6; await new Promise(r => vd.addEventListener('seeked', r, { once: true })); vd.dispatchEvent(new Event('timeupdate'));
      const el = document.querySelector('.lower3.on .l3-t'); const want = V.cues[k].replace(/\*/g, ''); if (!el || el.textContent.replace(/\s+/g, ' ').trim() !== want) out.push(k + ':' + (el ? el.textContent.slice(0, 40) : 'none')); }
    vd.currentTime = vd.duration - 1.2; await new Promise(r => vd.addEventListener('seeked', r, { once: true })); await vd.play().catch(() => {}); return out; });
  assert(bad.length === 0, 'Common Sense: caption on screen matches the cue at every cueTime' + (bad.length ? ' BAD ' + bad : ''));
  await t.p.waitForSelector('.vcheck:not([hidden]) .vc-ch button', { timeout: 15000 }); assert(true, 'Common Sense: the check questions open at the end');
  assert(t.errs.length === 0, 'no page errors' + (t.errs.length ? ': ' + t.errs.slice(0, 2).join(' | ') : ''));
  await t.close(); console.log('S9 VIDEOS TEST PASSED');
})().catch(e => { console.error(e.message || e); process.exit(1); });
