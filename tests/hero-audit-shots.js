/* v3.12: renders tests/hero-audit.html into PNG sheets. node tests/hero-audit-shots.js <outDir> [hair list] [zoom] */
const puppeteer = require('puppeteer-core'); const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8878/'; const OUT = process.argv[2] || '/tmp/v312/audit'; fs.mkdirSync(OUT, { recursive: true });
const HAIRS = (process.argv[3] || ',loose,ribbon,one-braid,tranzado,bun,pinned,center-part').split(','); const zoom = process.argv[4] || 'body';
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message));
  for (const h of HAIRS) {
    await p.goto(BASE + 'tests/hero-audit.html?hair=' + h + '&zoom=' + zoom + (process.env.Q || '')); await p.waitForFunction('window.__done', { timeout: 150000 });
    const d = await p.evaluate(() => window.__shot); const f = OUT + '/' + zoom + '-' + (h || 'braids') + '.png';
    fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); console.log(f);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
