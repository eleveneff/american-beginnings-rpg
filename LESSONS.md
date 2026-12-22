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
