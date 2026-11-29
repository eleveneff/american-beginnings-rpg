/* world/hero-spec.js — v3.5.2 shared look for Abigail (and the boy variant).
   One set of colours and proportions drives the 2D Character-screen portrait (hero.js) and the 3D walkable hero (world/hero3d.js),
   so the two always match. Loaded as a classic script before hero.js; also readable from ES modules via window.HeroSpec.
   Gear attachment points stay on the established body (head ~1.39 m, waist ~0.95 m, hands at the ends of the arms) so
   every market hat, cloak and tool still fits. The look is stylized (N64 / Zelda-like: a slightly larger readable head,
   rounded limbs, a clear face) at a real 7th-grade height of 1.5 m. */
(function (root) {
  "use strict";
  var HeroSpec = {
    /* portrait defaults (the 2D art is the source of truth; 3D must use these) */
    skin: "#f0c49c",
    skinShadow: "#d4a07a",
    skinLight: "#f6d4b0",
    hair: "#7a3e1d",
    hairShadow: "#5c2e14",
    hairLight: "#9a5a2e",
    hairBoy: "#4e2c14",
    eyeWhite: "#ffffff",
    eyeGirl: "#3d6e3a",
    eyeBoy: "#4a3420",
    pupil: "#111111",
    ink: "#2a1a0c",
    blush: "#f08a8a",
    lip: "#b5483a",
    brow: "#2a1a12",
    tunic: "#a68a64",
    collar: "#f6efe0",
    cuff: "#f6efe0",
    sash: "#6b4a2b",
    hide: "#9b7448",
    hideDark: "#6e5032",
    legGirl: "#7a5c46",
    legBoy: "#5a4632",
    shoe: "#5b3a1a",
    shoeDark: "#4a2f15",
    braidTie: "#c0392b",
    height: 1.5,
    headY: 1.385,
    headR: 0.128,
    eyeY: 1.392,
    eyeZ: 0.112,
    eyeSpread: 0.046
  };
  root.HeroSpec = HeroSpec;
})(typeof window !== "undefined" ? window : globalThis);
