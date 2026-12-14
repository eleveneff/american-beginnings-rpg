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
