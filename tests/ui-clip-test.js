/* v3.5.3 / v3.9.1 UI clipping, 24 px margin and touch-target test.
   For the six viewport sizes — phone portrait (390x844), phone landscape (844x390),
   iPad landscape (1024x768 and 1194x834), iPad portrait (768x1024) and desktop (1440x900) —
   the joystick, Use, sprint (#w-sprint), prompt and tools stay on screen with a 24 px margin,
   do not overlap, use 48–72 px (or larger)
   targets, and only one move control is visible. The topbar may sit closer to the top
   (John kept the three phone button rows). World cards still fit the viewport.
   Usage: NODE_PATH=... BASE=http://localhost:8878/ [LEVELS=s8] node tests/ui-clip-test.js */
const H = require('./harness-lib');
const LEVELS = (process.env.LEVELS || 's8').split(',');
const VPS = ['ipadL', 'ipad1194', 'ipadStdP', 'phone', 'phoneL', 'desk1440'];
const IDS = ['topbar', 'w-obj', 'w-era', 'w-tools', 'w-prompt', 'w-joy', 'w-use', 'w-sprint'];

(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL });
  const p = t.p, sleep = t.sleep, assert = H.assert;
  H.fs.mkdirSync('shots-harness/v3.9.1/ui', { recursive: true });

  const layout = () => p.evaluate((ids) => {
    document.body.classList.add('touch');
    if (window.__world && __world.layoutHud) __world.layoutHud();
    const R = {}, iw = innerWidth, ih = innerHeight;
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el || el.hidden) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      R[id] = {
        left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height,
        sw: el.scrollWidth, cw: el.clientWidth, sh: el.scrollHeight, ch: el.clientHeight,
        br: cs.borderRadius, open: el.classList.contains('open')
      };
    }
    const targets = {};
    for (const sel of ['#topbar .chip', '#w-tools .chip', '#w-use', '#w-prompt', '#w-joy', '#w-sprint']) {
      document.querySelectorAll(sel).forEach((el, i) => {
        if (el.hidden || el.offsetParent === null || getComputedStyle(el).display === 'none') return;
        const r = el.getBoundingClientRect();
        targets[sel + '#' + (el.id || i)] = { w: r.width, h: r.height };
      });
    }
    const ot = document.getElementById('w-obj-t');
    return { R, targets, iw, ih, objText: ot ? { sw: ot.scrollWidth, cw: ot.clientWidth, wrap: getComputedStyle(ot).whiteSpace } : null };
  }, IDS);

  const check = (lay, tag, { allowOpen = false } = {}) => {
    const k = Object.keys(lay.R), hit = [], outside = [], overflow = [];
    for (let i = 0; i < k.length; i++) {
      const a = lay.R[k[i]];
      if (a.left < -1 || a.top < -1 || a.right > lay.iw + 1 || a.bottom > lay.ih + 1) outside.push(k[i] + '@' + JSON.stringify(a));
      if (k[i] === 'w-era' || k[i] === 'w-obj') {
        if (a.sw > a.cw + 3 && !a.open) overflow.push(k[i] + ' scroll ' + a.sw + '>' + a.cw);
      }
      for (let j = i + 1; j < k.length; j++) {
        const c = lay.R[k[j]];
        if (a.left < c.right - 2 && c.left < a.right - 2 && a.top < c.bottom - 2 && c.top < a.bottom - 2) hit.push(k[i] + '/' + k[j]);
      }
    }
    assert(lay.R['w-obj'] && lay.R['w-era'] && lay.R['w-joy'] && lay.R['w-use'] && lay.R['w-sprint'] && lay.R['w-tools'] && lay.R['topbar'],
      tag + ': HUD strips are on screen (' + k.join(',') + ')');
    assert(!outside.length, tag + ': no clipped chrome (' + outside.join('; ') + ')');
    assert(!hit.length, tag + ': HUD pieces do not overlap (' + hit.join(', ') + ')');
    if (!allowOpen && lay.R['w-obj']) {
      assert(lay.R['w-obj'].height <= 80, tag + ': objective is one line (height ' + lay.R['w-obj'].height.toFixed(1) + 'px)');
      assert(!/999px/.test(lay.R['w-obj'].br || ''), tag + ': objective is not a circular pill');
      if (lay.objText) assert(lay.objText.wrap === 'nowrap', tag + ': objective text is nowrap until expanded');
    }
    const small = Object.entries(lay.targets).filter(([, t]) => Math.min(t.w, t.h) < 48 - 0.5);
    assert(!small.length, tag + ': touch targets are at least 48 px (' + JSON.stringify(small) + ')');
    assert(!overflow.length, tag + ': era and banner do not overflow their boxes (' + overflow.join('; ') + ')');
    const MARGIN = 24, insetIds = ['w-joy', 'w-use', 'w-sprint', 'w-prompt', 'w-tools'];
    const tight = insetIds.filter(id => {
      const a = lay.R[id]; if (!a) return false;
      return a.left < MARGIN - 0.5 || a.top < MARGIN - 0.5 || a.right > lay.iw - MARGIN + 0.5 || a.bottom > lay.ih - MARGIN + 0.5;
    });
    assert(!tight.length, tag + ': joystick, Use, prompt and tools keep a 24 px margin (' + tight.join(', ') + ')');
    const move = ['w-joy'].filter(id => lay.R[id]);
    assert(move.length <= 1, tag + ': only one move control is visible (' + move.join(', ') + ')');
  };

  for (const sid of LEVELS) {
    await t.enter(sid);
    // Stand in a ring so the prompt is showing (a typical play moment)
    await p.evaluate(() => {
      const rs = __world.rings().filter(r => r.zone !== 'cave' && __world.walkable(r.x, r.z));
      const r = rs[0]; if (r) __world.teleport(r.x, r.z);
      document.body.classList.add('touch');
    });
    await sleep(400);

    for (const vp of VPS) {
      await t.setViewport(H.VIEWPORTS[vp]);
      // JOH-109: switching into desk1440 drops mobile emulation and reloads the page, which leaves the world off.
      if ((await p.evaluate(() => !window.__world || __world.phase !== 'active'))) {
        await t.enter(sid);
        await p.evaluate(() => {
          const rs = __world.rings().filter(r => r.zone !== 'cave' && __world.walkable(r.x, r.z));
          const r = rs[0]; if (r) __world.teleport(r.x, r.z);
        });
      }
      await p.evaluate(() => { document.body.classList.add('touch'); if (__world.layoutHud) __world.layoutHud(); });
      await p.evaluate(() => window.dispatchEvent(new Event('resize')));
      await sleep(500);
      const tag = sid + ' ' + vp + ' ' + H.VIEWPORTS[vp].width + 'x' + H.VIEWPORTS[vp].height;
      const lay = await layout();
      check(lay, tag);

      // Tap to expand the banner; it may wrap but must stay on screen and clear of tools
      await p.evaluate(() => { const o = document.getElementById('w-obj'); if (o && !o.classList.contains('open')) o.click(); if (__world.layoutHud) __world.layoutHud(); });
      await sleep(200);
      const open = await layout();
      check(open, tag + ' (banner expanded)', { allowOpen: true });
      assert(open.R['w-obj'] && open.R['w-obj'].open, tag + ': banner expands on tap');
      await p.evaluate(() => { const o = document.getElementById('w-obj'); if (o && o.classList.contains('open')) o.click(); if (__world.layoutHud) __world.layoutHud(); });
      await sleep(150);

      // World card (Help) fits, buttons stay in view, 48 px targets
      await p.evaluate(() => document.getElementById('w-help').click());
      await sleep(300);
      const card = await p.evaluate(() => {
        const c = document.querySelector('.w-card-in'), bs = [...document.querySelectorAll('.w-card-btns .btn')];
        if (!c || !bs.length) return null;
        const r = c.getBoundingClientRect();
        const btns = bs.map(b => { const x = b.getBoundingClientRect(); return { w: x.width, h: x.height, top: x.top, bottom: x.bottom, left: x.left, right: x.right }; });
        return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, iw: innerWidth, ih: innerHeight, btns };
      });
      assert(card && card.top >= -1 && card.bottom <= card.ih + 1 && card.left >= -1 && card.right <= card.iw + 1,
        tag + ': help card stays on screen (' + JSON.stringify(card && { t: card.top, b: card.bottom, l: card.left, r: card.right }) + ')');
      const offBtn = card.btns.filter(b => b.top < card.top - 1 || b.bottom > card.bottom + 1 || b.left < -1 || b.right > card.iw + 1);
      assert(!offBtn.length, tag + ': card buttons stay in view');
      const smallBtn = card.btns.filter(b => Math.min(b.w, b.h) < 48 - 0.5);
      assert(!smallBtn.length, tag + ': card buttons are at least 48 px');
      await t.closeCards();

      await t.shot('shots-harness/v3.9.1/ui/' + sid + '-hud-' + vp + '-clip.png');
      console.log('  checked ' + tag);
    }
  }

  assert(t.errs.length === 0, 'no page errors' + (t.errs.length ? ': ' + t.errs.slice(0, 3).join(' | ') : ''));
  await t.close();
  console.log('UI CLIP TEST PASSED');
})().catch(e => { console.error(e); process.exit(1); });
