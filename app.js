/* American Beginnings — game engine. Plain JS, no build step.
   Content lives in content/*.js (window.GAME_CONTENT). */
(function () {
  "use strict";
  var C = window.GAME_CONTENT;
  var SAVE_KEY = "americanBeginningsRPG_v1";
  var DEFAULT_TUNIC = "#a68a64"; /* undyed homespun until the first badge */
  var GAME_VERSION = "v4.4.0";
  var $screen = document.getElementById("screen");

  /* ---------------- utilities ---------------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function md(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>"); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function now() { return new Date().toISOString(); }
  function fmtDate(iso) { if (!iso) return "—"; try { return new Date(iso).toLocaleString(); } catch (e) { return iso; } }
  function pct(r, t) { return t ? Math.round((r / t) * 100) : 0; }
  /* Pass mark: right answers needed out of n, computed from the percentage (95% of 24 -> 23). Counting
     answers avoids rounding: 22/24 = 91.7% never rounds up to a pass. */
  function passNeed(n) { return Math.ceil((n * C.passPercent) / 100 - 1e-9); }
  function passes(right, n) { return n > 0 && right >= passNeed(n); }
  function sectionById(id) { for (var i = 0; i < C.sections.length; i++) if (C.sections[i].id === id) return C.sections[i]; return null; }
  function qById(id) {
    for (var i = 0; i < C.sections.length; i++) { var qs = C.sections[i].questions; for (var j = 0; j < qs.length; j++) if (qs[j].id === id) return { q: qs[j], s: C.sections[i] }; }
    if (C.videos) for (var k in C.videos) { var v = C.videos[k], pool = v && v.checkPool; if (!pool) continue; for (var p = 0; p < pool.length; p++) if (pool[p].id === id) return { q: pool[p], s: sectionById(v.section) }; }
    return null;
  }
  function lessonFor(s, topic) { for (var i = 0; i < s.lessons.length; i++) if (s.lessons[i].topic === topic) return s.lessons[i]; return s.lessons[0]; }
  function topicTitle(s, topic) { return lessonFor(s, topic).title.replace(/^Scroll \d+:\s*/, ""); }

  /* Answer normalization: case-insensitive, ignores accents, punctuation,
     extra spaces and a leading "the/a/an". Allows one typo for answers of
     6+ letters. */
  function norm(s) {
    s = String(s || "").toLowerCase();
    if (s.normalize) s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    s = s.replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
    s = s.replace(/^(the|a|an) /, "");
    return s;
  }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
    return d[m][n];
  }
  function checkTyped(q, input) {
    var x = norm(input); if (!x) return false;
    for (var i = 0; i < q.accept.length; i++) {
      var a = norm(q.accept[i]);
      if (x === a) return true;
      if (a.length >= 6 && lev(x, a) <= 1) return true;
    }
    return false;
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------------- item registry (section gear + market goods) ---------------- */
  /* v2.9 wardrobe: every look change costs stars. New equip slots (no new save fields): dress (clothes),
     dye (badge tunic dye), hair (style) and haircolor. Her own look (two braids, her own hair color,
     the plain tunic) is free; everything else is bought once with stars and then worn free. */
  var SLOTS = ["hair", "haircolor", "head", "dress", "dye", "cloak", "neck", "body", "back", "belt", "hand", "offhand", "feet"];
  var SLOT_LABEL = { hair: "Hair style", haircolor: "Hair color", head: "Head", dress: "Clothes", dye: "Tunic dye", cloak: "Cloak", neck: "Neck", body: "Body", back: "Back", belt: "Belt", hand: "Right hand", offhand: "Left hand", feet: "Feet", pack: "Pack" };
  var SLOT_NONE = { hair: "Two braids (her own)", haircolor: "Her own color", dye: "Plain tunic", dress: "Her tunic" };
  var CLOTHING_SLOTS = { head: 1, dress: 1, dye: 1, cloak: 1, neck: 1, body: 1, belt: 1, feet: 1 };
  var PRICES = C.prices || {}, ITEMS = {}, BY_NAME = {}, SEC_MARKET = {};
  (C.markets || []).forEach(function (m) { if (m.era) SEC_MARKET[m.era] = m.id; });
  C.sections.forEach(function (s) {
    s.gear.forEach(function (g, gi) {
      var it = { key: g.key, name: g.name, icon: g.icon, slot: g.slot, art: g.art, color: g.color, desc: g.desc, fact: g.desc, section: s.id, source: "gear",
        idx: gi, price: PRICES[g.key] || 25, tier: "earned", market: SEC_MARKET[s.id], cat: CLOTHING_SLOTS[g.slot] ? "clothing" : "gear",
        made: (C.gearTeach && C.gearTeach[g.key] || [])[0], who: (C.gearTeach && C.gearTeach[g.key] || [])[1] };
      ITEMS[g.key] = it; BY_NAME[s.id + "|" + g.name] = it; BY_NAME["*|" + g.name] = BY_NAME["*|" + g.name] || it;
      (g.oldNames || []).forEach(function (n) { BY_NAME[s.id + "|" + n] = it; BY_NAME["*|" + n] = it; });
    });
  });
  (C.markets || []).forEach(function (m) {
    m.items.forEach(function (x) { ITEMS[x.key] = { key: x.key, name: x.name, icon: x.icon, slot: x.slot, art: x.art, color: x.color, top: x.top, skirt: x.skirt, desc: x.fact, fact: x.fact, made: x.made, who: x.who, study: x.study, price: PRICES[x.key] || x.price, tier: x.tier, cat: x.cat || "gear", section: m.era, market: m.id, source: "market" }; });
  });
  var DYE_SECT = {};
  (C.dyes || []).forEach(function (d) {
    var s = d.badge === "final" ? C.final : sectionById(d.badge), b = s && s.badge; if (!b) return;
    DYE_SECT[d.badge] = d.key;
    ITEMS[d.key] = { key: d.key, name: d.name, icon: d.icon, slot: "dye", art: "dye", color: b.tunic, desc: d.fact, fact: d.fact, price: PRICES[d.key] || 30, tier: "earned", cat: "clothing", badge: d.badge, market: d.market, allEras: true, source: "dye" };
  });
  (C.hairColors || []).forEach(function (h) {
    ITEMS[h.key] = { key: h.key, name: h.name, icon: "🎨", slot: "haircolor", art: "haircolor", color: h.color, desc: "A natural hair color. Her own color is always free.", fact: "A natural hair color, sold in every market. Her own color is always free to go back to.", price: PRICES[h.key] || 20, tier: "basic", cat: "hair", anyMarket: true, allEras: true, source: "haircolor" };
  });
  function marketById(id) { var r = null; (C.markets || []).forEach(function (m) { if (m.id === id) r = m; }); return r; }
  /* where each item can be bought: its market must be open, gear needs its 5-correct milestone, dyes their badge */
  function itemLock(it) {
    if (!it) return "Not for sale.";
    if (it.source === "gear") { var s = sectionById(it.section), st = sec(it.section), need = (it.idx + 1) * C.correctPerGear - st.correctCount;
      return st.gearEarned > it.idx ? "" : "🔒 Unlocks after " + Math.max(1, need) + " more correct answer" + (Math.max(1, need) === 1 ? "" : "s") + " in " + s.title + "."; }
    if (it.source === "dye") return S.badges.some(function (b) { return b.section === it.badge; }) ? "" : "🔒 Unlocks when you earn the " + ((it.badge === "final" ? C.final : sectionById(it.badge)).badge.name) + ".";
    if (it.source === "market") { var mm = marketById(it.market); if (mm && !marketOpen(mm)) return "🔒 This market opens when you reach " + sectionById(mm.unlock).title + "."; }
    return "";
  }

  /* ---------------- save data ---------------- */
  function blankSave() {
    return { version: 5, created: now(), lastPlayed: now(), players: {}, sections: {}, final: { attempts: 0, bestPct: 0, passed: false, passedAt: null, history: [] }, gear: [], badges: [], totalCorrect: 0, totalAnswered: 0, run: null,
      stars: { balance: 0, earned: 0, spent: 0, bySource: {} }, starLog: [], qStar: {}, acts: {}, owned: [], equip: {}, purchases: [], videos: {}, vidQ: {}, srcQ: {}, skills: {}, reviewQ: {} };
  }
  var S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { S = null; }
    S = migrate(S);
    _seedSeenBadges();
  }
  /* Save migration: older saves are upgraded in place so progress is never lost.
     v1 -> v2: gear names become item keys (and are worn), stars are granted
     retroactively (1 per correct answer so far, 30 per badge, 50 for the crown). */
  function migrate(d) {
    if (!d || typeof d !== "object" || Array.isArray(d)) return blankSave();
    var ver = typeof d.version === "number" ? d.version : (typeof d.version === "string" && /^\d+(?:\.\d*)?$/.test(d.version.trim()) ? Number(d.version.trim()) : NaN);
    if (!isFinite(ver) || ver < 1) return blankSave();
    d.version = ver;
    var b = blankSave(), wasV1 = d.version < 2, seedReview = d.version < 5;
    Object.keys(b).forEach(function (k) { if (d[k] === undefined || d[k] === null) d[k] = b[k]; });
    if (typeof d.final !== "object" || Array.isArray(d.final)) d.final = b.final;
    if (!Array.isArray(d.final.history)) d.final.history = [];
    if (typeof d.stars !== "object" || Array.isArray(d.stars)) d.stars = b.stars;
    ["balance", "earned", "spent"].forEach(function (k) { if (typeof d.stars[k] !== "number" || !isFinite(d.stars[k])) d.stars[k] = 0; });
    if (!d.stars.bySource || typeof d.stars.bySource !== "object" || Array.isArray(d.stars.bySource)) d.stars.bySource = {};
    ["gear", "badges", "owned", "starLog", "purchases"].forEach(function (k) { if (!Array.isArray(d[k])) d[k] = []; });
    ["equip", "sections", "players", "videos", "vidQ", "qStar", "acts"].forEach(function (k) { if (!d[k] || typeof d[k] !== "object" || Array.isArray(d[k])) d[k] = {}; });
    d.gear = d.gear.filter(function (g) { return g && typeof g === "object"; });
    d.gear.forEach(function (g) {
      if (!g.key) { var it = BY_NAME[(g.section || "*") + "|" + g.name] || BY_NAME["*|" + g.name]; if (it) { g.key = it.key; g.name = it.name; g.slot = it.slot; g.icon = it.icon; } }
      if (g.key && ITEMS[g.key] && d.owned.indexOf(g.key) < 0) { d.owned.push(g.key); if (ITEMS[g.key].slot !== "pack") d.equip[ITEMS[g.key].slot] = g.key; }
    });
    d.owned = d.owned.filter(function (k) { return !!ITEMS[k]; });
    Object.keys(d.equip).forEach(function (sl) { if (!ITEMS[d.equip[sl]] || d.owned.indexOf(d.equip[sl]) < 0) delete d.equip[sl]; });
    if (wasV1) {
      var retro = (d.totalCorrect || 0) + 30 * d.badges.filter(function (x) { return x.section !== "final"; }).length + (d.final.passed ? 50 : 0);
      if (retro > 0) { d.stars.balance += retro; d.stars.earned += retro; d.stars.bySource.carried = (d.stars.bySource.carried || 0) + retro; d.starLog.push({ at: now(), n: retro, src: "carried", note: "Stars for progress made before v2" }); d.migratedFrom = 1; d.migratedAt = now(); }
    }
    /* Lands (and a crown) won under the old 80% mark keep their pass; the report notes the mark used. */
    Object.keys(d.sections || {}).forEach(function (id) { var x = d.sections[id]; if (x && x.completed && !x.passMark) x.passMark = C.legacyPassPercent || 80; });
    if (d.final.passed && !d.final.passMark) d.final.passMark = C.legacyPassPercent || 80;
    if (d.stars.balance < 0) d.stars.balance = 0;
    /* v2 -> v3 (v2.1): adds srcQ (source-scroll quizzes) and skills (map & timeline stats). The blank-key fill above creates them. */
    if (!d.srcQ || typeof d.srcQ !== "object") d.srcQ = {};
    if (!d.skills || typeof d.skills !== "object") d.skills = {};
    /* v3 -> v4 (v2.9): looks cost stars. Everything already owned stays owned and worn. Badges earned before
       v2.9 recolored the tunic for free, so those saves get each earned badge's dye (owned) and wear the latest
       one, so her look does not change. New gear is no longer pushed to d.gear (it is unlocked, then bought). */
    if (d.version < 4) {
      var lastDye = null;
      d.badges.forEach(function (x) { var k = DYE_SECT[x.section]; if (k && ITEMS[k]) { if (d.owned.indexOf(k) < 0) d.owned.push(k); lastDye = k; } });
      if (lastDye && !d.equip.dye) d.equip.dye = lastDye;
    }
    /* v4 -> v5 (v3.11): reviewQ holds every question missed and not yet answered right since (qid -> { sid, n, at }).
       Older saves only counted misses (sections[].missed), so questions missed and never answered right (no qStar, no
       vidQ) are seeded as pending; anything she has since answered right is not. Nothing else in the save changes. */
    if (!d.reviewQ || typeof d.reviewQ !== "object" || Array.isArray(d.reviewQ)) d.reviewQ = {};
    if (seedReview) {
      Object.keys(d.sections || {}).forEach(function (id) {
        var m = (d.sections[id] && d.sections[id].missed) || {};
        Object.keys(m).forEach(function (qid) {
          var x = qById(qid); if (!x || !(m[qid] > 0) || (d.qStar && d.qStar[qid]) || (d.vidQ && d.vidQ[qid]) || d.reviewQ[qid]) return;
          d.reviewQ[qid] = { sid: x.s.id, n: m[qid], at: now() };
        });
      });
    }
    /* Wave 6 follow-up: persist a real arcadeWins counter on mg-* records with arcade history so >20 trimmed history plays stay accurate. */
    Object.keys(d.acts || {}).forEach(function (k) {
      if (k.indexOf("mg-") !== 0) return;
      var r = d.acts[k];
      if (!r || typeof r !== "object") return;
      if (typeof r.arcadeWins !== "number" || !isFinite(r.arcadeWins)) {
        var histArcade = Array.isArray(r.history) ? r.history.filter(function (x) { return x && x.arcade; }).length : 0;
        if (histArcade > 0) r.arcadeWins = histArcade;
      }
    });
    d.version = Math.max(5, d.version); return d;
  }
  var _saveWarned = false;
  function save() { S.lastPlayed = now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { if (!_saveWarned) { _saveWarned = true; try { toast("⚠️ Progress can't be saved in this browser mode (private window or storage full)."); } catch (e2) { } } } }
  function sec(id) {
    if (!S.sections[id]) S.sections[id] = { attempts: 0, history: [], bestPct: 0, completed: false, completedAt: null, startedAt: null, correctCount: 0, gearEarned: 0, topics: {}, missed: {} };
    return S.sections[id];
  }
  function isUnlocked(i) {
    if (i === 0) return true;
    var prev = S.sections[C.sections[i - 1].id];
    return !!(prev && prev.completed);
  }
  /* v3.0: Levels 7+ are Unit 2 (unit: 2). The Grand Trial covers Unit 1 (Levels 1 to 6) only, so it opens as before. */
  function unit1() { return C.sections.filter(function (s) { return !s.unit || s.unit === 1; }); }
  function allDone() { return unit1().every(function (s) { return S.sections[s.id] && S.sections[s.id].completed; }); }

  /* ---------------- stars economy ---------------- */
  var SRC_LABEL = { gear: "Gear milestones (every 5 correct)", question: "Quiz answers (first time right)", activity: "Activities (first play / better score)", practice: "Activity practice replays", badge: "Badges", crown: "Grand Trial crown", carried: "Carried over from v1 progress", video: "Video checks (first time right)", skill: "Map & timeline placements (first time right)" };
  SRC_LABEL.minigame = "3D mini-games (first win)"; SRC_LABEL.mgpractice = "3D mini-game replays"; SRC_LABEL.arcade = "Mini-game Arcade (entry)";   // v2.9 + JOH-71
  function addStars(n, src, note) {
    n = Math.max(0, Math.floor(n || 0)); if (!n) return 0;
    S.stars.balance += n; S.stars.earned += n; S.stars.bySource[src] = (S.stars.bySource[src] || 0) + n;
    S.starLog.push({ at: now(), n: n, src: src, note: note || "" }); if (S.starLog.length > 300) S.starLog = S.starLog.slice(-300);
    return n;
  }
  function spendStars(n) {
    if (!(n > 0) || S.stars.balance < n) return false;
    S.stars.balance -= n; S.stars.spent += n; return true;
  }
  var ARCADE_COST = 10;
  var pendingArcadeCharge = null;
  function chargeArcade(sid, id, title) {
    if (!spendStars(ARCADE_COST)) return false;
    var key = "mg-" + sid + "-" + id;
    pendingArcadeCharge = { key: key, at: now() };
    S.starLog.push({ at: now(), n: -ARCADE_COST, src: "arcade", note: key + (title ? " · " + title : "") });
    if (S.starLog.length > 300) S.starLog = S.starLog.slice(-300);
    save(); renderHero();
    return true;
  }
  function clearArcadeCharge(sid, id) {
    if (!pendingArcadeCharge) return false;
    var key = "mg-" + sid + "-" + id;
    if (sid && id && pendingArcadeCharge.key !== key) return false;
    pendingArcadeCharge = null;
    return true;
  }
  function refundArcade(sid, id, title, reason) {
    var key = "mg-" + sid + "-" + id;
    if (!pendingArcadeCharge || pendingArcadeCharge.key !== key) return false;
    pendingArcadeCharge = null;
    S.stars.balance += ARCADE_COST;
    S.stars.spent = Math.max(0, (S.stars.spent || 0) - ARCADE_COST);
    var note = "refund " + key + (title ? " · " + title : "") + (reason ? " (" + reason + ")" : "");
    S.starLog.push({ at: now(), n: ARCADE_COST, src: "arcade", note: note });
    if (S.starLog.length > 300) S.starLog = S.starLog.slice(-300);
    save(); renderHero();
    return true;
  }
  function questionStar(q) {
    if (S.qStar[q.id]) return 0;
    S.qStar[q.id] = 1; return addStars(C.stars.perQuestion, "question", q.id);
  }
  function own(key) { return S.owned.indexOf(key) >= 0; }
  function grantItem(key, wear) {
    var it = ITEMS[key]; if (!it) return;
    if (!own(key)) S.owned.push(key);
    if (wear !== false && it.slot !== "pack" && it.art) S.equip[it.slot] = key;
  }

  /* ---------------- hero (HeroArt, gear drawn fitted at full scale) ---------------- */
  function currentPlayer() {
    var sid = S.run && S.run.sid; if (sid && S.players[sid]) return S.players[sid];
    var last = null; Object.keys(S.players).forEach(function (k) { var p = S.players[k]; if (!last || (p.at || "") > (last.at || "")) last = p; });
    return last || { gender: "girl", name: "Adventurer" };
  }
  /* v2.9: the tunic color comes from the bought dye (or a bought dress); badges no longer recolor it for free */
  function heroTunic() { return DEFAULT_TUNIC; }
  function equipArt(eq) { var o = {}; Object.keys(eq || {}).forEach(function (sl) { var it = ITEMS[eq[sl]]; if (it && it.art) { o[sl] = { art: it.art, color: it.color }; if (it.top) o[sl].top = it.top; if (it.skirt) o[sl].skirt = it.skirt; } }); return o; }
  function heroSVG(over) {
    var p = currentPlayer(); over = over || {};
    return window.HeroArt.render({ gender: over.gender || (p.gender === "boy" ? "boy" : "girl"), tunic: heroTunic(), equip: equipArt(over.equip || S.equip) });
  }
  function renderHero() {
    var p = currentPlayer();
    document.getElementById("hero").innerHTML = heroSVG();
    document.getElementById("hero-name").innerHTML = esc(p.name) + '<div class="hero-stars" id="star-balance">⭐ ' + S.stars.balance + "</div>" +
      (S.badges.length ? '<div class="hero-badges">' + S.badges.map(function (b) { return '<span title="' + esc(b.name) + '">' + b.icon + "</span>"; }).join("") + "</div>" : "");
    var gp = document.getElementById("gear-progress");
    if (S.run && S.run.sid && S.run.sid !== "final" && sectionById(S.run.sid)) {
      var s = sectionById(S.run.sid), st = sec(s.id), per = C.correctPerGear;
      if (st.gearEarned < s.gear.length) {
        var into = st.correctCount - st.gearEarned * per;
        gp.innerHTML = "Next unlock: " + Math.max(0, per - into) + " more correct" + '<div class="bar"><i style="width:' + Math.min(100, (into / per) * 100) + '%"></i></div>';
      } else gp.innerHTML = "All " + esc(s.title) + " gear unlocked! ✨";
    } else gp.innerHTML = S.owned.length + " items · " + S.badges.length + " badges";
    renderHUD();
  }
  function renderHUD() {
    document.getElementById("hud").innerHTML = '<span class="hud-stars">⭐ ' + S.stars.balance + " stars</span><span>✅ " + S.totalCorrect + " correct</span><span>🎯 " + pct(S.totalCorrect, S.totalAnswered) + "%</span><span>🏅 " + S.badges.length + "/" + C.sections.length + "</span>";
  }
  function setWorld(palette) { window.CURRENT_PALETTE = palette; try { window.dispatchEvent(new CustomEvent("palette", { detail: palette })); } catch (e) { }
    var fb = document.getElementById("sky-fallback"); if (palette) fb.style.background = "linear-gradient(" + palette.sky + "," + palette.sky2 + " 55%," + palette.ground + " 55%," + palette.ground2 + ")"; }

  /* ---------------- modal / toast ---------------- */
  function modal(html) { if (typeof stopReadAloud === "function") stopReadAloud(); document.getElementById("modal-box").innerHTML = html; document.getElementById("modal").classList.remove("hidden"); }
  var ytPlayer = null, ytWanted = null, ytFirstPlaying = false, ytApiLoading = false;
  function stopGoDeeper() {
    if (ytPlayer) {
      try { if (ytPlayer.stopVideo) ytPlayer.stopVideo(); } catch (e) { }
      try { if (ytPlayer.destroy) ytPlayer.destroy(); } catch (e) { }
      ytPlayer = null;
    }
    ytWanted = null;
    ytFirstPlaying = false;
  }
  function closeModal() {
    if (typeof stopReadAloud === "function") stopReadAloud();
    stopGoDeeper();
    document.getElementById("modal").classList.add("hidden");
    document.getElementById("modal-box").innerHTML = "";
  }
  function loadYtApi(cb) {
    if (window.YT && window.YT.Player) { cb(); return; }
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (typeof prev === "function") prev(); cb(); };
    if (!ytApiLoading && !document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      ytApiLoading = true;
      var tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }
  }
  function openGoDeeper(v) {
    var id = String((v && (v.yt || v.id)) || "");
    if (!id) return;
    var href = "https://www.youtube.com/watch?v=" + id;
    var title = (v && v.title) || "Watch";
    var h = '<div class="panel go-deeper-modal"><div class="qmeta"><span>🎥 Go deeper</span><span>optional · no stars</span></div>';
    h += "<h2>" + esc(title) + (v && v.source ? ' <small class="go-deeper-src">(' + esc(v.source) + ")</small>" : "") + "</h2>";
    if (v && v.note) h += '<p class="go-deeper-note">' + esc(v.note) + "</p>";
    h += '<div class="go-deeper-frame"><div id="go-deeper-player"></div></div>';
    h += '<p class="go-deeper-fallback"><a href="' + esc(href) + '" target="_blank" rel="noopener">Open on YouTube</a></p>';
    h += '<button type="button" class="btn alt" id="b-yt-close">Close</button></div>';
    stopGoDeeper();
    modal(h);
    on("b-yt-close", closeModal);
    ytWanted = id;
    ytFirstPlaying = false;
    loadYtApi(function () {
      if (ytWanted !== id || !window.YT || !window.YT.Player) return;
      ytPlayer = new YT.Player("go-deeper-player", {
        host: "https://www.youtube-nocookie.com",
        videoId: id,
        width: "100%",
        height: "100%",
        playerVars: { enablejsapi: 1, playsinline: 1, rel: 0, modestbranding: 1, origin: location.origin },
        events: {
          onReady: function (e) { try { e.target.setPlaybackRate(1.25); } catch (err) { } },
          onStateChange: function (e) {
            if (!ytFirstPlaying && window.YT && e.data === YT.PlayerState.PLAYING) {
              ytFirstPlaying = true;
              try { e.target.setPlaybackRate(1.25); } catch (err) { }
            }
          }
        }
      });
    });
  }
  var toastT; function toast(msg, ms) { var t = document.getElementById("toast"); if (!t) return; t.innerHTML = msg; t.classList.remove("hidden"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.add("hidden"); }, typeof ms === "number" && ms > 0 ? ms : 3200); }
  function hideToast() { clearTimeout(toastT); var t = document.getElementById("toast"); if (t) t.classList.add("hidden"); }
  var vidTimers = [];
  var _pagerKeyFn = null;
  function clearPagerKeys() {
    if (_pagerKeyFn) {
      try { window.removeEventListener("keydown", _pagerKeyFn); } catch (e) { }
      _pagerKeyFn = null;
    }
  }
  var _ttsRates = [0.8, 1.0, 1.2];
  var _ttsState = { active: false, idx: -1, token: 0, rate: 1.0 };
  function splitSentences(text) {
    var s = String(text || "");
    if (!s) return [];
    var ABBR = /^(?:st|dr|mr|mrs|ms|jr|sr|prof|rev|capt|gen|col|lt|gov|pres|vol|no|fig|vs|etc|e\.g|i\.e|u\.s|u\.k|a\.d|b\.c|a\.m|p\.m|[a-z])$/i;
    var parts = [], start = 0, i = 0, n = s.length;
    var inBold = false, inItalic = false;
    while (i < n) {
      if (s[i] === "*" && s[i + 1] === "*") { inBold = !inBold; i += 2; continue; }
      if (s[i] === "*") { inItalic = !inItalic; i++; continue; }
      var ch = s[i];
      if (ch === "." || ch === "!" || ch === "?") {
        var dotEnd = i;
        while (dotEnd + 1 < n && (s[dotEnd + 1] === "." || s[dotEnd + 1] === "!" || s[dotEnd + 1] === "?")) dotEnd++;
        var isAbbr = false;
        if (ch === "." && dotEnd === i) {
          var wEnd = i, wStart = i;
          while (wStart > start && /[A-Za-z.]/.test(s[wStart - 1])) wStart--;
          var word = s.slice(wStart, wEnd);
          if (word && ABBR.test(word)) isAbbr = true;
        }
        if (!isAbbr) {
          var end = dotEnd + 1;
          var endBold = inBold, endItalic = inItalic;
          var closedWrap = false;
          while (end < n && (s[end] === '"' || s[end] === "'" || s[end] === "\u201d" || s[end] === "\u2019" || s[end] === ")" || s[end] === "]" || s[end] === "*")) {
            if (s[end] === "*" && s[end + 1] === "*") { endBold = !endBold; closedWrap = true; end += 2; continue; }
            if (s[end] === "*") { endItalic = !endItalic; closedWrap = true; end++; continue; }
            end++;
          }
          if (end === n || /\s/.test(s[end])) {
            while (end < n && /\s/.test(s[end])) end++;
            var needsCap = (inBold || inItalic) && closedWrap && end < n;
            if (!endBold && !endItalic && (!needsCap || /[A-Z]/.test(s[end]))) {
              parts.push(s.slice(start, end));
              start = end;
              i = end;
              inBold = endBold;
              inItalic = endItalic;
              continue;
            }
          }
        }
        i = dotEnd + 1;
        continue;
      }
      i++;
    }
    if (start < n) parts.push(s.slice(start));
    if (!parts.length || parts.join("") !== s) return [s];
    for (var k = 0; k < parts.length; k++) {
      var boldCount = (parts[k].match(/\*\*/g) || []).length;
      if (boldCount % 2 !== 0) return [s];
    }
    return parts;
  }
  function clearReadHighlights() {
    if (typeof $all !== "function" || !$screen) return;
    $all(".sr-sent.is-speaking", $screen).forEach(function (el) { el.classList.remove("is-speaking"); });
  }
  function syncReadBtn() {
    if (typeof document === "undefined" || !document.getElementById) return;
    var btn = document.getElementById("b-read-aloud");
    if (!btn) return;
    btn.setAttribute("aria-pressed", _ttsState.active ? "true" : "false");
    btn.textContent = _ttsState.active ? "⏹ Stop" : "🔊 Read Aloud";
    btn.classList.toggle("is-reading", _ttsState.active);
  }
  function stopReadAloud() {
    _ttsState.token++;
    _ttsState.active = false;
    _ttsState.idx = -1;
    try { if (typeof window !== "undefined" && window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel(); } catch (e) { }
    clearReadHighlights();
    syncReadBtn();
  }
  try { window.addEventListener("pagehide", stopReadAloud); } catch (e) { }
  function startReadAloud(startIdx) {
    if (typeof window === "undefined" || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== "function") {
      if (typeof toast === "function") toast("Read Aloud isn't available in this browser.", 2400);
      return false;
    }
    var spans = $all(".sr-sent", $screen);
    if (!spans.length) {
      if (typeof toast === "function") toast("Nothing on this page to read aloud.", 2000);
      return false;
    }
    var idx0 = (typeof startIdx === "number" && startIdx >= 0 && startIdx < spans.length) ? Math.floor(startIdx) : 0;
    stopReadAloud();
    var myToken = _ttsState.token;
    _ttsState.active = true;
    _ttsState.idx = idx0;
    syncReadBtn();
    function speakAt(i) {
      if (!_ttsState.active || _ttsState.token !== myToken) return;
      if (i >= spans.length) { stopReadAloud(); return; }
      _ttsState.idx = i;
      clearReadHighlights();
      var el = spans[i];
      el.classList.add("is-speaking");
      try { var _rm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; if (el.scrollIntoView) el.scrollIntoView({ block: "nearest", behavior: _rm ? "auto" : "smooth" }); } catch (e) { }
      var txt = (el.textContent || "").trim();
      if (!txt) { speakAt(i + 1); return; }
      var u;
      try { u = new window.SpeechSynthesisUtterance(txt); } catch (e) { stopReadAloud(); return; }
      u.lang = "en-US";
      u.rate = _ttsState.rate || 1.0;
      u.onend = function () { if (_ttsState.token === myToken && _ttsState.active) speakAt(i + 1); };
      u.onerror = function () { if (_ttsState.token === myToken) stopReadAloud(); };
      try { window.speechSynthesis.speak(u); } catch (e) { stopReadAloud(); if (typeof toast === "function") toast("Read Aloud couldn't start here.", 2400); }
    }
    speakAt(idx0);
    return true;
  }
  function show(html, opts) { stopReadAloud(); clearPagerKeys(); vidTimers.forEach(clearInterval); vidTimers = []; $screen.innerHTML = html; wireVideos($screen); if (opts && opts.noSmooth) { try { window.scrollTo(0, 0); } catch (e) { } } else { try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { } } window.__abrpgCharSelect = false; }
  function vrec(key) { return S.videos[key] || (S.videos[key] = { views: 0, captions: 0, ended: 0, checked: 0, best: 0, right: 0, wrong: 0, stars: 0, firstAt: now(), lastAt: null }); }
  function wireVideos(root) {
    $all(".vslot", root).forEach(function (slot) {
      var key = slot.getAttribute("data-vkey"), v = C.videos[key], cues = v.cues || [], n = cues.length;
      var vid = slot.querySelector("video"), ph = slot.querySelector(".video-ph"), l3 = slot.querySelector(".lower3"), prog = slot.querySelector(".vprog i");
      var cbtn = slot.querySelector(".vcheck-btn"), shown = -1, counted = false, maxCue = -1;
      if (!vrec(key).ended) cbtn.disabled = true;
      function cue(i) {
        if (i === shown) return; shown = i;
        if (i < 0 || i >= n) { l3.classList.remove("on"); return; }
        maxCue = Math.max(maxCue, i);
        l3.querySelector(".l3-n").textContent = (i + 1) + "/" + n; l3.querySelector(".l3-t").innerHTML = md(cues[i]);
        l3.classList.remove("on"); void l3.offsetWidth; l3.classList.add("on");
      }
      function started() { if (!counted) { counted = true; var r = vrec(key); r.views++; r.lastAt = now(); save(); } }
      function ended() {
        var r = vrec(key); r.ended++; r.captions = Math.max(r.captions, maxCue + 1); r.lastAt = now(); save();
        cue(-1); cbtn.disabled = false; slot.querySelector(".vcheck-hint").textContent = "Answer to earn stars!"; openCheck(slot, key);
      }
      var vplay = slot.querySelector(".vplay"), vsound = slot.querySelector(".vsound");
      vid.addEventListener("loadedmetadata", function () { vid.hidden = false; ph.hidden = true; slot.classList.add("has-video"); if (vid.paused) vplay.hidden = false; });
      /* Sound on: playback starts from the child's click, unmuted, so the narration plays. If the
         video is ever playing muted, a "Tap for sound" button appears. */
      function soundUi() { vsound.hidden = vid.paused || !(vid.muted || vid.volume === 0); }
      vplay.onclick = function () { vid.muted = false; if (vid.volume === 0) vid.volume = 1; if (vid.ended) vid.currentTime = 0; vplay.hidden = true; vid.play().catch(function () { vplay.hidden = false; }); };
      vsound.onclick = function () { vid.muted = false; if (vid.volume === 0) vid.volume = 1; soundUi(); };
      vid.addEventListener("play", function () { vplay.hidden = true; soundUi(); });
      vid.addEventListener("pause", soundUi); vid.addEventListener("volumechange", soundUi);
      vid.addEventListener("error", function () { slot.classList.add("no-video"); });
      vid.addEventListener("play", started);
      /* Captions run on play time, at least videoTourSeconds each, so they stay readable. A short clip
         replays until every caption has been shown, and only then does the check open. */
      var played = 0, lastT = 0;
      function per() { return Math.max((vid.duration || 1) / n, C.videoTourSeconds || 4); }
      vid.addEventListener("seeked", function () { lastT = vid.currentTime; });
      vid.addEventListener("timeupdate", function () {
        var dt = vid.currentTime - lastT; lastT = vid.currentTime;
        if (dt > 0 && dt < 1) played += dt;
        if (v.cueTimes) { var ci = 0; v.cueTimes.forEach(function (t, k) { if (vid.currentTime >= t) ci = k; }); cue(ci); prog.style.width = Math.min(100, vid.currentTime / (vid.duration || 1) * 100) + "%"; return; }
        cue(Math.min(n - 1, Math.floor(played / per()))); prog.style.width = Math.min(100, played / (per() * n) * 100) + "%";
      });
      vid.addEventListener("ended", function () {
        if (!v.cueTimes && played + 0.3 < per() * n) { vid.currentTime = 0; lastT = 0; vid.play().catch(function () {}); return; }
        prog.style.width = "0"; vplay.textContent = "🔁 Watch again with sound 🔊"; vplay.hidden = false; soundUi(); ended();
      });
      vid.src = vid.getAttribute("data-src");
      var tb = slot.querySelector(".vtour");
      var au = slot.querySelector("audio");
      if (au) au.src = au.getAttribute("data-src");
      function tourDone() { prog.style.width = "0"; tb.hidden = false; tb.textContent = "🔁 Replay the " + (au ? "narrated " : "") + "fact tour"; ended(); }
      /* Narrated tour: the voiceover is the clock, and each caption shows while its sentence is spoken. */
      function audioTour() {
        var ci = -1; au.currentTime = 0; au.muted = false; cue(0);
        var T = setInterval(function () {
          if (document.hidden) return;
          var t = au.currentTime, k = 0; v.cueTimes.forEach(function (s, j) { if (t >= s) k = j; }); if (k !== ci) { ci = k; cue(k); }
          prog.style.width = Math.min(100, t / (au.duration || 1) * 100) + "%";
          if (au.ended) { clearInterval(T); tourDone(); }
        }, 100);
        vidTimers.push(T);
        return au.play().catch(function () { clearInterval(T); timerTour(); });
      }
      tb.onclick = function () {
        started(); tb.hidden = true;
        if (au && v.cueTimes && !au.error && au.readyState > 0) audioTour(); else timerTour();
      };
      function timerTour() {
        var i = 0, per = (C.videoTourSeconds || 4) * 1000, t0 = Date.now(); cue(0);
        var T = setInterval(function () {
          if (document.hidden) return;
          var f = (Date.now() - t0) / (per * n); prog.style.width = Math.min(100, f * 100) + "%";
          var k = Math.floor(f * n); if (k !== i && k < n) { i = k; cue(k); }
          if (f >= 1) { clearInterval(T); tourDone(); }
        }, 100);
        vidTimers.push(T);
      }
      cbtn.onclick = function () { openCheck(slot, key); };
    });
  }
  var vcSeen = {}, vcTick = 0;
  function pickVideoCheck(v, key) {
    var base = v.check || [], pool = base.concat(v.checkPool || []), need = base.length || pool.length;
    if (!pool.length) return [];
    if (pool.length <= need) { pool.forEach(function (c) { vcSeen[c.id] = ++vcTick; }); return pool.slice(); }
    var lastSet = vcSeen["_last:" + key] || {};
    var ordered = pool.map(function (c, idx) {
      return { c: c, idx: idx, done: S.vidQ[c.id] ? 1 : 0, prev: lastSet[c.id] ? 1 : 0, seen: vcSeen[c.id] || 0 };
    }).sort(function (a, b) {
      return (a.done - b.done) || (a.prev - b.prev) || (a.seen - b.seen) || (a.idx - b.idx);
    });
    var picked = ordered.slice(0, need).map(function (x) { return x.c; }), nextLast = {};
    picked.forEach(function (c) { vcSeen[c.id] = ++vcTick; nextLast[c.id] = 1; });
    vcSeen["_last:" + key] = nextLast;
    return picked;
  }
  function openCheck(slot, key) {
    var v = C.videos[key], box = slot.querySelector(".vcheck"), qs = pickVideoCheck(v, key), i = 0, right = 0, got = 0;
    box.hidden = false;
    function ask() {
      if (i >= qs.length) {
        var r = vrec(key); r.checked++; r.best = Math.max(r.best, right); r.lastAt = now(); save(); renderHero();
        slot.querySelector(".vcheck-hint").textContent = "✅ Check done " + r.best + "/" + qs.length;
        box.innerHTML = '<div class="vc-done"><b>' + (right === qs.length ? "🌟 Sharp eyes!" : "Good effort!") + "</b> You got " + right + " of " + qs.length + " right" +
          (got ? ' · <span class="star-pop">+' + got + " ⭐</span>" : " · no new stars (stars are paid once per question)") + '. <button class="btn small alt vc-again">🔁 Try the check again</button></div>';
        box.querySelector(".vc-again").onclick = function () { openCheck(slot, key); };
        return;
      }
      var c = qs[i], ch = shuffle(c.choices);
      box.innerHTML = '<div class="vc-q"><span class="vc-tag">🎬 What did you see? ' + (i + 1) + "/" + qs.length + "</span><p><b>" + md(c.q) + '</b></p><div class="vc-ch">' +
        ch.map(function (x, k) { return '<button class="btn alt small" data-k="' + k + '">' + md(x) + "</button>"; }).join("") + '</div><div class="vc-fb"></div></div>';
      $all(".vc-ch button", box).forEach(function (b) {
        b.onclick = function () {
          var pick = ch[+b.getAttribute("data-k")], ok = pick === c.choices[0], r = vrec(key), n = 0;
          $all(".vc-ch button", box).forEach(function (x) { x.disabled = true; if (ch[+x.getAttribute("data-k")] === c.choices[0]) x.classList.add("right"); });
          if (!ok) b.classList.add("wrong");
          if (window.ABAudio) ABAudio.play(ok ? "ok" : "bad");
          recordTopic(v.section, c, ok);
          if (ok) { right++; r.right++; if (!S.vidQ[c.id]) { S.vidQ[c.id] = 1; n = addStars(C.stars.videoCheck, "video", c.id); got += n; r.stars += n; } } else r.wrong++;
          save(); renderHUD();
          box.querySelector(".vc-fb").innerHTML = (ok ? "✅ Correct!" + (n ? ' <span class="star-pop">+' + n + " ⭐</span>" : "") : "❌ The answer is: <b>" + md(c.choices[0]) + "</b>") + " " + md(c.explain || "") +
            ' <button class="btn small vc-next">' + (i < qs.length - 1 ? "Next ▶" : "Finish") + "</button>";
          box.querySelector(".vc-next").onclick = function () { i++; ask(); };
        };
      });
    }
    ask();
  }
  function on(id, fn) { var el = document.getElementById(id); if (el) el.onclick = fn; }

  /* ---------------- world map ---------------- */
  function actsDone(s) { return (s.activities || []).filter(function (a) { return S.acts[a.id] && S.acts[a.id].plays; }).length; }
  function home() {
    /* v2.2: when a panel was opened from the walkable world, "back to the map" returns to the world instead */
    if (window.ABWorld && window.ABWorld.claim("home")) return;
    setWorld(null);
    var h = '<div class="panel map-head"><div><h1>🗺️ ' + esc(C.title) + "</h1><p>" + esc(C.subtitle) + "</p>" +
      "<p>Pick a glowing land. Read the lesson scrolls, play the <b>activities</b>, then pass the Trial. Master a land with <b>" + C.passPercent + "% or better</b> and by clearing every missed question. Every <b>" + C.correctPerGear + " correct answers</b> unlocks new gear, and every new right answer, activity, and badge earns <b>⭐ stars</b> to spend in the marketplace on clothes, hair, and gear!</p>" +
      '<button class="btn gold" id="b-market">🏪 Visit the Marketplace</button><button class="btn gold" id="b-arcade">🕹️ Arcade</button><button class="btn alt" id="b-char">🧍 My Character</button><button class="btn alt" id="b-camp-badges">🏅 Camp Badges</button></div>' +
      '<div class="map-stars"><div class="big">⭐ ' + S.stars.balance + '</div><small>stars to spend</small></div></div>';
    h += '<div class="map">';
    var fu = allDone(), fp = S.final.passed, fin = false, U1 = unit1().length;
    var finNode = '<button class="node ' + (fu ? "" : "locked ") + (fp ? "done" : "") + '" data-sid="final"><span class="tag">' + (fp ? "👑 " + S.final.bestPct + "%" : (fu ? "Open" : "🔒 Finish all " + U1)) + '</span><div class="ic">' + C.final.icon + "</div><small>End of Unit 1</small><h3>" + esc(C.final.title) + "</h3><small>" + C.final.questionsPerSection * U1 + " questions from every land</small></button>";
    C.sections.forEach(function (s, i) {
      if (s.unit > 1 && !fin) { h += finNode; fin = true; }
      var st = S.sections[s.id], un = isUnlocked(i), done = st && st.completed, na = (s.activities || []).length;
      var tag = done ? "✅ " + st.bestPct + "%" : (un ? (S.run && S.run.sid === s.id && S.run.phase !== "lessons" ? "▶ Resume" : "Open") : "🔒 Locked");
      h += '<button class="node ' + (un ? "" : "locked ") + (done ? "done" : "") + '" data-sid="' + s.id + '" ' + (un ? "" : 'aria-disabled="true"') + '><span class="tag">' + tag + '</span><div class="ic">' + s.icon + "</div><small>Section " + (i + 1) + " · " + esc(s.era) + "</small><h3>" + esc(s.title) + "</h3><small>" + s.lessons.length + " scrolls · " + s.questions.length + " questions · 🎮 " + actsDone(s) + "/" + na + " activities</small></button>";
    });
    if (!fin) h += finNode;
    h += "</div>";
    show(h);
    on("b-market", function () { market(); }); on("b-arcade", function () { arcade({ fromWorld: false }); }); on("b-char", character); on("b-camp-badges", campBadges);
    $all(".node", $screen).forEach(function (b) {
      b.onclick = function () {
        var sid = b.getAttribute("data-sid");
        if (sid === "final") { if (allDone()) finalIntro(); else toast("🔒 Master all six lands to open the Grand Trial!"); return; }
        var i = C.sections.indexOf(sectionById(sid));
        if (!isUnlocked(i)) { toast("🔒 Master the previous land first (" + C.passPercent + "% + clear all reviews)."); return; }
        enterSection(sid);
      };
    });
    renderHero();
  }

  /* ---------------- mini-game arcade (JOH-71) ---------------- */
  function arcade(opts) {
    var fromWorld = !!(opts && opts.fromWorld);
    var bal = S.stars.balance;
    var canAfford = bal >= ARCADE_COST;
    var games = (window.ABWorld && window.ABWorld.allMiniGames) ? window.ABWorld.allMiniGames() : [];
    var unlockedCount = 0;
    games.forEach(function (g) { var rec = window.ABRPG && window.ABRPG.miniGameRec ? window.ABRPG.miniGameRec(g.sid, g.id) : null; if (rec && rec.won) unlockedCount++; });
    var h = '<div class="panel map-head arcade-head"><div><h1>🕹️ Mini-Game Arcade</h1>' +
      '<p>Replay any 3D mini-game you have already <b>won in the world</b> for <b>⭐ ' + ARCADE_COST + '</b> per play. Arcade plays are just for fun — they pay <b>0 ⭐</b> and do not use up daily practice stars.</p>' +
      '<p><small>' + unlockedCount + '/' + games.length + ' unlocked · Win each mini-game at its glowing in-world ring first (in-world rings stay free!)</small></p>' +
      (canAfford ? '' : '<p class="arc-help">Need <b>⭐ ' + ARCADE_COST + '</b> to play (you have <b>⭐ ' + bal + '</b>). ' + STAR_HELP + '</p>') +
      '<button class="btn alt" id="b-arc-back">' + (fromWorld ? "← Back to 3D World" : "← Back to Map") + '</button></div>' +
      '<div class="map-stars"><div class="big">⭐ ' + bal + '</div><small>stars to spend</small></div></div>';
    if (!games.length) {
      h += '<div class="panel"><p>The 3D mini-game list is still loading. Try opening the Arcade again in a moment.</p></div>';
    } else {
      h += '<div class="panel"><div class="acts arcade-grid">';
      games.forEach(function (g) {
        var s = sectionById(g.sid);
        var landName = s ? s.title : g.sid.toUpperCase();
        var rec = window.ABRPG && window.ABRPG.miniGameRec ? window.ABRPG.miniGameRec(g.sid, g.id) : null;
        var isUnlockedGame = !!(rec && rec.won);
        var playable = isUnlockedGame && canAfford;
        var cls = "act-card arcade-card" + (isUnlockedGame ? (canAfford ? " unlocked" : " poor") : " locked");
        var bestLine = "";
        if (isUnlockedGame && rec) {
          var parts = [];
          var starIcons = rec.best > 0 ? "⭐".repeat(Math.min(3, Math.max(1, rec.best))) : "";
          if (starIcons) parts.push("Best: " + starIcons);
          if (rec.bestTime > 0) parts.push("⏱ " + rec.bestTime.toFixed(1) + "s");
          if (rec.masterWon) parts.push("🏅");
          if (rec.plays > 0) parts.push("Played " + rec.plays + "×");
          bestLine = parts.join(" · ");
        }
        var hint = !isUnlockedGame ? "🔒 Win in " + esc(landName) + " to unlock" : (canAfford ? "▶ Play (⭐ " + ARCADE_COST + ")" : "Need ⭐ " + ARCADE_COST + " (you have " + bal + ")");
        h += '<button class="' + cls + '" type="button" data-arc-sid="' + esc(g.sid) + '" data-arc-id="' + esc(g.id) + '" data-arc-title="' + esc(g.title) + '"' + (playable ? "" : ' aria-disabled="true"') + '>' +
          '<span class="ic">' + g.icon + '</span>' +
          '<b>' + esc(g.title) + '</b>' +
          '<small class="arc-land">' + (s ? s.icon + " " : "") + esc(landName) + '</small>' +
          (bestLine ? '<small class="arc-best">' + bestLine + '</small>' : '') +
          '<small class="arc-status">' + hint + '</small></button>';
      });
      h += '</div></div>';
    }
    show(h);
    on("b-arc-back", function () {
      if (fromWorld && window.ABWorld && window.ABWorld.mode === "walk") {
        var wb = document.getElementById("w-back");
        if (wb && !wb.hidden) { wb.click(); return; }
      }
      home();
    });
    $all(".arcade-card", $screen).forEach(function (b) {
      b.onclick = function () {
        var sid = b.getAttribute("data-arc-sid");
        var id = b.getAttribute("data-arc-id");
        var title = b.getAttribute("data-arc-title");
        var rec = window.ABRPG && window.ABRPG.miniGameRec ? window.ABRPG.miniGameRec(sid, id) : null;
        if (!(rec && rec.won)) {
          var s = sectionById(sid);
          toast("🔒 Win in " + (s ? s.title : sid.toUpperCase()) + " to unlock.");
          return;
        }
        if (window.ABWorld && window.ABWorld.isArcadeRestoring && window.ABWorld.isArcadeRestoring()) {
          toast("Returning to your land… please wait a moment.");
          return;
        }
        if (S.stars.balance < ARCADE_COST) {
          toast("Need ⭐ " + ARCADE_COST + " to play. " + STAR_HELP);
          return;
        }
        if (!chargeArcade(sid, id, title)) {
          toast("Need ⭐ " + ARCADE_COST + " to play. " + STAR_HELP);
          return;
        }
        if (window.ABWorld && window.ABWorld.playArcadeGame) {
          var launched = window.ABWorld.playArcadeGame(sid, id);
          if (launched === false) {
            refundArcade(sid, id, title, "launch-failed");
            toast("Could not launch that mini-game. Your ⭐ " + ARCADE_COST + " was refunded.");
            arcade({ fromWorld: fromWorld });
          }
        } else {
          refundArcade(sid, id, title, "3d-unavailable");
          toast("This mini-game needs the 3D world. Your ⭐ " + ARCADE_COST + " was refunded.");
          arcade({ fromWorld: fromWorld });
        }
      };
    });
    renderHero();
  }

  /* ---------------- section flow ---------------- */
  function enterSection(sid, noClaim) {
    var s = sectionById(sid); setWorld(s.palette);
    if (reviewGate(sid)) return;   /* v3.11: missed questions come back before a new land opens */
    if (!noClaim && window.ABWorld && window.ABWorld.claim("enter", sid)) return; /* v2.2: walk mode opens the 3D level */
    if (S.run && S.run.sid === sid && (S.run.phase === "trial" || S.run.phase === "review")) {
      show('<div class="panel"><h2>' + s.icon + " " + esc(s.title) + "</h2><p>You have a trial in progress" + (S.run.phase === "review" ? " (review of missed questions)" : "") + ".</p>" +
        '<button class="btn" id="b-resume">▶ Resume where I left off</button><button class="btn alt" id="b-lessons">📜 Re-read the scrolls first</button></div>');
      on("b-resume", function () { S.run.phase === "review" ? nextReview() : nextQuestion(); });
      on("b-lessons", function () { lesson(sid, 0, true); });
      renderHero(); return;
    }
    if (!S.players[sid]) charSelect(sid); else sectionIntro(sid);
  }
  function charSelect(sid, forceEdit) {
    var s = sectionById(sid), prev = currentPlayer(), hasPrev = Object.keys(S.players || {}).length > 0;
    var gender = prev.gender === "boy" ? "boy" : "girl";
    var initNames = gender === "girl" ? C.girlNames : C.boyNames;
    var name = (hasPrev && prev.name) ? prev.name : (initNames && initNames.length ? initNames[0] : null);
    var editing = !!forceEdit || !hasPrev;
    var sndSaved = null;
    try { sndSaved = JSON.parse(localStorage.getItem("americanBeginningsRPG_sound") || "null"); } catch (e) { }
    var sndAsked = !!(sndSaved && sndSaved.asked);
    var sndOn = sndSaved && typeof sndSaved.on === "boolean" ? sndSaved.on : true;
    function applySoundChoice() {
      if (!sndAsked && !(window.__world && window.__world.quiet)) {
        try {
          if (window.ABAudio && typeof window.ABAudio.setOn === "function") window.ABAudio.setOn(sndOn);
          var askEl = document.getElementById("snd-ask"); if (askEl) askEl.remove();
        } catch (e) { }
      }
    }
    function startWith(g, nm) {
      applySoundChoice();
      vcSeen = {}; vcTick = 0;
      S.players[sid] = { gender: g === "boy" ? "boy" : "girl", name: String(nm).slice(0, 20), at: now() };
      save(); renderHero(); sectionIntro(sid);
    }
    function draw() {
      if (!editing && hasPrev && prev.name) {
        var qh = '<div class="panel quick-hero"><h2>' + s.icon + " " + esc(s.title) + '</h2>' +
          '<div class="qh-row"><div class="qh-avatar">' + heroSVG({ gender: gender }) + '</div>' +
          '<div class="qh-copy"><p>Ready to continue as <b>' + esc(prev.name) + '</b>?</p>';
        if (!sndAsked) {
          qh += '<div class="pick-sound"><b>Sound:</b> <button type="button" class="chip' + (sndOn ? " sel" : "") + '" id="cs-snd-on">🔊 Sound on</button><button type="button" class="chip' + (!sndOn ? " sel" : "") + '" id="cs-snd-off">🔇 Sound off</button></div>';
        }
        qh += '<div class="qh-btns"><button class="btn gold" id="b-start-as">Start as ' + esc(prev.name) + ' ▶</button>' +
          '<button class="btn alt" id="b-change-hero">Change hero</button></div></div></div></div>';
        show(qh);
        window.__abrpgCharSelect = !sndAsked;
        if (!sndAsked) { var askElQ = document.getElementById("snd-ask"); if (askElQ) askElQ.remove(); }
        if (!sndAsked) {
          on("cs-snd-on", function () { sndOn = true; draw(); });
          on("cs-snd-off", function () { sndOn = false; draw(); });
        }
        document.getElementById("hero").innerHTML = heroSVG({ gender: gender });
        on("b-start-as", function () { startWith(gender, prev.name); });
        on("b-change-hero", function () { editing = true; draw(); });
        return;
      }
      var names = gender === "girl" ? C.girlNames : C.boyNames;
      if (!name && names && names.length) name = names[0];
      var h = '<div class="panel"><h2>' + s.icon + " " + esc(s.title) + " · Who are you?</h2><p>Ready to go! Tap <b>Begin</b> right away, or customize your hero" + (!sndAsked ? " and sound" : "") + " below.</p>" +
        '<div class="pick" id="pg"><button data-g="girl" class="' + (gender === "girl" ? "sel" : "") + '">👧 Girl</button><button data-g="boy" class="' + (gender === "boy" ? "sel" : "") + '">👦 Boy</button></div><p><b>Pick a name:</b></p><div class="pick" id="pn">';
      names.forEach(function (n) { h += '<button data-n="' + esc(n) + '" class="' + (name === n ? "sel" : "") + '">' + esc(n) + "</button>"; });
      h += '</div><p><b>…or type your own:</b></p><input class="answer" id="custom" maxlength="20" placeholder="Custom name" value="' + (name && names.indexOf(name) < 0 ? esc(name) : "") + '">';
      if (!sndAsked) {
        h += '<div class="pick-sound"><b>Sound:</b> <button type="button" class="chip' + (sndOn ? " sel" : "") + '" id="cs-snd-on">🔊 Sound on</button><button type="button" class="chip' + (!sndOn ? " sel" : "") + '" id="cs-snd-off">🔇 Sound off</button></div>';
      }
      h += '<br><button class="btn" id="b-go">Begin the adventure ▶</button></div>';
      show(h);
      window.__abrpgCharSelect = !sndAsked;   // v4.3.0: hold back the separate Sound? prompt while the inline choice is shown
      if (!sndAsked) { var askEl0 = document.getElementById("snd-ask"); if (askEl0) askEl0.remove(); }
      $all("#pg button").forEach(function (b) { b.onclick = function () { gender = b.getAttribute("data-g"); var nl = gender === "girl" ? C.girlNames : C.boyNames; name = nl && nl.length ? nl[0] : null; document.getElementById("hero").innerHTML = heroSVG({ gender: gender }); draw(); }; });
      $all("#pn button").forEach(function (b) { b.onclick = function () { name = b.getAttribute("data-n"); draw(); }; });
      if (!sndAsked) {
        on("cs-snd-on", function () { sndOn = true; draw(); });
        on("cs-snd-off", function () { sndOn = false; draw(); });
      }
      document.getElementById("hero").innerHTML = heroSVG({ gender: gender });
      on("b-go", function () {
        var c = document.getElementById("custom").value.trim();
        var nm = c || name; if (!nm) { toast("Pick a name or type your own!"); return; }
        startWith(gender, nm);
      });
    }
    renderHero(); draw();
  }
  function actCard(a) {
    var r = S.acts[a.id], best = r && r.best ? "⭐".repeat(r.best) + "☆".repeat(3 - r.best) : "New!";
    var kind = { sequence: "Put in order", sort: "Sort it", map: "Map it", scenario: "Make choices", dialogue: "Talk with a person", geomap: "Label the map", timeline: "Build the timeline" }[a.type] || a.type;
    return '<button class="act-card" id="act-' + a.id + '" data-act="' + a.id + '"><span class="ic">' + a.icon + "</span><b>" + esc(a.title) + "</b><small>" + kind + " · " + best + "</small><small>" + (r && r.plays ? "Played " + r.plays + "× · earned ⭐ " + (r.earned || 0) : "Up to ⭐ " + C.stars.actPerfect) + "</small></button>";
  }
  function sectionIntro(sid) {
    if (window.ABWorld && window.ABWorld.claim("intro", sid)) return; /* v2.2: walk mode shows the level instead */
    var s = sectionById(sid), p = S.players[sid], st = sec(sid);
    if (!st.startedAt) { st.startedAt = now(); save(); }
    S.run = { sid: sid, phase: "lessons" }; save();
    var h = '<div class="scene"><div class="who">' + s.icon + " " + esc(s.title) + " · " + esc(s.era) + "</div>";
    s.scene.forEach(function (para) { h += "<p>" + md(para.replace(/\{name\}/g, p.name)) + "</p>"; });
    h += '</div><div class="panel"><button class="btn" id="b-l">📜 Open the lesson scrolls</button>' + (st.attempts ? '<button class="btn alt" id="b-t">⚔️ Skip to the Trial</button>' : '<button class="btn alt" id="b-t">⚔️ Go to the Trial</button>') + '<button class="btn gold" id="b-c">🔄 Change hero</button></div>';
    if ((s.activities || []).length) {
      h += '<div class="panel"><h2>🎮 History Activities</h2><p>Learn by doing! Each activity pays up to <b>⭐ ' + C.stars.actPerfect + "</b> the first time (fewer mistakes = more stars). Beat your best score later to earn the difference. Practice replays pay ⭐ " + C.stars.practice + " (up to " + C.stars.practicePerDay + " a day per activity).</p><div class=\"acts\">";
      s.activities.forEach(function (a) { h += actCard(a); });
      h += "</div></div>";
    }
    if (window.ABWorld && window.ABWorld.miniGames) {
      var mgs = window.ABWorld.miniGames(sid);
      if (mgs && mgs.length) {
        h += '<div class="panel mg-classic"><h2>🎮 3D Mini-games</h2><p>Hands-on activities you can also find as glowing rings in the walkable world. Same star rules: <b>10 ⭐</b> the first win, then <b>2 ⭐</b> practice (up to 3 a day). Progress is the same in Classic and Walk.</p><div class="acts">';
        mgs.forEach(function (g) {
          var rec = window.ABRPG && window.ABRPG.miniGameRec ? window.ABRPG.miniGameRec(sid, g.id) : null;
          var tag = rec && rec.won ? "✅ Won · replay for 2 ⭐" : "Win once for 10 ⭐";
          h += '<button class="act-card mg-launch" type="button" data-mg="' + g.id + '"><span class="ic">' + g.icon + "</span><b>" + esc(g.title) + "</b><small>3D mini-game · " + tag + "</small></button>";
        });
        h += "</div></div>";
      }
    }
    show(h);
    on("b-l", function () { lesson(sid, 0, false); });
    on("b-t", function () { startTrial(sid); });
    on("b-c", function () { delete S.players[sid]; vcSeen = {}; vcTick = 0; save(); charSelect(sid, true); });
    $all(".act-card", $screen).forEach(function (b) { b.onclick = function () { runActivity(sid, b.getAttribute("data-act")); }; });
    $all(".mg-launch", $screen).forEach(function (b) { b.onclick = function () { window.ABWorld.playMiniGame(sid, b.getAttribute("data-mg")); }; });
    renderHero();
  }
  /* Lesson videos are served from Cloudflare R2 (public bucket). Captions stay same-origin in git. */
  const VIDEO_CDN_BASE = "https://pub-3ba7eb9b28d848aebd2cf99c1963b993.r2.dev/assets/video/";
  /* v2 video player component. Every lesson video is an entry in
     GAME_CONTENT.videos (content/videos.js). It shows timed fact captions in
     a lower third and a Key Facts card, then a "What did you see?" check that
     pays stars and feeds topic and mastery stats. Without a src, the file
     assets/video/<key>.mp4 is used if it exists. Otherwise a placeholder runs
     the same captions as a timed fact tour. */
  function videoBlock(l) {
    var v = l.videoKey && C.videos && C.videos[l.videoKey];
    if (v) {
      var key = l.videoKey, src = v.src || (VIDEO_CDN_BASE + key + ".mp4"), rec = S.videos[key] || {};
      var facts = (v.facts || []).map(function (f) { return "<li>" + md(f) + "</li>"; }).join("");
      var left = v.check.concat(v.checkPool || []).filter(function (c) { return !S.vidQ[c.id]; }).length;
      return '<div class="vslot" data-vkey="' + esc(key) + '">' +
        '<div class="vstage"><video controls playsinline preload="metadata" hidden data-src="' + esc(src) + '"' + (v.poster ? ' poster="' + esc(v.poster) + '"' : "") + '><track kind="captions" srclang="en" label="English" src="' + esc(v.src ? v.src.replace(/\.mp4(?:[?#].*)?$/i, ".vtt") : ("assets/video/" + key + ".vtt")) + '"></video>' +
        '<button class="vplay" hidden aria-label="Play the video with sound">▶ Play with sound 🔊</button><button class="vsound" hidden>🔇 Tap for sound</button>' +
        (v.audio ? '<audio preload="metadata" data-src="' + esc(v.audio) + '"></audio>' : "") +
        '<div class="video-ph vph2"><div class="vph-ic">🎞️</div><b>' + esc(v.title) + '</b><span class="vph-soon">' + (v.audio ? "Narrated fact tour · turn your sound on 🔊" : "Video coming soon") + '</span><button class="btn small gold vtour">▶ Play the ' + (v.audio ? "narrated " : "") + 'fact tour</button></div>' +
        '<div class="lower3" aria-live="polite"><span class="l3-n"></span><span class="l3-t"></span></div><div class="vprog"><i></i></div></div>' +
        '<div class="video-facts"><b>🔑 Key Facts: ' + esc(v.title) + "</b><ul>" + facts + "</ul></div>" +
        '<div class="vcheck-bar"><button class="btn small vcheck-btn"' + (left > v.check.length ? ' title="Up to +' + (Math.min(left, v.check.length) * C.stars.videoCheck) + ' ⭐ per sitting (' + (left * C.stars.videoCheck) + ' ⭐ left in pool)"' : '') + '>🎬 What did you see? ' + (left ? "(+" + Math.min(left, v.check.length) * C.stars.videoCheck + " ⭐)" : "(review)") + "</button>" +
        '<span class="vcheck-hint">' + (rec.checked ? "✅ Check done " + rec.best + "/" + v.check.length : "Watch to the end to unlock the check.") + "</span></div>" +
        '<div class="vcheck" hidden></div></div>';
    }
    if (l.video) return '<div class="video-wrap"><video controls playsinline preload="metadata" ' + (l.poster ? 'poster="' + esc(l.poster) + '"' : "") + ' src="' + esc(l.video) + '"></video></div>' + (l.videoCaption ? '<div class="video-cap">🎬 ' + esc(l.videoCaption) + "</div>" : "");
    return '<div class="video-ph"><b>🎬 Video coming soon</b>' + esc(l.videoIdea || "A short animated clip for this lesson will appear here.") + "</div>";
  }
  /* v2.1 primary-source parchment. A lesson with a `source` shows the
     source (author, title, date, context, excerpt, note, link) instead of a video. */
  function sourceBlock(l) {
    var x = l.source; if (!x) return "";
    var art = x.kind === "artifact", host = "";
    try { host = new URL(x.url).hostname.replace(/^www\./, ""); } catch (e) { host = x.url || ""; }
    var h = '<div class="src-scroll' + (art ? " artifact" : "") + '"><div class="src-kind">' + (art ? "🏺 Artifact evidence" : "📜 Primary source") + "</div>" +
      "<h3>" + esc(x.title) + '</h3><div class="src-meta"><div><b>' + (art ? "Made by:" : "Author:") + "</b> " + esc(x.author) + "</div><div><b>Date:</b> " + esc(x.date) + "</div></div>" +
      '<p class="src-ctx"><b>Context:</b> ' + esc(x.context) + "</p>";
    if (x.clues) h += '<ul class="src-clues">' + x.clues.map(function (c) { return "<li>" + md(c) + "</li>"; }).join("") + "</ul>";
    if (x.excerpt) h += (x.excerptLabel ? '<div class="src-lbl">' + esc(x.excerptLabel) + "</div>" : "") + '<blockquote class="src-quote">' + x.excerpt.map(function (q) { return "<p>" + esc(q) + "</p>"; }).join("") + "</blockquote>";
    if (x.note) h += '<p class="src-note">✍️ ' + esc(x.note) + "</p>";
    if (x.url) h += '<p class="src-url">Source: <a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(host) + "</a></p>";
    return h + "</div>";
  }
  function goDeeperList(sid, l) {
    var map = C.goDeeper && C.goDeeper[sid], list = (map && l && l.topic && map[l.topic]) ? map[l.topic].slice() : [];
    if (l && l.goDeeper && l.goDeeper.length) list = list.concat(l.goDeeper);
    return list;
  }
  /* v3.10: optional YouTube "Go deeper" videos. They play in a modal at 1.25x
     (the viewer can change the speed), never pay stars, and never gate a scroll. */
  function goDeeperNotesList(sid, l) {
    var map = C.goDeeperNotes && C.goDeeperNotes[sid];
    var list = (map && l && l.topic && map[l.topic]) ? map[l.topic].slice() : [];
    if (l && l.goDeeperNotes && l.goDeeperNotes.length) list = list.concat(l.goDeeperNotes);
    return list;
  }
  function goDeeperBlock(sid, l) {
    var list = goDeeperList(sid, l), notes = goDeeperNotesList(sid, l);
    if (!list.length && !notes.length) return "";
    var h = "";
    if (notes.length) {
      h += '<div class="go-deeper go-deeper-notes"><div class="go-deeper-h">📜 Go deeper: Primary-Source Notes <small>(exact records vs. later folklore)</small></div>';
      notes.forEach(function (n) {
        h += '<details class="gd-note-card" open><summary><b>' + esc(n.title) + '</b> <span class="gd-date">(' + esc(n.date) + ')</span></summary>' +
          '<div class="gd-src"><b>Source:</b> ' + esc(n.source) + '</div>' +
          '<blockquote class="gd-quote">“' + esc(n.quote) + '”</blockquote>' +
          '<p class="gd-rec"><b>Recorded at the time:</b> ' + esc(n.recorded) + '</p>' +
          '<p class="gd-folk"><b>Later folklore:</b> ' + esc(n.folklore) + '</p></details>';
      });
      h += "</div>";
    }
    if (list.length) {
      h += '<div class="go-deeper"><div class="go-deeper-h">🎥 Go deeper <small>(optional · watch here · no stars)</small></div>';
      list.forEach(function (v) {
        var id = String(v.yt || v.id || "");
        h += '<button type="button" class="btn alt small go-deeper-btn" data-yt="' + esc(id) + '" data-title="' + esc(v.title || "Watch") + '" data-source="' + esc(v.source || "") + '" data-note="' + esc(v.note || "") + '">▶ ' + esc(v.title || "Watch");
        if (v.source) h += ' <span class="go-deeper-src">(' + esc(v.source) + ")</span>";
        h += "</button>";
        if (v.note) h += '<span class="go-deeper-note">' + esc(v.note) + "</span>";
      });
      h += "</div>";
    }
    return h;
  }
  function paginateParagraphs(texts, maxWords, maxParas) {
    var list = Array.isArray(texts) ? texts : [];
    if (!list.length) return [[]];
    var mw = maxWords || 110, mp = maxParas || 2;
    var totalWords = list.join(" ").trim().split(/\s+/).filter(Boolean).length;
    if (list.length <= 3 && totalWords <= 125) return [list.slice()];
    var pages = [], cur = [], curW = 0;
    for (var idx = 0; idx < list.length; idx++) {
      var p = list[idx];
      var w = String(p).trim().split(/\s+/).filter(Boolean).length;
      if (cur.length && (cur.length >= mp || curW + w > mw)) {
        pages.push(cur);
        cur = [];
        curW = 0;
      }
      cur.push(p);
      curW += w;
    }
    if (cur.length) pages.push(cur);
    return pages;
  }
  function scrollBody(l) {
    var h = l.source ? sourceBlock(l) : videoBlock(l);
    var sentIdx = 0;
    l.text.forEach(function (t) {
      var sents = (typeof splitSentences === "function") ? splitSentences(t) : [t];
      h += sents.length ? "<p>" + sents.map(function (st) { return '<span class="sr-sent" data-si="' + (sentIdx++) + '">' + md(st) + "</span>"; }).join("") + "</p>" : "<p>" + md(t) + "</p>";
    });
    return h;
  }
  function srcQs(s, topic) { return s.questions.filter(function (q) { return q.topic === topic; }); }
  function srcRec(topic) { return S.srcQ[topic] || (S.srcQ[topic] = { plays: 0, best: 0, last: 0, total: 0, right: 0, wrong: 0, firstAt: now(), lastAt: null }); }
  /* In-scroll source quiz: every question for this source, misses come back
     until cleared. Answers count like trial answers (topic stats, mastery
     review list, stars, and gear every 5 correct). */
  function sourceQuiz(sid, i) {
    var s = sectionById(sid), l = s.lessons[i], qs = shuffle(srcQs(s, l.topic)), queue = qs.map(function (q) { return q.id; }), first = {}, right = 0, n = qs.length;
    function back() { lesson(sid, i, false); }
    function step() {
      if (!queue.length) return results();
      var q = qById(queue[0]).q, again = first[q.id] !== undefined;
      show('<div class="panel"><details class="src-peek"><summary>📜 Look at the source again</summary>' + sourceBlock(l) + "</details>" +
        askHTML(q, "📜 " + esc(topicTitle(s, l.topic)) + " · " + (again ? '<span class="review-tag">TRY AGAIN</span>' : "Question " + (Object.keys(first).length + 1) + " of " + n)) + '</div><div class="panel" style="padding:.6rem 1rem"><button class="btn alt" id="b-sq-back">◀ Back to the scroll</button></div>');
      on("b-sq-back", back);
      wireAnswer(q, function (ok) {
        if (!again) { first[q.id] = ok; if (ok) right++; }
        var r = srcRec(l.topic); if (ok) r.right++; else r.wrong++;
        queue.shift(); if (!ok) queue.push(q.id);
        afterAnswer(sid, q, ok, step);
      }, { noStreak: !!again });
      renderHero();
    }
    function results() {
      var r = srcRec(l.topic); r.plays++; r.last = right; r.total = n; r.best = Math.max(r.best, right); r.lastAt = now(); save();
      show('<div class="panel big-reward"><div class="ic">📜</div><h1>Source questions complete!</h1><p>First try: <b>' + right + " / " + n + " (" + pct(right, n) + "%)</b>" + (right < n ? " · every miss was cleared" : " · perfect reading! 🌟") + "</p><p>Best so far: " + r.best + " / " + n + "</p>" +
        '<button class="btn" id="b-sq-again">🔁 Try again</button><button class="btn alt" id="b-sq-scroll">◀ Back to the scroll</button>' + (i < s.lessons.length - 1 ? '<button class="btn gold" id="b-sq-next">Next scroll ▶</button>' : '<button class="btn gold" id="b-sq-trial">⚔️ Go to the Trial</button>') + "</div>");
      on("b-sq-again", function () { sourceQuiz(sid, i); }); on("b-sq-scroll", back);
      on("b-sq-next", function () { lesson(sid, i + 1, false); }); on("b-sq-trial", function () { startTrial(sid); });
      renderHero();
    }
    step();
  }
  function lesson(sid, i, resumeAfter) {
    var s = sectionById(sid), l = s.lessons[i];
    try { window.dispatchEvent(new CustomEvent("ab:lesson", { detail: { sid: sid, i: i } })); } catch (e) { } /* v2.2: the world marks scrolls read (its own storage key) */
    var acts = (s.activities || []).filter(function (a) { return a.topic === l.topic; });
    var isWorldLinked = !!(document.body && document.body.classList && document.body.classList.contains("world-linked"));
    var pages = isWorldLinked ? paginateParagraphs(l.text) : [l.text.slice()];
    var usePager = isWorldLinked && pages.length > 1;
    var pageIdx = 0, showFull = false;
    function renderLesson() {
      var bodyH;
      var vidRec = (!l.source && l.videoKey && typeof C !== "undefined" && C && C.videos && C.videos[l.videoKey]) ? C.videos[l.videoKey] : null;
      if (!usePager || showFull) {
        bodyH = scrollBody(l);
      } else {
        var mediaH = pageIdx === 0 ? (l.source ? sourceBlock(l) : videoBlock(l)) : '<div class="scroll-cont-note">' + (l.source ? "Primary source scroll" : "Video scroll") + " · tap <b>Read full scroll</b> anytime for the full text" + (l.source ? " &amp; source." : " &amp; video.") + "</div>";
        var rememberH = (pageIdx > 0 && vidRec && vidRec.facts && vidRec.facts.length) ? '<div class="scroll-remember"><b>Remember:</b> ' + md(vidRec.facts[0]) + "</div>" : "";
        var moreH = (pageIdx === 0 && !l.source && vidRec) ? '<div class="scroll-more-hint" aria-hidden="true"><span class="smh-chev">⌄</span> Read below &amp; turn the page</div>' : "";
        var pH = '<div class="scroll-pager-body">';
        var sentIdx = 0;
        pages[pageIdx].forEach(function (t) {
          var sents = (typeof splitSentences === "function") ? splitSentences(t) : [t];
          if (sents.length) {
            pH += "<p>" + sents.map(function (st) { return '<span class="sr-sent" data-si="' + (sentIdx++) + '">' + md(st) + "</span>"; }).join("") + "</p>";
          } else {
            pH += "<p>" + md(t) + "</p>";
          }
        });
        pH += "</div>";
        bodyH = mediaH + rememberH + moreH + pH;
      }
      var pagerH = "";
      if (usePager) {
        var dotsH = pages.map(function (_, pi) {
          return '<span class="sp-dot' + (!showFull && pi === pageIdx ? " on" : "") + '" aria-hidden="true"></span>';
        }).join("");
        pagerH = '<div class="scroll-pager' + (showFull ? " is-full" : " is-sticky") + '" role="navigation" aria-label="Scroll pages">' +
          '<div class="scroll-pager-meta">' + (showFull ? '<span id="b-page-info" aria-live="polite">Full scroll (' + l.text.length + " paragraphs)</span>" : '<span id="b-page-info" aria-live="polite">Page ' + (pageIdx + 1) + " of " + pages.length + "</span>") +
          '<span class="scroll-pager-dots">' + dotsH + "</span>" +
          '<span class="scroll-pager-tools">' +
          '<button type="button" class="btn alt small scroll-read-toggle" id="b-read-aloud" aria-pressed="false">🔊 Read Aloud</button>' +
          '<button type="button" class="btn alt small scroll-read-rate" id="b-read-rate" aria-label="Read Aloud speed ' + ((typeof _ttsState !== "undefined" && _ttsState && _ttsState.rate) || 1.0).toFixed(1) + 'x">' + ((typeof _ttsState !== "undefined" && _ttsState && _ttsState.rate) || 1.0).toFixed(1) + 'x</button><span id="b-read-rate-hint" class="scroll-read-rate-hint" role="status" aria-live="polite"></span>' +
          '<button type="button" class="btn alt small scroll-full-toggle" id="b-scroll-full" aria-expanded="' + (showFull ? "true" : "false") + '">' + (showFull ? "Back to pages" : "Read full scroll") + "</button></span></div>" +
          (showFull ? "" : '<div class="scroll-pager-btns">' +
            '<button type="button" class="btn alt" id="b-page-prev"' + (pageIdx <= 0 ? " disabled" : "") + ">◀ Prev page</button>" +
            '<button type="button" class="btn" id="b-page-next"' + (pageIdx >= pages.length - 1 ? " disabled" : "") + ">Next page ▶</button>" +
            "</div>") +
          "</div>";
      }
      var h = '<div class="panel' + (usePager && !showFull ? " scroll-paged" : "") + '"><div class="qmeta"><span>' + s.icon + " " + esc(s.title) + "</span><span>Scroll " + (i + 1) + " of " + s.lessons.length + "</span></div><h2>📜 " + esc(l.title) + "</h2>" + bodyH + goDeeperBlock(sid, l);
      if (l.source && !resumeAfter) { var sq = srcQs(s, l.topic), sr = S.srcQ[l.topic]; if (sq.length) h += '<div class="try-act src-q">📜 <button class="btn small gold" id="b-srcq">Answer the source questions (' + sq.length + ")</button> <small>" + (sr && sr.plays ? "Best: " + sr.best + "/" + sq.length : "Counts toward stars and gear unlocks!") + "</small></div>"; }
      if (acts.length && !resumeAfter) h += '<div class="try-act">🎮 Try it: ' + acts.map(function (a) { return '<button class="btn alt small" data-act="' + a.id + '">' + a.icon + " " + esc(a.title) + "</button>"; }).join("") + "</div>";
      if (window.ABWorld && window.ABWorld.miniGames && !resumeAfter) {
        var mgsL = window.ABWorld.miniGames(sid);
        if (mgsL && mgsL.length) h += '<div class="try-act">🎮 3D mini-games: ' + mgsL.map(function (g) { return '<button class="btn alt small" data-mg="' + g.id + '">' + g.icon + " " + esc(g.title) + "</button>"; }).join("") + "</div>";
      }
      h += pagerH + '<div class="scroll-nav"><span>' + (i > 0 ? '<button class="btn alt" id="b-prev">◀ Back</button>' : "") + "</span><span>" +
        (i < s.lessons.length - 1 ? '<button class="btn" id="b-next">Next scroll ▶</button>' : '<button class="btn gold" id="b-trial">⚔️ ' + (resumeAfter ? "Return to my trial" : "Begin the Trial!") + "</button>") + "</span></div></div>";
      show(h, usePager ? { noSmooth: true } : undefined);
      function resetScrollTop() {
        try { window.scrollTo(0, 0); } catch (e) { }
        try { if (document.documentElement) document.documentElement.scrollTop = 0; } catch (e) { }
        try { if (document.body) document.body.scrollTop = 0; } catch (e) { }
      }
      function goPrevPage() { if (pageIdx > 0) { if (typeof stopReadAloud === "function") stopReadAloud(); pageIdx--; renderLesson(); resetScrollTop(); } }
      function goNextPage() { if (pageIdx < pages.length - 1) { if (typeof stopReadAloud === "function") stopReadAloud(); pageIdx++; renderLesson(); resetScrollTop(); } }
      on("b-page-prev", goPrevPage);
      on("b-page-next", goNextPage);
      on("b-read-aloud", function () { if (typeof _ttsState !== "undefined" && _ttsState.active) stopReadAloud(); else if (typeof startReadAloud === "function") startReadAloud(); });
      on("b-read-rate", function () { var wasActive = _ttsState.active, curIdx = _ttsState.idx, cur = _ttsRates.indexOf(_ttsState.rate); _ttsState.rate = _ttsRates[(cur + 1) % _ttsRates.length]; var lbl = _ttsState.rate.toFixed(1) + "x", rb = document.getElementById("b-read-rate"); if (rb) { rb.textContent = lbl; rb.setAttribute("aria-label", "Read Aloud speed " + lbl); } var hint = document.getElementById("b-read-rate-hint"); if (hint) { hint.textContent = "Speed " + lbl; hint.classList.add("is-on"); clearTimeout(hint._t); hint._t = setTimeout(function () { hint.classList.remove("is-on"); hint.textContent = ""; }, 1100); } if (wasActive && typeof startReadAloud === "function") startReadAloud(curIdx >= 0 ? curIdx : 0); });
      on("b-scroll-full", function () { if (typeof stopReadAloud === "function") stopReadAloud(); showFull = !showFull; renderLesson(); resetScrollTop(); });
      if (usePager && !showFull) {
        var onPagerKey = function (e) {
          if (document.body && document.body.classList && document.body.classList.contains("walking")) { if (typeof clearPagerKeys === "function") clearPagerKeys(); else try { window.removeEventListener("keydown", onPagerKey); } catch (err) { } return; }
          if (!document.getElementById("b-page-info")) { if (typeof clearPagerKeys === "function") clearPagerKeys(); else try { window.removeEventListener("keydown", onPagerKey); } catch (err) { } return; }
          if (!e || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
          if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
          var modalEl = document.getElementById("modal");
          if (modalEl && modalEl.classList && !modalEl.classList.contains("hidden")) return;
          var t = e.target;
          if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
          if (e.key === "ArrowLeft" && pageIdx > 0) { e.preventDefault(); goPrevPage(); }
          else if (e.key === "ArrowRight" && pageIdx < pages.length - 1) { e.preventDefault(); goNextPage(); }
        };
        if (typeof _pagerKeyFn !== "undefined") _pagerKeyFn = onPagerKey;
        try { window.addEventListener("keydown", onPagerKey); } catch (e) { }
      }
      on("b-prev", function () { lesson(sid, i - 1, resumeAfter); });
      on("b-next", function () { lesson(sid, i + 1, resumeAfter); });
      on("b-srcq", function () { sourceQuiz(sid, i); });
      on("b-trial", function () { if (resumeAfter) { S.run.phase === "review" ? nextReview() : nextQuestion(); } else startTrial(sid); });
      $all(".try-act button[data-act]", $screen).forEach(function (b) { b.onclick = function () { runActivity(sid, b.getAttribute("data-act"), function () { lesson(sid, i, false); }); }; });
      $all(".try-act button[data-mg]", $screen).forEach(function (b) { b.onclick = function () { window.ABWorld.playMiniGame(sid, b.getAttribute("data-mg")); }; });
      $all(".go-deeper-btn", $screen).forEach(function (b) {
        b.onclick = function () {
          openGoDeeper({ yt: b.getAttribute("data-yt"), title: b.getAttribute("data-title"), source: b.getAttribute("data-source"), note: b.getAttribute("data-note") });
        };
      });
      renderHero();
    }
    renderLesson();
  }

  /* ---------------- trial ---------------- */
  function startTrial(sid) {
    if (window.ABWorld && window.ABWorld.claim("trial", sid)) return; /* v2.2: in walk mode the Trial is taken in the Trial Cave */
    var s = sectionById(sid), st = sec(sid), size = Math.min(C.trialSize || s.questions.length, s.questions.length);
    st.attempts++;
    /* questions never answered right yet, or missed before, come first */
    var pri = [], rest = [];
    s.questions.forEach(function (q) { (!S.qStar[q.id] || st.missed[q.id] ? pri : rest).push(q.id); });
    var order = shuffle(shuffle(pri).concat(shuffle(rest)).slice(0, size));
    S.run = { sid: sid, phase: "trial", order: order, idx: 0, right: 0, wrong: 0, queue: [], startedAt: now() };
    save(); nextQuestion();
  }
  function recordTopic(sid, q, ok) {
    var st = sec(sid); var t = st.topics[q.topic] || (st.topics[q.topic] = { right: 0, wrong: 0 });
    if (ok) t.right++; else { t.wrong++; st.missed[q.id] = (st.missed[q.id] || 0) + 1; }
    S.totalAnswered++; if (ok) S.totalCorrect++;
    if (ok) clearReview(q.id); else addReview(sid, q.id);
  }
  /* ---------------- review rounds (v3.11) ----------------
     Every miss (trial, review, source quiz, video check, map and timeline) is saved in S.reviewQ and stays there until
     she answers that question right once. Before she starts a land she has never entered, every pending miss from
     earlier lands comes back in a short review round (up to REVIEW_BATCH at a time). Answers go through afterAnswer,
     so the coin rules are unchanged: stars once per question (qStar), gear every 5 correct like any retry. */
  var REVIEW_BATCH = 8;
  function addReview(sid, qid) {
    var x = qById(qid), r = S.reviewQ[qid];
    S.reviewQ[qid] = { sid: x ? x.s.id : sid, n: (r ? r.n : 0) + 1, at: now() };
  }
  function clearReview(qid) { if (S.reviewQ[qid]) delete S.reviewQ[qid]; }
  function pendingReview(beforeIdx) {
    return Object.keys(S.reviewQ).filter(function (id) {
      var x = qById(id); if (!x) { delete S.reviewQ[id]; return false; }
      return beforeIdx === undefined || C.sections.indexOf(x.s) < beforeIdx;
    }).sort(function (a, b) { return (S.reviewQ[b].n || 0) - (S.reviewQ[a].n || 0); });
  }
  function sectionStarted(sid) { var st = S.sections[sid]; return !!(st && (st.attempts || st.startedAt || st.completed)); }
  /* true when the review round took over the screen; false when she may go on */
  function reviewGate(sid) {
    var i = C.sections.indexOf(sectionById(sid)); if (i <= 0 || sectionStarted(sid)) return false;
    if (!pendingReview(i).length) return false;
    reviewRound(sid); return true;
  }
  function reviewRound(sid) {
    var s = sectionById(sid), i = C.sections.indexOf(s), all = pendingReview(i), batch = all.slice(0, REVIEW_BATCH), queue = batch.slice(), first = {};
    show('<div class="panel"><span class="review-tag">REVIEW ROUND</span><h2>🧠 Before you start ' + s.icon + " " + esc(s.title) + "</h2><p>You missed <b>" + all.length + "</b> question" + (all.length === 1 ? "" : "s") + " earlier. " +
      "Answer " + (batch.length === 1 ? "it" : "each one") + " right once to clear " + (batch.length === 1 ? "it" : "them") + (all.length > batch.length ? " (" + batch.length + " now, " + (all.length - batch.length) + " more after)" : "") + ". A miss goes to the back of the line until it is right.</p>" +
      '<button class="btn gold" id="b-rv-go">🧠 Start the review</button><button class="btn alt" id="b-rv-map">🗺️ Back to the map</button></div>');
    on("b-rv-map", home); on("b-rv-go", step); renderHero();
    function step() {
      if (!queue.length) return done();
      var x = qById(queue[0]), q = x.q, l = lessonFor(x.s, q.topic), again = first[q.id] !== undefined;
      show('<div class="panel"><details class="src-peek"><summary>📜 Peek at the scroll: ' + esc(topicTitle(x.s, q.topic)) + "</summary>" + scrollBody(l) + "</details>" +
        askHTML(q, '<span class="review-tag">REVIEW</span> ' + (again ? '<span class="review-tag">TRY AGAIN</span> ' : "") + queue.length + " left · " + x.s.icon + " " + esc(x.s.title)) + '</div><div class="panel" style="padding:.6rem 1rem"><button class="btn alt" id="b-rv-quit">🗺️ Save &amp; return to map</button></div>');
      on("b-rv-quit", home);
      wireAnswer(q, function (ok) {
        if (!again) first[q.id] = ok;
        queue.shift(); if (!ok) queue.push(q.id);
        afterAnswer(x.s.id, q, ok, step);
      }, { noStreak: !!again });
      renderHero();
    }
    function done() {
      var left = pendingReview(i).length;
      if (left) {
        show('<div class="panel big-reward"><div class="ic">🧠</div><h1>Batch cleared!</h1><p><b>' + left + "</b> more missed question" + (left === 1 ? "" : "s") + " to clear before " + esc(s.title) + '.</p><button class="btn gold" id="b-rv-next">🧠 Keep going</button><button class="btn alt" id="b-rv-map">🗺️ Map</button></div>');
        on("b-rv-next", function () { reviewRound(sid); }); on("b-rv-map", home);
      } else {
        show('<div class="panel big-reward"><div class="ic">🧠</div><h1>Review round cleared!</h1><p>Every missed question is now answered right. You are ready for <b>' + s.icon + " " + esc(s.title) + '</b>.</p><button class="btn gold" id="b-rv-go2">' + s.icon + " Start " + esc(s.title) + ' ▶</button><button class="btn alt" id="b-rv-map">🗺️ Map</button></div>');
        on("b-rv-go2", function () { enterSection(sid); }); on("b-rv-map", home);
      }
      renderHero();
    }
  }
  function awardGear(sid) {
    var s = sectionById(sid), st = sec(sid), per = C.correctPerGear;
    st.correctCount++;
    if (st.gearEarned < s.gear.length && st.correctCount >= (st.gearEarned + 1) * per) {
      /* v2.9: a milestone pays stars and UNLOCKS the gear for sale (it is no longer free).
         Unlocked = gearEarned > its index, so no new save field. It does not push to S.gear. */
      var g = s.gear[st.gearEarned]; st.gearEarned++;
      addStars(C.stars.gear || 10, "gear", g.key);
      return g;
    }
    return null;
  }
  var quizStreak = 0, activeQuizKeyFn = null; /* R7: session-only streak; R3: active key listener cleanup */
  function streakLabel(n) {
    if (n >= 10) return "🔥 " + n + " streak · Unstoppable!";
    if (n >= 5) return "🔥 " + n + " streak · On fire!";
    if (n >= 3) return "🔥 " + n + " streak!";
    return "";
  }
  function askHTML(q, label) {
    var sk = quizStreak >= 2 ? ' <span class="qstreak">🔥 ' + quizStreak + ' in a row</span>' : "";
    var h = '<div class="qmeta"><span>' + label + sk + '</span><span class="qtype">' + { mc: "Multiple choice", vocab: "Vocabulary", fill: "Fill in the blank", short: "Short answer" }[q.type] + "</span></div>";
    if (q.type === "vocab") h += "<h2>What does <u>" + esc(q.term) + "</u> mean?</h2>";
    else h += "<h2>" + esc(q.q).replace(/_{3,}/g, '<span style="border-bottom:3px solid #5b3a1a;padding:0 2em"></span>') + "</h2>";
    if (q.type === "mc" || q.type === "vocab") {
      var order = shuffle(q.choices.map(function (c, i) { return i; }));
      h += '<div class="choices">';
      order.forEach(function (ci, k) { h += '<button class="choice" data-ci="' + ci + '">' + "ABCDEF"[k] + ". " + esc(q.choices[ci]) + "</button>"; });
      h += "</div>";
    } else {
      h += '<form id="f-ans" autocomplete="off"><input class="answer" id="ans" placeholder="Type your answer" autocapitalize="off" spellcheck="false"><br><br><button class="btn" type="submit">Check answer</button></form>';
    }
    return h + '<div id="fb"></div>';
  }
  function wireAnswer(q, cb, opts) {
    if (activeQuizKeyFn) { document.removeEventListener("keydown", activeQuizKeyFn); activeQuizKeyFn = null; }
    var answered = false, advanced = false, lastOk = false, allowStreak = !(opts && opts.noStreak), chs = $all(".choice", $screen);
    function modalOpen() { var m = document.getElementById("modal"); return !!(m && !m.classList.contains("hidden")); }
    function advance() {
      if (!answered || advanced || modalOpen()) return;
      advanced = true;
      if (activeQuizKeyFn) { document.removeEventListener("keydown", activeQuizKeyFn); activeQuizKeyFn = null; }
      cb(lastOk);
    }
    function done(ok) {
      if (answered) return; answered = true; lastOk = ok;
      if (ok) { if (allowStreak) quizStreak++; } else quizStreak = 0;
      var pitch = ok ? Math.min(1.42, 1 + Math.max(0, quizStreak - 1) * 0.05) : 1;
      if (window.ABAudio) ABAudio.play(ok ? "ok" : "bad", pitch);
      var fb = document.getElementById("fb");
      var correct = (q.type === "mc" || q.type === "vocab") ? q.choices[0] : (q.display || q.accept[0]);
      var star = ok && !S.qStar[q.id] ? ' <span class="star-pop">+' + C.stars.perQuestion + " ⭐</span>" : "";
      var sl = ok ? streakLabel(quizStreak) : "";
      var streakHtml = sl ? ' <span class="streak-pill' + (quizStreak >= 10 ? " mega" : quizStreak >= 5 ? " hot" : "") + '">' + sl + "</span>" : "";
      fb.innerHTML = '<div class="feedback tap-next ' + (ok ? "ok" : "no") + '" id="fb-box" title="Tap or press Enter/Space to continue">' +
        (ok ? "✅ <b>Correct!</b>" + star + streakHtml + " " : "❌ <b>Not quite.</b> The answer is <b>" + esc(correct) + "</b>. ") +
        esc(q.explain || "") + '</div><button class="btn" id="b-cont">Continue ▶</button>';
      on("b-cont", advance);
      var fbBox = document.getElementById("fb-box"); if (fbBox) fbBox.onclick = advance;
      var bc = document.getElementById("b-cont"); if (bc) bc.focus();
    }
    chs.forEach(function (b) {
      b.onclick = function () {
        if (answered) return;
        var ok = b.getAttribute("data-ci") === "0";
        chs.forEach(function (x) { x.disabled = true; if (x.getAttribute("data-ci") === "0") x.classList.add("right"); });
        if (!ok) b.classList.add("wrong");
        done(ok);
      };
    });
    var f = document.getElementById("f-ans");
    if (f) {
      var inp = document.getElementById("ans"); setTimeout(function () { if (inp) inp.focus(); }, 50);
      f.onsubmit = function (e) {
        e.preventDefault(); if (answered) return;
        if (!inp.value.trim()) { toast("Type an answer first!"); return; }
        inp.disabled = true; done(checkTyped(q, inp.value));
      };
    }
    activeQuizKeyFn = function (e) {
      if (!document.getElementById("fb")) {
        document.removeEventListener("keydown", activeQuizKeyFn); activeQuizKeyFn = null; return;
      }
      if (modalOpen()) return;
      var tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!answered && chs.length && e.key >= "1" && e.key <= "4") {
        var idx = parseInt(e.key, 10) - 1;
        if (chs[idx] && !chs[idx].disabled) { e.preventDefault(); chs[idx].click(); }
      } else if (answered && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault(); advance();
      }
    };
    document.addEventListener("keydown", activeQuizKeyFn);
  }
  function afterAnswer(sid, q, ok, next) {
    recordTopic(sid, q, ok);
    if (ok) questionStar(q);
    var g = ok ? awardGear(sid) : null;
    save(); renderHero();
    if (g) gearUnlockedModal(g, next); else next();
  }
  /* v2.9: a 5-correct milestone pays stars and unlocks an item for sale. Affordability is checked before the
     "Buy it now" button is offered; "#b-ok" always continues without buying. */
  function gearUnlockedN() { return C.sections.reduce(function (n, s) { return n + ((S.sections[s.id] || {}).gearEarned || 0); }, 0); }
  function gearUnlockedModal(g, next) {
    var it = ITEMS[g.key], can = S.stars.balance >= it.price, mk = marketById(it.market);
    var canTry = !!(it.art && it.slot !== "pack"), tryOn = canTry;
    if (window.ABAudio && window.ABAudio.play) try { window.ABAudio.play("star"); } catch (e) { }
    function previewEquip() {
      var eq = Object.assign({}, S.equip);
      if (canTry && tryOn) eq[it.slot] = it.key;
      return eq;
    }
    var sparks = '<span class="sp s1"></span><span class="sp s2"></span><span class="sp s3"></span><span class="sp s4"></span><span class="sp s5"></span><span class="sp s6"></span>';
    modal('<div class="panel big-reward unlock-card"><div class="unlock-stage"><div class="spark-burst" aria-hidden="true">' + sparks + '</div>' +
      '<div class="reward-hero unlock-hero" id="unlock-hero-box">' + heroSVG({ equip: previewEquip() }) + '</div></div>' +
      '<h2>🔓 Unlocked: ' + it.icon + " " + esc(it.name) + '!</h2><p class="star-pop">+' + (C.stars.gear || 10) + " ⭐ for " + C.correctPerGear + " more correct answers</p>" +
      (canTry ? '<p class="try-on-note" id="try-on-note">Previewing on your hero (visual only — not purchased yet)</p>' : '') +
      '<p>' + esc(it.desc || "") + "</p><p>" +
      (can ? "It costs <b>⭐ " + it.price + "</b> (you have ⭐ " + S.stars.balance + "). Buy it now, or later at the " + esc(mk ? mk.name : "market") + "."
        : "It costs <b>⭐ " + it.price + "</b>. You have ⭐ " + S.stars.balance + ", so you need ⭐ " + (it.price - S.stars.balance) + " more. Keep answering, playing activities, and earning badges; it waits for you at the " + esc(mk ? mk.name : "market") + ".") + "</p>" +
      '<div class="unlock-btns">' +
      (canTry ? '<button class="btn alt" id="b-try-on">👀 Preview off</button>' : '') +
      (can ? '<button class="btn gold" id="b-buy-now">Buy it now ⭐ ' + it.price + "</button>" : "") +
      '<button class="btn alt" id="b-ok">' + (can ? "Later ▶" : "Keep going ▶") + "</button></div></div>");
    if (canTry) {
      on("b-try-on", function () {
        tryOn = !tryOn;
        var hb = document.getElementById("unlock-hero-box"); if (hb) hb.innerHTML = heroSVG({ equip: previewEquip() });
        var tb = document.getElementById("b-try-on"); if (tb) tb.textContent = tryOn ? "👀 Preview off" : "✨ Try it on";
        var tn = document.getElementById("try-on-note"); if (tn) tn.textContent = tryOn ? "Previewing on your hero (visual only — not purchased yet)" : "Showing your current gear";
      });
    }
    on("b-ok", function () { closeModal(); next(); });
    on("b-buy-now", function () { closeModal(); confirmBuy(it, function () { renderHero(); next(); }, next); });
  }
  function nextQuestion() {
    var r = S.run, s = sectionById(r.sid);
    if (r.idx >= r.order.length) return trialResults();
    var q = qById(r.order[r.idx]).q;
    show('<div class="panel">' + askHTML(q, "⚔️ Trial of " + esc(s.title) + " · Question " + (r.idx + 1) + " of " + r.order.length) + "</div>" +
      '<div class="panel" style="padding:.6rem 1rem"><button class="btn alt" id="b-peek">📜 Re-read scrolls (pauses the trial)</button><button class="btn gold" id="b-map">🗺️ Save &amp; return to map</button></div>');
    on("b-peek", function () { lesson(r.sid, 0, true); });
    on("b-map", home);
    wireAnswer(q, function (ok) {
      if (ok) r.right++; else { r.wrong++; r.queue.push(q.id); }
      r.idx++;
      afterAnswer(r.sid, q, ok, nextQuestion);
    });
    renderHero();
  }
  function trialResults() {
    var r = S.run, s = sectionById(r.sid), st = sec(r.sid), p = pct(r.right, r.order.length);
    st.history.push({ at: now(), right: r.right, total: r.order.length, pct: p });
    st.bestPct = Math.max(st.bestPct, p); st.lastPct = p;
    r.firstPct = p; save();
    var pass = passes(r.right, r.order.length), need = passNeed(r.order.length);
    var h = '<div class="panel"><h2>⚔️ Trial complete!</h2><p>First-try score: <b>' + r.right + " / " + r.order.length + " (" + p + "%)</b>. You need " + C.passPercent + "% (" + need + " of " + r.order.length + " right on the first try) to master this land.</p>";
    if (r.queue.length) {
      h += "<p>You missed <b>" + r.queue.length + "</b> question" + (r.queue.length > 1 ? "s" : "") + ". Next comes <b>Review</b>: for each one you will re-read the right scroll, then answer again until every miss is cleared.</p>";
      h += pass ? "<p>🌟 Your score is high enough! Clear the review to master the land.</p>" : "<p>Your score is under " + C.passPercent + "% (" + need + " of " + r.order.length + "). Clear the review for practice, then you'll take the Trial again.</p>";
      h += '<button class="btn" id="b-rev">📜 Start Review</button>';
      r.phase = "review"; save();
    } else {
      h += "<p>🌟 A perfect trial. No misses to review!</p><button class=\"btn gold\" id=\"b-fin\">Claim your reward ▶</button>";
    }
    h += "</div>" + mailPrompt(r.sid); show(h); wireMail();
    on("b-rev", nextReview); on("b-fin", finishCheck);
    renderHero();
  }
  function reviewRoutePath(g, pts, off, f) {
    var d = "", prevLon = null;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (!p || !isFinite(p[0]) || !isFinite(p[1])) { prevLon = null; continue; }
      var lon = p[1] + off;
      var xy = geoXY(g, p[0], lon);
      var cmd = (prevLon === null || Math.abs(lon - prevLon) > 180) ? "M" : "L";
      d += cmd + f(xy[0]) + "," + f(xy[1]) + " ";
      prevLon = lon;
    }
    return d.trim();
  }
  function reviewMiniMapHTML(s, topic) {
    var acts = (s && s.activities) || [], gm = null;
    for (var i = 0; i < acts.length; i++) if (acts[i].type === "geomap" && acts[i].targets && acts[i].targets.length) { gm = acts[i]; break; }
    if (!gm) return "";
    var g = C.mapGeo && gm.geo && C.mapGeo[gm.geo];
    if (!g) return "";
    var f = function (v) { return Math.round(v * 10) / 10; };
    var scale = Math.max(1, g.w / 360);
    var dotR = f(4.2 * scale), pulseR = f(9.5 * scale), hitR = f(14 * scale), strokeW = f(1.9 * scale);
    var clipId = "rm-clip-" + String(gm.id || gm.geo).replace(/[^a-zA-Z0-9_-]/g, "");
    var land = '<path class="geo-land rm-land" d="' + g.land + '"/>' +
      (g.lakes ? '<path class="geo-lake rm-lake" d="' + g.lakes + '"/>' : "") +
      (g.rivers ? '<path class="geo-river rm-river" d="' + g.rivers + '"/>' : "");
    var lines = (gm.routes || []).map(function (rt) {
      var rPts = rt.pts || [];
      if (!rPts.length) return "";
      var paths = [0, 360, -360].map(function (off) {
        var d = reviewRoutePath(g, rPts, off, f);
        return d ? '<path class="rm-route" data-rm-off="' + off + '" data-rm-pts="' + rPts.length + '" d="' + d + '" stroke="' + esc(rt.color || "#c0392b") + '" stroke-width="' + strokeW + '"><title>' + esc(rt.name || "Route") + "</title></path>" : "";
      }).join("");
      return paths;
    }).join("");
    var activeIdx = 0;
    gm.targets.forEach(function (t, idx) { if (t.q && s.questions && s.questions.some(function (qq) { return qq.id === t.q && qq.topic === topic; })) activeIdx = idx; });
    var cr = f(14 * scale), cx = f(20 * scale), cy = f(g.h - 21 * scale);
    var compPad = 2 * scale;
    var compBox = { x0: cx - cr - compPad, y0: cy - cr - compPad, x1: cx + cr + compPad, y1: cy + cr + compPad };
    var compass = '<g class="rm-compass" aria-hidden="true">' +
      '<circle class="rm-comp-bg" cx="' + cx + '" cy="' + cy + '" r="' + cr + '" stroke-width="' + f(1.1 * scale) + '"></circle>' +
      '<text class="rm-comp-t" x="' + cx + '" y="' + f(cy - cr + 6.4 * scale) + '" font-size="' + f(5.8 * scale) + '" text-anchor="middle">N</text>' +
      '<polygon class="rm-comp-n" points="' + cx + ',' + f(cy - cr + 7.2 * scale) + ' ' + f(cx - 2.6 * scale) + ',' + cy + ' ' + f(cx + 2.6 * scale) + ',' + cy + '"></polygon>' +
      '<polygon class="rm-comp-s" points="' + cx + ',' + f(cy + cr - 7.2 * scale) + ' ' + f(cx - 2.6 * scale) + ',' + cy + ' ' + f(cx + 2.6 * scale) + ',' + cy + '"></polygon>' +
      '<text class="rm-comp-t" x="' + cx + '" y="' + f(cy + cr - 1.8 * scale) + '" font-size="' + f(5.4 * scale) + '" text-anchor="middle">S</text>' +
      '</g>';
    var lblFs = f(8.8 * scale), lblDx = f(7.5 * scale), boundPad = 4 * scale;
    var allPts = gm.targets.map(function (t) { return geoXY(g, t.lat, t.lon); });
    var shortPinLbl = function (raw) {
      var s = String(raw || "").split("(")[0].trim();
      if (s.indexOf(",") > -1 && s.length > 18) {
        var first = s.split(",")[0].trim();
        if (first.length >= 4) s = first;
      }
      s = s.replace(/^De Soto reaches the /i, "De Soto: ")
           .replace(/^Mouth of the /i, "")
           .replace(/^Lexington and Concord$/i, "Lexington & Concord");
      if (s.length > 22) s = s.slice(0, 20).trim() + "…";
      return s;
    };
    var rectHitsCircle = function (b, px, py, r) {
      var nx = Math.max(b.x0, Math.min(px, b.x1));
      var ny = Math.max(b.y0, Math.min(py, b.y1));
      var dx = px - nx, dy = py - ny;
      return (dx * dx + dy * dy) <= r * r;
    };
    var rectHitsRect = function (a, b) {
      return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
    };
    var placedBoxes = [];
    var placePinLbl = function (idx, xy, txt) {
      var tw = Math.max(txt.length, 2) * lblFs * 0.62 + 2 * scale;
      var dyUp = dotR + 4.5 * scale, dyDn = dotR + lblFs + 2.5 * scale;
      var cands = [
        { x: xy[0] + lblDx, y: xy[1] + lblFs * 0.34, anchor: "start" },
        { x: xy[0] - lblDx, y: xy[1] + lblFs * 0.34, anchor: "end" },
        { x: xy[0], y: xy[1] - dyUp, anchor: "middle" },
        { x: xy[0], y: xy[1] + dyDn, anchor: "middle" },
        { x: xy[0] + lblDx * 0.7, y: xy[1] - dyUp, anchor: "start" },
        { x: xy[0] - lblDx * 0.7, y: xy[1] - dyUp, anchor: "end" },
        { x: xy[0] + lblDx * 0.7, y: xy[1] + dyDn, anchor: "start" },
        { x: xy[0] - lblDx * 0.7, y: xy[1] + dyDn, anchor: "end" },
        { x: xy[0], y: xy[1] - dyUp - lblFs * 1.1, anchor: "middle" },
        { x: xy[0], y: xy[1] + dyDn + lblFs * 1.1, anchor: "middle" }
      ];
      var best = cands[0], bestBox = null, bestScore = Infinity;
      for (var c = 0; c < cands.length; c++) {
        var cd = cands[c];
        var bx0 = cd.anchor === "start" ? cd.x : (cd.anchor === "end" ? cd.x - tw : cd.x - tw / 2);
        var bx1 = bx0 + tw;
        var by0 = cd.y - lblFs * 0.9, by1 = cd.y + lblFs * 0.25;
        var box = { x0: bx0, y0: by0, x1: bx1, y1: by1 };
        var score = c;
        if (bx0 < boundPad) score += 1000 * (boundPad - bx0);
        if (bx1 > g.w - boundPad) score += 1000 * (bx1 - (g.w - boundPad));
        if (by0 < boundPad) score += 1000 * (boundPad - by0);
        if (by1 > g.h - boundPad) score += 1000 * (by1 - (g.h - boundPad));
        if (rectHitsRect(box, compBox)) score += 500;
        for (var j = 0; j < allPts.length; j++) {
          if (j === idx) continue;
          if (rectHitsCircle(box, allPts[j][0], allPts[j][1], dotR + 2.5 * scale)) score += 500;
        }
        for (var p = 0; p < placedBoxes.length; p++) {
          if (rectHitsRect(box, placedBoxes[p])) score += 800;
        }
        if (score < bestScore) { bestScore = score; best = cd; bestBox = box; }
      }
      if (bestBox) placedBoxes.push(bestBox);
      return { x: f(best.x), y: f(best.y), anchor: best.anchor };
    };
    var dots = gm.targets.map(function (t, idx) {
      var xy = allPts[idx];
      var fullShort = String(t.label || "").split("(")[0].trim();
      var mapLbl = shortPinLbl(fullShort);
      var lp = placePinLbl(idx, xy, mapLbl);
      return '<g class="rm-pin' + (idx === activeIdx ? " active" : "") + '" data-rm-i="' + idx + '" tabindex="0" role="button" aria-label="' + esc(fullShort) + '">' +
        '<circle class="rm-hit" cx="' + f(xy[0]) + '" cy="' + f(xy[1]) + '" r="' + hitR + '"></circle>' +
        '<circle class="rm-pulse" cx="' + f(xy[0]) + '" cy="' + f(xy[1]) + '" r="' + pulseR + '"></circle>' +
        '<circle class="rm-dot" cx="' + f(xy[0]) + '" cy="' + f(xy[1]) + '" r="' + dotR + '" stroke-width="' + f(1.2 * scale) + '"></circle>' +
        '<text class="rm-pin-lbl" x="' + lp.x + '" y="' + lp.y + '" text-anchor="' + lp.anchor + '" font-size="' + lblFs + '" stroke-width="' + f(2.6 * scale) + '">' + esc(mapLbl) + "</text>" +
        '<title>' + esc(fullShort) + "</title></g>";
    }).join("");
    var pills = gm.targets.map(function (t, idx) {
      var short = String(t.label || "").split("(")[0].trim();
      return '<button type="button" class="rm-pill' + (idx === activeIdx ? " active" : "") + '" data-rm-i="' + idx + '">' + esc(short) + "</button>";
    }).join("");
    var first = gm.targets[activeIdx] || gm.targets[0];
    var firstName = first ? String(first.label || "").split("(")[0].trim() : "";
    var firstFact = first && first.fact ? ("<b>" + esc(firstName) + ":</b> " + md(first.fact)) : esc(firstName);
    return '<div class="review-map-card" data-rm-active="' + activeIdx + '">' +
      '<div class="rm-head"><b>🗺️ ' + esc(gm.title || "Explore the Map") + '</b><span class="rm-sub">Tap a pin to inspect</span></div>' +
      '<svg class="rm-svg" viewBox="0 0 ' + f(g.w) + " " + f(g.h) + '" role="img" aria-label="' + esc(gm.title || "Interactive route map") + '">' +
      '<defs><clipPath id="' + clipId + '"><rect width="' + f(g.w) + '" height="' + f(g.h) + '"/></clipPath></defs>' +
      '<rect class="rm-sea" x="0" y="0" width="' + f(g.w) + '" height="' + f(g.h) + '"></rect>' +
      '<g clip-path="url(#' + clipId + ')">' + land + lines + "</g>" + compass + dots + "</svg>" +
      '<div class="rm-pills">' + pills + '</div>' +
      '<div class="rm-fact" data-rm-fact>' + firstFact + "</div></div>";
  }
  function reviewKeyFactsBlock(s, l, q) {
    var v = l.videoKey && C.videos && C.videos[l.videoKey];
    var facts = v && Array.isArray(v.facts) && v.facts.length ? v.facts : null;
    var paras = Array.isArray(l.text) && l.text.length ? l.text : (Array.isArray(l.paragraphs) && l.paragraphs.length ? l.paragraphs : null);
    var body = "";
    if (facts) {
      body = '<div class="review-key-facts"><b>🔑 Key Facts: ' + esc(v.title || l.title) + "</b><ul>" +
        facts.map(function (f) { return "<li>" + md(f) + "</li>"; }).join("") + "</ul></div>";
    } else if (paras) {
      body = '<div class="review-key-facts"><b>🔑 Quick Recap: ' + esc(l.title) + "</b><p>" + md(paras[0]) + "</p></div>";
    }
    var mapHtml = reviewMiniMapHTML(s, q && q.topic);
    var srcHtml = l.source ? sourceBlock(l) : "";
    var scrollText = srcHtml + (paras ? paras.map(function (t) { return "<p>" + md(t) + "</p>"; }).join("") : "");
    return body + mapHtml + (scrollText ? '<details class="review-scroll-expander"><summary>📜 Read the whole scroll</summary><div class="review-scroll-text">' + scrollText + "</div></details>" : "");
  }
  function nextReview() {
    var r = S.run, s = sectionById(r.sid);
    if (!r.queue.length) return finishCheck();
    var q = qById(r.queue[0]).q, l = lessonFor(s, q.topic);
    var h = '<div class="panel"><span class="review-tag">REVIEW · ' + r.queue.length + " left</span><h2>📜 " + esc(l.title) + "</h2>" + reviewKeyFactsBlock(s, l, q);
    h += '<button class="btn gold" id="b-ready">I\'m ready: ask me again ▶</button></div>';
    show(h);
    var rmc = document.querySelector(".review-map-card");
    if (rmc) {
      var gm = (s.activities || []).filter(function (a) { return a.type === "geomap" && a.targets && a.targets.length; })[0];
      var setPin = function (idx) {
        if (!gm || !gm.targets[idx]) return;
        rmc.dataset.rmActive = String(idx);
        rmc.querySelectorAll("[data-rm-i]").forEach(function (el) { el.classList.toggle("active", Number(el.dataset.rmI) === idx); });
        var fEl = rmc.querySelector("[data-rm-fact]");
        if (fEl) {
          var t = gm.targets[idx], nm = String(t.label || "").split("(")[0].trim();
          fEl.innerHTML = t.fact ? ("<b>" + esc(nm) + ":</b> " + md(t.fact)) : esc(nm);
        }
      };
      rmc.querySelectorAll("[data-rm-i]").forEach(function (el) {
        el.addEventListener("click", function () { setPin(Number(el.dataset.rmI)); });
        el.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); setPin(Number(el.dataset.rmI)); } });
      });
    }
    on("b-ready", function () {
      show('<div class="panel">' + askHTML(q, '<span class="review-tag">REVIEW</span> ' + esc(topicTitle(s, q.topic))) + "</div>");
      wireAnswer(q, function (ok) {
        r.queue.shift(); if (!ok) r.queue.push(q.id);
        afterAnswer(r.sid, q, ok, nextReview);
      }, { noStreak: true });
    });
    renderHero();
  }
  function finishCheck() {
    var r = S.run, s = sectionById(r.sid), st = sec(r.sid);
    if (passes(r.right, r.order.length)) {
      var first = !st.completed;
      st.completed = true; if (first) st.passMark = C.passPercent; if (!st.completedAt) st.completedAt = now();
      if (first) { S.badges.push({ name: s.badge.name, icon: s.badge.icon, tunic: s.badge.tunic, section: s.id, at: now() }); addStars(C.stars.badge, "badge", s.id); }
      S.run = null; save(); renderHero();
      var idx = C.sections.indexOf(s), nxt = C.sections[idx + 1];
      show('<div class="panel big-reward"><div class="ic">' + s.badge.icon + "</div><h1>" + (first ? "Badge earned: " : "Mastered again: ") + esc(s.badge.name) + "!</h1><p>" + esc(s.badge.desc) + "</p>" + (first ? "<p class=\"star-pop\">+" + C.stars.badge + " ⭐ badge bonus!</p>" : "") + "<p>Trial score: <b>" + r.firstPct + "%</b> · all misses cleared.</p>" +
        (nxt ? '<p>🔓 <b>' + esc(nxt.title) + "</b> is now open!</p>" : "") + (first && allDone() && unit1().indexOf(s) === unit1().length - 1 ? "<p>🔓 <b>The Grand Trial</b> is now open!</p>" : "") +
        '<button class="btn gold" id="b-map">🗺️ Back to the map</button>' + (nxt ? '<button class="btn" id="b-nx">' + nxt.icon + " Go to " + esc(nxt.title) + " ▶</button>" : "") + "</div>");
      on("b-map", home); on("b-nx", function () { enterSection(nxt.id); });
    } else {
      S.run = { sid: r.sid, phase: "lessons" }; save(); renderHero();
      show('<div class="panel"><h2>Review cleared! 💪</h2><p>Great work fixing every miss. Your first-try score was <b>' + r.firstPct + "%</b>, and mastery needs <b>" + C.passPercent + "%</b> (" + passNeed(r.order.length) + " of " + r.order.length + " right on the first try). Re-read the scrolls if you like, then take the Trial again. Your gear stays with you!</p>" +
        '<button class="btn" id="b-again">⚔️ Retake the Trial</button><button class="btn alt" id="b-l">📜 Re-read scrolls</button><button class="btn gold" id="b-map">🗺️ Map</button></div>');
      on("b-again", function () { startTrial(r.sid); }); on("b-l", function () { lesson(r.sid, 0, false); }); on("b-map", home);
    }
  }

  /* ---------------- final quiz ---------------- */
  function finalIntro() {
    setWorld({ sky: "#ffd27a", sky2: "#9fd8ff", ground: "#8bd16a", ground2: "#3f8a4a", accent: "#d4a017", snow: false, water: true });
    var p = currentPlayer(), h = '<div class="scene"><div class="who">' + C.final.icon + " " + esc(C.final.title) + "</div>";
    C.final.scene.forEach(function (t) { h += "<p>" + md(t) + "</p>"; });
    h += "</div><div class=\"panel\"><p>" + C.final.questionsPerSection * unit1().length + " questions, " + C.final.questionsPerSection + " from each land. Score <b>" + C.passPercent + "%</b> or better (" + passNeed(C.final.questionsPerSection * unit1().length) + " right) to win the <b>" + esc(C.final.badge.name) + "</b>.</p>" + ((C.finalActivities || []).length ? "<p>Warm up first? The <b>Grand Timeline</b> puts the whole unit in order, 1492 to 1754.</p>" + C.finalActivities.map(function (a) { return '<button class="btn alt" id="b-fa-' + a.id + '" data-fa="' + a.id + '">' + a.icon + " " + esc(a.title) + "</button>"; }).join("") : "") + "<button class=\"btn gold\" id=\"b-go\">⚔️ Begin the Grand Trial</button><button class=\"btn alt\" id=\"b-map\">🗺️ Map</button></div>";
    show(h); on("b-go", startFinal); on("b-map", home); $all("[data-fa]", $screen).forEach(function (b) { b.onclick = function () { runActivity("final", b.getAttribute("data-fa")); }; }); renderHero();
  }
  function startFinal() {
    var ids = [];
    unit1().forEach(function (s) { shuffle(s.questions).slice(0, C.final.questionsPerSection).forEach(function (q) { ids.push(q.id); }); });
    S.final.attempts++;
    S.run = { sid: "final", phase: "final", order: shuffle(ids), idx: 0, right: 0, missed: [] }; save(); nextFinal();
  }
  function nextFinal() {
    var r = S.run;
    if (r.idx >= r.order.length) return finalResults();
    var hit = qById(r.order[r.idx]), q = hit.q;
    show('<div class="panel">' + askHTML(q, "🏆 Grand Trial · " + (r.idx + 1) + " of " + r.order.length + " · " + hit.s.icon + " " + esc(hit.s.title)) + "</div>");
    wireAnswer(q, function (ok) {
      if (ok) r.right++; else r.missed.push(q.id);
      r.idx++; recordTopic(hit.s.id, q, ok); if (ok) questionStar(q); save(); renderHero(); nextFinal();
    });
  }
  function finalResults() {
    var r = S.run, p = pct(r.right, r.order.length), pass = passes(r.right, r.order.length), first = pass && !S.final.passed;
    S.final.history.push({ at: now(), right: r.right, total: r.order.length, pct: p });
    S.final.bestPct = Math.max(S.final.bestPct, p);
    if (pass) { if (!S.final.passed) S.final.passMark = C.passPercent; S.final.passed = true; if (!S.final.passedAt) S.final.passedAt = now(); }
    if (first) { S.badges.push({ name: C.final.badge.name, icon: C.final.badge.icon, tunic: C.final.badge.tunic, section: "final", at: now() }); addStars(C.stars.crown, "crown", "final"); }
    var missed = r.missed; S.run = null; save(); renderHero();
    var h = '<div class="panel big-reward">' + (pass ? '<div class="ic">' + C.final.badge.icon + "</div><h1>You passed the Grand Trial!</h1><p>" + esc(C.final.badge.desc) + "</p>" + (first ? "<p class=\"star-pop\">+" + C.stars.crown + " ⭐ crown bonus!</p>" : "") : "<h1>So close!</h1><p>You need " + C.passPercent + "% (" + passNeed(r.order.length) + " of " + r.order.length + " right) to win the crown. Review the topics below and try again.</p>") +
      "<p>Score: <b>" + r.right + " / " + r.order.length + " (" + p + "%)</b></p></div>";
    if (missed.length) {
      h += '<div class="panel"><h2>Questions to review</h2>';
      missed.forEach(function (id) { var x = qById(id), q = x.q; h += "<p>" + x.s.icon + " <b>" + esc(q.type === "vocab" ? "Define: " + q.term : q.q) + "</b><br>✔ " + esc(q.type === "mc" || q.type === "vocab" ? q.choices[0] : (q.display || q.accept[0])) + " · <i>" + esc(topicTitle(x.s, q.topic)) + "</i></p>"; });
      h += "</div>";
    }
    h += '<div class="panel"><button class="btn gold" id="b-map">🗺️ Map</button><button class="btn" id="b-again">⚔️ Try the Grand Trial again</button><button class="btn alt" id="b-rep">📋 Parent Report</button></div>' + mailPrompt("final");
    show(h); wireMail(); on("b-map", home); on("b-again", startFinal); on("b-rep", report);
  }


  /* ---------------- activity stages (simple low-poly scenes) ---------------- */
  function svgWrap(inner, vb) { return '<svg viewBox="' + (vb || "0 0 320 160") + '" xmlns="http://www.w3.org/2000/svg" class="stage-svg">' + inner + "</svg>"; }
  function pg(pts, fill, ex) { return '<polygon points="' + pts + '" fill="' + fill + '" stroke="#2a1a0c" stroke-width="2" stroke-linejoin="round" ' + (ex || "") + "/>"; }
  function ln(x1, y1, x2, y2, c, w) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + (w || 2) + '" stroke-linecap="round"/>'; }
  function tx(x, y, t, sz, fill, ex) { return '<text x="' + x + '" y="' + y + '" font-size="' + (sz || 12) + '" text-anchor="middle" font-family="Georgia,serif" fill="' + (fill || "#2a1a0c") + '" ' + (ex || "") + ">" + esc(t) + "</text>"; }
  function stageSVG(name, k, n) {
    var o = [], i, f = n ? k / n : 0;
    if (name === "clovis") {
      o.push('<rect width="320" height="160" fill="#e9d8a6"/>', pg("0,120 320,112 320,160 0,160", "#a07a4a"));
      for (i = 0; i < k * 3; i++) o.push(pg((40 + (i * 37) % 240) + "," + (128 + (i * 13) % 22) + " " + (48 + (i * 37) % 240) + "," + (124 + (i * 13) % 22) + " " + (46 + (i * 37) % 240) + "," + (134 + (i * 13) % 22), "#6d6875"));
      if (k < 2) o.push(pg("110,110 130,62 180,52 214,74 220,108 170,122", "#5c5470"), pg("130,62 180,52 170,80", "#7d7393"));
      else {
        var w = k >= 3 ? 26 : 38;
        o.push(pg("160," + (k >= 5 ? 22 : 30) + " " + (160 + w) + ",92 " + (160 + w * .7) + ",118 " + (160 - w * .7) + ",118 " + (160 - w) + ",92", "#4a4e69"), pg("160," + (k >= 5 ? 22 : 30) + " " + (160 + w) + ",92 160,96", "#6c7096"));
        if (k >= 4) o.push(ln(160, 116, 160, 74, "#9a8c98", 6));
        if (k >= 5) for (i = 0; i < 6; i++) o.push(ln(160 - w + i * 3, 90 - i * 10, 160 - w + i * 3 + 4, 94 - i * 10, "#c9c3d6", 2), ln(160 + w - i * 3, 90 - i * 10, 160 + w - i * 3 - 4, 94 - i * 10, "#c9c3d6", 2));
        if (k >= 6) o.push(ln(160 - w * .7 + 3, 117, 160 + w * .7 - 3, 117, "#e0dce8", 3));
        if (k >= 7) o.push(ln(160, 118, 160, 158, "#8a5a32", 10), ln(150, 124, 170, 132, "#d6c08a", 3), ln(150, 132, 170, 124, "#d6c08a", 3));
      }
    } else if (name === "garden") {
      o.push('<rect width="320" height="160" fill="#bfe3ff"/>', '<circle cx="280" cy="30" r="16" fill="#ffd166"/>', pg("0,118 320,118 320,160 0,160", "#7a5230"));
      if (k >= 1) o.push('<path d="M100,120 Q160,70 220,120Z" fill="#8c5e34" stroke="#2a1a0c" stroke-width="2"/>');
      if (k >= 2) o.push(ln(160, 100, 160, 30, "#3f8f3f", 6), pg("160,70 196,52 162,62", "#57b05a"), pg("160,56 126,40 158,50", "#57b05a"), pg("156,44 170,22 172,46", "#f2c14e"));
      if (k >= 3) o.push('<path d="M146,104 Q138,86 164,80 Q186,72 160,62 Q138,54 162,44" fill="none" stroke="#2e7d32" stroke-width="3"/>', '<circle cx="164" cy="80" r="4" fill="#9ccc65"/><circle cx="160" cy="62" r="4" fill="#9ccc65"/>');
      if (k >= 4) o.push(pg("96,118 118,100 132,116", "#2e7d32"), pg("196,116 214,98 234,118", "#2e7d32"), '<ellipse cx="236" cy="124" rx="16" ry="10" fill="#f4a259" stroke="#2a1a0c" stroke-width="2"/>');
      if (k >= 5) o.push(pg("24,96 70,96 64,132 30,132", "#c79a5a"), '<circle cx="38" cy="94" r="5" fill="#f2c14e"/><circle cx="50" cy="92" r="5" fill="#e76f51"/><circle cx="60" cy="94" r="5" fill="#f2c14e"/>');
    } else if (name === "candle") {
      o.push('<rect width="320" height="160" fill="#3b2a1a"/>', pg("0,140 320,140 320,160 0,160", "#5a3a22"), ln(100, 22, 200, 22, "#8a5a32", 8));
      o.push(pg("226,96 300,96 292,140 234,140", "#555"), '<ellipse cx="263" cy="98" rx="36" ry="7" fill="#f3e6b0" stroke="#2a1a0c" stroke-width="2"/>');
      var h = Math.round(8 + f * 80);
      o.push(ln(150, 22, 150, 30 + (k ? h : 10), "#f3efe6", 2));
      if (k >= 1) o.push(pg("142,30 158,30 " + (158 + f * 2) + "," + (30 + h) + " " + (142 - f * 2) + "," + (30 + h), "#f7e7b4"));
      if (k >= n && n) o.push('<circle cx="60" cy="70" r="26" fill="#ffd166" opacity=".35"/>', pg("54,100 66,100 66,130 54,130", "#f7e7b4"), '<path d="M60,78 Q68,90 60,98 Q52,90 60,78Z" fill="#ffb703" stroke="#e85d04" stroke-width="2"/>');
    } else if (name === "press") {
      o.push('<rect width="320" height="160" fill="#efe1c1"/>', pg("40,20 70,20 70,150 40,150", "#6b4226"), pg("250,20 280,20 280,150 250,150", "#6b4226"), pg("40,14 280,14 280,30 40,30", "#8a5a32"), ln(160, 30, 160, 60, "#444", 6), ln(130, 46, 190, 40, "#444", 4));
      o.push(pg("90," + (k >= 4 ? 84 : 64) + " 230," + (k >= 4 ? 84 : 64) + " 230," + (k >= 4 ? 96 : 76) + " 90," + (k >= 4 ? 96 : 76), "#5a5a5a"), pg("80,100 240,100 240,140 80,140", "#a98a5a"));
      if (k >= 1) for (i = 0; i < Math.min(k, 3) * 3; i++) o.push('<rect x="' + (96 + (i % 9) * 14) + '" y="104" width="10" height="10" fill="#333"/>');
      if (k >= 2) o.push('<ellipse cx="106" cy="118" rx="10" ry="6" fill="#111"/>');
      if (k >= 3) o.push(pg("96,100 224,100 224,138 96,138", "#fbf6e8", 'opacity=".95"'));
      if (k >= 5) for (i = 0; i < 6; i++) o.push(ln(104, 108 + i * 5, 216 - (i % 3) * 18, 108 + i * 5, "#222", 2));
      if (k >= n && n) o.push(ln(10, 10, 110, 6, "#8a5a32", 2), pg("20,8 52,6 54,44 22,46", "#fbf6e8"), ln(26, 16, 48, 15, "#222", 1.5), ln(26, 22, 48, 21, "#222", 1.5), ln(26, 28, 44, 27, "#222", 1.5));
    } else if (name === "voyage") {
      o.push('<rect width="320" height="160" fill="#8fd3ff"/>', pg("0,96 320,96 320,160 0,160", "#1f6fb2"));
      for (i = 0; i < 8; i++) o.push('<path d="M' + (i * 44) + ',118 q11,-6 22,0 t22,0" fill="none" stroke="#bfe6ff" stroke-width="2"/>');
      if (k >= n && n) o.push(pg("250,98 280,80 316,84 320,98", "#e9c46a"), ln(290, 82, 292, 58, "#6b4a2b", 3), pg("292,58 278,66 304,64", "#2e7d32"), tx(286, 112, "Guanahani", 10, "#fff"));
      var x = 20 + f * 210;
      o.push(pg((x) + ",96 " + (x + 60) + ",96 " + (x + 52) + ",112 " + (x + 8) + ",112", "#8a5a32"), ln(x + 30, 96, x + 30, 44, "#5a3a1c", 3), pg((x + 32) + ",48 " + (x + 54) + ",62 " + (x + 32) + ",86", "#f3efe6"), pg((x + 28) + ",52 " + (x + 8) + ",80 " + (x + 28) + ",84", "#f3efe6"), '<path d="M' + (x + 34) + ',56 l8,8 m0,-8 l-8,8" stroke="#c0392b" stroke-width="2"/>');
      o.push(tx(160, 20, "Day " + (1 + Math.round(f * 32)) + " at sea", 12, "#123"));
    } else if (name === "fort") {
      o.push('<rect width="320" height="160" fill="#cfe8ff"/>', pg("0,100 320,92 320,160 0,160", "#6a9f4b"), pg("0,130 320,122 320,160 0,160", "#3a7bbf"));
      var sides = [[160, 30, 250, 112], [250, 112, 70, 112], [70, 112, 160, 30]], segs = Math.max(0, Math.round(f * 3 * 4));
      for (i = 0; i < segs && i < 12; i++) { var sd = sides[Math.floor(i / 4)], t1 = (i % 4) / 4, t2 = (i % 4 + 1) / 4; o.push(ln(sd[0] + (sd[2] - sd[0]) * t1, sd[1] + (sd[3] - sd[1]) * t1, sd[0] + (sd[2] - sd[0]) * t2, sd[1] + (sd[3] - sd[1]) * t2, "#7a4e2a", 7)); }
      if (k >= 2) o.push(pg("130,96 150,96 150,80 140,72 130,80", "#b08a5a"));
      if (k >= 4) o.push(pg("166,96 190,96 190,78 178,68 166,78", "#b08a5a"));
      if (k >= 5) o.push(ln(160, 70, 160, 40, "#555", 2), pg("160,40 182,46 160,52", "#c0392b"));
      if (k >= 3) o.push(pg("40,120 90,120 84,128 46,128", "#8a5a32"), ln(64, 120, 64, 100, "#5a3a1c", 2));
    } else {
      o.push('<rect width="320" height="160" fill="#f3e6c8"/>');
      for (i = 0; i < n; i++) o.push('<circle cx="' + (30 + i * (260 / Math.max(1, n - 1))) + '" cy="80" r="12" fill="' + (i < k ? "#2f9e44" : "#d9c79e") + '" stroke="#2a1a0c" stroke-width="2"/>');
    }
    return svgWrap(o.join(""));
  }

  /* stylized North America maps; each region is a [data-bin] target */
  var MAPS = {
    regions: { land: "", regions: [
      { id: "arctic", pts: "18,40 120,18 260,14 380,24 392,70 300,78 200,70 110,84 40,96", c: "#dfe9f2", lx: 200, ly: 46 },
      { id: "nw", pts: "40,96 110,84 118,112 102,206 78,210 56,150", c: "#6fae6a", lx: 84, ly: 150 },
      { id: "plains", pts: "110,84 200,70 236,96 238,228 150,236 124,202 118,112", c: "#e2c46a", lx: 178, ly: 160 },
      { id: "sw", pts: "78,210 102,206 124,202 150,236 160,296 124,304 86,252", c: "#e09a5a", lx: 120, ly: 250 },
      { id: "ew", pts: "200,70 300,78 392,70 372,140 334,176 238,180 236,96", c: "#4f9a58", lx: 300, ly: 124 },
      { id: "se", pts: "238,180 334,176 322,232 302,252 312,292 292,296 272,246 238,228", c: "#8cc56c", lx: 282, ly: 212 } ],
      water: '<path d="M246,104 q10,-6 20,0 q6,8 -4,12 q-10,2 -16,-12Z M270,112 q12,-4 18,4 q-6,8 -18,-4Z" fill="#7cc2ef" stroke="#2a1a0c" stroke-width="1.5"/>' },
    claims: { land: "18,40 120,18 260,14 380,24 392,70 372,140 334,176 322,232 302,252 312,292 292,296 272,246 238,228 190,250 170,300 124,304 86,252 56,150 40,96",
      regions: [
        { id: "spain", pts: "60,196 176,188 194,246 176,300 150,312 112,284 82,240", c: "#f2c14e", lx: 132, ly: 250, extra: "274,250 300,246 306,288 292,294" },
        { id: "france", pts: "190,84 370,74 362,114 302,124 272,136 270,248 240,250 232,142 196,122", c: "#5b8bd9", lx: 300, ly: 98 },
        { id: "dutch", pts: "304,132 324,128 330,170 308,172", c: "#ef8a3a", lx: 316, ly: 150 } ],
      label: '<polygon points="302,124 362,114 346,170 330,200 302,240 276,246 276,200 300,172" fill="#c9c3b5" stroke="#2a1a0c" stroke-width="1.5" stroke-dasharray="4 3"/><text x="292" y="214" font-size="9" text-anchor="middle" font-family="Georgia" fill="#333">English</text><text x="292" y="224" font-size="9" text-anchor="middle" font-family="Georgia" fill="#333">colonies</text>' }
  };
  function mapSVG(a, counts) {
    var m = MAPS[a.map] || MAPS.regions, o = ['<rect width="400" height="320" fill="#8ccbf0"/>'];
    if (m.land) o.push('<polygon points="' + m.land + '" fill="#a9c98a" stroke="#2a1a0c" stroke-width="2"/>');
    if (m.label) o.push(m.label);
    m.regions.forEach(function (r) {
      var bin = null; a.bins.forEach(function (b) { if (b.id === r.id) bin = b; });
      o.push('<g class="map-region" data-bin="' + r.id + '"><polygon points="' + r.pts + '" fill="' + r.c + '" stroke="#2a1a0c" stroke-width="2"/>' + (r.extra ? '<polygon points="' + r.extra + '" fill="' + r.c + '" stroke="#2a1a0c" stroke-width="2"/>' : "") +
        tx(r.lx, r.ly, bin ? bin.label : r.id, 11, "#1a1208", 'font-weight="bold" paint-order="stroke" stroke="#fff" stroke-width="3"') +
        (counts[r.id] ? '<circle cx="' + r.lx + '" cy="' + (r.ly + 14) + '" r="9" fill="#2f9e44" stroke="#fff" stroke-width="2"/>' + tx(r.lx, r.ly + 18, String(counts[r.id]), 11, "#fff") : "") + "</g>");
    });
    if (m.water) o.push(m.water);
    return svgWrap(o.join(""), "0 0 400 320");
  }

  /* ---------------- activity engine ---------------- */
  function finalSection() { return { id: "final", title: C.final.title, icon: C.final.icon, palette: { sky: "#ffd27a", sky2: "#9fd8ff", ground: "#8bd16a", ground2: "#3f8a4a", accent: "#d4a017", snow: false, water: true }, activities: C.finalActivities || [] }; }
  function actById(sid, id) { var s = sid === "final" ? finalSection() : sectionById(sid), r = null; (s.activities || []).forEach(function (a) { if (a.id === id) r = a; }); return r; }
  function runActivity(sid, id, back) {
    var s = sid === "final" ? finalSection() : sectionById(sid), a = actById(sid, id); if (!a) return;
    back = back || function () { if (sid === "final") finalIntro(); else sectionIntro(sid); };
    setWorld(s.palette);
    var st = { mistakes: 0 };
    show('<div class="panel act"><div class="qmeta"><span>' + s.icon + " " + esc(s.title) + ' · 🎮 Activity</span><span id="a-mis">Mistakes: 0</span></div><h2>' + a.icon + " " + esc(a.title) + "</h2>" + (a.intro ? "<p>" + md(a.intro) + "</p>" : "") +
      '<div id="a-body"></div><div id="a-fb"></div><div class="act-foot"><button class="btn warn small" id="a-quit">✖ Quit activity</button></div></div>');
    on("a-quit", back);
    function miss() { st.mistakes++; document.getElementById("a-mis").textContent = "Mistakes: " + st.mistakes; }
    function fb(ok, html) { document.getElementById("a-fb").innerHTML = '<div class="feedback ' + (ok ? "ok" : "no") + '">' + html + "</div>"; }
    var api = { body: document.getElementById("a-body"), miss: miss, fb: fb, done: function (review) { finishActivity(sid, a, st.mistakes, back, review); } };
    ({ sequence: actSequence, sort: actSort, map: actSort, scenario: actScenario, dialogue: actScenario, geomap: actGeoMap, timeline: actTimeline }[a.type] || actSequence)(a, api, sid);
    renderHero();
  }
  function actSequence(a, api) {
    var n = a.steps.length, k = 0, log = [];
    var cards = shuffle(a.steps.map(function (x, i) { return { t: x.t, i: i, fact: x.fact }; }).concat((a.distractors || []).map(function (d) { return { t: d.t, why: d.why, i: -1 }; })));
    function draw() {
      var h = '<div class="stage">' + stageSVG(a.stage, k, n) + '</div><div class="seq-wrap"><ol class="seq-done">';
      log.forEach(function (c) { h += "<li><b>" + esc(c.t) + "</b><small>" + md(c.fact || "") + "</small></li>"; });
      h += "</ol>" + (k < n ? "<p><b>Step " + (k + 1) + " of " + n + ":</b> what comes next?</p>" : "") + '<div class="seq-cards">';
      cards.forEach(function (c, ci) { if (!c.done && !c.gone) h += '<button class="seq-card" data-ci="' + ci + '">' + esc(c.t) + "</button>"; });
      h += "</div></div>";
      api.body.innerHTML = h;
      $all(".seq-card", api.body).forEach(function (b) { b.onclick = function () { pick(cards[+b.getAttribute("data-ci")]); }; });
    }
    function pick(c) {
      if (c.i === k) { c.done = true; log.push(c); k++; api.fb(true, "✅ <b>Yes!</b> " + md(c.fact || "")); draw(); if (k >= n) setTimeout(api.done, 900); }
      else if (c.i < 0) { c.gone = true; api.miss(); api.fb(false, "❌ <b>That doesn't belong!</b> " + md(c.why || "")); draw(); }
      else { api.miss(); api.fb(false, "❌ <b>Not yet!</b> That step comes later. What has to happen first?"); }
    }
    draw();
  }
  function actSort(a, api) {
    var items = shuffle(a.items.map(function (x, i) { return { t: x.t, bin: x.bin, fact: x.fact, i: i, tries: 0 }; })), sel = null, placed = 0;
    function binLabel(id) { var r = id; a.bins.forEach(function (b) { if (b.id === id) r = (b.icon ? b.icon + " " : "") + b.label; }); return r; }
    function draw() {
      var counts = {}; items.forEach(function (it) { if (it.placed) counts[it.bin] = (counts[it.bin] || 0) + 1; });
      var h = '<div class="tray">' + (placed < items.length ? "" : "<i>All sorted!</i>");
      items.forEach(function (it, ii) { if (!it.placed) h += '<button class="drag-item' + (sel === ii ? " sel" : "") + '" data-ii="' + ii + '">' + esc(it.t) + "</button>"; });
      h += "</div>";
      if (a.type === "map") h += '<div class="map-stage">' + mapSVG(a, counts) + "</div>";
      h += '<div class="bins' + (a.type === "map" ? " map-bins" : "") + '">';
      a.bins.forEach(function (b) {
        h += '<div class="bin" data-bin="' + b.id + '" role="button" tabindex="0"><div class="bin-h">' + (b.icon ? b.icon + " " : "") + esc(b.label) + "</div>";
        items.forEach(function (it) { if (it.placed && it.bin === b.id) h += '<span class="placed">' + esc(it.t) + "</span>"; });
        h += "</div>";
      });
      h += "</div>";
      api.body.innerHTML = h;
      $all(".drag-item", api.body).forEach(function (b) { wireDrag(b, +b.getAttribute("data-ii")); });
      $all("[data-bin]", api.body).forEach(function (b) { b.onclick = function () { if (sel === null) { toast("First tap a card, then tap where it belongs."); return; } place(sel, b.getAttribute("data-bin")); }; });
    }
    function place(ii, bin) {
      var it = items[ii]; if (!it || it.placed) return;
      sel = null;
      if (it.bin === bin) { it.placed = true; placed++; api.fb(true, "✅ <b>" + esc(it.t) + "</b> → " + esc(binLabel(bin)) + ". " + md(it.fact || "")); draw(); if (placed >= items.length) setTimeout(api.done, 900); }
      else { it.tries++; api.miss(); api.fb(false, "❌ <b>" + esc(it.t) + "</b> doesn't go in " + esc(binLabel(bin)) + "." + (it.tries >= 2 ? " Hint: it belongs in <b>" + esc(binLabel(it.bin)) + "</b>." : " Think about the clues in the lesson and try again!")); draw(); }
    }
    function wireDrag(el, ii) {
      el.style.touchAction = "none";
      el.addEventListener("click", function (e) { if (e.detail === 0) { sel = sel === ii ? null : ii; draw(); } }); /* keyboard / assistive tap */
      el.addEventListener("pointerdown", function (e) {
        var sx = e.clientX, sy = e.clientY, ghost = null, moved = false;
        function mv(ev) {
          if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 8) return;
          if (!moved) { moved = true; ghost = el.cloneNode(true); ghost.className = "drag-item ghost"; document.body.appendChild(ghost); }
          ghost.style.left = ev.clientX + "px"; ghost.style.top = ev.clientY + "px";
          $all(".bin.over, .map-region.over", api.body).forEach(function (x) { x.classList.remove("over"); });
          var t = document.elementFromPoint(ev.clientX, ev.clientY), b = t && t.closest ? t.closest("[data-bin]") : null; if (b) b.classList.add("over");
        }
        function up(ev) {
          document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up);
          if (ghost) ghost.remove();
          if (moved) { var t = document.elementFromPoint(ev.clientX, ev.clientY), b = t && t.closest ? t.closest("[data-bin]") : null; if (b) place(ii, b.getAttribute("data-bin")); else draw(); }
          else { sel = sel === ii ? null : ii; draw(); }
        }
        document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up);
        e.preventDefault();
      });
    }
    draw();
  }
  function actScenario(a, api) {
    var nodes = a.nodes || a.lines, n = nodes.length, k = 0, parch = (a.parchment || []).slice(), orders = nodes.map(function (nd) { return shuffle(nd.choices.map(function (c, i) { return i; })); }), solved = false, gone = {};
    function draw() {
      var nd = nodes[k], h = "";
      if (a.type === "dialogue") {
        var who = a.who || {};
        h += '<div class="dlg"><div class="dlg-portrait">' + (who.img ? '<img class="dlg-img" alt="Portrait of ' + esc(who.name || 'the speaker') + '" src="' + esc(who.img) + '" width="120" height="120">' : who.look ? window.HeroArt.render(who.look) : '<div class="ic">' + (who.portrait || "🧑") + "</div>") + '<b>' + esc(who.name || "") + "</b><small>" + esc(who.role || "") + '</small></div><div class="bubble">' + md(nd.say) + '<div class="dlg-step">' + (k + 1) + " / " + n + "</div></div></div>";
      } else {
        h += '<div class="stage">' + (a.stage === "compact" ? '<div class="parchment"><div class="parch-h">📜 The Agreement</div>' + (parch.length ? parch.map(function (l) { return "<p>" + md(l) + "</p>"; }).join("") : "<p class=\"dim\">(blank parchment: choose the words!)</p>") + "</div>" : stageSVG(a.stage, k + (solved ? 1 : 0), n)) + "</div>";
        h += '<div class="scene sc-say"><div class="who">Step ' + (k + 1) + " of " + n + "</div>" + md(nd.say) + "</div>";
      }
      h += '<div class="choices">';
      orders[k].forEach(function (ci, j) { var c = nd.choices[ci]; h += '<button class="choice sc-choice' + (gone[ci] ? " wrong" : "") + (solved && c.ok ? " right" : "") + '" data-c="' + ci + '"' + (solved || gone[ci] ? " disabled" : "") + ">" + "ABCDEF"[j] + ". " + esc(c.t) + "</button>"; });
      h += "</div>" + (solved ? '<button class="btn" id="a-next">' + (k < n - 1 ? "Continue ▶" : "Finish ▶") + "</button>" : "");
      api.body.innerHTML = h;
      $all(".sc-choice", api.body).forEach(function (b) { b.onclick = function () { choose(+b.getAttribute("data-c")); }; });
      on("a-next", function () { if (k < n - 1) { k++; solved = false; gone = {}; document.getElementById("a-fb").innerHTML = ""; draw(); } else api.done(); });
    }
    function choose(ci) {
      var c = nodes[k].choices[ci];
      if (c.ok) { solved = true; if (c.add) parch = parch.concat(c.add); else if (nodes[k].add) parch = parch.concat(nodes[k].add); api.fb(true, "✅ " + md(c.r || "Good choice!")); }
      else { gone[ci] = true; api.miss(); api.fb(false, "❌ " + md(c.r || "Not the best choice. Try again!")); }
      draw();
    }
    draw();
  }
  /* v2.1: map and timeline challenges. Both use dragCard (mouse, touch, pen:
     drag a card, or tap a card and then tap the spot; keyboard: Enter on a
     card, then Enter on a spot). Each item placed right on the first try
     counts once ever toward stars and gear; a first miss is logged in
     S.skills and links to a question that goes to mastery review. */
  function skillRec(a) { return S.skills[a.id] || (S.skills[a.id] = { right: 0, wrong: 0, plays: 0, missed: {}, credited: {}, lastAt: null }); }
  function skillSid(sid, item) { var x = item.q && qById(item.q); return sid !== "final" ? sid : (x ? x.s.id : null); }
  function skillFirstMiss(sid, a, item, review) {
    var r = skillRec(a); r.wrong++; r.missed[item.label] = (r.missed[item.label] || 0) + 1;
    var x = item.q && qById(item.q);
    if (x) { var st = sec(x.s.id); st.missed[x.q.id] = (st.missed[x.q.id] || 0) + 1; addReview(x.s.id, x.q.id); if (review.indexOf(x.q.id) < 0) review.push(x.q.id); }
    save();
  }
  function skillRight(sid, a, item, key) {
    var r = skillRec(a); r.right++;
    if (!r.credited[key]) {
      r.credited[key] = now(); addStars(C.stars.perQuestion, "skill", a.id + ":" + key);
      var gs = skillSid(sid, item), g = gs ? awardGear(gs) : null;
      if (g) toast("🔓 <b>Unlocked: " + g.icon + " " + esc(g.name) + "!</b> +" + (C.stars.gear || 10) + " ⭐. Buy it in the 🏪 market for ⭐ " + ITEMS[g.key].price + ".");
      save(); renderHero(); return '<span class="star-pop">+' + C.stars.perQuestion + " ⭐</span> ";
    }
    save(); return "";
  }
  function dragCard(el, o) {
    el.style.touchAction = "none";
    el.addEventListener("click", function (e) { if (e.detail === 0) o.tap(); });
    el.addEventListener("pointerdown", function (e) {
      if (e.button > 0) return;
      var sx = e.clientX, sy = e.clientY, ghost = null, moved = false;
      function mv(ev) {
        if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 8) return;
        if (!moved) { moved = true; ghost = el.cloneNode(true); ghost.className = "drag-item ghost"; document.body.appendChild(ghost); if (o.start) o.start(); }
        ghost.style.left = ev.clientX + "px"; ghost.style.top = ev.clientY + "px";
        if (o.over) o.over(ev);
      }
      function up(ev) {
        document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
        if (ghost) ghost.remove();
        if (moved) o.drop(ev); else o.tap();
      }
      document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
      e.preventDefault();
    });
  }
  function geoXY(g, lat, lon) { return [(lon - g.lon0) * g.kx, (g.lat1 - lat) * g.ky]; }
  function shortLabel(t) { return t.replace(/\s*\(.*\)\s*$/, ""); }
  var REGION_FILL = { ne: "#2b5fae", mid: "#1e8449", south: "#c0392b", fr: "#1f4fa0", br: "#b22222" };
  function geoSVG(a, items, hint) {
    var g = C.mapGeo[a.geo], f = function (v) { return Math.round(v * 10) / 10; };
    var o = ['<svg class="geo-svg" viewBox="0 0 ' + f(g.w) + " " + f(g.h) + '" role="img" aria-label="Map: ' + esc(a.title) + '"><defs><clipPath id="geo-clip"><rect width="' + f(g.w) + '" height="' + f(g.h) + '"/></clipPath></defs>',
      '<rect class="geo-sea" width="' + f(g.w) + '" height="' + f(g.h) + '"/>', '<g clip-path="url(#geo-clip)"><path class="geo-land" d="' + g.land + '"/>'];
    if (g.lakes) o.push('<path class="geo-lake" d="' + g.lakes + '"/>');
    if (g.rivers) o.push('<path class="geo-river" d="' + g.rivers + '"/>');
    (a.routes || []).forEach(function (r) {
      [0, 360, -360].forEach(function (off) {
        var d = r.pts.map(function (p, i) { var xy = geoXY(g, p[0], p[1] + off); return (i ? "L" : "M") + f(xy[0]) + " " + f(xy[1]); }).join("");
        o.push('<path class="geo-route" d="' + d + '" stroke="' + r.color + '"/>');
      });
    });
    o.push("</g>");
    items.forEach(function (it, ii) {
      var xy = geoXY(g, it.lat, it.lon), x = f(xy[0]), y = f(xy[1]), col = it.placed ? (REGION_FILL[it.region] || "#1e8449") : "#fff7d6";
      o.push('<g class="geo-t' + (it.placed ? " done" : "") + (hint === ii ? " hint" : "") + '" data-ti="' + ii + '" tabindex="0" role="button" aria-label="Map spot ' + (ii + 1) + '"><circle class="hit" cx="' + x + '" cy="' + y + '" r="16"/><circle class="dot" cx="' + x + '" cy="' + y + '" r="7" fill="' + col + '"/></g>');
    });
    items.forEach(function (it) {
      if (!it.placed) return; var xy = geoXY(g, it.lat, it.lon), pos = it.lpos || (xy[0] > g.w * 0.72 ? "l" : "r");
      var lx = pos === "l" ? -11 : pos === "r" ? 11 : 0, ly = pos === "t" ? -12 : pos === "b" ? 22 : 5;
      o.push('<text class="geo-lbl" x="' + f(xy[0] + lx) + '" y="' + f(xy[1] + ly) + '" text-anchor="' + (pos === "l" ? "end" : pos === "r" ? "start" : "middle") + '">' + esc(shortLabel(it.label)) + "</text>");
    });
    o.push("</svg>");
    return o.join("");
  }
  function actGeoMap(a, api, sid) {
    var items = a.targets.map(function (t, i) { return { label: t.label, lat: t.lat, lon: t.lon, fact: t.fact, q: t.q, region: t.region, lpos: t.lpos, key: t.id || String(i), tries: 0, placed: false }; });
    var order = shuffle(items.map(function (x, i) { return i; })), sel = null, hint = null, review = [], left = items.length, g = C.mapGeo[a.geo];
    skillRec(a).plays++; skillRec(a).lastAt = now(); save();
    function draw() {
      var h = '<div class="tray geo-tray">' + (left ? "<small>" + (sel === null ? "Drag a label to its dot, or tap a label and then tap the map." : "Now tap the right dot on the map.") + "</small>" : "<i>All labeled!</i>");
      order.forEach(function (ii) { var it = items[ii]; if (!it.placed) h += '<button class="drag-item' + (sel === ii ? " sel" : "") + '" data-ii="' + ii + '">' + esc(it.label) + "</button>"; });
      h += '</div><div class="map-stage geo-stage">' + geoSVG(a, items, hint) + "</div>";
      if ((a.routes || []).length) h += '<div class="geo-legend">' + a.routes.map(function (r) { return '<span><i style="border-color:' + r.color + '"></i>' + esc(r.name) + "</span>"; }).join("") + "</div>";
      api.body.innerHTML = h;
      var svg = api.body.querySelector(".geo-svg");
      $all(".drag-item", api.body).forEach(function (b) {
        var ii = +b.getAttribute("data-ii");
        dragCard(b, { tap: function () { sel = sel === ii ? null : ii; draw(); }, drop: function (ev) { dropAt(ii, ev.clientX, ev.clientY); } });
      });
      svg.addEventListener("click", function (ev) { if (sel === null) { toast("First tap a label, then tap where it belongs."); return; } dropAt(sel, ev.clientX, ev.clientY); });
      $all(".geo-t", api.body).forEach(function (t) { t.addEventListener("keydown", function (ev) { if ((ev.key === "Enter" || ev.key === " ") && sel !== null) { ev.preventDefault(); var it = items[+t.getAttribute("data-ti")], xy = geoXY(g, it.lat, it.lon); placeXY(sel, xy[0], xy[1]); } }); });
    }
    function dropAt(ii, cx, cy) {
      var svg = api.body.querySelector(".geo-svg"), r = svg.getBoundingClientRect();
      if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) { draw(); return; }
      var pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy; var p = pt.matrixTransform(svg.getScreenCTM().inverse());
      placeXY(ii, p.x, p.y, 1 / (svg.getScreenCTM().a || 1));
    }
    function placeXY(ii, x, y, scale) {
      var it = items[ii]; if (!it || it.placed) return;
      var best = -1, bd = 1e9;
      items.forEach(function (t, k) { var xy = geoXY(g, t.lat, t.lon), d = Math.hypot(xy[0] - x, xy[1] - y); if (d < bd) { bd = d; best = k; } });
      var tol = Math.max(40, 30 * (scale || 1));
      if (bd > tol * 2.2) { api.fb(false, "🧭 That's not near any dot. Drop the label right on one of the dots."); sel = null; draw(); return; }
      sel = null;
      if (best === ii && bd <= tol) {
        it.placed = true; left--; if (hint === ii) hint = null;
        var star = it.tries === 0 ? skillRight(sid, a, it, it.key) : "";
        api.fb(true, "✅ " + star + "<b>" + esc(it.label) + "</b>. " + md(it.fact || "")); draw();
        if (!left) setTimeout(function () { api.done(review); }, 1200);
      } else if (best === ii) {
        api.fb(false, "🧭 So close! Drop it right on the dot."); draw();
      } else {
        it.tries++; api.miss(); if (it.tries === 1) skillFirstMiss(sid, a, it, review);
        if (it.tries >= 2) hint = ii;
        api.fb(false, "❌ <b>" + esc(it.label) + "</b> doesn't go there." + (it.tries >= 2 ? " Hint: look for the <b>flashing dot</b>." : " Think about the lesson clues and try again!")); draw();
      }
    }
    draw();
  }
  function actTimeline(a, api, sid) {
    var evs = a.events.map(function (e, i) { return { label: e.t, when: e.when, y: e.y, q: e.q, fact: e.fact, key: String(i), tries: 0 }; });
    var anchor = Math.floor(Math.random() * evs.length), line = [evs[anchor]], tray = shuffle(evs.filter(function (e, i) { return i !== anchor; })), sel = null, review = [], hint = null;
    skillRec(a).plays++; skillRec(a).lastAt = now(); save();
    function draw() {
      var h = '<div class="tray tl-tray">' + (tray.length ? "<small>" + (sel === null ? "Drag a card onto a ＋ gap, or tap a card and then tap a gap." : "Now tap the gap where it belongs.") + "</small>" : "<i>Timeline complete!</i>");
      tray.forEach(function (e, ti) { h += '<button class="drag-item tl-card' + (sel === ti ? " sel" : "") + '" data-ti="' + ti + '">' + esc(e.label) + "</button>"; });
      h += '</div><div class="tl-line"><div class="tl-end">⬆ Earlier</div>';
      for (var gi = 0; gi <= line.length; gi++) {
        if (tray.length) h += '<button class="tl-gap' + (hint === gi ? " hint" : "") + '" data-gap="' + gi + '">＋</button>';
        if (gi < line.length) h += '<div class="tl-ev"><span class="tl-when">' + esc(line[gi].when) + "</span><b>" + esc(line[gi].label) + "</b></div>";
      }
      h += '<div class="tl-end">⬇ Later</div></div>';
      api.body.innerHTML = h;
      $all(".tl-card", api.body).forEach(function (b) {
        var ti = +b.getAttribute("data-ti");
        dragCard(b, {
          tap: function () { sel = sel === ti ? null : ti; hint = null; draw(); },
          over: function (ev) { $all(".tl-gap.over", api.body).forEach(function (x) { x.classList.remove("over"); }); var t = document.elementFromPoint(ev.clientX, ev.clientY), gp = t && t.closest ? t.closest("[data-gap]") : null; if (gp) gp.classList.add("over"); },
          drop: function (ev) { var t = document.elementFromPoint(ev.clientX, ev.clientY), gp = t && t.closest ? t.closest("[data-gap]") : null; if (gp) place(ti, +gp.getAttribute("data-gap")); else draw(); }
        });
      });
      $all(".tl-gap", api.body).forEach(function (b) { b.onclick = function () { if (sel === null) { toast("First tap a card, then tap the gap where it belongs."); return; } place(sel, +b.getAttribute("data-gap")); }; });
    }
    function rightGap(e) { var k = 0; while (k < line.length && line[k].y < e.y) k++; return k; }
    function place(ti, gap) {
      var e = tray[ti]; if (!e) return; sel = null;
      var want = rightGap(e);
      if (gap === want) {
        tray.splice(ti, 1); line.splice(gap, 0, e); hint = null;
        var star = e.tries === 0 ? skillRight(sid, a, e, e.key) : "";
        api.fb(true, "✅ " + star + "<b>" + esc(e.when) + ":</b> " + esc(e.label) + "." + (e.fact ? " " + md(e.fact) : "")); draw();
        if (!tray.length) setTimeout(function () { api.done(review); }, 1200);
      } else {
        e.tries++; api.miss(); if (e.tries === 1) skillFirstMiss(sid, a, e, review);
        var nb = gap < want ? line[want - 1] : line[want];
        if (e.tries >= 2) hint = want;
        api.fb(false, "❌ Not there: <b>" + esc(e.label) + "</b> happened " + (gap < want ? "<b>after</b> " : "<b>before</b> ") + esc(nb.label) + " (" + esc(nb.when) + ")." + (e.tries >= 2 ? " Hint: try the <b>flashing gap</b>." : ""));
        draw();
      }
    }
    draw();
  }
  /* Mastery review after a map or timeline: the questions linked to missed
     items. A wrong answer goes to the back of the line until it is right. */
  function skillReview(ids, back) {
    var queue = ids.slice(), first = {}, n = ids.length;
    function step() {
      if (!queue.length) {
        show('<div class="panel big-reward"><div class="ic">🧠</div><h1>Review complete!</h1><p>Every missed fact was answered right. Nice work!</p><button class="btn" id="b-rv-back">◀ Back</button></div>');
        on("b-rv-back", back); renderHero(); return;
      }
      var x = qById(queue[0]), q = x.q, again = first[q.id] !== undefined;
      show('<div class="panel">' + askHTML(q, "🧠 Mastery review · " + (again ? '<span class="review-tag">TRY AGAIN</span>' : "Question " + (Object.keys(first).length + 1) + " of " + n)) + '</div><div class="panel" style="padding:.6rem 1rem"><button class="btn alt" id="b-rv-quit">◀ Stop review</button></div>');
      on("b-rv-quit", back);
      wireAnswer(q, function (ok) { if (!again) first[q.id] = ok; queue.shift(); if (!ok) queue.push(q.id); afterAnswer(x.s.id, q, ok, step); }, { noStreak: !!again });
      renderHero();
    }
    step();
  }
  function finishActivity(sid, a, mistakes, back, review) {
    var SC = C.stars, rating = mistakes === 0 ? 3 : (mistakes <= 2 ? 2 : 1), value = [0, SC.actDone, SC.actGood, SC.actPerfect][rating];
    var r = S.acts[a.id] || (S.acts[a.id] = { best: 0, bestStars: 0, plays: 0, firstAt: now(), lastAt: null, earned: 0, practiceDay: "", practiceCount: 0, history: [] });
    var n = 0, why;
    if (value > r.bestStars) { n = addStars(value - r.bestStars, "activity", a.id); why = r.plays ? "You beat your best score, so you earn the difference!" : "First play reward!"; r.bestStars = value; }
    else {
      if (r.practiceDay !== today()) { r.practiceDay = today(); r.practiceCount = 0; }
      if (r.practiceCount < SC.practicePerDay) { r.practiceCount++; n = addStars(SC.practice, "practice", a.id); why = "Practice bonus (" + r.practiceCount + " of " + SC.practicePerDay + " today)."; }
      else why = "You've used today's practice stars for this activity. Try another activity, or answer new trial questions to earn more!";
    }
    r.best = Math.max(r.best, rating); r.plays++; r.lastAt = now(); r.earned += n;
    r.history.push({ at: now(), mistakes: mistakes, rating: rating, stars: n }); if (r.history.length > 20) r.history = r.history.slice(-20);
    save(); renderHero();
    show('<div class="panel big-reward act-done"><div class="ic">' + a.icon + "</div><h1>" + esc(a.title) + ' complete!</h1><div class="rating">' + "⭐".repeat(rating) + '<span class="dim">' + "☆".repeat(3 - rating) + "</span></div><p>Mistakes: <b>" + mistakes + "</b> · " + (n ? '<span class="star-pop">+' + n + " ⭐ stars</span>" : "no new stars") + "</p><p>" + esc(why) + "</p><p>Your balance: <b>⭐ " + S.stars.balance + "</b></p>" +
      (review && review.length ? '<p>🧠 You missed ' + review.length + ' fact' + (review.length > 1 ? "s" : "") + '. They are in mastery review now, and they will come up first in the Trial.</p><button class="btn gold" id="a-review">🧠 Review what I missed (' + review.length + ')</button>' : "") + '<button class="btn" id="a-again">🔁 Play again</button><button class="btn alt" id="a-back">◀ Back</button><button class="btn gold" id="a-market">🏪 Marketplace</button></div>');
    on("a-again", function () { runActivity(sid, a.id, back); }); on("a-review", function () { skillReview(review, function () { runActivity(sid, a.id, back); }); }); on("a-back", back); on("a-market", function () { market(); });
  }

  /* ---------------- character screen ---------------- */
  /* v2.9: she can only wear what she owns. Every look change is bought once in a market, then switched here
     for free. Her own look (two braids, her own hair color, her plain tunic) is always free. */
  function character() {
    closeModal(); setWorld(null);
    var p = currentPlayer();
    var earnedBy = {};
    S.badges.forEach(function (b) { earnedBy[b.section] = b; });
    var earnedComp = Object.keys(earnedBy).length;
    var h = '<div class="panel char"><div class="camp-tabs" role="tablist" aria-label="Character and Camp Badges"><button type="button" role="tab" aria-selected="true" class="camp-tab active" id="tab-char">🧍 Character</button><button type="button" role="tab" aria-selected="false" class="camp-tab" id="tab-badges">🏅 Camp Badges (' + earnedComp + "/" + (C.sections.length + 1) + ")</button></div><h2>🧍 " + esc(p.name) + "'s Character</h2><div class=\"char-grid\"><div class=\"char-hero\" id=\"char-hero\">" + heroSVG() + '<div class="hero-stars">⭐ ' + S.stars.balance + " stars</div></div><div class=\"char-slots\">";
    SLOTS.forEach(function (sl) {
      var mine = S.owned.filter(function (k) { return ITEMS[k].slot === sl && ITEMS[k].art; });
      if (!mine.length && !SLOT_NONE[sl]) return;
      h += '<div class="slot-row"><div class="slot-name">' + SLOT_LABEL[sl] + '</div><div class="slot-opts">';
      h += '<button class="eq-btn' + (!S.equip[sl] ? " sel" : "") + '" data-slot="' + sl + '" data-key="">' + esc(SLOT_NONE[sl] || "None") + "</button>";
      mine.forEach(function (k) { var it = ITEMS[k]; h += '<button class="eq-btn' + (S.equip[sl] === k ? " sel" : "") + '" data-slot="' + sl + '" data-key="' + k + '" title="' + esc(it.desc || "") + '">' + it.icon + " " + esc(it.name) + "</button>"; });
      if (!mine.length) h += ' <span class="dim">more at the 🏪 market</span>';
      h += "</div></div>";
    });
    h += '<p class="dim">Clothes, hair, and gear are bought with ⭐ stars in the market. Once bought, you can switch them here for free.</p></div></div>';
    var pack = S.owned.filter(function (k) { return ITEMS[k].slot === "pack" || !ITEMS[k].art; });
    h += "<h3>🎒 Pack</h3>" + (pack.length ? '<div class="inv">' + pack.map(function (k) { var it = ITEMS[k]; return '<div class="item"><div class="ic">' + it.icon + "</div><b>" + esc(it.name) + "</b><small>" + esc(it.desc || "") + "</small>" + (it.study ? '<button class="btn small" data-study="' + it.study + '">📖 Study</button>' : "") + "</div>"; }).join("") + "</div>" : "<p class=\"dim\">Nothing in your pack yet. Some market goods (like tools, books, and keepsakes) are carried in the pack.</p>");
    h += "<h3>🏅 Badges</h3>" + (S.badges.length ? '<div class="inv">' + S.badges.map(function (b) { return '<div class="item badge"><div class="ic">' + b.icon + "</div><b>" + esc(b.name) + "</b><small>" + fmtDate(b.at) + "</small></div>"; }).join("") + "</div>" : "<p class=\"dim\">Master a land to earn a badge (and unlock its tunic dye in the market!).</p>");
    h += '<p><button class="btn gold" id="b-market">🏪 Marketplace</button><button class="btn alt" id="b-map">🗺️ Map</button></p></div>';
    show(h);
    $all(".eq-btn", $screen).forEach(function (b) { b.onclick = function () { var sl = b.getAttribute("data-slot"), k = b.getAttribute("data-key"); if (k && own(k)) S.equip[sl] = k; else delete S.equip[sl]; save(); character(); }; });
    $all("[data-study]", $screen).forEach(function (b) { b.onclick = function () { study(b.getAttribute("data-study"), character); }; });
    on("tab-badges", campBadges);
    on("b-market", function () { market(); }); on("b-map", home);
    renderHero();
  }
  var _seenBadges = {};
  function _isNewBadge(key, earned) { if (!earned || _seenBadges[key]) return false; _seenBadges[key] = true; return true; }
  function _badgeMilestones() {
    var mgKeys = Object.keys((S && S.acts) || {}).filter(function (k) { return k.indexOf("mg-") === 0; });
    var mgWon = mgKeys.filter(function (k) { return S.acts[k] && S.acts[k].bestStars > 0; }).length;
    var mgMaster = mgKeys.filter(function (k) { return S.acts[k] && S.acts[k].masterWon; }).length;
    var tc = (S && S.totalCorrect) || 0;
    return {
      mgWon: mgWon,
      list: [
        { ic: "🔥", name: "Quick Spark", desc: "5 correct answers", done: tc >= 5 },
        { ic: "📘", name: "Rising Scholar", desc: "25 correct answers", done: tc >= 25 },
        { ic: "🏆", name: "History Champion", desc: "100 correct answers", done: tc >= 100 },
        { ic: "🎮", name: "Trailblazer", desc: "Win 1 mini-game", done: mgWon >= 1 },
        { ic: "🕹️", name: "Arcade Regular", desc: "Win 3 mini-games", done: mgWon >= 3 },
        { ic: "🏅", name: "Master Medalist", desc: "Clear 1 Master mini-game", done: mgMaster >= 1 }
      ]
    };
  }
  function _seedSeenBadges() {
    _seenBadges = {};
    if (!S) return;
    (S.badges || []).forEach(function (b) { if (b && b.section) _seenBadges["sec:" + b.section] = true; });
    _badgeMilestones().list.forEach(function (m) { if (m.done) _seenBadges["ms:" + m.name] = true; });
  }
  function campBadges() {
    closeModal(); setWorld(null);
    var earnedBy = {};
    S.badges.forEach(function (b) { earnedBy[b.section] = b; });
    var msInfo = _badgeMilestones();
    var mgWon = msInfo.mgWon;
    var totalComp = C.sections.length + 1;
    var earnedComp = Object.keys(earnedBy).length;
    var compCards = C.sections.map(function (s) {
      var b = earnedBy[s.id], bNew = _isNewBadge("sec:" + s.id, !!b);
      return '<div class="cb-card' + (b ? " earned" + (bNew ? " is-new" : "") : " locked") + '"><div class="cb-ic">' + (b ? b.icon : "🔒") + '</div><div class="cb-name">' + esc(s.badge ? s.badge.name : s.title) + '</div><div class="cb-sub">' + (b ? "Earned " + fmtDate(b.at) : "Master " + esc(s.title)) + "</div></div>";
    }).join("");
    var finB = earnedBy["final"], finNew = _isNewBadge("sec:final", !!finB);
    compCards += '<div class="cb-card' + (finB ? " earned" + (finNew ? " is-new" : "") : " locked") + '"><div class="cb-ic">' + (finB ? finB.icon : "🔒") + '</div><div class="cb-name">' + esc(C.final.badge ? C.final.badge.name : C.final.title) + '</div><div class="cb-sub">' + (finB ? "Earned " + fmtDate(finB.at) : "Pass the Grand Trial") + "</div></div>";
    var milestones = msInfo.list;
    var streakCards = milestones.map(function (m) {
      var mNew = _isNewBadge("ms:" + m.name, !!m.done);
      return '<div class="cb-card' + (m.done ? " earned" + (mNew ? " is-new" : "") : " locked") + '"><div class="cb-ic">' + (m.done ? m.ic : "🔒") + '</div><div class="cb-name">' + esc(m.name) + '</div><div class="cb-sub">' + esc(m.desc) + (m.done ? " · ✓" : "") + "</div></div>";
    }).join("");
    var h = '<div class="panel camp-badges">' +
      '<div class="camp-tabs" role="tablist" aria-label="Character and Camp Badges">' +
      '<button type="button" role="tab" aria-selected="false" class="camp-tab" id="tab-char">🧍 Character</button>' +
      '<button type="button" role="tab" aria-selected="true" class="camp-tab active" id="tab-badges">🏅 Camp Badges (' + earnedComp + "/" + totalComp + ")</button></div>" +
      "<h2>🏅 Camp Badges</h2>" +
      '<div class="cb-stats">' +
      '<div class="cb-stat"><b>' + earnedComp + "/" + totalComp + "</b><span>Completion badges</span></div>" +
      '<div class="cb-stat"><b>🔥 ' + quizStreak + "</b><span>Current quiz streak</span></div>" +
      '<div class="cb-stat"><b>🎮 ' + mgWon + "</b><span>Mini-games won</span></div>" +
      '<div class="cb-stat"><b>⭐ ' + S.stars.balance + "</b><span>Stars balance</span></div></div>" +
      '<h3>🗺️ Land Completion Badges</h3><div class="cb-grid">' + compCards + "</div>" +
      '<h3>🔥 Streak &amp; Mastery Badges</h3><div class="cb-grid">' + streakCards + "</div>" +
      '<p class="cb-actions"><button class="btn gold" id="b-market">🏪 Marketplace</button><button class="btn alt" id="b-map">🗺️ Map</button></p></div>';
    show(h);
    on("tab-char", character);
    on("b-market", function () { market(); });
    on("b-map", home);
    renderHero();
  }
  function inventory() { character(); }
  /* v2.9: "study" items (rutter, ledger, copybook, speller) open a key-words card for their land. It is review
     only: it changes no score, star, or the 95% mastery mark. */
  function study(sid, back) {
    var s = sectionById(sid); if (!s) return;
    var words = s.questions.filter(function (q) { return q.type === "vocab"; }).map(function (q) { return [q.term, q.choices[0]]; });
    var h = '<div class="panel"><h2>📖 Key words: ' + esc(s.title) + '</h2><p class="dim">Review only: this does not change your Trial score.</p><div class="study-words">' +
      words.map(function (w) { return "<div><b>" + esc(w[0]) + "</b>: " + esc(w[1]) + "</div>"; }).join("") + "</div>" +
      '<p><button class="btn gold" id="b-study-back">◀ Back</button></p></div>';
    show(h); on("b-study-back", back || character);
  }

  /* ---------------- marketplace ---------------- */
  function marketOpen(m) { var i = C.sections.indexOf(sectionById(m.unlock)); return i >= 0 && isUnlocked(i); }
  function marketScene(m) {
    var o = [], sc = m.scene, sky = { steppe: ["#e8eef4", "#9bb8d6"], cahokia: ["#ffd9a0", "#9fd3f5"], seville: ["#ffe6b0", "#7cc7f0"], amsterdam: ["#dfe8f0", "#9ab8d8"], jamestown: ["#f6e2b0", "#a8d4ef"], boston: ["#f3dcc0", "#a5c8e8"], frontier: ["#ffd9a8", "#9cc4e4"], philadelphia: ["#f0e0c8", "#9ec4e8"] }[sc] || ["#ffe6b0", "#9fd3f5"];
    o.push('<defs><linearGradient id="msky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[1] + '"/><stop offset="1" stop-color="' + sky[0] + '"/></linearGradient></defs><rect width="600" height="220" fill="url(#msky)"/>');
    if (sc === "steppe") {
      /* v2.9: Ice Age camp: snowy hills, hide tents, a distant mammoth herd, a hearth */
      o.push(pg("0,130 90,96 200,120 300,90 420,118 520,94 600,112 600,160 0,160", "#dfe7ee"), pg("0,150 600,146 600,220 0,220", "#cfd9d2"));
      [[70, "#8a6a48"], [530, "#7a5a3c"]].forEach(function (g) { var x = g[0]; o.push(pg((x - 40) + ",150 " + x + ",86 " + (x + 40) + ",150", g[1]), pg((x - 10) + ",150 " + x + ",118 " + (x + 10) + ",150", "#3a2a1c"), ln(x - 6, 84, x - 14, 72, "#5a4026", 3), ln(x + 6, 84, x + 14, 72, "#5a4026", 3)); });
      [[300, 1], [350, .8], [392, .65]].forEach(function (g) { var x = g[0], k = g[1]; o.push('<ellipse cx="' + x + '" cy="' + (98 - 6 * k) + '" rx="' + 20 * k + '" ry="' + 13 * k + '" fill="#5a4030"/>', '<circle cx="' + (x - 18 * k) + '" cy="' + (94 - 6 * k) + '" r="' + 8 * k + '" fill="#5a4030"/>', ln(x - 22 * k, 100 - 6 * k, x - 30 * k, 112 - 4 * k, "#efe6cf", 3 * k)); });
      o.push(pg("140,150 160,140 180,150", "#e8892b"), pg("150,150 160,132 170,150", "#ffd36a"));
    } else if (sc === "cahokia") {
      o.push(pg("300,120 340,70 470,70 520,120", "#8a6a3a"), pg("370,70 380,52 430,52 440,70", "#7a5a2a"), pg("392,52 405,34 418,52", "#c8a060"));
      [60, 130, 540].forEach(function (x) { o.push(pg((x - 24) + ",150 " + (x + 24) + ",150 " + (x + 20) + ",124 " + (x - 20) + ",124", "#b08a5a"), pg((x - 28) + ",126 " + x + ",96 " + (x + 28) + ",126", "#d9b36a")); });
      o.push(pg("0,150 600,146 600,220 0,220", "#a6884f"));
    } else if (sc === "seville") {
      o.push(pg("0,140 600,140 600,220 0,220", "#2b6fae"), pg("420,140 420,40 446,40 446,140", "#d9a46a"), pg("424,40 433,18 442,40", "#c97a3a"));
      [80, 180].forEach(function (x) { o.push(pg((x - 50) + ",140 " + (x + 50) + ",140 " + (x + 40) + ",160 " + (x - 40) + ",160", "#7a4e2a"), ln(x, 140, x, 60, "#5a3a1c", 4), pg(x + ",66 " + (x + 34) + ",92 " + x + ",124", "#f3efe6")); });
      o.push(pg("250,150 600,150 600,220 250,220", "#cfa877"));
    } else if (sc === "amsterdam") {
      [[40, "#a0442c"], [110, "#7a3020"], [180, "#b8643a"], [430, "#8a3a26"], [500, "#a0442c"]].forEach(function (g) { var x = g[0]; o.push(pg(x + ",150 " + (x + 60) + ",150 " + (x + 60) + ",80 " + (x + 48) + ",80 " + (x + 48) + ",66 " + (x + 36) + ",66 " + (x + 30) + ",52 " + (x + 24) + ",66 " + (x + 12) + ",66 " + (x + 12) + ",80 " + x + ",80", g[1])); o.push('<rect x="' + (x + 12) + '" y="96" width="12" height="16" fill="#fff4c0"/><rect x="' + (x + 36) + '" y="96" width="12" height="16" fill="#fff4c0"/>'); });
      o.push(pg("320,150 340,60 356,60 376,150", "#7a6a5a"), ln(348, 62, 300, 20, "#f3efe6", 6), ln(348, 62, 396, 104, "#f3efe6", 6), ln(348, 62, 390, 18, "#f3efe6", 6), ln(348, 62, 306, 106, "#f3efe6", 6));
      o.push(pg("0,150 600,150 600,220 0,220", "#9a8a72"));
    } else if (sc === "jamestown") {
      for (var i = 0; i < 30; i++) o.push(pg((i * 20) + ",150 " + (i * 20 + 16) + ",150 " + (i * 20 + 16) + ",86 " + (i * 20 + 8) + ",76 " + (i * 20) + ",86", "#8a5a32"));
      o.push(pg("380,150 520,150 520,110 380,110", "#b08a5a"), pg("370,112 450,70 530,112", "#d9b36a"), pg("0,150 600,150 600,220 0,220", "#8c7a4a"));
    } else if (sc === "frontier") {
      /* v3.0: Wills Creek, autumn 1754: blue ridges, fall trees, a log trading post with a stick chimney, a pointed stockade */
      o.push(pg("0,118 120,84 240,110 360,78 480,104 600,86 600,150 0,150", "#7f93a8"), pg("0,132 140,108 300,126 450,104 600,124 600,150 0,150", "#5f7a5a"));
      [[30, "#d9662b"], [90, "#e8a23a"], [560, "#c0392b"], [500, "#e8a23a"]].forEach(function (g) { var x = g[0]; o.push(ln(x, 150, x, 118, "#4a3420", 5), '<circle cx="' + x + '" cy="106" r="22" fill="' + g[1] + '" stroke="#2a1a0c" stroke-width="2"/>'); });
      o.push(pg("380,150 540,150 540,100 380,100", "#8a6038"));
      for (var lg = 0; lg < 5; lg++) o.push(ln(380, 104 + lg * 10, 540, 104 + lg * 10, "#5a3a20", 2));
      o.push(pg("370,102 460,66 550,102", "#6b5a44"), pg("500,80 516,80 516,58 500,58", "#7a4a2a"), '<rect x="446" y="118" width="22" height="32" fill="#3a2614"/><rect x="400" y="112" width="16" height="14" fill="#fff4c0" stroke="#2a1a0c"/>');
      o.push('<circle cx="508" cy="46" r="8" fill="#e8e4dc" opacity=".7"/><circle cx="516" cy="32" r="10" fill="#e8e4dc" opacity=".55"/>');
      for (var pz = 0; pz < 9; pz++) o.push(pg((150 + pz * 18) + ",150 " + (166 + pz * 18) + ",150 " + (166 + pz * 18) + ",96 " + (158 + pz * 18) + ",84 " + (150 + pz * 18) + ",96", "#8a5a32"));
      o.push(pg("0,150 600,150 600,220 0,220", "#8c7a4a"));
    } else {
      [[20, "#9b3b2a"], [150, "#8a3424"], [440, "#a2452e"]].forEach(function (g) { var x = g[0]; o.push(pg(x + ",150 " + (x + 120) + ",150 " + (x + 120) + ",70 " + x + ",70", g[1]), pg((x - 6) + ",72 " + (x + 60) + ",46 " + (x + 126) + ",72", "#4a3a3a")); for (var j = 0; j < 3; j++) o.push('<rect x="' + (x + 14 + j * 36) + '" y="88" width="18" height="22" fill="#fff4c0" stroke="#2a1a0c"/>'); });
      o.push(pg("320,150 360,150 360,60 340,20 320,60", "#e8e0d0"), pg("0,150 600,150 600,220 0,220", "#8f8a80"));
    }
    o.push(pg("150,150 600,150 600,170 150,170", "#6b4226"), pg("160,120 600,120 600,150 160,150", "#a0703a"));
    for (var s2 = 0; s2 < 9; s2++) o.push(pg((160 + s2 * 50) + ",104 " + (210 + s2 * 50) + ",104 " + (205 + s2 * 50) + ",122 " + (165 + s2 * 50) + ",122", s2 % 2 ? "#e8d9b0" : (sc === "cahokia" ? "#b5543a" : "#c0392b")));
    return svgWrap(o.join(""), "0 0 600 220");
  }
  var marketTab = null, marketCat = "clothing";
  var CATS = [["clothing", "👗 Clothing"], ["hair", "🪞 Hair"], ["gear", "🧰 Gear"], ["keepsake", "🎁 Keepsakes"]];
  var STAR_HELP = "Earn stars with first-time right Trial answers (+2), activities, scroll and video questions, map and timeline games, every 5 correct answers (+" + (C.stars.gear || 10) + "), and badges (+" + C.stars.badge + ").";
  /* what a market sells: its own goods, its era's earned gear (unlocked every 5 correct), its era's badge dye, and (Hair tab) hair colors */
  function marketGoods(m) {
    var out = m.items.map(function (x) { return ITEMS[x.key]; });
    Object.keys(ITEMS).forEach(function (k) { var it = ITEMS[k]; if ((it.source === "gear" || it.source === "dye") && it.market === m.id) out.push(it); });
    Object.keys(ITEMS).forEach(function (k) { if (ITEMS[k].anyMarket) out.push(ITEMS[k]); });
    return out;
  }
  function teachHTML(it) {
    return (it.made ? '<p class="teach"><b>🧵 Made of:</b> ' + esc(it.made) + '</p><p class="teach"><b>👧 Who ' + (it.cat === "clothing" || it.cat === "hair" ? "wore" : "used") + ' it:</b> ' + esc(it.who) + "</p>" : '<p class="teach">' + esc(it.fact || it.desc || "") + "</p>") +
      (it.study ? '<p class="teach"><b>📖 Use:</b> open it from your pack to review this land\'s key words.</p>' : "");
  }
  /* one confirm flow for every purchase: lock and affordability are checked BEFORE the confirm card opens */
  function confirmBuy(it, done, poor) {
    var lk = itemLock(it); if (lk) { toast(lk); return; }
    if (S.stars.balance < it.price) { toast("You need ⭐ " + (it.price - S.stars.balance) + " more stars for the " + esc(it.name) + ". " + STAR_HELP); if (poor) poor(); return; }
    modal('<div class="panel buy-card"><h2>' + it.icon + " Buy the " + esc(it.name) + "?</h2><p>Price: <b>⭐ " + it.price + "</b>. You have ⭐ " + S.stars.balance + " and will have <b>⭐ " + (S.stars.balance - it.price) + "</b> left. Once bought, it is yours to wear for free.</p>" + teachHTML(it) + '<button class="btn gold" id="b-buy-yes">Yes, buy it!</button><button class="btn alt" id="b-buy-no">Not now</button></div>');
    on("b-buy-no", function () { closeModal(); done(false); });
    on("b-buy-yes", function () { closeModal(); var ok = buy(it.key); if (ok) toast(it.icon + " You bought the " + esc(it.name) + "!" + (it.slot !== "pack" && it.art ? " You're wearing it now." : " It's in your pack.")); done(ok); });
  }
  function market(mid, say, cat) {
    closeModal();
    var ms = C.markets || [];
    var open = ms.filter(marketOpen);
    if (!mid) mid = (marketTab && marketById(marketTab) && marketOpen(marketById(marketTab))) ? marketTab : (open.length ? open[open.length - 1].id : ms[0].id);
    var m = marketById(mid); if (!m) { m = ms[0]; mid = m.id; } marketTab = mid; if (cat) marketCat = cat;
    var sIdx = C.sections.indexOf(sectionById(m.unlock)); setWorld(C.sections[sIdx].palette);
    var h = '<div class="panel market"><div class="mk-tabs">';
    ms.forEach(function (x) { var op = marketOpen(x); h += '<button class="mk-tab' + (x.id === mid ? " sel" : "") + (op ? "" : " locked") + '" data-mid="' + x.id + '">' + x.icon + " " + esc(x.name) + (op ? "" : " 🔒") + "</button>"; });
    h += "</div>";
    if (!marketOpen(m)) {
      h += "<h2>" + m.icon + " " + esc(m.name) + " 🔒</h2><p>This market opens when you reach <b>" + esc(C.sections[sIdx].title) + "</b> (Section " + (sIdx + 1) + ").</p></div>";
      show(h); wireTabs(); renderHero(); return;
    }
    var k = m.keeper, goods = marketGoods(m);
    h += "<h2>" + m.icon + " " + esc(m.name) + "</h2><div class=\"mk-sub\">📍 " + esc(m.place) + " · " + esc(m.year) + '</div><div class="mk-scene">' + marketScene(m) +
      '<div class="mk-keeper">' + window.HeroArt.render(k.look) + '</div><div class="mk-bubble" id="mk-say"><b>' + esc(k.name) + "</b> <small>(" + esc(k.role) + ")</small><br>“" + esc(say || k.greet) + "”</div>" +
      '<div class="mk-bal">⭐ <span id="mk-balance">' + S.stars.balance + "</span></div></div><p class=\"mk-blurb\">" + md(m.blurb) + "</p>";
    h += '<div class="mk-cats" role="tablist">' + CATS.map(function (c) { var n = goods.filter(function (it) { return it.cat === c[0]; }).length; return '<button class="mk-cat' + (c[0] === marketCat ? " sel" : "") + '" role="tab" data-cat="' + c[0] + '">' + c[1] + " <small>" + n + "</small></button>"; }).join("") + "</div><div class=\"mk-items\">";
    if (marketCat === "hair") {
      [["hair", "💇‍♀️", "Two braids (her own)"], ["haircolor", "🎨", "Her own hair color"]].forEach(function (f) {
        var worn = !S.equip[f[0]];
        h += '<div class="mk-item tier-basic owned"><div class="ic">' + f[1] + "</div><b>" + f[2] + '</b><small class="tier">her own look</small><div class="price">Free</div><div class="mk-btns"><button class="btn small gold" data-free="' + f[0] + '">' + (worn ? "✓ Wearing" : "Wear it") + "</button></div></div>";
      });
    }
    goods.filter(function (it) { return it.cat === marketCat; }).forEach(function (x) {
      var have = own(x.key), lk = have ? "" : itemLock(x), can = S.stars.balance >= x.price, worn = S.equip[x.slot] === x.key;
      h += '<div class="mk-item tier-' + x.tier + (have ? " owned" : "") + (lk ? " locked" : "") + '" data-key="' + x.key + '"><div class="ic">' + (x.source === "haircolor" ? '<span class="swatch" style="background:' + x.color + '"></span>' : x.icon) + '</div><b>' + esc(x.name) + '</b><small class="tier">' + esc(x.tier === "earned" ? "earned reward" : x.tier) + " · " + (x.slot === "pack" ? "carried in pack" : "worn: " + SLOT_LABEL[x.slot]) + '</small><div class="price">⭐ ' + x.price + "</div>" +
        (lk ? '<small class="lock">' + esc(lk) + "</small>" : "") +
        '<div class="mk-btns"><button class="btn small alt" data-ask="' + x.key + '">💬 Ask</button>' + (x.art && x.slot !== "pack" && !have ? '<button class="btn small" data-try="' + x.key + '">👀 Try on</button>' : "") +
        (have ? (x.art && x.slot !== "pack" ? '<button class="btn small gold" data-wear="' + x.key + '">' + (worn ? "✓ Wearing" : "Wear it") + "</button>" : "") + '<span class="owned-tag">✓ Owned</span>'
          : lk ? '<button class="btn small buy poor" data-buy="' + x.key + '" aria-disabled="true">🔒 Locked</button>'
          : '<button class="btn small gold buy' + (can ? "" : " poor") + '" data-buy="' + x.key + '" aria-disabled="' + (!can) + '">' + (can ? "Buy ⭐ " + x.price : "Need ⭐ " + (x.price - S.stars.balance) + " more") + "</button>") + "</div></div>";
    });
    h += '</div><p><button class="btn alt" id="b-char">🧍 My Character</button><button class="btn alt" id="b-map">🗺️ Leave the market</button></p></div>';
    show(h); wireTabs();
    function sayIt(t) { document.getElementById("mk-say").innerHTML = "<b>" + esc(k.name) + "</b> <small>(" + esc(k.role) + ")</small><br>“" + esc(t) + "”"; }
    function tryOn(it) { var eq = Object.assign({}, S.equip); eq[it.slot] = it.key; document.getElementById("hero").innerHTML = heroSVG({ equip: eq }); document.getElementById("gear-progress").innerHTML = "👀 Trying on: " + esc(it.name); }
    function askCard(it) {
      var have = own(it.key), lk = have ? "" : itemLock(it), can = S.stars.balance >= it.price;
      modal('<div class="panel teach-card"><h2>' + it.icon + " " + esc(it.name) + '</h2><div class="price">⭐ ' + it.price + " · " + (it.slot === "pack" ? "carried in pack" : "worn: " + SLOT_LABEL[it.slot]) + "</div>" + teachHTML(it) + (lk ? '<p class="lock">' + esc(lk) + "</p>" : "") +
        (it.art && it.slot !== "pack" && !have ? '<button class="btn" id="b-ask-try">👀 Try on</button>' : "") +
        (have || lk ? "" : '<button class="btn gold" id="b-ask-buy">' + (can ? "Buy ⭐ " + it.price : "Need ⭐ " + (it.price - S.stars.balance) + " more") + "</button>") +
        '<button class="btn alt" id="b-ask-close">Close</button></div>');
      on("b-ask-close", closeModal); on("b-ask-try", function () { closeModal(); tryOn(it); });
      on("b-ask-buy", function () { closeModal(); startBuy(it); });
    }
    function startBuy(it) { confirmBuy(it, function (ok) { market(mid, ok ? k.thanks : k.bye); }, function () { sayIt(k.poor + " " + STAR_HELP); }); }
    $all("[data-cat]", $screen).forEach(function (b) { b.onclick = function () { market(mid, null, b.getAttribute("data-cat")); }; });
    $all("[data-ask]", $screen).forEach(function (b) { b.onclick = function () { askCard(ITEMS[b.getAttribute("data-ask")]); }; });
    $all("[data-try]", $screen).forEach(function (b) { b.onclick = function () { tryOn(ITEMS[b.getAttribute("data-try")]); }; });
    $all("[data-wear]", $screen).forEach(function (b) { b.onclick = function () { var it = ITEMS[b.getAttribute("data-wear")]; if (!own(it.key)) return; S.equip[it.slot] = it.key; save(); market(mid, "That looks very fine on you!"); }; });
    $all("[data-free]", $screen).forEach(function (b) { b.onclick = function () { delete S.equip[b.getAttribute("data-free")]; save(); market(mid, "Your own look suits you well."); }; });
    $all("[data-buy]", $screen).forEach(function (b) { b.onclick = function () { startBuy(ITEMS[b.getAttribute("data-buy")]); }; });
    on("b-char", character); on("b-map", function () { toast("“" + esc(k.bye) + "”"); home(); });
    renderHero();
  }
  function wireTabs() { $all(".mk-tab", $screen).forEach(function (b) { b.onclick = function () { market(b.getAttribute("data-mid")); }; }); }
  /* v2.9: every look change is bought: market goods (market open), earned gear (milestone reached), badge dyes
     (badge earned), hair colors (any open market). Idempotent: an owned item is never charged twice. */
  function buy(key) {
    var it = ITEMS[key]; if (!it || !it.price || own(key)) return false;
    if (itemLock(it)) return false;
    var m = it.anyMarket ? marketById(marketTab) || (C.markets || [])[0] : marketById(it.market); if (!m || !marketOpen(m)) return false;
    if (!spendStars(it.price)) return false;
    grantItem(key, true);
    S.purchases.push({ key: key, name: it.name, price: it.price, market: m.id, at: now() });
    save(); renderHero(); return true;
  }
  /* ---------------- parent report ---------------- */
  function allActs() { var o = []; C.sections.forEach(function (s) { (s.activities || []).forEach(function (a) { o.push({ s: s, a: a }); }); }); (C.finalActivities || []).forEach(function (a) { o.push({ s: finalSection(), a: a }); }); return o; }
  function skillActs() { return allActs().filter(function (x) { return x.a.type === "geomap" || x.a.type === "timeline"; }); }
  function skillStat(x) { var r = S.skills[x.a.id] || { right: 0, wrong: 0, plays: 0, missed: {} }, tot = r.right + r.wrong, n = (x.a.targets || x.a.events).length; return { r: r, tot: tot, n: n, p: pct(r.right, tot), top: Object.keys(r.missed).sort(function (a, b) { return r.missed[b] - r.missed[a]; }).slice(0, 3) }; }
  function skillReportLines() {
    var L = [], list = skillActs();
    L.push("MAP & TIMELINE CHALLENGES (" + list.filter(function (x) { return S.skills[x.a.id] && S.skills[x.a.id].plays; }).length + " of " + list.length + " tried; accuracy = placements right on the first try):");
    list.forEach(function (x) { var k = skillStat(x); L.push(" - [" + x.s.title + "] " + x.a.title + ": " + (k.tot ? k.r.right + "/" + k.tot + " right (" + k.p + "%), played " + k.r.plays + "x" + (k.top.length ? " | most missed: " + k.top.map(function (t) { return t + " (" + k.r.missed[t] + "x)"; }).join("; ") : "") : "not tried yet")); });
    return L;
  }
  function weakAreas() {
    var out = [];
    C.sections.forEach(function (s) {
      var st = S.sections[s.id]; if (!st) return;
      Object.keys(st.topics).forEach(function (t) {
        var x = st.topics[t], tot = x.right + x.wrong;
        if (x.wrong >= 2 || (tot >= 2 && pct(x.right, tot) < C.passPercent)) out.push({ s: s, topic: t, right: x.right, wrong: x.wrong, p: pct(x.right, tot) });
      });
    });
    skillActs().forEach(function (x) { var k = skillStat(x); if (k.r.wrong >= 2 || (k.tot >= 2 && k.p < C.passPercent)) out.push({ s: x.s, label: (x.a.type === "geomap" ? "Map: " : "Timeline: ") + x.a.title, right: k.r.right, wrong: k.r.wrong, p: k.p }); });
    return out.sort(function (a, b) { return a.p - b.p; });
  }
  function srcList() { var o = []; C.sections.forEach(function (s) { s.lessons.forEach(function (l) { if (l.source) o.push({ s: s, l: l }); }); }); return o; }
  function srcStat(x) { var st = S.sections[x.s.id], t = st && st.topics[x.l.topic], r = S.srcQ[x.l.topic], n = srcQs(x.s, x.l.topic).length; return { right: t ? t.right : 0, wrong: t ? t.wrong : 0, n: n, quiz: r }; }
  function srcReportLines() {
    var L = [], list = srcList();
    L.push("PRIMARY-SOURCE SCROLLS (" + list.filter(function (x) { var r = S.srcQ[x.l.topic]; return r && r.plays; }).length + " of " + list.length + " quizzes done; accuracy counts every answer, including trials):");
    list.forEach(function (x) { var k = srcStat(x), tot = k.right + k.wrong; L.push(" - [" + x.s.title + "] " + topicTitle(x.s, x.l.topic) + ": " + (tot ? k.right + "/" + tot + " right (" + pct(k.right, tot) + "%)" : "not answered yet") + (k.quiz && k.quiz.plays ? " | source quiz best " + k.quiz.best + "/" + k.n + ", played " + k.quiz.plays + "x" : "")); });
    return L;
  }
  function reportText() {
    var L = [], p = currentPlayer();
    L.push("AMERICAN BEGINNINGS — PARENT REPORT");
    L.push("Unit 1: First Americans through the English Colonies (to 1754)");
    L.push("Generated: " + new Date().toLocaleString());
    L.push("Started: " + fmtDate(S.created) + " | Last played: " + fmtDate(S.lastPlayed));
    L.push("Hero names used: " + (Object.keys(S.players).map(function (k) { return S.players[k].name; }).join(", ") || p.name));
    L.push("Overall: " + S.totalCorrect + "/" + S.totalAnswered + " answers correct (" + pct(S.totalCorrect, S.totalAnswered) + "%), including review and Grand Trial answers.");
    L.push("");
    L.push("SECTIONS (mastery = " + C.passPercent + "% first-try trial score, e.g. " + passNeed(24) + " of 24, + all misses cleared)");
    C.sections.forEach(function (s, i) {
      var st = S.sections[s.id];
      if (!st || !st.attempts) { L.push((i + 1) + ". " + s.title + ": " + (isUnlocked(i) ? "not started" : "locked")); return; }
      var hist = st.history.map(function (h) { return h.pct + "%"; }).join(" → ");
      L.push((i + 1) + ". " + s.title + ": " + (st.completed ? "MASTERED " + fmtDate(st.completedAt) + (st.passMark && st.passMark < C.passPercent ? " (at the earlier " + st.passMark + "% mark)" : "") : "in progress") + " | trial attempts: " + st.attempts + " | first-try scores: " + (hist || "—") + " | best: " + st.bestPct + "% | gear: " + st.gearEarned + "/" + s.gear.length);
      var tl = Object.keys(st.topics).map(function (t) { var x = st.topics[t]; return "   - " + topicTitle(s, t) + ": " + x.right + " right, " + x.wrong + " missed (" + pct(x.right, x.right + x.wrong) + "%)"; });
      L.push.apply(L, tl);
    });
    L.push("");
    L.push("GRAND TRIAL (end-of-unit quiz): " + (S.final.passed ? "PASSED " + fmtDate(S.final.passedAt) + (S.final.passMark && S.final.passMark < C.passPercent ? " (at the earlier " + S.final.passMark + "% mark)" : "") : (allDone() ? "unlocked" : "locked")) + " | attempts: " + S.final.attempts + (S.final.history.length ? " | scores: " + S.final.history.map(function (h) { return h.pct + "%"; }).join(" → ") : ""));
    L.push("");
    var w = weakAreas();
    L.push("WEAK AREAS TO REVIEW: " + (w.length ? "" : "none flagged yet"));
    w.forEach(function (x) { L.push(" - " + x.s.title + " › " + (x.label || topicTitle(x.s, x.topic)) + " (" + x.p + "%, missed " + x.wrong + "x)"); });
    var miss = [];
    C.sections.forEach(function (s) { var st = S.sections[s.id]; if (!st) return; Object.keys(st.missed).forEach(function (id) { if (st.missed[id] >= 2) { var q = qById(id); if (q) miss.push(" - [" + s.title + "] " + (q.q.type === "vocab" ? "Define: " + q.q.term : q.q.q) + " (missed " + st.missed[id] + "x)"); } }); });
    if (miss.length) { L.push(""); L.push("QUESTIONS MISSED MORE THAN ONCE:"); L.push.apply(L, miss); }
    L.push("");
    L.push("STARS: balance " + S.stars.balance + " | earned " + S.stars.earned + " | spent " + S.stars.spent);
    Object.keys(S.stars.bySource).forEach(function (k) { L.push(" - " + (SRC_LABEL[k] || k) + ": " + S.stars.bySource[k]); });
    L.push("");
    L.push("HISTORY ACTIVITIES (" + Object.keys(S.acts).filter(function (k) { return k.indexOf("mg-") !== 0; }).length + " of " + allActs().length + " tried; 3 stars = no mistakes):");
    allActs().forEach(function (x) { var r = S.acts[x.a.id]; if (r && r.plays) L.push(" - [" + x.s.title + "] " + x.a.title + ": played " + r.plays + "x, best " + r.best + "/3, last " + r.history[r.history.length - 1].mistakes + " mistakes, stars " + r.earned); });
    L.push("");
    var vk = Object.keys(C.videos || {});
    L.push("LESSON VIDEOS (" + vk.filter(function (k) { return S.videos[k] && S.videos[k].views; }).length + " of " + vk.length + " watched):");
    vk.forEach(function (k) { var r = S.videos[k]; if (r && (r.views || r.checked)) L.push(" - " + C.videos[k].title + ": watched " + r.views + "x, finished " + r.ended + "x, check best " + r.best + "/" + C.videos[k].check.length + " (" + r.right + " right, " + r.wrong + " missed), stars " + r.stars); });
    L.push("");
    L.push.apply(L, srcReportLines());
    L.push("");
    L.push.apply(L, skillReportLines());
    L.push("");
    L.push("MARKETPLACE PURCHASES: " + (S.purchases.length ? "" : "none yet"));
    S.purchases.forEach(function (x) { var m = marketById(x.market); L.push(" - " + x.name + " (" + x.price + " stars) at " + (m ? m.name : x.market) + ", " + fmtDate(x.at)); });
    L.push("");
    L.push("UPGRADES: " + gearUnlockedN() + " gear unlocked, " + S.owned.length + " items owned, " + S.badges.length + " badges");
    if (S.badges.length) L.push(" Badges: " + S.badges.map(function (b) { return b.icon + " " + b.name; }).join(", "));
    if (S.owned.length) L.push(" Owned: " + S.owned.map(function (k) { var it = ITEMS[k]; return it ? it.icon + " " + it.name : k; }).join(", "));
    return L.join("\n");
  }
  /* ---------------- email report to Dad (v2.4): a mailto built only from the existing save; nothing new is stored ---------------- */
  var REPORT_TO = "history-tutor+reports@mail.grokbot.com", MAIL_MAX = 1800;
  var MAIL_SHORT = { s1: "First Peoples", s2: "Native Nations", s3: "Exploration", s4: "Three Empires", s5: "Jamestown", s6: "13 Colonies", s7: "F&I War", s8: "Road to Rev.", s9: "Independence" };
  function secAcc(st) { var r = 0, t = 0; Object.keys((st && st.topics) || {}).forEach(function (k) { r += st.topics[k].right; t += st.topics[k].right + st.topics[k].wrong; }); return [r, t, pct(r, t)]; }
  function mailParts(sid) {
    var label = sid === "final" ? "Grand Trial" : (sid && sectionById(sid) ? sectionById(sid).title : "Progress");
    var day = new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
    var mastered = [], weak = weakAreas().map(function (x) { return (x.label || topicTitle(x.s, x.topic)) + " " + x.p + "%"; }), rq = 0, rep = 0, sec = [];
    C.sections.forEach(function (s, i) {
      var st = S.sections[s.id], a = secAcc(st);
      Object.keys((st && st.topics) || {}).forEach(function (t) { var x = st.topics[t], tot = x.right + x.wrong; if (tot >= 2 && pct(x.right, tot) >= C.passPercent) mastered.push(topicTitle(s, t)); });
      var q = S.run && S.run.sid === s.id && S.run.phase === "review" && S.run.queue ? S.run.queue.length : 0; rq += q;
      Object.keys((st && st.missed) || {}).forEach(function (id) { if (st.missed[id] >= 2) rep++; });
      sec.push({ n: i + 1, id: s.id, t: s.title, st: st && st.completed ? "mastered" : (st && st.attempts ? "in progress" : (isUnlocked(i) ? "not started" : "locked")), acc: a, best: st ? st.bestPct : 0, last: st && st.history.length ? st.history[st.history.length - 1].pct : null, att: st ? st.attempts : 0, gear: [st ? st.gearEarned : 0, s.gear.length], rq: q });
    });
    var F = S.final, done = sec.filter(function (x) { return x.st === "mastered"; }).length;
    function build(mt, wk, lv) {
      var L = [];
      L.push((currentPlayer().name || "Your hero") + ", " + day + ". Mastered " + done + "/" + sec.length);
      L.push("Overall: " + pct(S.totalCorrect, S.totalAnswered) + "% (" + S.totalCorrect + "/" + S.totalAnswered + "), goal " + C.passPercent + "%");
      sec.forEach(function (x) { if (lv > 2) { L.push(x.n + "." + x.id.toUpperCase() + ":" + x.st + (x.att || x.acc[1] ? " " + x.acc[2] + "% b" + x.best + "% x" + x.att + " g" + x.gear[0] + "/" + x.gear[1] : "") + (x.rq ? " r" + x.rq : "")); return; }   // v3.4-l9: tighter compact lines for 9 sections
        var t = lv > 1 ? x.id.toUpperCase() : lv ? (MAIL_SHORT[x.id] || x.t) : x.t;   // shorter names if the link is long
        L.push(x.n + ". " + t + ": " + x.st + (x.att || x.acc[1] ? ", " + x.acc[2] + "%, best trial " + x.best + "%, tries " + x.att + ", gear " + x.gear[0] + "/" + x.gear[1] : "") + (x.rq ? ", review left " + x.rq : "")); });
      L.push("Grand Trial: " + (F.passed ? "PASSED" : (allDone() ? "unlocked" : "locked")) + ", tries " + F.attempts + ", best " + F.bestPct + "%");
      L.push("Stars " + S.stars.balance + " (earned " + S.stars.earned + "), items " + S.owned.length + ", badges " + S.badges.length);
      L.push("Topics: " + (mt.length ? mt.join("; ") : (mastered.length ? "" : "none yet")) + (mt.length < mastered.length ? (mt.length ? " " : "") + "(+" + (mastered.length - mt.length) + " more)" : ""));
      L.push("Weak areas: " + (wk.length ? wk.join("; ") : (weak.length ? "" : "none")) + (wk.length < weak.length ? (wk.length ? " " : "") + "(+" + (weak.length - wk.length) + " more)" : ""));
      var pend = pendingReview().length;
      L.push("Review queue: " + rq + "; missed 2+ times: " + rep + (pend ? "; saved misses " + pend : "") + ".");
      var J = { v: (window.ABRPG && window.ABRPG.version) || "", ov: [S.totalCorrect, S.totalAnswered], goal: C.passPercent,
        sec: sec.map(function (x) { return [x.n, x.st.charAt(0).toUpperCase(), x.acc[2], x.best, x.att, x.gear[0], x.rq]; }), gt: [F.passed ? 1 : 0, F.attempts, F.bestPct], st: [S.stars.balance, S.stars.earned], gear: S.owned.length, mt: mastered.length, weak: weak.length, rq: rq };
      var text = L.join("\n") + "\n\nREPORT-JSON-START\n" + JSON.stringify(J) + "\nREPORT-JSON-END\n";
      var subject = "American Beginnings report – " + label + " – " + day;
      return { to: REPORT_TO, subject: subject, text: text, url: "mailto:" + REPORT_TO + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text) };
    }
    var mt = mastered.slice(), wk = weak.slice(), lv = 0, m = build(mt, wk, lv);
    // keep the link short: trim mastered topics, then shorten section titles, then trim weak areas, then the shortest section lines
    while (m.url.length > MAIL_MAX && mt.length) { mt.pop(); m = build(mt, wk, lv); }
    if (m.url.length > MAIL_MAX) m = build(mt, wk, lv = 1);
    while (m.url.length > MAIL_MAX && wk.length > 3) { wk.pop(); m = build(mt, wk, lv); }
    if (m.url.length > MAIL_MAX) m = build(mt, wk, lv = 2);
    while (m.url.length > MAIL_MAX && wk.length) { wk.pop(); m = build(mt, wk, lv); }
    if (m.url.length > MAIL_MAX) m = build(mt, wk, lv = 3);
    return m;
  }
  function copyText(txt, ok) {
    function fallback() { var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); toast(ok); } catch (e) { toast("Select the text and copy it manually."); } document.body.removeChild(ta); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast(ok); }, fallback); else fallback();
  }
  function sendReport(sid, boxId) {
    var m = mailParts(sid), shown = false;
    window.__lastMail = m;   // tests read the link from here
    function offerCopy() { if (shown) return; shown = true;
      var box = document.getElementById(boxId || "mail-fallback"); if (!box) return;
      box.innerHTML = "<p>If no email app opened, copy the report and email it to <b>" + esc(m.to) + "</b>.</p><button class=\"btn alt\" id=\"b-mailcopy\">📋 Copy report</button>";
      box.hidden = false; on("b-mailcopy", function () { copyText("To: " + m.to + "\nSubject: " + m.subject + "\n\n" + m.text, "📋 Report copied. Email it to " + esc(m.to)); }); }
    var left = false, onBlur = function () { left = true; };
    window.addEventListener("blur", onBlur, { once: true });
    try { var a = document.createElement("a"); a.href = m.url; a.rel = "noopener"; document.body.appendChild(a); a.click(); document.body.removeChild(a); } catch (e) { offerCopy(); }
    setTimeout(function () { window.removeEventListener("blur", onBlur); if (!left || document.hasFocus()) offerCopy(); }, 1500);
    return m;
  }
  function mailPrompt(sid) {
    return '<div class="panel mail-prompt"><p>📧 Want Dad to see how you did? Send him your report.</p><button class="btn alt" id="b-mailt" data-sid="' + esc(sid || "") + '">📧 Send report to Dad</button><div id="mail-fallback-t" hidden></div></div>';
  }
  function wireMail() { var b = document.getElementById("b-mailt"); if (b) b.onclick = function () { sendReport(b.getAttribute("data-sid") || null, "mail-fallback-t"); }; }
  function report() {
    var rows = "";
    C.sections.forEach(function (s, i) {
      var st = S.sections[s.id] || {};
      rows += "<tr><td>" + s.icon + " " + esc(s.title) + "</td><td>" + (st.completed ? "✅ Mastered" + (st.passMark && st.passMark < C.passPercent ? " (" + st.passMark + "% mark)" : "") : (st.attempts ? "In progress" : (isUnlocked(i) ? "Not started" : "🔒"))) + "</td><td>" + (st.history && st.history.length ? st.history[st.history.length - 1].pct + "%" : "—") + "</td><td>" + (st.bestPct || 0) + "%</td><td>" + (st.attempts || 0) + "</td><td>" + (st.gearEarned || 0) + "/" + s.gear.length + "</td></tr>";
    });
    rows += "<tr><td>" + C.final.icon + " Grand Trial</td><td>" + (S.final.passed ? "✅ Passed" : (allDone() ? "Unlocked" : "🔒")) + "</td><td>" + (S.final.history.length ? S.final.history[S.final.history.length - 1].pct + "%" : "—") + "</td><td>" + S.final.bestPct + "%</td><td>" + S.final.attempts + "</td><td>—</td></tr>";
    var w = weakAreas();
    var h = '<div class="panel"><h2>📋 Parent Report</h2><p>Overall accuracy: <b>' + pct(S.totalCorrect, S.totalAnswered) + "%</b> (" + S.totalCorrect + "/" + S.totalAnswered + ") · Last played: " + fmtDate(S.lastPlayed) + "</p>" +
      '<table class="rep"><tr><th>Section</th><th>Status</th><th>Last trial</th><th>Best</th><th>Attempts</th><th>Gear</th></tr>' + rows + "</table>" +
      "<h3>⭐ Stars</h3><p>Balance <b>" + S.stars.balance + "</b> · earned " + S.stars.earned + " · spent " + S.stars.spent + "</p>" +
      '<table class="rep"><tr><th>Earned from</th><th>Stars</th></tr>' + Object.keys(S.stars.bySource).map(function (k) { return "<tr><td>" + esc(SRC_LABEL[k] || k) + "</td><td>" + S.stars.bySource[k] + "</td></tr>"; }).join("") + "</table>" +
      "<h3>🎮 Activities</h3>" + '<table class="rep"><tr><th>Activity</th><th>Plays</th><th>Best</th><th>Stars</th></tr>' + allActs().map(function (x) { var r = S.acts[x.a.id] || {}; return "<tr><td>" + x.a.icon + " " + esc(x.a.title) + "</td><td>" + (r.plays || 0) + "</td><td>" + (r.best ? "⭐".repeat(r.best) : "—") + "</td><td>" + (r.earned || 0) + "</td></tr>"; }).join("") + "</table>" +
      "<h3>🎬 Lesson Videos</h3>" + '<table class="rep"><tr><th>Video</th><th>Watched</th><th>Check best</th><th>Stars</th></tr>' + Object.keys(C.videos || {}).map(function (k) { var r = S.videos[k] || {}; return "<tr><td>" + esc(C.videos[k].title) + "</td><td>" + (r.views || 0) + "</td><td>" + (r.checked ? r.best + "/" + C.videos[k].check.length : "–") + "</td><td>" + (r.stars || 0) + "</td></tr>"; }).join("") + "</table>" +
      "<h3>📜 Primary-Source Scrolls</h3>" + '<table class="rep" id="rep-src"><tr><th>Source</th><th>Accuracy</th><th>Quiz best</th></tr>' + srcList().map(function (x) { var k = srcStat(x), tot = k.right + k.wrong; return "<tr><td>" + x.s.icon + " " + esc(topicTitle(x.s, x.l.topic)) + "</td><td>" + (tot ? pct(k.right, tot) + "% (" + k.right + "/" + tot + ")" : "—") + "</td><td>" + (k.quiz && k.quiz.plays ? k.quiz.best + "/" + k.n : "—") + "</td></tr>"; }).join("") + "</table>" +
      "<h3>🗺️ Map &amp; Timeline Challenges</h3>" + '<table class="rep" id="rep-skills"><tr><th>Challenge</th><th>Accuracy</th><th>Plays</th><th>Most missed</th></tr>' + skillActs().map(function (x) { var k = skillStat(x); return "<tr><td>" + x.a.icon + " " + esc(x.a.title) + "</td><td>" + (k.tot ? k.p + "% (" + k.r.right + "/" + k.tot + ")" : "—") + "</td><td>" + (k.r.plays || 0) + "</td><td>" + (k.top.length ? esc(k.top.join("; ")) : "—") + "</td></tr>"; }).join("") + "</table>" +
      "<h3>🏪 Purchases</h3>" + (S.purchases.length ? "<ul>" + S.purchases.map(function (x) { return "<li>" + esc(x.name) + " · ⭐ " + x.price + " · " + fmtDate(x.at) + "</li>"; }).join("") + "</ul>" : "<p>None yet.</p>") +
      "<h3>Weak areas</h3>" + (w.length ? "<ul>" + w.map(function (x) { return "<li>" + x.s.icon + " " + esc(x.label || topicTitle(x.s, x.topic)) + ": " + x.p + "% (missed " + x.wrong + "×)</li>"; }).join("") + "</ul>" : "<p>None flagged yet.</p>") +
      '<h3>Full text report</h3><pre class="report" id="rep-text">' + esc(reportText()) + "</pre>" +
      '<button class="btn gold" id="b-mail">📧 Send report to Dad</button><button class="btn alt" id="b-copy">📋 Copy report to clipboard</button><button class="btn alt" id="b-close">Close</button><button class="btn warn" id="b-reset">Reset all progress</button><div id="mail-fallback" hidden></div></div>';
    modal(h);
    on("b-close", closeModal);
    on("b-mail", function () { sendReport(null); });
    on("b-copy", function () { copyText(reportText(), "📋 Report copied!"); });
    on("b-reset", function () {
      if (confirm("Erase ALL progress, gear, badges, stars, and purchases on this device? This cannot be undone.") && confirm("Are you really sure?")) { localStorage.removeItem(SAVE_KEY); try { localStorage.removeItem("americanBeginningsRPG_world"); } catch (e) { } load(); closeModal(); home(); toast("Progress reset."); }
    });
  }

  /* ---------------- boot ---------------- */
  load(); save();
  on("btn-home", function () { closeModal(); home(); });
  on("btn-inv", character);
  on("btn-market", function () { market(); });
  on("btn-report", report);
  document.getElementById("modal").addEventListener("click", function (e) { if (e.target.id === "modal") closeModal(); });
  document.getElementById("game-version").textContent = GAME_VERSION;
  window.ABRPG = { version: GAME_VERSION, mailReport: mailParts, reportTo: REPORT_TO, norm: norm, checkTyped: checkTyped, state: function () { return S; }, passNeed: passNeed, pendingReview: pendingReview, reviewGate: reviewGate, items: ITEMS, migrate: migrate, buy: buy, market: market, character: character, itemLock: itemLock, confirmBuy: confirmBuy, gearUnlockedModal: gearUnlockedModal, study: study, marketGoods: marketGoods, runActivity: runActivity, home: home, arcade: arcade, chargeArcade: chargeArcade, clearArcadeCharge: clearArcadeCharge, refundArcade: refundArcade, lesson: lesson, goDeeperList: goDeeperList, sourceQuiz: sourceQuiz, finalIntro: finalIntro, geoXY: geoXY,
    /* v2.2 bridge for the walkable world (world.js). None of these add fields to the progress save. */
    enterSection: enterSection, sectionIntro: sectionIntro, startTrial: startTrial, nextQuestion: nextQuestion, nextReview: nextReview, sectionById: sectionById, toast: toast, hideToast: hideToast, closeModal: closeModal, openGoDeeper: openGoDeeper, renderHero: renderHero, save: save,
    touchSection: function (sid) { var st = sec(sid), ch = false; if (!st.startedAt) { st.startedAt = now(); ch = true; } if (!(S.run && S.run.sid === sid && (S.run.phase === "trial" || S.run.phase === "review")) && !(S.run && S.run.sid === sid && S.run.phase === "lessons")) { S.run = { sid: sid, phase: "lessons" }; ch = true; } if (ch) save(); },
    /* v2.3: the ford's stepping stones play the same timeline activity in 3D. Same item keys, the same first-try
       star credit, the same first-miss logging and mastery review, and the same results screen: no new save fields. */
    worldTimeline: function (sid, id, back) {
      var a = actById(sid, id); if (!a || a.type !== "timeline") return null;
      var evs = a.events.map(function (e, i) { return { label: e.t, when: e.when, y: e.y, q: e.q, fact: e.fact, key: String(i), tries: 0 }; }).sort(function (x, y) { return x.y - y.y; });
      var mistakes = 0, review = [], started = false, byKey = {}; evs.forEach(function (e) { byKey[e.key] = e; });
      return {
        title: a.title, icon: a.icon,
        events: evs.map(function (e) { return { label: e.label, when: e.when, y: e.y, key: e.key, q: e.q, fact: e.fact }; }),
        start: function () { if (started) return; started = true; skillRec(a).plays++; skillRec(a).lastAt = now(); save(); },
        right: function (key) { var e = byKey[key]; if (!e) return ""; return e.tries === 0 ? skillRight(sid, a, e, e.key) : ""; },
        miss: function (key) { var e = byKey[key]; if (!e) return; mistakes++; e.tries++; if (e.tries === 1) skillFirstMiss(sid, a, e, review); },
        mistakes: function () { return mistakes; },
        finish: function () { finishActivity(sid, a, mistakes, back, review); }
      };
    },
    /* v2.4: the trade plaza's clue bundles play the same sort activity in 3D (carry each bundle to its region's mat).
       Same items and bins, a wrong mat is a mistake exactly like a wrong bin (hint after 2 tries), and the same
       finishActivity results and stars as the card version: no new save fields. */
    worldSort: function (sid, id, back) {
      var a = actById(sid, id); if (!a || (a.type !== "sort" && a.type !== "map")) return null;
      var items = a.items.map(function (x, i) { return { t: x.t, bin: x.bin, fact: x.fact, key: String(i), tries: 0, placed: false }; }), mistakes = 0, byKey = {};
      items.forEach(function (it) { byKey[it.key] = it; });
      function binLabel(b) { var r = b; a.bins.forEach(function (x) { if (x.id === b) r = (x.icon ? x.icon + " " : "") + x.label; }); return r; }
      return {
        title: a.title, icon: a.icon,
        bins: a.bins.map(function (b) { return { id: b.id, label: b.label, icon: b.icon }; }),
        items: shuffle(items.map(function (it) { return { key: it.key, t: it.t }; })),
        place: function (key, bin) {
          var it = byKey[key]; if (!it || it.placed) return null;
          if (it.bin === bin) { it.placed = true; return { ok: true, fact: it.fact || "", bin: binLabel(bin) }; }
          it.tries++; mistakes++; return { ok: false, tries: it.tries, bin: binLabel(bin), hint: it.tries >= 2 ? it.bin : null, hintLabel: it.tries >= 2 ? binLabel(it.bin) : null };
        },
        left: function () { return items.filter(function (it) { return !it.placed; }).length; },
        mistakes: function () { return mistakes; },
        finish: function () { finishActivity(sid, a, mistakes, back); }
      };
    },
    // v2.9 3D mini-games (world/minigames): 10 stars the first win, then the activity practice rule (2 stars, 3 a day). Records
    // live in S.acts under "mg-<sid>-<id>" (same shape as activity records, so no new save fields); allActs() never lists them.
    miniGame: function (sid, id, title, opts) {
      var isArcade = !!(opts && opts.arcade);
      if (isArcade) clearArcadeCharge(sid, id);
      var SC = C.stars, key = "mg-" + sid + "-" + id, FIRST = 10, n = 0, first = false;
      var r = S.acts[key] || (S.acts[key] = { best: 0, bestStars: 0, plays: 0, firstAt: now(), lastAt: null, earned: 0, practiceDay: "", practiceCount: 0, history: [] });
      if (!isArcade) {
        if (!r.bestStars) { n = addStars(FIRST, "minigame", key); r.bestStars = FIRST; first = true; }
        else { if (r.practiceDay !== today()) { r.practiceDay = today(); r.practiceCount = 0; } if (r.practiceCount < SC.practicePerDay) { r.practiceCount++; n = addStars(SC.practice, "mgpractice", key); } }
      }
      var timeSec = opts && Number.isFinite(Number(opts.timeSec)) && Number(opts.timeSec) > 0 ? Math.round(Number(opts.timeSec) * 10) / 10 : 0;
      var newBestTime = false;
      if (timeSec > 0 && (!(r.bestTime > 0) || timeSec < r.bestTime)) { r.bestTime = timeSec; newBestTime = true; }
      var masterNow = !!(opts && opts.master);
      var newMaster = masterNow && !r.masterWon;
      if (masterNow) r.masterWon = true;
      var priorArcadeWins = (typeof r.arcadeWins === "number" && isFinite(r.arcadeWins)) ? r.arcadeWins : (Array.isArray(r.history) ? r.history.filter(function (x) { return x && x.arcade; }).length : 0);
      if (isArcade) r.arcadeWins = priorArcadeWins + 1;
      else if (priorArcadeWins > 0) r.arcadeWins = priorArcadeWins;
      r.best = 3; r.plays++; r.lastAt = now(); r.earned += n; var hist = { at: now(), mistakes: 0, rating: 3, stars: n }; if (isArcade) hist.arcade = true; if (timeSec > 0) hist.timeSec = timeSec; if (masterNow) hist.master = true; r.history.push(hist); if (r.history.length > 20) r.history = r.history.slice(-20);
      save(); renderHero(); return { stars: n, first: first, plays: r.plays, arcade: isArcade, arcadeWins: r.arcadeWins || 0, bestTime: r.bestTime > 0 ? r.bestTime : 0, newBestTime: newBestTime, masterWon: !!r.masterWon, newMaster: newMaster };
    },
    miniGameRec: function (sid, id) { var r = S.acts["mg-" + sid + "-" + id]; var left = C.stars.practicePerDay - (r && r.practiceDay === today() ? r.practiceCount : 0); return r ? { won: r.bestStars > 0, plays: r.plays, arcadeWins: typeof r.arcadeWins === "number" ? r.arcadeWins : 0, best: r.best || 0, bestStars: r.bestStars || 0, practiceLeft: Math.max(0, left), bestTime: r.bestTime > 0 ? r.bestTime : 0, masterWon: !!r.masterWon } : { won: false, plays: 0, arcadeWins: 0, best: 0, bestStars: 0, practiceLeft: C.stars.practicePerDay, bestTime: 0, masterWon: false }; },
    trial: function (sid) { if (S.run && S.run.sid === sid && (S.run.phase === "trial" || S.run.phase === "review")) enterSection(sid, true); else startTrial(sid); }, stopReadAloud: stopReadAloud, campBadges: campBadges };
  home();
})();
