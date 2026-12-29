# Mini-game kit changelog

The shared mini-game kit is `lib.js`, `feel.js`, `sfx.js`, `runner.js`, the session rails in `index.js`, and `mg.css`. `KIT_VERSION` is exported from `lib.js`.

## JOH-123 — PR #94 follow-ups (2026-12-28)
- `restoreHostWorld()` now guards `shadowMap.enabled` and `shadowMap.autoUpdate` restores (both `snap.shadow` and `S._sh`) on `S.lvl === L.lvl`, matching fog/background/camera/exposure so a level switch never clobbers the destination level's shadow settings.
- `world/audio.js` `setOn()` now writes `localStorage.ab_mg_mute` immediately (`'0'` unmuted / `'1'` muted) so external `ABAudio` toggles stay synced even outside an active mini-game.
- `world/minigames/bunker.js` `finishLose()` now resets `ctx.sfxEdge('bunker-fire-ready', false, 'card')` symmetrically with `finishWin()`.
- **Best-time scoring clock (decision):** `bestTime` uses **simulation time** (`S.t`, advanced strictly by `FIXED_DT = 1/60s` substeps with `MAX_DT = 0.05s` clamping) rather than wall-clock time. Heavy frame clamping, hitstop, and tab pauses never penalize a player's personal best, and timing remains comparable across 30/60/120 Hz devices. Coin/star payouts are unchanged.

## Kit v1.2 — ABRPG v4.1.0 (2026-12-14)
- lib.js vc, P, M, kit.clutter (now a wrapper over game-kit scatter), tuftGeo and rockGeo moved to eleveneff/game-kit minigame/clutter.js 0.3.0; world/inst-jitter.js moved to game-kit scene/inst-jitter.js. Same behaviour; lib.js re-exports, so games import as before.

`KIT_VERSION = 1.2` (lib.js). Additive only: every v1.1 game runs unchanged.

### Moved to eleveneff/game-kit (0.2.0)
- `feel.js` (all of it) and the generic half of `ride.js` (makeSpring, makeSpeedLines, makeSpray, swellRoll, makeRipples) now live in game-kit `minigame/`. This game runs a read-only vendored copy in `shared/game-kit/` (VERSION + HASHES; `tests/game-kit-test.mjs` checks the hashes and the API). `world/minigames/feel.js` and `ride.js` re-export it, so every import path stays the same. `makeToboggan` stays in ride.js (game history). Change the kit in game-kit first, then re-sync; never edit `shared/` here.

### feel.js
- `chasePose` / `chaseCam` take `minY`: a floor for the camera height (boats: water + margin).

### ride.js
- `swellRoll(t, amp, f)`: two slow sines (about ±1.3° at 0.022 rad) to add to a turn roll for boats, canoes and decks.
- `makeRipples(kit, root, { n, life, opacity })`: one pooled additive InstancedMesh of growing, fading rings (paddle strokes, wakes); spare rings park at y=-100.

### Games
- Post Rider and Midnight Ride: chase camera leans into the steer (turnRoll) with a light gallop bob. Midnight had a fixed camera before.
- Trade Winds: turn lean plus the Atlantic swell roll; camera floor 2.5 m.
- Canoe (Run the Rapids): turn lean + swell roll that grows in white water, camera floor 1.6 m, zero-mean paddle surge, stroke ripples, bow spray and speed streaks in the rapids only, damped hull wobble after a rock or log.
- Tea Party: gentle mooring roll (under 1°) and a flickering deck lantern.
- North Star (quadrant.js): the plumb bob swings on a damped spring behind the roll instead of snapping true (the readings still use the true sky).
- No clutter in runner or water games (rule).

## Kit v1.1 — ABRPG v4.0.0 (2026-12-13)

`KIT_VERSION = 1.1` (lib.js). Additive only: every v1 game runs unchanged.

### feel.js
- New `chasePose(opts)` returns the chase pose (`{ k, x, y, z, lx, ly, lz, fov }`) without touching the camera, so a game that owns its camera can add its own roll or sway. `chaseCam` is now `chasePose` + apply and takes an optional `roll`.
- New `turnRoll(steer, k, max)`: a small camera lean into a corner (max about 4 degrees).

### index.js (rails)
- New `ctx.roll(rad)`: camera roll target, eased (about 0.2 s) in the camera step; it clears when the game closes. Signposts: a lighter parchment face, lit from within a little so boards that face away from the sun stay readable.

### lib.js
- New `kit.clutter(parent, { geo, n, box, ok, y, scale, jitter, rnd })`: one InstancedMesh with +-6% `setColorAt` variation, spare slots parked at y=-100 (never scaled to 0).
- New geometry helpers `tuftGeo(base, tip, h)` (about 40 triangles) and `rockGeo(r, color, seed)` (lumpy, flat-bottomed, smooth-shaded rounded rock).

### ride.js (new)
- `makeSpring` (damped roll/pitch spring, k 40, c 8), `makeSpeedLines` (one pooled InstancedMesh, hidden below 60% speed), `makeSpray` (snow or water spray over `kit.puff`), `makeToboggan` (curled-front pack sled).

### Games
- Winter Mission (letter.js): longer trail and a toboggan run between the third creek and the fort (steer round stumps, camera roll, speed lines, spray), plus tufts and rounded rocks. Hornworm and Salmon: meadow and rim clutter.

## Kit v1 — ABRPG v3.13.0 and v3.14.0 (2026-12-07)

### lib.js
- No behavior change. Adds `export const KIT_VERSION = 1`.

### feel.js
- No change in v3.13 or v3.14. Still: input buffer 0.12 s, coyote 0.15 s, hit-stop 3 frames, shake 0.09 s, `chaseCam`, bounded `rubber`. Games call `ctx.feel.startHitStop()` and `ctx.feel.startShake()`.

### sfx.js
- No change. Still routes to `window.ABAudio` when ready, else the local beeps. Existing names used by the polish pass: hit, miss, star, ring, wind, snow, paddle, warn, door, grass, bad.

### runner.js
- No change.

### index.js (session rails, v3.13)
- Tiers on `ctx`: `ctx.tier` is `apprentice` | `journeyman` | `master`; `ctx.master`; `ctx.easy` kept as the Apprentice alias. Master is opt-in per module (`master: true`, optional `masterNote`) and opens after that game's first win.
- History gate: `ctx.gate({ q, a: [right, ...wrong], why, cost, done(ok) })`. Once per run. Answers are shuffled; digits 1–4 pick. Attract and quiet tests auto-answer right unless `window.__mgGates = true`. A wrong answer is a cost, never a lock.
- Recap: `ctx.miss(tag)` plus module `recap` map. Win card shows the top 2 notes (or "Clean run"); lose card shows 3.
- Pay unchanged: 10 ⭐ first win, 2 ⭐ practice, 3 a day, then 0. No tier adds stars.

### Input reset (world.js, v3.14)
- `clearHeld()` now clears keys, the analog stick (`joy.x/y` and `joy.id`), camera drag, and the knob / floating-stick look. It runs on `blur`, `pagehide`, and `visibilitychange` when hidden. Mini-game open, close, gate open and gate resume already called `A.clearHeld()`.

### Test hook additions (v3.13)
- `__mg.tier`, `__mg.misses`, `__mg.gate` (answers in displayed order), `__mg.answer(right)`.
