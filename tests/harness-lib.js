/* v3.4.3 shared helpers for the stage-1 test harness (clearance, budget, shot sweep, touch tests).
   Usage from a test: const H = require('./harness-lib'); const t = await H.start({ viewport: H.VIEWPORTS.ipadL }); await t.enter('s7'); ...
   Env: NODE_PATH (puppeteer-core), BASE (default http://localhost:8878/), SHOTS (output folder). One test Chrome at a time. */
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8878/';
const KEY = 'americanBeginningsRPG_v1', WKEY = 'americanBeginningsRPG_world';
const SIDS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const VIEWPORTS = {
  desk: { width: 1280, height: 800, deviceScaleFactor: 1 },
  ipadL: { width: 1024, height: 768, deviceScaleFactor: 2, isMobile: true, hasTouch: true },     // standard iPad, landscape
  ipadP: { width: 820, height: 1180, deviceScaleFactor: 2, isMobile: true, hasTouch: true },     // standard iPad, portrait
  phone: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  phoneL: { width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true },   // v3.9.1: phone landscape
  ipadStdP: { width: 768, height: 1024, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, // v3.9.1: 9.7" iPad portrait
  ipad1194: { width: 1194, height: 834, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, // JOH-109: primary iPad landscape (11")
  desk1440: { width: 1440, height: 900, deviceScaleFactor: 1 },                                  // JOH-109: primary desktop
};
const G = { gender: 'girl', name: 'Abigail' };
const DONE = () => ({ attempts: 1, history: [{ pct: 96 }], bestPct: 96, completed: true, correctCount: 24, gearEarned: 4, topics: {}, missed: {} });
const saveAll = () => ({ version: 3, players: Object.fromEntries(SIDS.map(s => [s, G])), sections: Object.fromEntries(SIDS.slice(0, 8).map(s => [s, DONE()])), owned: [], equip: {} });
const SEEN = { help: true, help2: true, help3: true, help4: true, help5: true, help6: true, help7: true, help8: true, help9: true };
function assert(c, m) { if (!c) throw new Error('ASSERT: ' + m); console.log('  ok -', m); }
async function start({ viewport = VIEWPORTS.desk, seed = saveAll() } = {}) {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); await p.setViewport(viewport);
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|assets\/video\//.test(m.text() + ((m.location() || {}).url || ''))) errs.push(m.text()); });
  const url = () => BASE + (BASE.includes('?') ? '&' : '?') + 'cb=' + Date.now();
  const t = { b, p, errs, sleep, assert };
  t.load = async () => { await p.goto(url(), { waitUntil: 'domcontentloaded' }); await sleep(1200); await p.evaluate(() => { if (window.__world) __world.quiet = true; }); };
  t.fresh = async () => { await t.load(); await p.evaluate((k, wk, s, w) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(s)); localStorage.setItem(wk, JSON.stringify(w)); localStorage.setItem('americanBeginningsRPG_sound', JSON.stringify({ asked: true, on: false, vol: 0.8 })); }, KEY, WKEY, seed, { ver: 1, mode: 'walk', seen: SEEN, read: {} }); await t.load(); };
  t.setViewport = async v => { await p.setViewport(v); await sleep(1000); };
  t.closeCards = () => p.evaluate(() => __world.closeCard());
  t.enter = async sid => { await t.fresh(); await p.evaluate(s => document.querySelector('.node[data-sid="' + s + '"]').click(), sid);
    const t0 = Date.now(); while (Date.now() - t0 < 90000 && (await p.evaluate(() => __world.phase)) !== 'active') await sleep(200);
    if ((await p.evaluate(() => __world.phase)) !== 'active') throw new Error('level ' + sid + ' did not open'); await sleep(1500); await t.closeCards(); };
  t.shot = async (path, { freeze = true } = {}) => { await t.closeCards(); if (freeze) await p.evaluate(() => __world.qc(10)); await sleep(500); await p.screenshot({ path }); if (freeze) await p.evaluate(() => __world.freezeFx(false)); };
  t.close = async () => { await b.close(); };
  return t;
}
module.exports = { start, assert, sleep, SIDS, VIEWPORTS, BASE, KEY, WKEY, saveAll, fs };
