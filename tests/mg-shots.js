/* v4.1 mini-game ride-feel shots: opens each listed game, plays it with the built-in bot steering (real keys), and saves frames
   mid-run plus the arena draw calls. Usage: NODE_PATH=<puppeteer-core> BASE=http://localhost:8878/ node tests/mg-shots.js [outDir] [sid:id@sec,...] */
const H = require('./harness-lib');
const OUT = (process.argv[2] || 'shots-harness/v4.1.0/mg') + '/'; H.fs.mkdirSync(OUT, { recursive: true });
const LIST = (process.argv[3] || 's4:canoe@5,s4:canoe@17,s3:tradewinds@7,s6:postrider@7,s9:midnight@7,s8:teaparty@5,s3:quadrant@5').split(',').map(x => { const [a, sec] = x.split('@'); const [sid, id] = a.split(':'); return { sid, id, sec: +sec }; });
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL }); const p = t.p, sleep = t.sleep; let cur = null; const rows = [];
  for (const g of LIST) {
    if (cur !== g.sid) { await t.enter(g.sid); cur = g.sid; }
    await p.evaluate((s, i) => __mg.open(s, i), g.sid, g.id); await sleep(900); await p.keyboard.press('KeyE'); await sleep(300);
    const t0 = Date.now(); let held = null, peak = 0;
    while ((Date.now() - t0) / 1000 < g.sec) {   // steer with real keys toward the bot's choice, so the run looks like play
      const b = await p.evaluate(() => { try { const G = __mg.game && __mg.game(); return G && G.bot ? G.bot(false) : null; } catch (e) { return null; } }).catch(() => null);
      const want = b && b.x ? (b.x > 0 ? 'ArrowRight' : 'ArrowLeft') : null;
      if (want !== held) { if (held) await p.keyboard.up(held); if (want) await p.keyboard.down(want); held = want; }
      if (b && b.press) await p.keyboard.press('KeyE');
      const i = await p.evaluate(() => __world.info()); peak = Math.max(peak, i.calls); await sleep(120);
    }
    if (held) await p.keyboard.up(held);
    const f = OUT + g.sid + '-' + g.id + '-' + g.sec + 's.png'; await p.screenshot({ path: f });
    rows.push(g.sid + ':' + g.id + '@' + g.sec + 's peak calls ' + peak + ' phase ' + (await p.evaluate(() => __mg.phase)));
    await p.evaluate(() => { if (__mg.quit) __mg.quit(); }); await sleep(300); if (await p.evaluate(() => !!__mg.active)) await p.evaluate(() => __mg.exit && __mg.exit()); await sleep(400);
  }
  console.log(rows.join('\n')); console.log('errors', t.errs.length, t.errs.slice(0, 3).join(' | ')); await t.close();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
