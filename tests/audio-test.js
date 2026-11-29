/* v3.6 sound bus: first-run prompt, mute persistence (own key, not the progress save),
   iOS-style unlock, quiet mode, ambience starts on a level and stops on exit, HUD mute.
   Usage: NODE_PATH=... BASE=http://localhost:8878/ node tests/audio-test.js */
const H = require('./harness-lib');
const KEY = 'americanBeginningsRPG_v1';
const SND = 'americanBeginningsRPG_sound';
(async () => {
  let fails = 0; const t0 = Date.now();
  function check(c, m) { if (!c) { fails++; console.log('  FAIL -', m); } else console.log('  ok -', m); }
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const { p, sleep } = t;

  // 1. quiet tests never show the prompt, stay silent, do not write the progress save
  await t.fresh();
  const q1 = await p.evaluate(() => ({ quiet: !!(window.__world && __world.quiet), prompt: !!document.getElementById('snd-ask'), audio: window.ABAudio ? { muted: ABAudio.muted, ready: ABAudio.ready, unlocked: ABAudio.unlocked, amb: ABAudio.ambience } : null, saveKeys: Object.keys(JSON.parse(localStorage.getItem('americanBeginningsRPG_v1') || '{}')).sort() }));
  check(q1.quiet, 'harness load sets quiet');
  check(!q1.prompt, 'quiet mode does not show the first-run sound prompt');
  check(q1.audio && q1.audio.ready, 'sound setting was restored from its own key');
  check(q1.audio && q1.audio.muted, 'seeded sound-off is muted');
  check(q1.saveKeys.indexOf('sound') < 0 && q1.saveKeys.indexOf('mute') < 0, 'progress save has no sound field (' + q1.saveKeys.join(',') + ')');

  await t.enter('s2');
  const q2 = await p.evaluate(() => ({ amb: window.ABAudio && ABAudio.ambience, prompt: !!document.getElementById('snd-ask'), muteBtn: !!(document.getElementById('w-mute') || document.getElementById('btn-sound')) }));
  check(!q2.prompt, 'prompt still hidden after entering a level in quiet mode');
  check(q2.muteBtn, 'HUD or top-bar mute button is present');
  // muted + quiet: ambience may record the intended sid but must not actually play; stop on exit anyway
  await p.evaluate(() => { if (__world.exitLevel) __world.exitLevel(false); });
  await sleep(400);
  const q3 = await p.evaluate(() => window.ABAudio && ABAudio.ambience);
  check(q3 == null, 'ambience sid cleared after leaving the level (got ' + q3 + ')');

  // 2. mute toggle persists in the sound key, not the progress save
  await t.fresh();
  await t.enter('s3');
  const before = await p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
  await p.evaluate(() => { if (window.ABAudio) { ABAudio.unlock(); ABAudio.setOn(true); } });
  await sleep(200);
  const mid = await p.evaluate((k, sk) => ({ on: JSON.parse(localStorage.getItem(sk) || '{}'), save: JSON.parse(localStorage.getItem(k) || '{}'), muted: ABAudio.muted, amb: ABAudio.ambience }), KEY, SND);
  check(mid.on && mid.on.asked && mid.on.on === true, 'turning sound on is stored in americanBeginningsRPG_sound');
  check(JSON.stringify(Object.keys(mid.save).sort()) === JSON.stringify(Object.keys(before).sort()), 'toggling sound does not add progress-save keys');
  check(mid.amb === 's3', 'ambience is tied to the current level when sound is on (amb=' + mid.amb + ')');
  await p.evaluate(() => ABAudio.setOn(false));
  const off = await p.evaluate(sk => JSON.parse(localStorage.getItem(sk) || '{}'), SND);
  check(off.asked && off.on === false, 'mute persists as on:false in the sound key');

  // 3. first-run prompt (not quiet, no sound key) after the delay, then a choice is remembered
  await p.evaluate(() => { if (__world.exitLevel) __world.exitLevel(false); });
  await sleep(300);
  await p.evaluate(() => { localStorage.removeItem('americanBeginningsRPG_sound'); });
  await p.goto(H.BASE + (H.BASE.includes('?') ? '&' : '?') + 'cb=' + Date.now(), { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => { if (window.__world) __world.quiet = false; });
  // wait past the 2.5 s delay (maybeAsk)
  await sleep(3200);
  const pr = await p.evaluate(() => ({ shown: !!document.getElementById('snd-ask'), unlocked: !!(window.ABAudio && ABAudio.unlocked) }));
  check(pr.shown, 'first-run prompt appears when sound has not been asked and quiet is off');
  // unlock is gesture-gated: click Sound on
  if (pr.shown) {
    await p.click('#snd-ask [data-snd="on"]');
    await sleep(300);
  }
  const after = await p.evaluate(sk => ({ snd: JSON.parse(localStorage.getItem(sk) || '{}'), prompt: !!document.getElementById('snd-ask'), unlocked: ABAudio && ABAudio.unlocked, muted: ABAudio && ABAudio.muted }), SND);
  check(!after.prompt, 'prompt closes after a choice');
  check(after.snd.asked && after.snd.on === true, 'Sound on is remembered');
  check(after.unlocked, 'choosing Sound on counts as the iOS audio-unlock gesture');
  check(after.muted === false, 'sound is on after the prompt');

  // 4. Help card includes a volume slider
  await t.fresh();
  await t.enter('s1');
  await p.evaluate(() => { const b = document.getElementById('w-help'); if (b) b.click(); });
  await sleep(400);
  const help = await p.evaluate(() => !!document.getElementById('snd-vol'));
  check(help, 'Help card includes a volume slider');

  check(!t.errs.length, 'no page errors' + (t.errs.length ? ': ' + t.errs.slice(0, 3).join(' | ') : ''));
  console.log('\n' + (fails ? fails + ' FAILED' : 'ALL PASSED') + ' in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  await t.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
