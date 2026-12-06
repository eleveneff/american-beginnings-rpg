/* v3.10.1 George Washington turntable shots (gallery page, builder alone) at iPad landscape.
   Usage: NODE_PATH=/tmp/abrpg-puppeteer/node_modules BASE=http://localhost:8891/ node tests/gw-shots.js [outDir] [detail] */
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8878/', OUT = (process.argv[2] || 'shots-harness/v3.10.1/gw') + '/', DETAIL = process.argv[3] || 'world', VARIANT = process.argv[4] || 'shared', SUF = VARIANT === 'shared' ? '' : '-' + VARIANT;
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); await p.setViewport({ width: 1024, height: 768, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  for (const v of ['front', 'side', 'back', 'three', 'hero', 'heroTQ']) {
    await p.goto(BASE + 'tests/gw-gallery.html?view=' + v + '&detail=' + DETAIL + '&variant=' + VARIANT + '&cb=' + Date.now(), { waitUntil: 'load' });
    await p.waitForFunction('window.__gw && window.__gw.ready', { timeout: 30000 });
    await p.screenshot({ path: OUT + 'gw-' + v + SUF + '-ipadL.png' });
    if (v === 'front') console.log('gw metrics', JSON.stringify(await p.evaluate(() => window.__gw)));
  }
  if (errs.length) console.log('errors: ' + errs.slice(0, 5).join(' | '));
  await b.close(); console.log('GW SHOTS in ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
