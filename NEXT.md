# NEXT — American Beginnings RPG

## v3.11.0 review rounds + Level 9 videos (2026-12-06, ABRT-21 and ABRT-19)

Branch `v3.11-review-videos`, worktree `/workspace/abrpg-v311`, from main `e0feb9b` (v3.10.1).
- Review rounds: save version 5 adds `reviewQ` {qid:{sid,n,at}}. Any miss (Trial, source quizzes, video checks, review, map/timeline) adds the question; any right answer clears it (single funnel `recordTopic`). Before she can start a never-started land, pending misses from earlier lands come back in batches of 8 (`reviewGate`, top of `enterSection`) and each repeats until answered right once. Coin rules unchanged (stars once per question); gear every 5 correct already counts retries. Old saves migrate by seeding missed-and-never-right questions. Report shows "saved misses N". Test: `tests/review-test.js`.
- Level 9 scrolls 5–7 are real narrated videos (`s9-common-sense`, `s9-decision`, `s9-declaration`) with cue-synced captions. Workspace `/workspace/abrpg-videos/l9` (recipes.py, audio/build.py, finalize.py). Test: `tests/s9-videos-test.js`.
- STATUS (deferred to the midnight batch by John): built, QC contact sheets looked right, review-test and s9-videos-test pass; full harness NOT run on this branch. Remaining: full release run, Whisper recheck ("Some" heard as "Sun" once), merge.
- Limits: the *Common Sense* title-page shot is nearly static; Whisper hears "Thomson" as "Thompson" (narrator says it that way); Trumbull's painting shows the June 28 draft presentation and is labeled as a painting.

## v3.10.1 Washington (2026-12-05, PR open, NOT merged until John approves)

Branch `v3.10.1-washington`, worktree `/workspace/abrpg-v3101`, from main `de3a3d5` (v3.10.0). One shared builder `world/washington.js`
(`buildWashington({detail:'world'|'hero', variant:'shared'|'virginia1754'})`, one merged vertex-colour mesh, about 6.7k tris, 1 draw).
`world/npcs.js` takes any person with role `washington` out of the instanced crowd (he counts toward the 36 cap and one of the 4 people draws,
gets a contact shadow, breath and sway). Placed in Level 9 (Cambridge Common, shared blue-and-buff) and Level 7 (beside the Washington talk ring): `virginia1754` with `young: true` — a 22-year-old face, unpowdered reddish-brown hair in a queue, red 1754 coat (John, 2026-12-06).
Level 7 dialogue shows `assets/people/gw-portrait-1754.webp` (`who.img`). Tools: `tests/gw-gallery.html`, `gw-shots.js`, `gw-world-shots.js`,
`gw-portrait.js`, `gw-compare.py` (ours beside the template), `washington-test.js`.

## v3.10 realism (in progress, 2026-11-30, America/New_York)

Branch `v3.10-realism`, worktree `/workspace/abrpg-v310`, from main `5d6b005` (v3.9.1). John picked four items. Publish once tests pass (normal merge, no force-push).

### Status
- Shader: pack body height into instWalk (vec2) so SwiftShader does not hit "Too many attributes (instH)".
1. Lighting and exposure pass — in progress (ACES already on; modest per-era exposure, less muddy brown, luma test).
2. Soft instanced contact shadows under Abigail and every NPC — in progress.
3. iPad-first review + camera-occlusion test (props ≤10% of a test frame, one piece ≤3%; path-side props capped at knee height; people counts checked) — in progress.
5. Optional "Go deeper" YouTube buttons on Exploration, English Colonies, French and Indian War, and Road to Revolution lessons (never First Americans); new tab, rel=noopener, no stars, no progress gate. — in progress.
4. Real 3D people from vendored CC0 Quaternius Ultimate Animated Character Pack (Nov 2019, CC0), recolored with period palettes; 36-person cap; Abigail stays the portrait-matched 3D hero (auburn hair, centre part — the portrait is not blonde). — in progress.

### How to resume
- Worktree: `/workspace/abrpg-v310` on `v3.10-realism`.
- Tests: take `/workspace/shared/qc.lock` (write, wait 2s, re-read your line). Serve with `python3 tests/serve.py 8891`. `NODE_PATH=/tmp/abrpg-puppeteer/node_modules`.
- Long tests: `nohup ... > /tmp/v310-*.log 2>&1 &` and poll.
- Before/after: `shots-harness/v3.10/{before,after}/`, iPad landscape first.
- Do not modify captain-adventure, princess-explorer, /workspace/shared-v3/, /workspace/shared-minigames/, /workspace/shared/graphics-kit/.
- Saves, W/Z/A/S, coin caps unchanged. Never force-push.

### Release
PR, `bash tests/run-harness.sh`, `tests/minigames-test.js`, `tests/walkthrough-test.js`, merge, version `v3.10.0`, `tests/live-md5.sh` + cache-busted curl, re-measure `budget-baseline.json` from live, append lessons to `/workspace/shared/abrpg-lessons/abrpg-to-pp-lessons.md`. Hold back any item that cannot pass.

---

- **v3.9.1 performance and code-health (Nov 29, PR open, NOT merged until John approves):** Applied Princess Prep's Performance and code-health upgrades where they fit. Full-screen lessons, videos and mini-game cards now record 0 world draw calls (the last walk frame stays on the canvas); play and attract still draw the isolated arena (Atlatl play was 38 calls vs 151 walking). isolate() hides leftover Object3D groups and turns off the host shadow cascade until teardown. Auto quality also hides motes at the first step-down. Every leftover canvas or dummy texture sets colorSpace explicitly (NoColorSpace is the empty string). Touch HUD: 24 px margins on four device sizes (phone 390x844, phone landscape 844x390, iPad 1024x768, iPad portrait 768x1024), and only one move control is visible (the world stick hides under mini-game cards). Budget baseline re-measured from live v3.9.0 (draw-call and triangle counts unchanged; fps stays info-only because the test Chrome uses SwiftShader). New tests: `perf-health-test.js` and `walkthrough-test.js`. Harness (clearance, budget, treefade, water/shore, people, ui-clip, audio, landmark-visibility, perf-health) passed; input-test and shot-sweep each had one long-run flake and passed on retry; walkthrough passed (82 pictures). All 18 mini-game bot plays passed (1267 s). Saves, W/Z/A/S, the touch stick and coin caps are unchanged. Version marker `v3.9.1`. Not merged: John reviews.

- **v3.9.0 polish (Nov 29):** Softened the boxy map-edge apron into a sloped, irregular skirt that fades into the fog (walkable ground unchanged). Faded pale open-sea foam in aerial views around San Salvador without changing the sea colour. Flattened Abigail's hair top and added a centre part so it matches her portrait. Reworked Level 1 hide windbreaks as draped skins over a bent-pole frame. Better cameras: Cahokia as a three-quarter view in its clearing, the ice margin from farther south, James Fort from the west (fields) gate on land, and Old South pulled back so the HUD no longer clips the steeple. Retried held-back landmarks: Williamsburg Capitol apses as lower half-hip ends with windows (not silos); a Quebec Habitation palisade open to the south (nearby rings stepped south); a second James Fort house on the east side, off the fort5 and centre rings; a Wills Creek channel with a dugout canoe; sloped Fort Necessity berms. Budget baseline re-measured from live v3.8.0. Harness QUICK (clearance and overlap green, including landmark-visibility on Levels 1–9; an earlier input-test flake on s7 was a clean pass on rerun) and all 18 mini-game bot plays passed (1320 s). Budget: L7 150,918 / baseline 148,316 tris, L9 156,872 / 154,466. Saves, W/Z/A/S, the touch stick and coin caps are unchanged. Before/after shots: shots-harness/v3.9/{before,after}/. Version marker `v3.9.0`. Proper harbor docks were left for a later pass, per review.

- **v3.8.0 landmarks, Levels 6–9 (Nov 29):** Planned L6–L9 landmarks in a stylized world, with historically accurate silhouettes and an open clearing around each one (trees and filler houses trimmed after placement). L6: Williamsburg Capitol as an H of brick wings with sash windows and a cupola (apsidal half-cylinders were held back — they read as silos); Charles Town rice dikes, a trunk and a flooded field; Philadelphia row houses with shallow pent eaves; a New England meetinghouse with a street-front tower. L7: Fort Necessity's circular palisade inside a diamond of earth berms; a modest yard at the Wills Creek post (a canoe was held back — it sat on land); Albany stoops; a Quebec gate and a tall slate spire. L8: Old South's brick hall and white steeple on the south front; Faneuil Hall as the 1742 two-storey market with a central cupola and grasshopper (not Bulfinch 1806); a timber hoist on Long Wharf (tea ships stay at Griffin's Wharf); a second Liberty Tree broadside. L9: Buckman Tavern details; Concord North Bridge left as a timber trestle; a sloped Breed's Hill berm with no 1843 monument; Independence Hall keeps the v3.4.2 rules (no tower clock, no "Liberty Bell" name, no July 1776 yard flag). Sources in `accuracy-log.md` (Colonial Williamsburg, NPS Fort Necessity / Boston NHP / Minute Man / Independence, Massachusetts Historical Society). Harness QUICK (clearance and overlap green, including landmark-visibility on Levels 1–9) and all 18 mini-game bot plays passed. Budget: L7 148,316 / 149,549 tris, L9 154,466 / 155,767. Saves, W/Z/A/S, the touch stick and coin caps are unchanged. Before/after shots: shots-harness/v3.8/{before,after}/. Version marker `v3.8.0`. Next: v3.9 (not started).

- **v3.7.0 landmarks, Levels 1–5 (Nov 29):** Planned landmarks in a stylized world, with historically accurate silhouettes and an open clearing around each one (tree-fade only covers the camera-to-hero line). L1: hide windbreaks instead of Plains tipis, and a sloped ice-sheet margin instead of slab-like inland ice. L2: a sandstone cliff behind the pueblo and a three-terrace Cahokia mound. L3: Pinta and Santa María furled at Palos (Niña keeps her lateen). L4–L5: a well, cook fire and stores inside James Fort; a Quebec yard palisade and a second James Fort house were held back because they hid Abigail at nearby learning rings. Clearings are trimmed after placement so the random scatter stays put; instanced-tree matrices are packed through a side buffer. Sources in `accuracy-log.md` (NPS Beringia and Mesa Verde, Historic Jamestowne / Strachey 1610, LOC Champlain engraving and John Smith map). Harness QUICK (including the new landmark-visibility test) and all 18 mini-game bot plays passed (Trade Winds needed one retry; the first bot run ran out of wind). Saves, W/Z/A/S, the touch stick and coin caps are unchanged. Before/after shots: shots-harness/v3.7/{before,after}/. Version marker `v3.7.0`. Next: v3.8 landmarks L6–L9 (shipped as v3.8.0).

- **v3.6.0 sound and mini-game feel (Nov 29):** A first-run prompt asks Sound on or off (remembered in `americanBeginningsRPG_sound`, never in the progress save). One Web Audio bus plays synthesized per-era ambience, footsteps by surface, UI clicks, quiz stings and mini-game effects; it stays silent until a user gesture and in quiet tests, and lesson videos duck it. Mute sits in the walk HUD, the top bar and each mini-game; Help has a volume slider. Mini-games share arcade-builder feel: 120 ms input buffer, coyote time, 3-frame hit-stop, short shake, a silent attract demo after 25 s idle, and 48–72 px touch targets. Canoe, Post Rider and Trade Winds get a chase camera, FOV kick and speed cues (Trade Winds also has bounded rubber-banding for the Pinta and Niña). Canoe and ships sample the v3.5.1 `waveHeight` function. Atlatl, Stalk and Salmon get kinder timing windows. Coin caps (10 first win, 2 practice, 3 a day), saves and W/Z/A/S plus the touch stick are unchanged. Harness QUICK and all 18 mini-game bot plays passed. Version marker `v3.6.0`. Next: v3.7 landmarks L1–L5 (shipped as v3.7.0).

# NEXT: resume notes for American Beginnings RPG

- **v3.5.3 stage 5 of the graphics update (Nov 29, touch UI):** iPad-first HUD in top and bottom strips with safe-area insets. Objective banner is one line (ellipsis, tap to expand) instead of a wrapping circular pill; the era line stays in the same centre column and no longer runs under Auto/Help or off the edge. Thumb joystick (48–72+ px, cardinal ticks, a gentle snap to W/Z/A/S) and Use live in the bottom strip; keyboard W/Z/A/S is unchanged. 120 ms Use input buffer plus 140 ms coyote after leaving a ring. No double-tap zoom or text selection on the chrome; pressed states on the stick and buttons. Two leftovers from v3.5.2: the 3D hero's default braids now hang down both sides like the Character portrait (lighter than redrawing the 2D art), and the King Street redcoat line was nudged so it no longer clips the sentry box. New `tests/ui-clip-test.js` covers iPad L/P and phone. Saves, stars and coin caps are unchanged. Before/after shots: shots-harness/v3.5.3/{before,after}/. Version marker `v3.5.3`. Next: v3.6 sound (shipped as v3.6.0).

- **v3.5.2 stage 4 of the graphics update (Nov 29, hero and NPCs):** Shared `world/hero-spec.js` drives both the 2D Character portrait and the N64-inspired 3D Abigail (skin, auburn hair, green eyes, blush, tunic; braids, hands, shoes, softer idle). `world/npcs.js` is one hook after polish: six instanced templates (woman, man, child, hunter, militia, soldier), period palettes, at most four draws and 60 people per level (36 on Levels 7 and 9 so the 120% triangle gate still holds). Limb swing only inside 25 m; meshes within 0.6 m of the lens shrink. Levels 7-9 register placements instead of merging pegs into statics. Cave cameras sit near head height with a short follow. People freeze with the QC hook and stay 8 m from start pads. Budget baseline refreshed from the live v3.5.1 tree (sky and terrain had used the old v3.4.2 120% headroom). Harness PASSED (clearance, input, budget, treefade, water/shore, people, 108-picture sweep). No save, star or control changes. Before/after shots: shots-harness/v3.5.2/{before,after}/. Version marker `v3.5.2`.


- **v3.4.3 stage 1 of the graphics update (Nov 28, PR open, NOT merged until John approves):** the test harness (`tests/run-harness.sh`: camera clearance + character overlap on all 9 levels, real keypress and touch-stick W/Z/A/S tests at iPad size, `renderer.info` budget vs. the v3.4.2 baseline, an iPad/phone screenshot sweep) plus the clear bugs it found: Level 7 start camera inside the cabin (start moved to -4,-61), Level 7 "JOIN, or DIE." board hiding her at its ring (board now a camera wall), Level 4 Quebec dovecote and flagpole (camera went through them; now solid), Level 9 Midnight Ride sign on top of the start spot (sign moved to the other side of its ring), and the canvas had no `touch-action:none` so a touch drag was cancelled as a pan/zoom. 17 single-heading camera gaps on L2/L3/L6/L8/L9 are listed in `tests/clearance-known.json` for later stages. No save, star or control changes. Next: v3.5.0 sky, light and fog. Version marker `v3.4.3`.

- **v3.5.0 stage 2 of the graphics update (Nov 28, sky, light and fog):** `world/sky.js` is one hook for all nine levels, run before scenery.js: a shared gradient dome shader on each level's existing dome mesh (zenith, mid, horizon band, soft warm sun bloom, small soft sun disc, one baked 256x128 drifting cloud layer; same draw call, no download), fog colour = the dome's horizon colour exactly (plain sRGB, no seam), fog starts at 90-95 m, per-era sun and hemisphere colours and exposure for s1-s9 (s6-s9 had none), old glow sprites hidden, world-space sprites set to fog:false. `world/gfx.js`: one sun vector (SUN_OFFSET, elevation about 42 degrees) shared by the shadow light and the sky; a standard iPad (touch, short side >= 600) gets an Auto pixel-ratio floor of 1.0 (phones keep 0.75). `world/treefade.js`: trees between the follow camera and Abigail shrink to 16% and ease back (tests/treefade-test.js, part 4 of the harness). Public-skills digest applied: shared sun vector, Hemisphere + Directional only, ACES once, linear Fog matched to the horizon, fog off sky and labels, 1024 PCF shadows on touch, no bloom/SSAO/WebGPU. Not taken: the official Sky addon (not vendored in three r160; our dome already matches fog exactly and costs the same one draw call) and a PMREM bake (all materials are Lambert; no environment map is used). No save, star or control changes. Draw calls unchanged on all nine levels. Before/after shots: shots-harness/v3.5.0/{before,after}/. Version marker `v3.5.0`.

- **v3.4.3 test status (Nov 28, 3 PM ET):** harness PASSED (clearance, input, budget, 108-picture sweep); smoke, keys, minigames, s7, s8, s9 PASS. Two pre-existing failures also fail on main 1afb043 and are not caused by this stage: tests/camera-test.js (1 walk, closest 1.35 m at (-31.1,-25.9)) and tests/world-test.js (s6-l7 ring at yaw 0 has the camera lifted over a wall; the harness counts that as fine because she stays fully visible). The old s7/s8/s9 tests were updated (new L7 start -4,-61, later version markers, mini-game rings excluded). world-test's gate cross-pole check now allows one transient blocked sample (the 10 m/s pull-in limit). Before/after shots: shots-harness/v3.4.3/{before,after}/. Not merged: John reviews.

- **v3.4.2 shipped (Nov 28):** Level 9 videos 3–4 are live (s9-second-congress, s9-bunker-hill) with cue-synced captions. Scrolls 5–7 remain empty placeholder tours. Version marker `v3.4.2`.

- **v3.4.1 shipped (Nov 28):** Level 9 videos 1–2 are live (s9-lexington, s9-concord) with cue-synced captions. Scrolls 3–7 remain empty placeholder tours. Version marker `v3.4.1`.

- **v3.4 shipped (Nov 16):** Level 9 Independence Declared (1775–76) is live. Version marker `v3.4`. Seven L9 video slots remain empty (no videos in this publish). Live: https://eleveneff.github.io/american-beginnings-rpg/.

- **v3.4-l9 Concord river pass (Nov 16, still on branch `l9-independence`, not merged):** The v2 Concord shot read as a rectangular canal with box banks and a 'Marker 1 Lexington' compass. The Concord River is now a natural, gently curving stream with irregular grassy/muddy banks (no box walls), darker slow water with a subtle ripple, and reeds, flowing across the view. The path leads straight onto a wooden trestle with railings on piers; camera on the east (regulars') bank looking west toward the militia on the west rise. Region labels no longer clip the HUD; at this stop the compass names Concord. Shots: `/workspace/abrpg-report/l9/v3/`. Independence Hall is unchanged from the approved v2 framing.

- **v3.4-l9 visual accuracy pass (Nov 16, still on branch `l9-independence`, not merged):** Concord North Bridge now spans a visible Concord River (bright water slightly above a thin dark bank lip; trestle on piers; militia on the west/far bank, regulars on the east; path over the deck). Independence Hall is a full 1776 brick clock tower with a white wooden belfry, cupola and spire (the decaying 1776 steeple, taken down in 1781; not the 1828 rebuild). The camera pulls back in the State House yard so the steeple clears the top HUD. No flag in the July 1776 yard (Stars and Stripes is 1777; we do not invent one). Local shots: `/workspace/abrpg-report/l9/v2/`.


- **v3.4-l9 Level 9 preview (Nov 16, branch `l9-independence`, not merged):** McGraw Hill Topic 4 Lesson 05 "Declaring Independence" (p. 127; Declaration p. 133). Flag: L8 already used the First Continental Congress from the opening of Lesson 05 (p. 127); L9 recaps it only briefly. Does not include Lesson 06 (no Dorchester Heights, no evacuation of Boston). Walkable world: Lexington Green → Concord North Bridge → Breed's Hill → Cambridge Common, then a story jump to Independence Hall, Philadelphia. 9 scrolls (7 narrative + Gage's order + Declaration excerpt), 7 empty videoKey slots, market m8, 95% Trial, brass compass and footprints, two v3.3-standard mini-games (The Midnight Ride; Hold the Hill). Parent-report mailto trimmed so 9 sections stay ≤ 1800 characters (schema unchanged). Version marker `v3.4-l9` so live stays v3.3.1. Briefs: `/workspace/abrpg-videos/l9/briefs.md`. Local shots: `/workspace/abrpg-report/l9/`.

- **v3.3.1 Princess Prep retro (Nov 16):** All 12 L1–L6 mini-games get the same feel lessons already used on L7–8: verb-and-destination prompts and action-chip labels during play; first-fail `ctx.grace()` on atlatl, stalk, canoe, hornworm and postrider (adobe, pueblo, palisade, bucket already had it); a slightly slower first atlatl target; crew waves on a good palisade drop or hornworm pick. Star pay, saves, and trials unchanged.
- **v3.3 mini-games batch 3 (Nov 16):** Levels 7–8 optional rings go live: s7 Washington's Winter Mission + Scale the Heights of Abraham; s8 The Boston Tea Party + Spin Homespun. Same star rules (10 first win, 2 practice, 3/day); no new save fields. Quality bar matches v3.2.2 (isolate, try-it, verb-and-destination prompts, meters, first-fail grace, SFX, Esc pause, topbar guard, portrait HUD, Classic-mode entry). Princess Prep lessons applied: 100 ms juice on every action, NPC reactions, teach-by-doing on the first (slower/wider) beat then a tighter stretch, bright water slightly above a bank lip, solid post signs, scale judged from the gameplay camera.
- **v3.2.2 mini-game QC pass (Nov 16):** All 12 live L1–L6 games. Fixes from the QC audit plus a graphics / intuition pass: topbar chrome is hidden and blocked during play (no stuck `__mg` sessions); portrait HUD wraps below the (now hidden) topbar so Quit stays on screen; bucket camera reframes on 390×844 so the fire stays in view; `isolate()` on atlatl, canoe and postrider (removes the Dutch windmill on the St. Lawrence); period atlatl targets (hide / cairn / brush, no bullseyes); a 3D quadrant instrument instead of a modern reticle; distinct 1492 nao + two caravels; Chaco sandstone courses and a kiva; clearer caribou silhouettes; tradewinds win/fact names Triana, the 10,000-maravedí reward and Guanahani / San Salvador; softer first-fail on adobe, palisade, pueblo and a bucket spill, plus an earlier Polaris hint; unified titles; tradewinds A/S chip and date caption; Esc pauses with Resume/Quit; stalk Wait / Hold still / In range labels; WebAudio SFX with a mute button (session only; silent when `__world.quiet`); Classic-mode entry on each section intro and scroll. Star economy, saves, trials and parent reports unchanged. No new save fields.
- **v3.1.5 (Nov 15):** Level 8 scrolls 5–7 are real files (`s8-tea-party`, `s8-intolerable-acts`, `s8-first-congress`). Captions and cueTimes follow the cleared narration. No new save fields. Merged on origin/main as PR #5 (`bd1b303`).
- **v3.2.1 mini-games batch 2 (Nov 15):** Levels 4–6 optional rings go live: s4 canoe + adobe, s5 palisade + hornworm, s6 bucket + postrider. Same star rules; no new save fields. Five rings were 4–8 m off the roads after later world-layout changes; moved beside the paths (pathDist ≤ 2.9 m, standable, ≥ 5 m from other rings). Arenas unchanged.
  QC Nov 15, ~5:53–6:25 PM ET on :8876: minigames-test s4–s6 ALL PASSED (474 s); smoke ALL PASSED; world-test: every non-camera check passes (mg-rings filtered). Pre-existing camera-inside check still fails at s6-l7@0.0 (Beringia gate did not fail this run). fps over 3 runs (median avg, spread; SwiftShader, load 5–8): s4 20.5 (20.0–20.9) worst-spot 18.7; s5 20.1 (18.8–20.4) worst-spot 17.0; s6 24.6 (22.8–24.8) worst-spot 20.9. Shots: /workspace/abrpg-report/v321-mg/.
- **v3.2 mini-games batch 1 (Nov 15):** Levels 1–3 optional rings live: s1 atlatl + stalk, s2 salmon + pueblo, s3 quadrant + tradewinds. 10★ first win, then 2★ practice (3/day). Records in S.acts under `mg-<sid>-<id>`; no new save fields. Parent report still filters `mg-` keys out of the activity list. Merged origin/main v3.1.5 into `minigames` (`430d9c7`, `--no-rebase`), shipped as PR #6 (`e3dbd4b`).
  QC Nov 15, ~5:13–5:47 PM ET on :8876: minigames-test s1–s3 ALL PASSED (439 s); smoke ALL PASSED (incl. all 7 s8 clips); market ALL PASSED; world-test: every non-camera check passes, including mg-ring filtering. Two pre-existing camera-inside checks still fail (Beringia gate cross-pole; s6-l7@0.0) — owned by the camera job, not introduced here. fps over 3 runs (median avg, spread): s1 22.0 (21.9–22.4) worst-spot 20.0; s2 22.9 (21.0–23.0) worst-spot 20.8; s3 26.4 (26.4–26.9) worst-spot 23.8 (SwiftShader; load rose during the run). Shots: /workspace/abrpg-report/v32-mg/. Live marker and 64-file md5 matched; minigame files hashed separately (live-md5.sh does not cover world/minigames/).
- **v3.1.4 (Nov 13):** Level 8 scrolls 1–4 are real files (`s8-new-taxes`, `s8-stamp-act`, `s8-daughters-liberty`, `s8-boston-massacre`). Captions and cueTimes follow the cleared narration. Scrolls 5–7 stay placeholders. No new save fields.
- **v3.1.3 (Nov 9):** Level 6 scrolls 4–6 are real files (`s6-government`, `s6-dailylife`, `s6-ideas`). Captions, cueTimes, Key Facts, and checks come from the cleared metadata. No new save fields.
- **v3.1.2 (Nov 9):** Level 6 scrolls 1–3 are real files (`s6-newengland`, `s6-middle`, `s6-southern`). Captions, cueTimes, Key Facts, and checks come from the cleared metadata. Scrolls 4–6 stay placeholders. No new save fields.
- **v3.1.1 (Nov 9):** Level 4's five scroll videos and Level 5 Roanoke are real files (`s4-conquest`, `s4-spanish-na`, `s4-spanish-life`, `s4-france`, `s4-dutch`, `s5-roanoke`). Captions, cueTimes, Key Facts, and checks come from the cleared metadata. No new save fields. Other video slots are unchanged.
- **v3.0, Level 7 "The French and Indian War" (Nov 1 night, John: "start with chapters 7 and 8 only"):** Unit 2 begins (unit: 2;
  the Grand Trial still covers Levels 1-6). content/s7.js (7 narrative scrolls + 2 source scrolls: Washington's journal 1754 and
  "Join, or Die" 1754; 36 exam-style questions; s7-geomap map + s7-timeline + s7-sides sort + s7-washington dialogue + s7-mission;
  Join-or-Die Badge, butternut dye), content/s7-geo.js, content/s7-videos.js (7 fact-tour placeholders, videoKey s7-<topic>; the
  tour runs until assets/video/<key>.mp4 lands; briefs for the video job: /workspace/abrpg-videos/l7/briefs.md), content/market-s7.js
  (m6 Trading Post at Wills Creek, v2.9 tabs, every item 20+ stars with a teaching card), world/frontier.js (frontier farm, Wills
  Creek, Fort Necessity at Great Meadows, the Forks of the Ohio, Albany 1754, Plains of Abraham/Levis at Quebec; story jumps, no time
  travel), tools/gen_map_s7.py. No new save fields (W.seen keys + read/at for s7 whitelisted only).
  QC Nov 1, 9:45-11:00 PM ET on :8807: tests/s7-test.js ALL S7 TESTS PASSED, smoke ALL PASSED, market ALL PASSED (cards at 440 px
  and 375 px), keys PASSED (s1-s7), camera PASSED (108 runs, 0 page errors), world-test: every check passes except the camera-inside
  checks that already fail on main (Beringia gate cross-pole + s2/s4/s5/s6 ring views; owned by the camera job, not touched).
  fps s7 over 3 runs: median 26.6 (24.4-28.4); worst spot s7/farm 10.3 (the first view = warm-up, like s1/camp). Shots:
  /workspace/abrpg-report/v30-*.png. Mini-games are NOT in Level 7: the framework is only on the unmerged minigames branch.
  Simplifications: the L7 map shrinks distances (Virginia to Quebec in one walk) and joins places by story order.
  smoke-test now counts activities and video slots from the content (was a fixed 31 / 12) and reads a short tour's caption early.
- **Live:** v2.8, Level 6 "The Thirteen Colonies to 1754" (Charles Town rice and indigo, Williamsburg's Capitol, a 1740 field
  meeting, Penn's Philadelphia and Franklin, a village lane, Boston's town meeting and Long Wharf, the Albany Congress 1754 Trial).
  QC Nov 1, 5:25–6:10 AM ET on :8785: world test ALL WORLD TESTS PASSED (twice, the 2nd after the Philadelphia shot fix), smoke ALL PASSED,
  fps over 3 runs (median avg, spread): s1 24.4 (24.4–26.7), s2 21.2 (19.4–21.2), s3 21.4 (20.5–23.0), s4 27.8 (22.2–28.3),
  s5 24.4 (23.8–24.4), s6 28.8 (23.8–29.0); worst spot s1/camp, median 9.3 (first view of a level = warm-up); 0 page errors.
  Merged (186c405, a --no-ff merge) and pushed 6:15 AM ET; live md5 LIVE OK (39 files), live3 0 page errors, the live site reports v2.8.
- **Ship fixes in v2.8 (live in v2.7 before):** shipGeo now takes `opts.flag` — 'spain' (Cross of Burgundy, s3 Columbus only),
  'england' (St George's cross: Roanoke, James Fort ships, Mayflower), 'britain' (1707 Union flag: Thirteen Colonies).
  The James Fort ships are spaced in mid-river (JSHIPS in colonies.js), the Roanoke caravel moved to RSHIP (-48,-43), ships at
  anchor are furled (James ships, Mayflower, Boston), and scattered trees are kept off the river banks in front of the ships.
  Checked every level: only s3, s5 and s6 use shipGeo; s4 uses its own flags (Spain, France, Netherlands); s3 keeps Spain's flag (correct).
- **Flag check, 6:20 AM ET (v2.8.x, content only):** a reported "red saltire" on the Level 6 Union flags was checked at full zoom
  (/workspace/abrpg-report/v28-flag-zoom-charleston.png, -albany.png): the 3D flags (unionFlagGeo in thirteen.js, shipGeo 'britain'
  in voyage.js) are already the 1707 Queen Anne design with no red diagonals. No 🇬🇧 emoji or flag images anywhere. Fixed one text line:
  s6 videoIdea "English flags" → "the British Union flag of 1707". Smoke ALL PASSED; world test skipped (text only, too close to 7 AM).
- Shots: /workspace/abrpg-report/v28-shot-*.png (charleston, williamsburg, revival, philadelphia, village, boston, albany, hero, phone,
  jamesfort-ships-fixed, mayflower-fixed, roanoke) and v28-s*-*.png (fps views). v27 shots are still there for comparison.
- Lessons: /workspace/shared/abrpg-lessons/lessons-learned.md (Level 5 and Level 6 sections, incl. ship flags), copied to /workspace/abrpg-design/.
- **v2.8.1 (Nov 1 evening, John):** controls are W forward, Z back, A left, S right, camera-relative on all 6 levels (arrows +
  joystick kept; D no longer moves; no hotkey used Z, so nothing reassigned; typing in inputs never moves her). tests/keys-test.js.
  Camera near trees/buildings: placeCamera now keeps the eased ideal separate from the pulled-in distance, sphere-casts (pad 0.3)
  with bisection, ignores tree canopies (o.soft), pulls in fast but rate-limited (≤10 m/s, never a one-frame snap), eases out
  slowly after a 0.35 s hold (hysteresis), min distance 1.2 m, look-up scales with distance. tests/camera-test.js (tree/building
  hugging walks on every level): old code 60 in/out reversals, 5–6 m single-frame jumps, 22/90 runs failing; new 8 reversals,
  ≤10.1 m/s extra camera speed, 90/90 ok.
- **v2.9 wardrobe market (Nov 1 evening, John: "clothes and modifications cost stars", "more choices in the market", "hair options"):**
  every look change is bought once with stars (20+), then worn free. Paid now (free before): the 27 section gear items (every 5 correct
  answers now UNLOCKS the item and pays +10 stars; the unlock card offers "Buy it now"), the badge tunic dyes (a badge unlocks its dye,
  30 stars, final gold 40), wardrobe changes to anything not owned. New: Beringia Camp Trade Circle (m0, open from the start; the glacier
  gate card links to it for the Fur Cloak, 20), 4–6 period clothes + 5–8 gear/keepsakes + 1–2 hairstyles per era market (content/market.js,
  each with made/who or fact teaching card), natural hair colors (20, sold everywhere), Clothing/Hair/Gear/Keepsakes tabs, "Need N more"
  + keeper tells where stars are earned, Ask = teaching-card modal, confirm card (Yes/Not now). Her own braids and own hair color are
  always free. Caps/coifs/hoods hide hair (2D and 3D). Cahokia market now opens at Section 2 (m0 covers Section 1).
  **Save:** still version-key americanBeginningsRPG_v1, format v4, NO new fields (owned/equip/purchases reused). Migration v3→v4:
  everything owned stays owned; each earned badge's dye is granted and the latest worn; no charge or refund.
  Tests: tests/market-test.js (new, ALL PASSED: locks, tabs, cards ≤440px desktop + phone, can't afford, back out, idempotent, hair,
  unlock Buy-now, migration), smoke ALL PASSED, keys-test PASSED. world-test: all non-camera checks pass; the camera-inside-object
  checks fail on 5a0c04c too (owned by the camera job, not touched here). Shots: /workspace/abrpg-report/v29-wardrobe-*.png.
- **v2.9.1 → shipped as v3.0.1 with Level 7 (brass compass on L7 too) (Nov 1 evening, John: "a compass of some sort" on each level; "the River Ford is a little difficult and confusing"):**
  Compass HUD in the banner on all 6 levels (L1-2 carved guide stone, L3-4 brass, L5-6 wood): camera-relative needle to the next
  objective, objective name + distance, faint footprint trail toward it; help line added to the "How to" cards. River ford (L1): goal
  banner that never fades, timeline strip (older -> newer, done rows show dates), the row to step on glows, wider stones (r 0.68,
  offset 1.05), a wrong step returns her to the last right stone (not the bank), hint label after 2 misses, answer after 3 (fewer
  stars; the miss is charged to that row's event). faceCam snaps the camera (fixes the s4 "camera inside a building" world-test views);
  placeCamera tests only occluders near the camera segment (s3/s4 fps). No new save fields. Tests: tests/compass-test.js,
  tests/ford-test.js. Shots: /workspace/abrpg-report/v291-compass-*.png, v291-ford-{before,after}-*.png.

- **v2.9 mini-games (Nov 1 evening, John [pt81u]):** 12 short hands-on 3D games, 2 per level, optional rings with signs, in
  world/minigames/ (index.js registry/engine, lib.js toon kit, one file each; runner.js shared by tradewinds/canoe/postrider).
  s1 atlatl, stalk · s2 salmon, pueblo · s3 quadrant, tradewinds · s4 canoe, adobe · s5 palisade, hornworm · s6 bucket, postrider.
  Stars: 10 first win, then 2 per practice win up to 3 a day (records in S.acts "mg-<sid>-<id>", no new save fields). Lose → gentle retry;
  after 2 misses a hint + easy mode (same stars). Hooks: 3 lines in world.js, miniGame/miniGameRec in app.js. tests/minigames-test.js
  (every game: Esc/Quit/real bot win + real bot loss with keys/easy/stars/440 px cards/scene restored). Lessons:
  /workspace/shared/abrpg-lessons/minigames-lessons.md. Shots: /workspace/abrpg-report/v29-mg-*.png.
  **Status (Nov 15):** Batches 1 and 2 shipping (v3.2 and v3.2.1). All 12 games live on Levels 1–6. No Level 7–8 mini-games yet.

## Open items, in order
1. Mini-games for Levels 1–6 are live (v3.2 / v3.2.1). Optional later: a 3rd game for some levels (e.g. s2 three-sisters planting, s6 printing press), and Level 7–8 games.
2. Level 7 shipped in v3.0; Level 8 (Road to Revolution) is v3.1 (videos complete in v3.1.5). Levels 9-12 follow /workspace/abrpg-design/chapters-7-12-plan.md.
3. Williamsburg's Capitol reads as two plain red blocks with no windows; give it windows and the cupola a clearer shape.
4. Princess Prep review items not done yet: a `?debug=nogate,nocost` URL flag, plant sway, animal gait.
   Already met: labels the player acts on never fade; fpsall reports the median and spread of 3 runs, a worst-spot row and the load average.
5. Still deferred: the interior clear-line camera yaw.
6. The /workspace/abrpg-l6 worktree (branch level6) is merged; it can be reused or removed.

## How to run heavy QC (only 1–3 AM or 3:15–7 AM ET unless John says otherwise; Princess Prep tests from 7 AM)
- `bash /tmp/abperf/myrun.sh <label> bash -c 'cd <repo> && node tests/world-test.js' > log 2>&1 &`
  (myrun owns /workspace/shared/qc.lock for the run and refuses in the quiet windows; it does not wait for a foreign lock, so check first;
  use absolute paths, and always log).
- One test at a time: world-test, then smoke-test, then fpsall (`LEVELS=s1,...,s6 RUNS=3 TAG=... SHOTS=... node /tmp/abperf/fpsall.js`).
- Camera/layout emulator before any 3D test: /tmp/abperf/l6chk (cam.mjs for rings, chk.mjs for s6 layout, pspot.mjs for shot spots).
- Never edit served files while a test runs (tests/serve.py serves the working tree).
- After push: `bash tests/live-md5.sh`, then `node /tmp/abperf/live3.js` (0 page errors).
- Merging: use `git pull --no-rebase` (a merge) when local main contains a merge commit, so its history stays as it is. Never rebase it.

## Rules
- No new save fields. The save key is americanBeginningsRPG_v1; the world key americanBeginningsRPG_world holds read/seen/at only.
- Copy from the shared graphics kit only; never modify it or other bots' folders.
- Never force-push.

## Teaching videos: the 27 scrolls with no clip (John, Nov 1: "Make all 27 missing videos, one per scroll")
Live-action (Grok Imagine), fact cards, Piper en_GB-aru-medium speaker 3 narration, ambience beds. Pipeline: /workspace/abrpg-audio
(scripts.json, hints.json, takes3.py with /home/box/piper-venv/bin/python, cards.py, build.py <key>); work files /workspace/abrpg-videos/l<N>/
(stills, takes, review, frames, research-brief.md, script.md, manifest.md, accuracy-log.md). Wire each scroll with videoKey + videoTitle (s5 style).
- [x] L1 s1 (4): paleo → s1-paleo-indians, meso → s1-olmec-maya-aztec, inca → s1-inca-empire, mounds → s1-mound-builders
- [x] L2 s2 (6): regions → s2-culture-regions, northwest → s2-pacific-northwest, plains → s2-great-plains, southwest → s2-southwest, iroquois → s2-iroquois, southeast → s2-southeast (s1-mound-builders Cahokia shot redone: no smoke from the post)
- Tonight's order (John): L2 videos, then L7/L8 build (other job), then L3 videos, then L7 videos.
- [x] L3 s3 (5): motives → s3-motives, navigation → s3-navigation, columbus → s3-columbus, afterColumbus → s3-after-columbus, exchange → s3-columbian-exchange (accuracy log: /workspace/abrpg-videos/l3/accuracy-log.md)
- [x] L4 s4 (5): conquest → s4-conquest, spanishNA → s4-spanish-na, spanishLife → s4-spanish-life, france → s4-france, dutch → s4-dutch
- [x] L5 s5 (1): roanoke → s5-roanoke
- [x] L6 s6 (6): newengland → s6-newengland, middle → s6-middle, southern → s6-southern, government → s6-government, dailylife → s6-dailylife, ideas → s6-ideas
- After the last level: run world-test.js once; add a lessons-learned note for Princess Prep.
