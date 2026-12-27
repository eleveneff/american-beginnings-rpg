'use strict';
const http = require('http');
const https = require('https');

const VIDEO_CDN_BASE = 'https://pub-3ba7eb9b28d848aebd2cf99c1963b993.r2.dev/assets/video/';
const METADATA_TIMEOUT_MS = 15000;

function headUrl(url, hops = 0) {
  return new Promise(res => {
    if (!url || hops > 5) return res({ status: 0, bytes: 0 });
    const lib = url.startsWith('https:') ? https : http;
    const req = lib.request(url, { method: 'HEAD', timeout: METADATA_TIMEOUT_MS }, r => {
      if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location) {
        r.resume();
        return res(headUrl(new URL(r.headers.location, url).href, hops + 1));
      }
      r.resume();
      res({ status: r.statusCode || 0, bytes: +(r.headers['content-length'] || 0) });
    });
    req.on('timeout', () => { req.destroy(); res({ status: 0, bytes: 0 }); });
    req.on('error', () => res({ status: 0, bytes: 0 }));
    req.end();
  });
}

async function resolveVideoUrl(key, src, baseUrl) {
  const localUrl = new URL('assets/video/' + key + '.mp4', baseUrl).href;
  const primary = src ? new URL(src, baseUrl).href : (VIDEO_CDN_BASE + key + '.mp4');
  const h = await headUrl(primary);
  if (h.status === 200) return { url: primary, status: h.status, bytes: h.bytes };
  if (primary !== localUrl) {
    const lh = await headUrl(localUrl);
    if (lh.status === 200) return { url: localUrl, status: lh.status, bytes: lh.bytes };
  }
  return { url: primary, status: h.status, bytes: h.bytes };
}

module.exports = { VIDEO_CDN_BASE, METADATA_TIMEOUT_MS, headUrl, resolveVideoUrl };
