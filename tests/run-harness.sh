#!/usr/bin/env bash
# v3.4.3 graphics test harness runner. One test Chrome at a time (takes /workspace/shared/qc.lock if the folder exists is up to the caller).
# Usage (from the repo root, with the dev server running: python3 tests/serve.py 8878 &):
#   NODE_PATH=<puppeteer-core dir> BASE=http://localhost:8878/ bash tests/run-harness.sh            # all four parts
#   QUICK=1 ...   skips the screenshot sweep (about 8 min); LEVELS=s7,s9 limits every part to those levels; SHOTS=dir sets the sweep folder
# Exit code 1 if any part fails; the log of each part is printed in order.
set -u
cd "$(dirname "$0")/.."
VER=$(grep -o 'GAME_VERSION = "[^"]*"' app.js | cut -d'"' -f2)
SHOTS=${SHOTS:-shots-harness/$VER/sweep}; export SHOTS
WALK_SHOTS=${WALK_SHOTS:-shots-harness/$VER/walkthrough}; export WALK_SHOTS
fail=0
run() { echo; echo "=== $1 ==="; shift; "$@" || { echo "*** FAILED: $*"; fail=1; }; }
run "1/8 camera clearance and character overlap (every level, 16 headings per ring)" node tests/clearance-test.js
run "2/8 real keypress + touch-stick movement, camera-relative W/Z/A/S, Use buffer (iPad landscape)" node tests/input-test.js
run "3/8 renderer.info budget (draw calls, triangles, geometries, textures)" node tests/budget-test.js
run "4/8 trees between the camera and Abigail shrink and grow back (v3.5.0)" node tests/treefade-test.js
run "5/8 terrain, water shader, shore and groundH match (v3.5.1)" node tests/water-shore-test.js
run "6/8 instanced people (count, draw-call cap, every level) (v3.5.2)" node tests/people-test.js
run "7/12 HUD clipping, 24 px margin and 48 px targets (4 device sizes)" node tests/ui-clip-test.js
run "8/12 sound bus (prompt, mute key, quiet, ambience start/stop)" node tests/audio-test.js
run "9/12 landmark open-spot visibility, Levels 1-9 (v3.7-v3.8)" node tests/landmark-visibility-test.js
run "10/14 pause the 3D world during lessons and mini-game cards; one touch set (v3.9.1)" node tests/perf-health-test.js
run "11/14 modest ACES exposure, no washed-out or too-dark brown frames (v3.10)" node tests/exposure-test.js
run "12/15 iPad camera occlusion (props ≤10% / 3%) and people counts (v3.10)" node tests/camera-occlusion-test.js
run "13/15 optional Go deeper YouTube links (no First Americans; well-formed hrefs)" node tests/go-deeper-test.js
if [ -z "${QUICK:-}" ]; then run "14/15 screenshot sweep (iPad L/P and phone, eye height + aerial)" node tests/shot-sweep.js; else echo; echo "=== 14/15 screenshot sweep skipped (QUICK=1) ==="; fi
if [ -z "${QUICK:-}" ]; then run "15/15 headless walkthrough (blank/sky-only, 404s, WebGL, console)" node tests/walkthrough-test.js; else echo; echo "=== 15/15 walkthrough skipped (QUICK=1) ==="; fi
echo; if [ $fail = 0 ]; then echo "HARNESS PASSED ($VER)"; else echo "HARNESS FAILED ($VER)"; exit 1; fi
