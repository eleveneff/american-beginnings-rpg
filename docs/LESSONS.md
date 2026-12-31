# American Beginnings lessons

Earlier and Build lessons are also recorded in [the root LESSONS.md](../LESSONS.md).

## 2026-12-31 — PR #99 Neon Night final review

- **Takeaway:** The review first compared mid-slide exits against the intro card and reported false restoration failures. The Winter Mission intro already has its own background and shadow settings; capture the host world before opening the mini-game, or compare against the same exit path on main.
- **Takeaway:** Counting every new arena object after a slide also counted normal snow-spray sprites. Track neon-owned trail and spark meshes by name or identity, and ignore pooled spray when checking restoration.
- **Takeaway:** Neon-off scene comparisons differed only by the new `letter-snow` object name. Normalize intentional debug names before comparing scenes, while still comparing geometry, materials, draws and triangles.

