# Emerald Halo – Rive v98 reward-only visual
Original vector art: orbital filigree, eight-point ornamental seal, small gold particles. No card/chest/reward representation inside the Rive artwork. Real card remains unchanged behind the short pointer-transparent ornament. No audio or UI blockers.

Runtime: @rive-app/canvas 2.61.0, local WASM; official MIT license notice in js/vendor/rive-v98/RIVE-LICENSE.txt. Source: https://github.com/rive-app/rive-wasm.
Generator: unmodified rive-mcp-server 0.14.0, source https://github.com/ODU33104/rive-mcp . Its freeware LICENSE permits unlimited reuse and redistribution of generated assets, but prohibits distributing/modifying generator itself. No generator code included. Original source spec and builder are included. Reproduce in this directory with `npm install --ignore-scripts rive-mcp-server@0.14.0 && node generate.mjs`.
Asset sha256: 088ea471754a2817b488de754ace7dd7fca26e798286c24c68cbb08b72c2f600.

Integration:
- Include css/rive-reward-v98.css and js/modules/rive-reward-v98.js as classic script (no runtime bundle eager loading).
- After real reward is granted/persisted, optional preload `kunRiveRewardPreload(card,{receipt:true})`.
- After genuine receipt card DOM is ready: `kunRiveRewardMount(overlay,card,{receipt:true})`; do not call with true for detail views. Explicit false is safe.
- Close overlay: `kunRiveRewardStop(overlay)`. Detached/closing UI, logout/account change, hidden document, reduced motion and pagehide all cleanup automatically.
- If necessary use `kunRiveRewardEligible(card)` for receipt queue eligibility. Matches canonical collection secret criteria.
- Only a card with confirmed current app ownership, genuine receipt flag, and qualifying rarity/type is eligible. Same overlay is never replayed, even after completion.
- Cache version-busted module/CSS. Runtime is lazy and local. On missing JS/WASM/asset or timeout the application immediately continues to function and a short CSS halo may render; no reward state or playback is blocked. Reduced motion skips all animation.
