/* v3.4.3 before/after screenshots of the bugs the harness found and fixed (iPad landscape 1024x768).
   Usage: NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ node tests/fix-shots.js <before|after> [outDir]
   Views: L4 Quebec (ring s4-l6, camera north-west of the Habitation), L7 natural start, L7 "Join, or Die" ring (a heading where the board hid her),
   L9 natural start (Midnight Ride sign). The L4 and L7-ring headings are fixed numbers so both runs look the same way. */
const H = require('./harness-lib');
const label = process.argv[2] || 'after', OUT = (process.argv[3] || 'shots-harness/v3.4.3') + '/' + label + '/';
H.fs.mkdirSync(OUT, { recursive: true });
const VIEWS = [
  { sid: 's4', name: 'L4-quebec-habitation', ring: 's4-l6', yaw: 2.75 },
  { sid: 's4', name: 'L4-quebec-habitation-b', ring: 's4-l6', yaw: 2.95 },
  { sid: 's7', name: 'L7-start' },
  { sid: 's7', name: 'L7-join-or-die-ring', ring: 'snake7', yaw: 0 },
  { sid: 's7', name: 'L7-join-or-die-ring-b', ring: 'snake7', yaw: Math.PI / 4 },
  { sid: 's9', name: 'L9-start-midnight-sign' },
];
(async () => {
  const t = await H.start({ viewport: H.VIEWPORTS.ipadL }); let cur = null;
  for (const v of VIEWS) {
    if (cur !== v.sid) { await t.enter(v.sid); cur = v.sid; }
    await t.p.evaluate(v => { if (v.ring) { const r = __world.rings().find(r => r.id === v.ring); __world.teleport(r.x, r.z); __world.faceCam(v.yaw); } else { const o = __world._dbg().L; /* natural start: re-place at the start */ } }, v);
    if (!v.ring) { await t.enter(v.sid); }
    await t.sleep(900); await t.shot(OUT + v.name + '.png'); console.log('shot', OUT + v.name + '.png');
  }
  await t.close();
})().catch(e => { console.error(e); process.exit(1); });
