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
