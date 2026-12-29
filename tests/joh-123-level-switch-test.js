/* JOH-123 real browser runtime test (WebGL2 via tests/harness-lib.js).
   Verifies across ipad1194 (1194x834) and desk1440 (1440x900):
     1. Plain s2 visit baseline capture vs live ABWorld.claim('enter', 's2') switch during active
        isolating atlatl (proving wasActive and non-vacuous destination state match).
     2. __world._dbg().renderer inverted shadowMap probe + restoreHostWorld() mismatch guard
        while session is alive.
     3. Cross-level switch regression: opening atlatl with { fromClassic: true } or from Arcade
        ({ arcade: true, returnArcade: true }) and calling ABWorld.claim('enter', 's2') lands
        cleanly on s2 without triggering returnClassic or returnArcade.
     4. External ABAudio.setMuted()/setOn() toggles sync localStorage.ab_mg_mute immediately.
     5. Live Bunker Hill (s9) finishLose() verifies bunker-fire-ready arms (true) and resets (false).
   Usage:
     python3 tests/serve.py 8878 &
     NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ node tests/joh-123-level-switch-test.js
*/
'use strict';

const H = require('./harness-lib');

let activeT = null;

async function waitForLevel(p, sid, timeoutMs = 90000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const st = await p.evaluate(() => ({ lvl: window.__world ? __world.level : null, phase: window.__world ? __world.phase : null }));
    if (st.lvl === sid && st.phase === 'active') return true;
    await H.sleep(200);
  }
  return false;
}

async function readSceneSnap(p) {
  return p.evaluate(() => {
    const dbg = __world._dbg();
    const L = dbg.L, r = dbg.renderer;
    const sc = L && L.lvl ? L.lvl.scene : null;
    const fogColor = sc && sc.fog && sc.fog.color ? sc.fog.color.getHexString() : null;
    const bgColor = sc && sc.background && typeof sc.background.getHexString === 'function' ? sc.background.getHexString() : (sc && sc.background ? String(sc.background.type || 'obj') : null);
    return {
      lvl: __world.level,
      phase: __world.phase,
      mode: window.ABWorld && ABWorld.mode ? ABWorld.mode : null,
      fogColor,
      bgColor,
      exposure: r && r.toneMappingExposure !== undefined ? r.toneMappingExposure : null,
      shadowEnabled: !!(r && r.shadowMap && r.shadowMap.enabled),
      shadowAuto: !!(r && r.shadowMap && r.shadowMap.autoUpdate),
      camFov: L && L.cam ? L.cam.fov : null,
      mgActive: __mg.active,
    };
  });
}

async function runViewport(vpName, vp) {
  console.log('\n--- Viewport: ' + vpName + ' (' + vp.width + 'x' + vp.height + ') ---');
  let fails = 0;
  function check(c, m) {
    if (!c) { fails++; console.log('  FAIL -', m); }
    else console.log('  ok -', m);
  }

  const t = await H.start({ viewport: vp });
  activeT = t;
  const { p, sleep } = t;

  try {
    // 0. Plain s2 visit baseline
    await t.enter('s2');
    const s2Baseline = await readSceneSnap(p);
    check(s2Baseline.lvl === 's2' && s2Baseline.phase === 'active', 'baseline plain s2 visit active');

    // 1. Enter s1, open isolating atlatl, probe inverted shadowMap + restoreHostWorld() mismatch while alive
    await t.enter('s1');
    const s1Before = await readSceneSnap(p);
    check(s1Before.lvl === 's1', 'started on s1');

    await p.evaluate(() => __mg.open('s1', 'atlatl'));
    await sleep(900);
    await p.evaluate(() => __mg.play());
    await sleep(300);

    const iso = await p.evaluate(() => ({
      active: __mg.active,
      phase: __mg.phase,
      hostSuspended: __mg.getDebugState().hostSuspended,
    }));
    check(iso.active && iso.phase === 'play', 'atlatl active in play phase on s1');
    check(iso.hostSuspended === true, 'atlatl isolated/suspended host world');

    const mismatch = await p.evaluate(() => {
      const dbg = __world._dbg();
      const L = dbg.L;
      const r = dbg.renderer;
      const realLvl = L.lvl;
      const sentinel = { scene: { fog: { tag: 's2-fog' }, background: { tag: 's2-bg' }, children: [] } };
      const origEnabled = r && r.shadowMap ? r.shadowMap.enabled : null;
      const origAuto = r && r.shadowMap ? r.shadowMap.autoUpdate : null;
      const invertedEnabled = origEnabled != null ? !origEnabled : null;
      const invertedAuto = origAuto != null ? !origAuto : null;
      if (r && r.shadowMap) {
        r.shadowMap.enabled = invertedEnabled;
        r.shadowMap.autoUpdate = invertedAuto;
      }
      const probeFlipped = r && r.shadowMap ? r.shadowMap.enabled === invertedEnabled : false;
      L.lvl = sentinel;
      const ok = __mg.restoreHostWorld();
      const out = {
        ok,
        hasRenderer: !!r,
        hasShadowMap: !!(r && r.shadowMap),
        probeFlipped,
        fogPreserved: !!(L.lvl.scene.fog && L.lvl.scene.fog.tag === 's2-fog'),
        bgPreserved: !!(L.lvl.scene.background && L.lvl.scene.background.tag === 's2-bg'),
        shadowEnabledPreserved: !!(r && r.shadowMap && r.shadowMap.enabled === invertedEnabled),
        shadowAutoPreserved: !!(r && r.shadowMap && r.shadowMap.autoUpdate === invertedAuto),
      };
      L.lvl = realLvl;
      if (r && r.shadowMap) {
        r.shadowMap.enabled = origEnabled;
        r.shadowMap.autoUpdate = origAuto;
      }
      return out;
    });
    check(mismatch.hasRenderer && mismatch.hasShadowMap, '__world._dbg().renderer.shadowMap accessible');
    check(mismatch.probeFlipped, 'inverted shadowMap.enabled probe changed state');
    check(mismatch.ok === true, 'restoreHostWorld() returned true on live level mismatch');
    check(mismatch.fogPreserved, 'destination level fog preserved on level mismatch');
    check(mismatch.bgPreserved, 'destination level background preserved on level mismatch');
    check(mismatch.shadowEnabledPreserved, 'shadowMap.enabled not overwritten on level mismatch');
    check(mismatch.shadowAutoPreserved, 'shadowMap.autoUpdate not overwritten on level mismatch');

    // 2. Live ABWorld.claim('enter', 's2') during active isolating atlatl (non-vacuous comparison vs plain s2)
    await t.enter('s1');
    await p.evaluate(() => __mg.open('s1', 'atlatl'));
    await sleep(900);
    await p.evaluate(() => __mg.play());
    await sleep(300);
    const liveSwitch = await p.evaluate(() => {
      const wasActive = __mg.active === true && __mg.phase === 'play';
      const claimed = ABWorld.claim('enter', 's2');
      return { wasActive, claimed };
    });
    check(liveSwitch.wasActive, 'wasActive true right before live ABWorld.claim(enter, s2)');
    check(liveSwitch.claimed === true, 'ABWorld.claim(enter, s2) returned true');
    const reachedS2 = await waitForLevel(p, 's2');
    await sleep(1200);
    await t.closeCards();
    check(reachedS2, 'live ABWorld.claim(enter, s2) reached active s2');
    const s2AfterLive = await readSceneSnap(p);
    check(s2AfterLive.lvl === 's2' && !s2AfterLive.mgActive, 'live switch to s2 leaves MiniGameKit inactive');
    check(s2AfterLive.mode === 'walk', 'live switch to s2 stays in walk mode');
    check(s2AfterLive.fogColor === s2Baseline.fogColor, 's2 fog matches plain s2 baseline (' + s2AfterLive.fogColor + ')');
    check(s2AfterLive.bgColor === s2Baseline.bgColor, 's2 background matches plain s2 baseline (' + s2AfterLive.bgColor + ')');
    check(s2AfterLive.exposure === s2Baseline.exposure, 's2 exposure matches plain s2 baseline (' + s2AfterLive.exposure + ')');
    check(s2AfterLive.shadowEnabled === s2Baseline.shadowEnabled, 's2 shadowMap.enabled matches plain s2 baseline');
    check(s2AfterLive.shadowAuto === s2Baseline.shadowAuto, 's2 shadowMap.autoUpdate matches plain s2 baseline');
    check(s2AfterLive.camFov === s2Baseline.camFov, 's2 camera fov matches plain s2 baseline');

    // 3. Regression: { fromClassic: true } atlatl during ABWorld.claim('enter', 's2') must NOT fire returnClassic
    await t.enter('s1');
    await p.evaluate(() => __mg.open('s1', 'atlatl', { fromClassic: true }));
    await sleep(900);
    await p.evaluate(() => __mg.play());
    await sleep(300);
    const classicSwitch = await p.evaluate(() => {
      const wasActive = __mg.active === true && __mg.phase === 'play';
      const claimed = ABWorld.claim('enter', 's2');
      return { wasActive, claimed };
    });
    check(classicSwitch.wasActive, 'fromClassic atlatl wasActive before ABWorld.claim(enter, s2)');
    check(classicSwitch.claimed === true, 'fromClassic ABWorld.claim(enter, s2) returned true');
    const classicS2 = await waitForLevel(p, 's2');
    await sleep(1200);
    const afterClassic = await readSceneSnap(p);
    check(classicS2 && afterClassic.lvl === 's2' && afterClassic.phase === 'active', 'fromClassic switch landed cleanly on active s2');
    check(afterClassic.mode === 'walk' && !afterClassic.mgActive, 'fromClassic switch did NOT trigger returnClassic');

    // 4. Regression: Arcade-opened atlatl during ABWorld.claim('enter', 's2') must NOT fire returnArcade
    await t.enter('s1');
    await p.evaluate(() => __mg.open('s1', 'atlatl', { arcade: true, returnArcade: true }));
    await sleep(900);
    await p.evaluate(() => __mg.play());
    await sleep(300);
    const arcadeSwitch = await p.evaluate(() => {
      const wasActive = __mg.active === true && __mg.phase === 'play';
      const claimed = ABWorld.claim('enter', 's2');
      return { wasActive, claimed };
    });
    check(arcadeSwitch.wasActive, 'Arcade atlatl wasActive before ABWorld.claim(enter, s2)');
    check(arcadeSwitch.claimed === true, 'Arcade ABWorld.claim(enter, s2) returned true');
    const arcadeS2 = await waitForLevel(p, 's2');
    await sleep(1200);
    const afterArcade = await p.evaluate(() => {
      // JOH-131 r2 review: real Arcade-state check (the Arcade screen renders .arcade-head inside #screen)
      const arcEl = document.querySelector('#screen .arcade-head');
      const arcOpen = !!(arcEl && arcEl.getClientRects().length > 0 && getComputedStyle(arcEl).visibility !== 'hidden');
      return {
        lvl: __world.level,
        phase: __world.phase,
        mode: window.ABWorld && ABWorld.mode ? ABWorld.mode : null,
        mgActive: __mg.active,
        arcOpen,
      };
    });
    check(arcadeS2 && afterArcade.lvl === 's2' && afterArcade.phase === 'active', 'Arcade switch landed cleanly on active s2');
    check(afterArcade.mode === 'walk' && !afterArcade.mgActive && !afterArcade.arcOpen, 'Arcade switch did NOT trigger returnArcade');

    // 5. External ABAudio toggles immediately sync localStorage.ab_mg_mute
    const muteSync = await p.evaluate(() => {
      window.ABAudio.setMuted(true);
      const afterMute = localStorage.getItem('ab_mg_mute');
      window.ABAudio.setMuted(false);
      const afterUnmute = localStorage.getItem('ab_mg_mute');
      window.ABAudio.setOn(false);
      const afterOff = localStorage.getItem('ab_mg_mute');
      return { afterMute, afterUnmute, afterOff };
    });
    check(muteSync.afterMute === '1', 'ABAudio.setMuted(true) sets ab_mg_mute=1 immediately');
    check(muteSync.afterUnmute === '0', 'ABAudio.setMuted(false) sets ab_mg_mute=0 immediately');
    check(muteSync.afterOff === '1', 'ABAudio.setOn(false) sets ab_mg_mute=1 immediately');

    // 6. Live Bunker Hill (s9) finishLose(): bunker-fire-ready arms (true) and resets (false) on lost
    await t.enter('s9');
    await p.evaluate(() => __mg.open('s9', 'bunker'));
    await sleep(900);
    await p.evaluate(() => __mg.play());
    await sleep(250);
    const bunkerRes = await p.evaluate(() => {
      const ctx = __mg.ctx();
      const events = [];
      const orig = ctx.sfxEdge;
      ctx.sfxEdge = (key, active, name) => {
        if (key === 'bunker-fire-ready') events.push(!!active);
        return orig ? orig(key, active, name) : false;
      };
      for (let i = 0; i < 1200 && __mg.phase === 'play'; i++) {
        __mg.step(1 / 60);
      }
      ctx.sfxEdge = orig;
      const sawArmed = events.includes(true);
      const last = events.length ? events[events.length - 1] : null;
      return { phase: __mg.phase, sawArmed, last, count: events.length };
    });
    check(bunkerRes.sawArmed === true, 'bunker-fire-ready armed (true) during live s9 play');
    check(bunkerRes.phase === 'lost', 'bunker reached lost phase naturally (' + bunkerRes.phase + ')');
    check(bunkerRes.last === false, 'bunker-fire-ready reset (false) on finishLose()');

    // Page errors
    check(!t.errs.length, 'no page errors' + (t.errs.length ? ': ' + t.errs.slice(0, 3).join(' | ') : ''));
  } finally {
    await t.close();
    activeT = null;
  }
  return fails;
}

(async () => {
  const t0 = Date.now();
  let totalFails = 0;
  totalFails += await runViewport('ipad1194', H.VIEWPORTS.ipad1194);
  totalFails += await runViewport('desk1440', H.VIEWPORTS.desk1440);
  console.log('\n' + (totalFails ? totalFails + ' FAILED' : 'ALL PASSED') + ' in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  process.exit(totalFails ? 1 : 0);
})().catch(async (e) => {
  console.error(e);
  if (activeT) {
    try { await activeT.close(); } catch (ce) { console.error('close error:', ce); }
    activeT = null;
  }
  process.exit(1);
});
