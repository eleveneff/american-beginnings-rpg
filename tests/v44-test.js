/* v4.4.0: level memory stays flat (only the current level is kept; outgoing geometry, materials, textures and the sun's shadow map are
   freed, shared cached canvases stay), the s1 glacier-gap cap slabs are gone, the two Level 9 horse rings are 6 m apart, every video file
   has .srt/.vtt sidecars that match its cues, and the two new Level 9 videos are wired, under 180 s, and fact-fixed.
   Usage: NODE_PATH=... BASE=http://localhost:8878/ node tests/v44-test.js */
const http = require('http'), https = require('https');
const H = require('./harness-lib');
const VIDEO_CDN_BASE = 'https://pub-3ba7eb9b28d848aebd2cf99c1963b993.r2.dev/assets/video/';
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
  let fails = 0; const t0 = Date.now();
  const check = (c, m) => { if (!c) { fails++; console.log('  FAIL -', m); } else console.log('  ok -', m); };
  const t = await H.start({ viewport: { width: 1024, height: 768, deviceScaleFactor: 1, isMobile: true, hasTouch: true } }); const p = t.p;
  await t.fresh();
  const go = async sid => {
    if (await p.evaluate(() => window.__world && __world.phase === 'active')) { await p.evaluate(() => __world.exitLevel(false)); await t.sleep(1500); }
    await p.evaluate(s => document.querySelector('.node[data-sid="' + s + '"]').click(), sid);
    const s0 = Date.now(); while (Date.now() - s0 < 90000 && (await p.evaluate(() => __world.phase)) !== 'active') await t.sleep(200);
    await t.sleep(2500); await t.closeCards(); await t.sleep(600);
    return p.evaluate(() => { const r = __world._dbg().renderer; return { g: r.info.memory.geometries, x: r.info.memory.textures }; }); };

  // 1. memory across s1 → s9 → s1
  const mem = {}; for (const s of H.SIDS) mem[s] = await go(s); const back = await go('s1');
  console.log('  memory', JSON.stringify(mem), 'back to s1', JSON.stringify(back));
  check(back.g <= mem.s1.g + 4, 'geometries back on s1 (' + back.g + ') match the first visit (' + mem.s1.g + ')');
  check(back.x <= mem.s1.x + 6, 'textures back on s1 (' + back.x + ') within the shared canvas cache of the first visit (' + mem.s1.x + ')');
  check(Math.max(...H.SIDS.map(s => mem[s].g)) < 260 && Math.max(...H.SIDS.map(s => mem[s].x)) < 70, 'no level holds more than one level of GPU memory (max ' + Math.max(...H.SIDS.map(s => mem[s].g)) + ' geometries, ' + Math.max(...H.SIDS.map(s => mem[s].x)) + ' textures)');
  const kept = await p.evaluate(() => __world._dbg().L.lvl && __world.level); check(kept === 's1', 'the rebuilt s1 is the live level');

  // 2. s1: the start view through the glacier gap hits no flat snow cap in front of the ice front
  await p.evaluate(() => __world.faceCam(0)); await p.evaluate(() => __world.qc(10)); await t.sleep(600);
  const caps = await p.evaluate(() => { const { L, THREE } = __world._dbg(); const rc = new THREE.Raycaster(), bad = [];
    for (let x = 380; x <= 820; x += 20) for (let y = 160; y <= 210; y += 6) { rc.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), L.cam);
      const h = rc.intersectObjects(L.lvl.scene.children, true)[0]; if (!h || !h.face || h.object.name === 'sky') continue;
      const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.y > 0.9 && h.point.z > 119 && h.point.z < 128 && h.point.y > 9) bad.push([x, y, h.point.toArray().map(v => +v.toFixed(1))]); }
    return bad; });
  check(caps.length === 0, 's1: no flat cap slab in the glacier gap from the start view' + (caps.length ? ' ' + JSON.stringify(caps.slice(0, 3)) : ''));

  // 3. s9: the Midnight Ride ring and the Who Rode horse ring are at least 6 m apart; both stay off solids
  await go('s9');
  const R9 = await p.evaluate(() => { const rs = __world.rings(), m = rs.find(r => r.id === 'mg-s9-midnight'), w = rs.find(r => r.id === 's9-riders');
    return { riders: w && [w.x, w.z], mid: m && [m.x, m.z], solidMid: m ? __world.solid(m.x, m.z) : null, solidRiders: w ? __world.solid(w.x, w.z) : null }; });
  const dd = R9.mid && R9.riders ? Math.hypot(R9.mid[0] - R9.riders[0], R9.mid[1] - R9.riders[1]) : 0;
  check(R9.mid && dd >= 6, 's9: the two horse rings are ' + dd.toFixed(1) + ' m apart (>= 6)');
  check(!R9.solidMid && !R9.solidRiders, 's9: both horse rings stand on open ground');

  // 4. sidecars for every video file (HEAD-checked on configured R2/external URL with local fallback), cue for cue
  const vMeta = await p.evaluate(() => ({ baseUrl: location.href, list: Object.keys(GAME_CONTENT.videos).map(k => ({ k, src: GAME_CONTENT.videos[k].src || '' })) }));
  const resolved = {};
  const okKeys = [];
  for (const item of vMeta.list) {
    const r = await resolveVideoUrl(item.k, item.src, vMeta.baseUrl);
    resolved[item.k] = r;
    if (r.status === 200) okKeys.push(item.k);
  }
  const cap = await p.evaluate(async keys => { const V = GAME_CONTENT.videos, out = { n: keys.length, bad: [] };
    for (const k of keys) {
      const srt = await (await fetch('assets/video/' + k + '.srt')).text(), vtt = await (await fetch('assets/video/' + k + '.vtt')).text();
      const st = [...srt.matchAll(/(\d+):(\d+):(\d+),(\d+) --> /g)].map(m => +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000);
      const vt = [...vtt.matchAll(/(\d+):(\d+):(\d+)\.(\d+) --> /g)].length;
      const plain = V[k].cues.map(c => c.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim());
      const legacy = ['s9-lexington', 's9-concord', 's9-second-congress', 's9-bunker-hill', 's9-common-sense'].includes(k);   // hand-made in v3.4–v3.11 (numbers spelled as spoken)
      const okText = legacy || plain.every(c => srt.includes(c) && vtt.includes(c));
      if (!vtt.startsWith('WEBVTT') || st.length !== V[k].cues.length || vt !== V[k].cues.length || !okText || !st.every((x, i) => Math.abs(x - (V[k].cueTimes[i] + 0.5)) < 0.06)) out.bad.push(k); }
    return out; }, okKeys);
  check(cap.n >= 56 && cap.bad.length === 0, cap.n + ' video files, each with .srt and .vtt sidecars matching its cues and cueTimes' + (cap.bad.length ? ' BAD ' + cap.bad.join(',') : ''));

  // 5. the new Level 9 videos: wired, under 180 s, fact fixes in place
  const nvSrc = {
    's9-decision': (resolved['s9-decision'] && resolved['s9-decision'].url) || (VIDEO_CDN_BASE + 's9-decision.mp4'),
    's9-declaration': (resolved['s9-declaration'] && resolved['s9-declaration'].url) || (VIDEO_CDN_BASE + 's9-declaration.mp4')
  };
  const nv = await p.evaluate(async srcMap => { const out = {};
    for (const k of ['s9-decision', 's9-declaration']) { const V = GAME_CONTENT.videos[k];
      const dur = await new Promise(res => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => res(v.duration); v.onerror = () => res(-1); v.src = srcMap[k]; });
      out[k] = { dur, last: V.cueTimes[V.cueTimes.length - 1], wired: GAME_CONTENT.sections.find(s => s.id === 's9').lessons.some(l => l.videoKey === k), text: JSON.stringify(V) }; }
    return out; }, nvSrc);
  for (const k in nv) check(nv[k].wired && nv[k].dur > nv[k].last + 4 && nv[k].dur < 180, k + ': wired, ' + nv[k].dur.toFixed(1) + ' s (< 180) covers the last cue');
  const dec = nv['s9-decision'].text, decl = nv['s9-declaration'].text;
  check(/July 3, 1776/.test(dec) && !/That evening/.test(dec) && !/image of God/.test(dec), 's9-decision: Adams letter dated July 3, 1776; no "That evening" or unsourced Jefferson claim');
  check(!/In His name/i.test(decl) && !/Before taking up arms/.test(decl) && /Jefferson himself enslaved people/.test(decl) && /one in five/.test(decl), 's9-declaration: no "In His name" misquote or "before taking up arms"; the slavery lines stay');
  check(t.errs.length === 0, 'no page errors' + (t.errs.length ? ': ' + t.errs.slice(0, 2).join(' | ') : ''));
  await t.close();
  console.log(fails ? 'V44 TEST FAILED (' + fails + ')' : 'V44 TEST PASSED', Math.round((Date.now() - t0) / 1000) + ' s');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
