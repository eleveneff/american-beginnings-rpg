# American Beginnings lessons

Earlier and Build lessons are also recorded in [the root LESSONS.md](../LESSONS.md).

## 2026-12-31 — PR #99 Neon Night final review

- **Takeaway:** The review first compared mid-slide exits against the intro card and reported false restoration failures. The Winter Mission intro already has its own background and shadow settings; capture the host world before opening the mini-game, or compare against the same exit path on main.
- **Takeaway:** Counting every new arena object after a slide also counted normal snow-spray sprites. Track neon-owned trail and spark meshes by name or identity, and ignore pooled spray when checking restoration.
- **Takeaway:** Neon-off scene comparisons differed only by the new `letter-snow` object name. Normalize intentional debug names before comparing scenes, while still comparing geometry, materials, draws and triangles.


## 2026-12-31 — PR #101 JOH-160 Neon Night cleanup v2

- **Takeaway:** PR #100 compared the camera's world z with the arena-local slope position `SL0`. The Winter Mission arena sits at world z = -64, so the label never hid. Convert camera positions with `root.worldToLocal()` before comparing them with course coordinates, and check runtime visibility in the real scene.
- **Takeaway:** PR #100's slope-label test only matched a line of source text, so it passed while the runtime behavior was broken. A source-text test can't catch a runtime bug; run the real `build()`/`update()` and assert the visible result. Check 6 now fails when the old world-z comparison is put back.
- **Takeaway:** One desktop neon-off screenshot came out brighter across the whole page, including the HUD, while draws, triangles and scene state matched main. A rerun with the same method matched main (0.22% of pixels). Rerun a one-off full-frame brightness difference before calling it a regression.
