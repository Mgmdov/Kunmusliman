# Fluid interface rollout
1. Add a scoped theme and motion layer at the end of the app shell. Preserve existing layout, IDs, handlers, high-frequency actions and rich reward animations. Respect reduced motion for navigation and press feedback.
2. Keep first-run language selection mandatory. Make the existing settings picker a native scroll-isolated dialog, with a draggable header, Back, Escape, backdrop and focus restoration. Preserve all seven existing languages and translations.
3. Reuse FAQ's already-verified fixed header and independently scrolling body, polish both themes, and allow back-swipe in both reading directions without swallowing vertical scroll. Keep all copy, authorizations and account/reward/reader paths unchanged.
4. Version caching and test behavior with the public app fixtures and an offline local copy. Do not merge or deploy before user review.
