/* v3.11: Level 9 scrolls 5-7 are real narrated videos. For all seven Level 9 videos: the mp4 and its .srt/.vtt exist, the file
   plays (metadata loads), duration covers the last cue, the captions sidecar has one cue per game cue starting 0.5 s after
   its cueTime, cueTimes rise, every cue is non-empty, and the lesson is wired (videoKey). Usage: NODE_PATH=... BASE=http://localhost:8891/ node tests/s9-videos-test.js */
const H = require('./harness-lib'); const { assert } = H;
const KEYS = ['s9-lexington', 's9-concord', 's9-second-congress', 's9-bunker-hill', 's9-common-sense', 's9-decision', 's9-declaration'];
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.desk }); await t.fresh();
  for (const k of KEYS) {
    const r = await t.p.evaluate(async key => {
      const V = GAME_CONTENT.videos[key]; const o = { has: !!V };
      if (!V) return o;
      o.cues = V.cues.length; o.times = V.cueTimes.slice(); o.wired = GAME_CONTENT.sections.find(s => s.id === 's9').lessons.some(l => l.videoKey === key);
      o.qs = V.check.length; o.empty = V.cues.filter(c => !c.trim()).length;
      const h = await fetch('assets/video/' + key + '.mp4', { method: 'HEAD' }); o.status = h.status; o.bytes = +h.headers.get('content-length');
      const srt = await (await fetch('assets/video/' + key + '.srt')).text(); const vtt = await (await fetch('assets/video/' + key + '.vtt')).text();
      const st = [...srt.matchAll(/(\d+):(\d+):(\d+),(\d+) --> /g)].map(m => +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000); o.srt = st; o.vttOk = vtt.startsWith('WEBVTT');
      o.dur = await new Promise(res => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => res(v.duration); v.onerror = () => res(-1); v.src = 'assets/video/' + key + '.mp4'; });
      return o;
    }, k);
    assert(r.has && r.wired, k + ': in the game and wired to its lesson');
    assert(r.status === 200 && r.bytes > 2e6, k + ': mp4 served (' + (r.bytes / 1e6).toFixed(1) + ' MB)');
    assert(r.cues === 6 && r.srt.length === 6 && r.vttOk && r.empty === 0, k + ': 6 cues, 6 srt cues, vtt valid');
    assert(r.times.every((x, i) => i === 0 || x > r.times[i - 1]) && r.srt.every((x, i) => Math.abs(x - (r.times[i] + 0.5)) < 0.06), k + ': srt cues start 0.5 s after each cueTime');
    assert(r.dur > r.times[5] + 4 && r.dur < 90, k + ': plays, ' + r.dur.toFixed(1) + ' s covers the last cue');
    assert(r.qs === 2, k + ': 2 check questions');
  }
  assert(t.errs.length === 0, 'no page errors' + (t.errs.length ? ': ' + t.errs.slice(0, 2).join(' | ') : ''));
  await t.close(); console.log('S9 VIDEOS TEST PASSED');
})().catch(e => { console.error(e.message || e); process.exit(1); });
