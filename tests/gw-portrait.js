/* v3.10.1: render the dialogue portrait (head and shoulders, hero detail) from the shared Washington builder.
   Usage: NODE_PATH=/tmp/abrpg-puppeteer/node_modules BASE=http://localhost:8903/ node tests/gw-portrait.js <variant> <out.png>   then convert to webp (PIL). */
const puppeteer = require('puppeteer-core');
const BASE = process.env.BASE || 'http://localhost:8878/', variant = process.argv[2] || 'shared', out = process.argv[3] || '/tmp/gw-portrait.png';
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); await p.setViewport({ width: 480, height: 480, deviceScaleFactor: 1 });
  await p.goto(BASE + 'tests/gw-gallery.html?view=portrait&detail=hero&variant=' + variant + '&cb=' + Date.now(), { waitUntil: 'load' });
  await p.waitForFunction('window.__gw && window.__gw.ready', { timeout: 30000 }); await p.screenshot({ path: out }); await b.close(); console.log('portrait ->', out);
})().catch(e => { console.error(e); process.exit(1); });
