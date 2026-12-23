# LESSONS — American Beginnings RPG

## Check shared/ first
Shared code comes from **eleveneff/game-kit** (plain files, no build step). This game runs a read-only vendored copy in `shared/game-kit/` (VERSION + HASHES). Never edit those files here: change game-kit, bump its VERSION, re-copy, update HASHES, and run `node --import ./tests/three-hook.mjs tests/game-kit-test.mjs`.

## Game-kit moves (one round at a time, only the pieces a round touches; saves and coins untouched)
| ABRPG version | Moved to game-kit | game-kit path | ABRPG shim | Tests |
|---|---|---|---|---|
| v4.1.0 (2026-12-14) | feel.js (makeFeel, chasePose + minY, turnRoll, chaseCam, rubber, the feel constants) | minigame/feel.js 0.2.0 | world/minigames/feel.js re-exports | game-kit tests/minigame.test.mjs; ABRPG tests/game-kit-test.mjs |
| v4.1.0 (2026-12-14) | ride.js generic half (makeSpring, makeSpeedLines, makeSpray, swellRoll, makeRipples) | minigame/ride.js 0.2.0 | world/minigames/ride.js re-exports; makeToboggan stays local | same |
| v4.1.0 (2026-12-14) | lib.js prop + clutter helpers (vc, P, M, kit.clutter body as scatter(parent, material, opts), tuftGeo, rockGeo) | minigame/clutter.js 0.3.0 | world/minigames/lib.js imports and re-exports; kit.clutter is a one-line wrapper (arena Lambert, ctx.rnd) | same (21 game-kit checks, 23 ABRPG checks) |
| v4.1.0 (2026-12-14) | world/inst-jitter.js (jitterInst) | scene/inst-jitter.js 0.3.0 | world/inst-jitter.js re-exports (8 level files unchanged) | same |

All four pieces Princess Prep asked for are in game-kit as of 0.3.0 (her next releases load them from the kit). A procedural PMREM sky environment is NOT built here: Princess Prep is adding a shared one to game-kit.

## v4.1.0 lessons
- A full-screen dialog that opens on a timer (the sound prompt, 2.5 s after load) eats a real pointer drop. DOM `.click()` in tests goes through it, so the bug only shows with real pointer events. Never open such a prompt while a pointer is held; tests answer it first.
- When BODY is the scroller, `window.scrollBy` does nothing; use `scrollIntoView` and confirm the drop point with `elementFromPoint`.
- Keep ride-feel effects zero-mean (paddle surge) so gameplay distance and timing stay the same.

## Dramatic Upgrades r1 (on f14ff46)
- **Live-inspection gates:** `assets/video/` contains 56 `.mp4`, 56 `.srt`, and 56 `.vtt` files (all valid; 0 missing pairs). `<video>` in `app.js` now wires `<track kind="captions" srclang="en" label="English" src="...vtt">` (without `default`, so it does not double-render over `.lower3`).
- **Deferred Batch 4:** `app.js` (156 KB) and `world.js` (249 KB) remain monoliths; splitting them belongs in dedicated follow-up PRs rather than bundling with reliability/headroom fixes. `shared/game-kit/` (0.3.0) remains untouched read-only.
- **Teardown & loader rules:** `evictOldLevels()` now routes through `disposeLevelBundle()` so optional module `.dispose()` hooks (`skyfx`, `waterfx`, `treefade`, `scenery`, `polish`, `landmarks`, `people`, `contactShadows`, `sparks`, `gfx`) run, `cave.scene === lvl.scene` is never double-disposed, shader uniform textures respect `userData.shared`, and scene children are detached after disposal. `ensureBuilt()` cleans up partial GPU builds on throw and guards stale async completions with a generation sequence token (`_buildSeq`).
- **Save safety:** `app.js` `migrate()` guards against corrupt/non-object/non-array subfields and non-numeric `version`; `world.js` `migrateW()` isolates versioned world-save normalization and `saveW()` warns once on `localStorage.setItem` failure.
- **`s2` triangle headroom:** `juniperGeo` (`DodecahedronGeometry` → `IcosahedronGeometry`, −1,440 tris across 45 instances) and open-ended bottom caps on `tallGeo` / `tuftGeo` (650 + 450 instances, −2,200 tris) save **3,640 tris** analytically with zero silhouette change (`s2` baseline `217,452` → `~213,812` est., headroom `2,548` → `~6,188` tris vs `220,000` cap). Larger `s2` reductions (terrain/herd/NPCs) remain deferred to a measured follow-up PR.

## Dramatic Upgrades Round 2 (on 9cf7d14, JOH-11)
- **r1 review cleanups:** `app.js` `migrate()` (and `world.js` `migrateW()`) now accept numeric string versions like `"5"` while still rejecting empty, whitespace-only, non-numeric, non-finite, or `< 1` values. `world/nations.js` restores `juniperGeo` to original `DodecahedronGeometry(0.9, 0)` / `(0.6, 0)` for zero silhouette drift vs `f14ff46` (`+1,440` tris vs `9cf7d14`'s `211,693` → `~213,133` est., still `−4,319` vs `f14ff46` `217,452` and `−6,867` under the `220,000` cap).
- **Quick level-switch race fix:** `enterLevel()` tracks `_enterSeq` so a superseded async switch returns cleanly instead of falling back to Classic mode (`enterSection(sid, true)`). `ensureBuilt()` no longer overwrites live `L.mods.B` mid-build before `useLevel()` swaps `LV[sid]`, guards `LVBUILD[sid]` clearing against promise identity, and checks `if (!LV[sid]) return false`.
- **JOH-9 PR-A continuation (zero collision with `world/compass.js` `122bb9a`):** Extracted `world/classic-bg.js` from `world.js`, disposing both geometries and unique materials on palette rebuild; added `gfx.dispose()` in `world/gfx.js` so `disposeLevelBundle()` detaches `fill` light and `sun.target` and clears `fxCache`.
- **Reconciled notes:** `<track kind="captions" ...>` in `app.js` intentionally omits `default` so WebVTT captions stay off by default and never double-render over `.lower3`. `gfx-motes` staying hidden after a minigame under Auto graphics is intentional one-way step-down (`st.deg >= 1` never steps back up mid-visit).

## Dramatic Upgrades Round 3 (on 59f957f, expedited light PR-D + light PR-B)
- **Strict numeric save version check (`app.js` / `world.js`):** `migrate()` and `migrateW()` validate string versions with `/^\d+(?:\.0+)?$/` after trimming, accepting integer-valued decimal strings (`"5"`, `" 5 "`, `"5.0"`, `" 5.0 "`) while rejecting hex (`"0x5"`), exponent (`"1e1"`), binary (`"0b101"`), octal (`"0o5"`), signed (`"+5"`), fractional, whitespace, and non-numeric strings.
- **Audio/soundscape lifecycle (`world/audio.js`, light PR-D — 0 draws / 0 tris):** Fixed cross-level timer bleed by scoping `pulse()` to a per-instance `isAlive()` closure instead of global `amb`; tracked and cleared `subTimers`; kept each `stopAmbience()` fade-out timer strictly scoped to its own dying instance (never sharing/clearing an `ambStopTimer` across rapid stop/start or mute/unmute transitions); disconnected `src`, `f`, and `g` on stop so Web Audio nodes never leak across level switches; removed the unused `dispose()` export (teardown uses existing `Audio.stopAmbience()` in `world.js`); added subtle era-authentic cues (`s1` ice shimmer, `s2` flute fifth, `s3` deeper surf swell, `s6`/`s8`/`s9` soft bell harmonics).
- **Era lighting & atmosphere polish (`world/sky.js`, light PR-B — 0 extra draws / 0 extra tris):** Refined zenith/mid/horizon/glow/sun palettes across `s1`–`s9` for clearer historical mood (crisp glacial `s1`, deep tropical `s3`, misty estuary `s5`, smoke-tinged frontier `s7`, overcast Boston `s8`, clear summer `s9`), preserving horizon=fog seam match, `fog.near >= 90 m`, and `0.96–0.99` ACES exposure.
- **Round 3 fix rule:** Never share a single `clearTimeout(ambStopTimer)` across `stopAmbience()` calls — starting a new ambience within 500 ms cancels the prior instance's cleanup and leaks live loop nodes. Always verify both rapid `stop/start` and `mute/unmute` at 200 ms × 3 drop to 0 live loops on exit. Also never claim an uncalled helper (like `dispose()`) is wired in `LESSONS.md` or handoff notes.
- **Open roadmap items (not shipped in Round 3):** PR-C (animated crowd/shader overhaul), deep `~170k` tri refactor, and PR-E (Field Journal) remain gated behind PR-A. All review cleanup items are active work items tracked in the Cleanup v3 Pass below (none are optional or skipped).

## Cursor 12-Step Self-Check & 6 Faster-Round Rules (email 1a29952b7024a131)
1. Base commit exact; attach real git-format `.patch` directly to the Linear issue (verified via read-back) + real Drive backup in `Gemini Game Handoff`; paste `git apply --check` output on a clean export.
2. Claim-vs-verified table before measuring (claim, method, measured result).
3. Check scope with `git diff --stat` and `git diff --name-only`; run `node --check` on every changed JS file.
4. Guard the bar itself: scan diff for moved thresholds, `.skip`/XFAIL, silenced assertions, hidden work, or new allow-list exceptions. Never edit `tests/` or `specs/` in the same round as game code without approval.
5. Run strict check fresh on a clean patched copy (or report sandbox/localhost blockers honestly).
6. Measure full-frame draws and triangles together on iPad landscape viewports (`s2 <= 220,000` tris, `s8 <= 260` draws).
7. Check content against current live build (including unintended camera angles).
8. Play the feature end-to-end (enter, use, exit, reload, save/rewards, 0 console errors).
9. Verify measuring method matches review (same script, camera, bbox, fog, time of day, fixed graphics setting).
10. Compare against golden shots and previous round failures one by one.
11. Player-quality check (visuals, goals, controls, age/learning fit).
12. Complete handoff: verdict, claim table, clean-copy checks, remaining issues, Drive backup, `LESSONS.md`, `.patch` attached to Linear.
- **Faster-round rules (A–F):** (A) Attach evidence, not just claims; (B) measure the way the review measures; (C) re-check every previous failure one by one; (D) check neighbouring systems around any change; (E) fold in open polish/player-quality items unless deferred; (F) keep rounds small on current live `main`, one work stream per game.

## Cleanup & Polish v3 (on `origin/main` `e9e2918`, PR #54)
- **Hard 36-person cap with extras-first trim (`world/npcs.js`):** Fixed the Cleanup v2 regression where `trimToCap()` returned 41 people on `s7` (+8,490 tris) and `s9` (+8,281 tris) because it skipped all `from === 'level'` entries and dropped the hard-cap fallback. `trimToCap()` now runs Pass 1 across **all** `p.from !== 'level'` extras first (largest extra group first), Pass 2 across the largest level role group (`idx.length > 1`) only if still over `capN`, and retains `if (list.length > capN) list.length = capN;` so `tests/people-test.js` hard-cap `<= 36` is strictly enforced on every level (`s1`–`s9`).
- **Save version parity (`app.js` / `world.js`):** Matches **Round 3 v2's strict numeric rules** while preserving decimal versions (`"5.5"`, `"5."`, `"5.50"`, `"6.5"`). Note: pre-r3v2 live accepted `"0x5"`, `"1e1"`, `"+5"`, `"0b101"`, `"0o5"`, and `"5e0"`, which Round 3 v2 intentionally tightened and rejected; `save41.js` and `home41.js` pass with 0 errors.
- **Home ignored while loading (`world.js`):** Bumped `++_enterSeq` inside `claim("home")` and `exitLevel()` so clicking Map/Home during an in-flight `ensureBuilt(sid)` cancels the pending level entry cleanly.
- **`compassHelpFor` hardening (`world/compass.js`):** Uses `Object.prototype.hasOwnProperty.call(...)` and returns `undefined` for unknown keys and prototype property names (`"toString"`, `"constructor"`, `"valueOf"`, `"hasOwnProperty"`, `"__proto__"`).
- **Video caption seek root cause (`app.js` unchanged):** Kept the v1 `syncCue()` no-op reverted. Failures under `python -m http.server` came from ignoring HTTP `Range` requests (snapping seeks to 0); serve video tests with `tests/serve.py`.
- **Approved `tests/` updates (kept untouched in game patch):** `tests/market-test.js:40` (`v4` → `v5`), `tests/budget-baseline.json:13` (`s2.tris` `217452` → `213052`), `tests/game-kit-test.mjs` with `--import ./tests/three-hook.mjs`, and `tests/serve.py` for video Range requests.
- **Cross-game lessons & open root-cause items:** Protect authored scene entities when trimming (`PE v46-skirt`/`v46-stream`, `CA lh-rock`/`v51-ring`), never loosen `minigames-test` (`gfx-motes`) or add vague timing relaxations. Remaining items tracked for the parked next batch (`gemini/dramatic-batch-next` `7cebf62`) and subsequent rounds: `gfx-motes` restore under Auto graphics, `s2` triangle headroom (`213,052 / 220,000`), `camera-test` walk-bys (`s5 (-10, -26.2)`, `s6 (-53.4, -46.7)`), `ford-test` slow-device card (~13 fps under load), `keys-test` movement flake, and Level 8 at `35/36` people.

## gfx-motes Restore & Level 2 (`s2`) Tri Trim (rebased on live `main` `35da307`, PR #55)
- **Minigame Auto-gfx / `gfx-motes` restore (`world/gfx.js`, `world.js`):** Root cause was `L.gfx.frame(t.raw)` continuing to step Auto `st.deg` up to `>= 1` during isolated minigames under slow SwiftShader frames, forcing `gfx-motes.visible = false` permanently even after `teardown()` restored `o._mgIso`. Fix: `frame(dt, pauseAuto)` pauses Auto DPR/`deg` step-down and `onSlow` while `MGM.active()` is `true` (also exposes `setEffects()` on the `gfx` return handle). Keeps `tests/minigames-test.js` strict `S1 === S0` check untouched.
- **Level 2 (`s2`) triangle headroom (`world/nations.js`):** Non-silhouette reductions keeping all landmarks and authored NPCs (`~−21,452` analytic tris from live `213,052 / 220,000` toward `~191.6k`, pending live host re-measure): `plainsBisonGeo` (`−7,520`), `cornGeo` leaves (`−5,112`), `tallgrass`/`tufts` open cone `4→3` (`−2,200`), `coniferGeo` cones `8→6` (`−1,980`), `threeSistersGeo` spheres (`−1,728`), `fireRing` (`−1,120`), `tepeeGeo` base stones (`−1,008`), `salmonRackGeo` fish spheres (`−784`).
- **Dec 21 visual style benchmark (Cursor):** Aim for **warm, bright, clean chamfered/beveled low-poly shapes**, chunky readable silhouettes, and crisp flat/principled color contrast — **no unbeveled PS1 boxes** and **no muddy photorealistic noise**.
- **Supersedes local patch:** `american-beginnings-dramatic-next-base-cleanup-v2-02abf24.patch` (now rebased directly on `35da307`). Deeper `s2` trim (`8ffff3d`) and `world/s3-cards.js` split (`438cc02`) remain parked locally until this round lands.

## JOH-15 v2 — Auto-gfx Snapshot/Restore & Post-Exit Settle (on live `main` `35da307`)
- **Level 2 (`s2`) triangle trim (`world/nations.js`):** Cursor verified **PASS** on `0939e7f` (`213,052 → 192,964` tris, **−20,088**, `12.3%` headroom; all 6 side-by-side views clean). Kept 100% intact.
- **Minigame `Esc`/Quit `st.acc` gap root cause (`world/gfx.js`):** Pausing Auto only while `MGM.active()` left `st.acc` sitting at `0.78`, so slow SwiftShader frames during the `Esc` gap (`0.80 → 1.15`) and right after Quit crossed `1.5 s` right before `S1` snapped, flipping `gfx-motes.visible` `true → false` across 17 checks.
- **Fix (Option B):** `world/gfx.js` now snapshots `savedDeg` and resets `st.acc = 0; st.n = 0` when entering `pauseAuto`, then on exit restores `savedDeg` / `setEffects()`, resets `st.acc = 0; st.n = 0; st.slowFor = 0`, and sets a post-exit settle grace (`st.skip = Math.max(st.skip || 0, 2)` — two `1.5 s` windows) so software-GL frames during Esc/Quit cannot step `deg` down before `S1`.
- **`tradewinds` note:** Neither `world/gfx.js`, `world.js`, nor `world/nations.js` modifies `world/minigames/tradewinds.js` or minigame physics/timing; `tradewinds` bot-win failures (`lost, 45.8 s, easy`) are unrelated to this patch's diff (though slower frames under software GL can still affect timing).

## JOH-17 v2 — Pure-Move `world/s3-cards.js` Split (on live `main` `a384759`, PR #57)
- **Root cause of r1 bounce (`9407403`):** All 13 moved definitions were verbatim with 0 global leaks (`node --check` & `game-kit-test.mjs` 23/23 passed), but `tests/world-test.js:407`'s `"33 days"` wording assertion only fetched `world.js`, `world/voyage.js`, and `GAME_CONTENT`, dropping `d33.length` from `4 → 2` (below `>= 3`).
- **Fix (Cursor-approved):** Updated `tests/world-test.js:407` to also fetch `world/s3-cards.js?w=' + Date.now()` and updated its inline comment (`cards live in world/s3-cards.js (moved from world.js)`).
- **Verified locally:** Exact line-407 regex check reproduced in Node across `world.js`, `world/s3-cards.js`, `world/voyage.js`, and `GAME_CONTENT` (`d33.length >= 3`, `bad.length === 0`).

## `s8` Draw-Call Reduction (on live `main` `44c7355`, PR #58)
- **Merged `s8` terrain tiles (`world/boston74.js`):** Collapsed all 16 `terrain-tile` meshes (identical `lam` material, `receiveShadow = true`, indexed `PlaneGeometry` attributes `position`/`normal`/`uv`/`color`) into 1 single `'terrain-tile'` mesh (`16 → 1`, **−15 draw calls**; disposes source tile geometries after `M(terrGeos)`). Preserves `name = 'terrain-tile'` and `userData.noMerge = true` so `world/terrain.js` (`enhanceTerrain`, `buildSkirt`), `world/scenery.js`, and `tests/water-shore-test.js` continue to work unchanged.
- **Unpartitioned static merge (`world/boston74.js:389`):** Changed `mergeAO.mergeStatic(statics, { cell: 70 })` → `{ cell: 0 }`, collapsing `statics` across the `140 × 164 m` town into 1 mesh per `(material, castShadow, receiveShadow, renderOrder)` bucket (2 draws total instead of ~10–14 spatial-cell chunks). Exact same triangles, materials, shadows, and PRNG seeds — zero visual or placement drift.
- **Note:** Remaining `s8` draw calls come predominantly from `29` shared `makeRing()` rings in `world/voyage.js` and unique `CanvasTexture` sprites/broadsides; those were intentionally left untouched to keep this ticket strictly `s8`-only.

## JOH-25 — Pure-Move `world/s5-cards.js` Split Slice 2 (on live `main` `d8b092a`, PR #60)
- **Follows `JOH-17` (`world/s3-cards.js`) pattern:** Extracted **13 static Level 5 (Jamestown & Plymouth) definitions** (`ARRIVE5` + `croatoanCard`, `ships5Card`, `jfortCard`, `starvingCard`, `assemblyCard`, `tobaccoCard`, `powhatanCard`, `mayshipCard`, `plymouthCard`, `coloniesCard`, `wampanoagCard`, `cornhillsCard`) verbatim from `world.js` into `world/s5-cards.js` with zero behavioral, visual, PRNG, draw-call, or triangle changes.
- **Static test audit:** Grepped `tests/` for all 13 moved symbols — `0` matches (`tests/world-test.js:407` only checks `"33 days"` across `s3`), so `tests/` and `specs/` remain completely untouched.
- **Screenshot sanity note (if spot-checked on host):** Pure-move refactor; `s5` visuals, camera framing, and counts are byte-identical to `d8b092a` (standard iPad landscape `dpr: 1`, `1194×834`, `1024×768`, `2732×2048`).
## JOH-24 v2 — True Beveled/Chamfered Colonial Hero Props & Colliders (`s8`, on live `main` `d8b092a`, PR #60)
- **Fixes Round 1 (`68d87d1`) visual review:** Replaced every sharp-edged `BoxGeometry` previously commented as "beveled/chamfered" with a genuine 45° chamfered **`cBox(w, h, d, b)`** helper (`THREE.ExtrudeGeometry`, `bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1`, exact centered outer dimensions `w × h × d`), warmed the wagon wood palette toward honey/golden oak (`#c89450`, `#d4a05c`, `#a87638`, `#b87e42`), built a **true 3D recessed doorway** on the King Street sentry box, and widened both colliders to match.
- **King Street Sentry Box (`sentryBoxGeo()` at `(-3.6, -7.4)`, `STATIONS.kingstreet`):**
  - Replaced flat dark front panel with a real hollow 3D cavity: solid cedar back wall, left/right jamb walls, top doorway header, deep inset dark back lining (`z = +0.305`), stone floor step, and projecting threshold sill; open cream baseboard/casing/lintel framing `-z` toward Private White.
  - Collider widened from `±0.50` (`cx - 6.1..cx - 5.1, cz + 4.1..cz + 5.1`) to **`±0.59`** (`box(cx - 6.19, cx - 5.01, cz + 4.01, cz + 5.19)`), matching the `1.18 m` plinth & eave skirt while leaving Private White (`cz + 3.4`) clear.
  - Triangles: Round 0→1 live Sentry Box `24 → 336` (v1 analytic `20 → 332`); v2 (`34` `cBox` + `Cone(4)` + `CYL(8)` + `Sphere(8,5)`) **`1,056`–`1,600`** tris analytic.
- **Faneuil Hall Post Rider's Wagon (`postWagonGeo()` at `(13.0, 42.5)`, `ry = 0.1`, `STATIONS.faneuil`):**
  - True chamfered golden/honey-oak chassis, deck, bolsters, sideboards, cream headboard/footboard/rail caps, stakes, draw shafts with iron hitch tips, driver's bench with beveled golden cushion, strapped mail chest with brass clasp, angled supply crate, and 4 spoked iron-rimmed wheels (`Torus(5,12)` tires & felloes, `CYL(8)` hubs, 6×`CYL(5)` spokes).
  - Collider extended toward `-z` to cover the forward draw shafts: `box(cx + 10.0, cx + 12.0, cz + 4.2, cz + 7.9)` (was `cz + 5.1..cz + 7.9`).
  - Triangles: Round 0→1 `172 → 1,904`; v2 (`29` `cBox` + `2` `CYL(6)` + 4 wheels) **`2,428`–`2,892`** tris analytic.
- **Live `s8` rendered budget (host-measured Round 1 & Round 2):**
  - Base `d8b092a`: **`198` draws / `202,032` rendered tris** / `35` NPCs.
  - Round 1 (`68d87d1`): **`198` draws (`+0`) / `204,076` rendered tris (`+2,044`)** / `35` NPCs.
  - Round 2 (v2 host-measured live): **`198` draws (`+0`, merged into `statics` via `mergeAO.mergeStatic(statics, { cell: 0 })`) / `205,296` rendered tris (`+3,264` vs. `d8b092a`; `14,704` tris headroom under `220,000`)** / `0` PRNG shifts (`13` `rnd(` calls unchanged).
- **Host screenshot verification poses (iPad landscape `dpr: 1`, `1194×834`, `1024×768`, `2732×2048`):**
  - King Street Sentry Box (front-3/4, recessed doorway visible): camera `(-1.2, 2.2, -10.8)` looking at `(-3.6, 1.3, -7.4)`.
  - Faneuil Hall Post Rider's Wagon (front-3/4, honey-oak + draw shafts visible): camera `(9.2, 2.4, 39.2)` looking at `(13.0, 1.1, 42.5)`.

## JOH-26 v2 — `s6` `camera-test.js` Reversal Fix + Partial-Distance `camLift` Release & `8c6195f` Baselines (on live `main` `8c6195f`, PR #62)
- **`s6 (-53.4, -46.7)` 3-reversal root cause (`world.js`):** Round 1 (`8ddd6c2`) passed `node tests/camera-test.js` **`126/126`** (`s6` walk `3 → 1` reversals, `0` errors) by locking `L.camLift` release to outward `L.camD` recovery (`dOut = Math.max(0, L.camD - prevCamD)`). However, gating release strictly on `dOut > 0` or `atFull` (`len - 0.05`, tighter than the `0.15 m` hysteresis) left `L.camLift` stuck at `1.30–1.66 m` after `6 s` when `camD` settled at a partial distance (`3.07–3.86 m`), and left `0.07 m` residual lift on open recovery.
- **v2 fix (`world.js`):** Keeps the `dOut * 0.45` outward-recovery lock during active walk-bys (`rev <= 1`), loosens `atFull` to **`len - 0.2`** (past the `0.15 m` hysteresis), and adds a `0.35 s` `L.camLiftIdle` settle release whenever `L.camD > CAM_MIN + 0.05 && Math.abs(allow - L.camD) <= 0.18 && dOut < 0.01`, snapping to exact `lift` below `0.005 m`.
- **Deterministic Node proof:**
  - (a) `s6 (-53.4, -46.7)` walk (`exit = 14 / 18 / 22 / 26`, `dt = 0.033 / 0.055 / 0.083 s`): **`rev = 1`** on every case.
  - (b) Partial-distance settle (`allow = 3.07 / 3.50 / 3.86 m`, `6 s` from `lift = 2.50 m`): **`camLift = 0.000 m`** on all three.
  - (c) Open recovery (`allow = 7.00 m`, `6 s` from `lift = 2.50 m`): **`camD = 6.86 m`, `camLift = 0.000 m`** (zero `0.07 m` residual).
- **Live `8c6195f` budget baselines (`tests/budget-baseline.json`):**
  - `s8` (post-`JOH-24 v2`): **`calls`: `198`, `tris`: `205,296`** (was `215 / 192,402`).
  - `s3` (live): **`calls`: `111`, `tris`: `147,532`** (was `110 / 147,516`).

## JOH-30 — Pure-Move `world/s4-cards.js` Split Slice 3 (on live `main` `23425e7`, PR #63)
- **Follows `JOH-17` (`world/s3-cards.js`) and `JOH-25` (`world/s5-cards.js`) pattern:** Extracted **10 static Level 4 (Three Empires) definitions** (`ARRIVE4` + `fortCard`, `timucuaCard`, `palaceCard`, `adobeCard`, `beaverCard`, `furTradeCard`, `wendatCard`, `windmillCard`, `manhattanCard`) verbatim from `world.js` into `world/s4-cards.js` with zero behavioral, visual, PRNG, draw-call, or triangle changes.
- **Static test audit:** Grepped `tests/` for all 10 moved symbols — `0` matches (`tests/world-test.js:407` only fetches `world.js`, `world/s3-cards.js`, and `world/voyage.js` for the `s3` `"33 days"` wording check; `tests/world-test.js:520` checks Level 4 cards dynamically via `__world.use()`). `tests/` and `specs/` remain completely untouched.
- **Rebase hygiene:** Strictly isolated from `camLift`/`CAM_MIN`, `world/boston74.js`, and Jamestown `s3` props; only touches `world.js` import line + lines 266–269 and 271–279, `world/s4-cards.js`, and `LESSONS.md`.
- **Host-only verification note:** In this Node v18.20.4 sandbox, `tests/game-kit-test.mjs` fails to load `vendor/three.module.min.js` without a root `package.json` (`"type": "module"`), and Playwright/Chromium WebGL is not installed (`camera-test.js`, `budget-test.js`, `world-test.js` are host-only). Run those checks on the host against `23425e7` (iPad landscape `dpr: 1`, `1194×834`, `1024×768`, `2732×2048`).
