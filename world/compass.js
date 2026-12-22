// world/compass.js — Era-styled HUD compass dial and help text (extracted from world.js, PR-A foundation).
// Zero Three.js dependency; reads/updates only #w-comp and #w-dist DOM nodes.
export const COMPASS = { s1: "stone", s2: "stone", s3: "brass", s4: "brass", s5: "wood", s6: "wood", s7: "brass", s8: "brass", s9: "brass" };
// v3.1: Level 8 is a port town of the 1770s, so its help line names Boston's ship captains instead of the sailors of 1492
export const COMPASS_HELP_SID = { s8: "<li><b>Compass</b> (top): the gold pointer shows the way to your next stop, and <b>N</b> marks north. Boston's ship captains really steered by brass magnetic compasses like this one. Glowing footprints on the ground lead the first few steps.</li>", s9: "<li><b>Compass</b> (top): the gold pointer shows the way to your next stop, and <b>N</b> marks north. Officers and post riders in 1775–76 steered by brass magnetic compasses like this one. Glowing footprints on the ground lead the first few steps.</li>" };
export const COMPASS_HELP = {
  stone: "<li><b>Guide stone</b> (top): the gold pointer shows the way to your next stop, and <b>N</b> marks north. It is a game helper: Ice Age and Native travelers had no compass and found their way by the sun, the stars, rivers and landmarks.</li>",
  brass: "<li><b>Compass</b> (top): the gold pointer shows the way to your next stop, and <b>N</b> marks north. Sailors of 1492 really steered by a magnetic compass.</li>",
  wood: "<li><b>Compass</b> (top): the gold pointer shows the way to your next stop, and <b>N</b> marks north. Glowing footprints on the ground lead the first few steps.</li>"
};
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const compassHelpFor = sid => (hasOwn(COMPASS_HELP_SID, sid) ? COMPASS_HELP_SID[sid] : (hasOwn(COMPASS, sid) ? COMPASS_HELP[COMPASS[sid]] : undefined));
export function compassSVG(style) {
  const ticks = Array.from({ length: 16 }, (_, k) => { const a = k * Math.PI / 8, r0 = k % 4 === 0 ? 33 : k % 2 === 0 ? 36 : 38; return '<line x1="' + (Math.sin(a) * r0).toFixed(1) + '" y1="' + (-Math.cos(a) * r0).toFixed(1) + '" x2="' + (Math.sin(a) * 41).toFixed(1) + '" y2="' + (-Math.cos(a) * 41).toFixed(1) + '"/>'; }).join("");
  const T = {
    stone: { rim: ["#a9a196", "#6d665c"], face: ["#c9c1b2", "#8f877a"], tick: "#4a4238", n: "#8a2f1c", pt: ["#f3e6c4", "#5a4630"] },
    brass: { rim: ["#f2d27a", "#8a6420"], face: ["#fbf3dc", "#e3d3a6"], tick: "#5b4316", n: "#a3271b", pt: ["#ffd75e", "#3a2a08"] },
    wood:  { rim: ["#b07a45", "#5b3517"], face: ["#f6ecd0", "#dccb9c"], tick: "#4b3214", n: "#a3271b", pt: ["#ffd75e", "#3a2a08"] }
  }[style] || {};
  const rose = style === "stone"
    ? '<path d="M0-30 L5-6 L30 0 L5 6 L0 30 L-5 6 L-30 0 L-5-6Z" fill="none" stroke="' + T.tick + '" stroke-width="2" opacity=".55"/>'
    : '<path d="M0-31 L6-6 L31 0 L6 6 L0 31 L-6 6 L-31 0 L-6-6Z" fill="' + T.tick + '" opacity=".22"/><path d="M0-31 L6-6 L0 0Z M31 0 L6 6 L0 0Z M0 31 L-6 6 L0 0Z M-31 0 L-6-6 L0 0Z" fill="' + T.tick + '" opacity=".55"/>';
  return '<svg viewBox="-50 -50 100 100" width="100%" height="100%"><defs>' +
    '<radialGradient id="wc-r" cx=".4" cy=".35"><stop offset="0" stop-color="' + T.rim[0] + '"/><stop offset="1" stop-color="' + T.rim[1] + '"/></radialGradient>' +
    '<radialGradient id="wc-f" cx=".42" cy=".38"><stop offset="0" stop-color="' + T.face[0] + '"/><stop offset="1" stop-color="' + T.face[1] + '"/></radialGradient></defs>' +
    '<circle r="48" fill="url(#wc-r)" stroke="#000" stroke-width="2.5"/><circle r="42" fill="url(#wc-f)"/>' +
    '<g id="w-rose">' + rose + '<g stroke="' + T.tick + '" stroke-width="2">' + ticks + '</g>' +
    '<path d="M0-44 L6-33 L-6-33Z" fill="' + T.n + '"/><text x="0" y="-19" text-anchor="middle" font-size="15" font-weight="900" font-family="Georgia,serif" fill="' + T.n + '">N</text></g>' +
    '<g id="w-arrow"><path d="M0-36 L11-4 L4-6 L4 22 L-4 22 L-4-6 L-11-4Z" fill="' + T.pt[0] + '" stroke="' + T.pt[1] + '" stroke-width="3" stroke-linejoin="round"/></g>' +
    '<circle r="4.5" fill="' + T.pt[1] + '"/></svg>';
}
export const CMP = { style: "", needle: 0, north: 0, nd: null, rd: null, dist: "" };
export function compassSetup(sid) { const el = document.getElementById("w-comp"); if (!el) return; const st = COMPASS[sid] || "brass"; if (CMP.style === st && el.firstChild) return; CMP.style = st; el.className = "wc-" + st; el.innerHTML = compassSVG(st); CMP.nd = el.querySelector("#w-arrow"); CMP.rd = el.querySelector("#w-rose"); CMP.needle = CMP.north = 1e9; }
export const unwrapDeg = (prev, a) => prev > 1e8 ? a : prev + ((((a - prev) % 360) + 540) % 360 - 180);
export function compassStep(sid, camYaw, pos, tg, dt) {
  if (!CMP.nd) compassSetup(sid); if (!CMP.nd) return;
  // screen angles, clockwise from straight up: the camera looks along (sin camYaw, cos camYaw) and +x is on its left
  const north = camYaw * 180 / Math.PI;
  const goal = tg ? -(Math.atan2(tg.def.x - pos.x, tg.def.z - pos.z) - camYaw) * 180 / Math.PI : north;
  const k = Math.min(1, dt * 12), sm = (prev, a) => { const u = unwrapDeg(prev, a); return prev > 1e8 ? u : prev + (u - prev) * k; };
  const n2 = sm(CMP.north, north), g2 = sm(CMP.needle, goal);
  if (Math.abs(n2 - CMP.north) > 0.2) { CMP.north = n2; CMP.rd.setAttribute("transform", "rotate(" + n2.toFixed(1) + ")"); }
  if (Math.abs(g2 - CMP.needle) > 0.2) { CMP.needle = g2; CMP.nd.setAttribute("transform", "rotate(" + g2.toFixed(1) + ")"); }
  const d = tg ? Math.hypot(tg.def.x - pos.x, tg.def.z - pos.z) : 0;
  const txt = !tg ? "" : d < 4 ? "here" : (d < 50 ? Math.round(d) : Math.round(d / 5) * 5) + " m";
  if (txt !== CMP.dist) { CMP.dist = txt; const e = document.getElementById("w-dist"); if (e) { e.textContent = txt; e.hidden = !txt; } }
}
