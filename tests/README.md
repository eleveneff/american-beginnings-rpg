## Fast Node pre-check (zero browser)

GitHub Actions runs this on every pull request and every push to `main`, before any browser QA:

    node tests/fast-precheck.js

It finishes in about 2 seconds and fails non-zero on any error. Checks:

- `node --check` on every `.js` / `.mjs` file except `vendor/` and `*.min.js`
- inverted triangle winding / downward normals on upward-facing ribbons and water (`tests/mesh-winding-check.js`)
- overlapping walk-world prompt rings, duplicate ids, and impossible / duplicate trigger coords on s1–s9 (`tests/ring-overlap-check.js`)
- existing pure-Node tests: `joh-105-107-test.js`, `canoe-followups-test.js`, `w2-5-best-time-master-test.js`, `save-fixtures-test.js`, `funnel-smoke-test.js`, `arcade-test.js`, `video-check-pool-test.js`, `game-kit-test.mjs` (`shared/game-kit/HASHES`), and `check-asset-sizes.js`
- JOH-109 newly wired zero-browser Node suites: `ab-pr4-test.js`, `ab-mg10-test.js`, `ab-mg9-test.js`, `ab-w8-test.js`, and `paged-scrolls-test.js`
- Neon Night optional toboggan skin: `neon-night-test.js` (neon-off historical path, locked files, CA `neon-fx.js` copy)

Headless Chromium smoke test (puppeteer-core, v2.2; runs in Classic mode). It checks:

- migration of a synthetic v1 save: gear names become fitted items, retro stars are credited, and there is no double credit
- a synthetic v2.0 save (format 2, no `srcQ` / `skills`) upgrades to format 3 with progress, stars, and badges kept
- the star rules for activities: 20 for a first perfect play, 2 per practice replay, a cap of 3 practice bonuses per day, and 14 with 2 mistakes
- a real pointer drag-and-drop
- Section 1 with 2 misses (24-question trial from a 44-question pool): 44 question stars, 4 gear items, the badge plus 30 stars, and the review queue
- the market: a locked tab, the shopkeeper fact, too few stars (no charge), buy and confirm, the item worn, and no double buying
- the Character screen equip and unequip
- the Parent Report (lesson videos, primary-source scrolls, map & timeline challenges, weak areas)
- tablet layout
- persistence after reload
- the 95% pass mark: 23 of 24 passes Section 1; 22 of 24 (91.7%) in Section 2 means review, then retake
- lands passed under the old 80% mark stay passed after loading the save
- the video player on every lesson with a videoKey, including Level 4's five clips, Roanoke, all six Level 6 scrolls, and Level 8 scrolls 1–4: a real file starts unmuted from the "Play with sound" click, decodes its narration track, and shows each caption at its `cueTimes`. Each slot shows a lower-third caption, at least 3 Key Facts, a check that stays locked until the end, +5★ per check question answered right the first time, and no stars on a retake. Roanoke's check questions join the Section 5 trial pool. The Parent Report lists the videos
- every one of the 31 activities solved (19 classic + 6 geomaps + 6 timelines)
- all 5 markets
- the Grand Trial and its 50-star Crown
- v2.1 primary-source scrolls: source block on the lesson, in-scroll quiz records `srcQ`, a miss is re-asked until cleared
- v2.1 map challenges: wrong drops rejected, labels placed by tap / touch drag / mouse drag (with tolerance), mistakes logged to `skills` and mastery review, Parent Report accuracy
- v2.1 timeline challenges: 5–8 events per section, cumulative Grand Timeline (1492–1754) before the Grand Trial, wrong-gap before/after feedback, tap / touch / mouse, review of misses
- GAME_VERSION and the on-page marker agree and are v2.1 or later
- no page errors

Commands:

    python3 tests/serve.py 8765 &          # from the repo root (supports Range requests, so the narrated videos can seek)
    npm i puppeteer-core@22
    BASE=http://localhost:8765/ SHOTS=/tmp/ node tests/smoke-test.js

## v2.2–v2.4 walkable world test

`tests/world-test.js` checks the Section 1 Beringia level: v2.3 marker, walking (keys), camp-fire collider, caribou tracks, ford respawn, the v2.3 ford timeline puzzle (stones in time order, splash + respawn on a later stone, same stars / mastery review / results as the card timeline, no new save fields), the progress save staying byte-identical after walking, rings opening the existing panels (Scroll 1, Traveler's Journal map), the glacier pass blocked until the Fur Cloak, corridor walls, v2.3 glacier walls (ice faces on the colliders, >9 m tall, corridor floor, meltwater, moving hide flags), objective banner and camera collision / no orbit while strafing, results "Back to Beringia" label, the Trial Cave (locked until all 8 scrolls are read, real 24-question trial, resume after reload, 95% pass + mastery review), Classic toggle and automatic fallback (no WebGL2), v1 / v2 saves and a corrupt world key, Reset clearing the world key. v2.4 adds the Section 2 Native Nations level: entering from the map, stations in their real directions, the hide map facing south, every ring standable and beside a road, palisade wall and gap, the sea shore, camera never blocked at 14 rings, no orbit while strafing, the save byte-identical after walking, rings opening the Section 2 scrolls / activities / market, "Back to the Council Fire" labels, kiva and mound cards (Cahokia wording), the banner naming the nearest unfinished marker, the plaza mat puzzle (wrong mat, hint glow, normal results and stars, no new save fields), the meeting-ground Trial (locked, resume after reload), at.s2 / read.s2 cleaning and restore, and a v1 save. No page errors.

    BASE=http://localhost:8765/ SHOTS=/tmp/wshots/ node tests/world-test.js

Run the two suites one at a time (SwiftShader is slow; the timings assume one suite at once).

## v3.4.3 graphics test harness (stage 1 of the graphics update)

The gate for every graphics stage (v3.5.0 and later). The device is a standard base A-series iPad, so the tests run at iPad landscape (1024x768 @2x, touch). v3.9.1 also covers phone portrait (390x844), phone landscape (844x390) and iPad portrait (768x1024) for touch-layout margins. JOH-109 adds primary viewports `ipad1194` (1194x834 @2x, touch) and `desk1440` (1440x900 @1x). One test Chrome at a time. Shared helpers: `tests/harness-lib.js` (viewports, a fresh save with Levels 1–8 done, `enter(level)`, freeze-and-shoot).

    python3 tests/serve.py 8878 &
    NODE_PATH=/tmp/abrpg-node-p/node_modules BASE=http://localhost:8878/ bash tests/run-harness.sh      # QUICK=1 skips the picture sweep

| File | What it checks | Gate |
|---|---|---|
| `clearance-test.js` | On every level: the game camera at the start spot (at its own heading), at every ring (16 headings) and on a 7 m grid of walkable spots (4 headings). Camera inside a collider; a ray from the camera to her chest hitting a solid mesh first (she is hidden); camera squeezed to its 1.2 m minimum. Character overlap: a small post or figure buried in a building box, a prop on her body (within 1.2 m of the start, 0.3 m of a ring), the start or a ring inside a solid. | start: clear, hero visible, camera >= 2.5 m. Rings: never blocked-and-hidden, hero visible at 12+ of 16 headings, and no building hiding her unless listed in `clearance-known.json`. Overlaps fail. The grid is information only |
| `input-test.js` | Real keypresses and real CDP touch drags on the floating stick, camera-relative: W/up forward, Z/down back, A/left screen-left, S/right screen-right, D nothing, letting go stops her, at three camera headings, on all 9 levels; the first step from the natural start spot must work with a clear camera. v3.5.3 also checks the docked thumb stick, a tap on Use, and the 120 ms Use buffer. | all asserts |
| `ui-clip-test.js` | On six sizes — phone portrait (390x844), phone landscape (844x390), iPad landscape (1024x768 and 1194x834), iPad portrait (768x1024) and desktop (1440x900): joystick, Use, sprint (`#w-sprint`), prompt and tools stay on screen with a 24 px margin, do not overlap, use 48 px or larger targets, and only one move control is visible. The topbar may sit closer to the top (three phone button rows). The banner expands on tap; the Help card and its buttons fit the viewport. | all asserts |
| `budget-test.js` | `renderer.info` after the frame is drawn, at the start and 7 spots per level: draw calls, triangles, geometries, textures. fps is logged only (software GL at about 15 fps; a ~50 fps gate would false-fail). Baseline re-measured from live v3.9.0. | calls <= 260, tris <= 220 000, and <= 120% of `budget-baseline.json`. `UPDATE=1` rewrites the baseline after an approved stage |
| `shot-sweep.js` | Eye-height start + 2 ring views and an aerial view per level at iPad L, iPad P and phone, saved to `shots-harness/<version>/sweep/<viewport>/` for before/after review | no blank or flat image, no page errors |
| `perf-health-test.js` | v3.9.1: a lesson panel and a mini-game intro card record 0 world draw calls; an isolated arena uses fewer than 55% of the walking world's calls; only one move control is visible; no leftover duplicate sky/motes/clouds roots | all asserts |
| `walkthrough-test.js` | v3.9.1: visits every level's start pad (real ArrowUp step) and every outdoor lesson ring. Fails on blank or sky-only frames, asset 404s, WebGL warnings (SwiftShader ReadPixels stalls are ignored) or page errors | all asserts |
| `fix-shots.js` | The before/after views of the v3.4.3 fixes (`before` / `after`) | pictures only |

`clearance-known.json` lists single-heading camera gaps the test found in v3.4.3 and did not fix (a building or prop that is not in the level's camera-collision list); they are tracked and removed from the file as each level is touched. A new or worse one fails the test.
