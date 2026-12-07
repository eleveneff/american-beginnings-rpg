/* v3.12: node tests/people-audit-shots.js <out.png> — renders tests/people-audit.html */
const puppeteer = require('puppeteer-core'); const fs = require('fs'); const BASE = process.env.BASE || 'http://localhost:8878/';
(async () => { const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', e => console.log('PAGEERR', e.message)); p.on('console', m => console.log('console:', m.text()));
  await p.goto(BASE + 'tests/people-audit.html' + (process.env.Q || '')); await p.waitForFunction('window.__done', { timeout: 150000 });
  const d = await p.evaluate(() => window.__shot); fs.writeFileSync(process.argv[2], Buffer.from(d.split(',')[1], 'base64')); console.log(process.argv[2]); await b.close(); })().catch(e => { console.error(e); process.exit(1); });
