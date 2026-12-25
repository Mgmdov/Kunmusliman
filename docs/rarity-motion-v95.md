# Card presentation v95
- Paper Shaders @paper-design/shaders 0.0.84 (Apache-2.0, LICENSE + NOTICE) and Magic UI Shine Border MIT (adapted to plain CSS).
- Theatre.js @theatre/core 0.7.2 (Apache-2.0) original keyframe sequence.
- BetterTyped React Cards Opening @react-cards-opening/effects 1.4.1 (MIT) with GSAP 3.15.1 (license reference: https://gsap.com/standard-license/). We use its actual presentation effects, not its pack/reel or reward selection.
- Holographic gradients are original CSS inspired by Pokémon Cards CSS, no GPL code, Pokémon art or assets reused.
- Build entry.mjs with esbuild in a workspace with the above pinned npm dependencies. No remote scripts and no real reward changes. Existing 3D chest, odds, cost, owned card gating, mystical forge audio and card contents retained.
- The effects are limited to the currently opened real card, with no animated shader in the catalogue. The old mythic sequence remains; the new finish is attached after assembly.
