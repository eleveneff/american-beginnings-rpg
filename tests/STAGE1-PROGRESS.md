# Stage 1 (v3.4.3) progress note
Branch v3.4.3-harness in /workspace/abrpg-mg (from origin/main 1afb043). PR: not yet opened (see below). DO NOT MERGE.
Done: harness (tests/harness-lib, clearance-test, input-test, budget-test(+baseline), shot-sweep, fix-shots, run-harness.sh, README), fixes (L7 start -4,-61; L7 join-or-die camOcc; L4 Quebec dovecote/flagpole/gallery; L9 sign signSide -1; style.css touch-action:none on #world), version v3.4.3, NEXT.md.
Before/after shots: shots-harness/v3.4.3/{before,after}/ ; sweep: shots-harness/v3.4.3/sweep/<vp>/.
Remaining: finish full harness run (/tmp/v343-logs/harness.log), run smoke/world/s7-s9/keys/camera tests, commit+push, gh pr create, remove /workspace/shared/qc.lock, report.
Dev server: python3 tests/serve.py 8878 ; NODE_PATH=/tmp/abrpg-node-p/node_modules

## Final (Nov 28, 3 PM ET)
All tests re-run; PR opened, NOT merged. See NEXT.md "v3.4.3 test status". qc.lock removed.
