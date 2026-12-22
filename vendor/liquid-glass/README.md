# Liquid Glass dock
MIT upstream: https://github.com/bilalgursen/liquid-glass/tree/eb79ea7
The bundle uses the upstream WebGL2 lens engine, DOM snapshot painter and spring physics, with a small dependency-free adapter for Kunmusliman's existing navigation. No React runtime, npm/CDN dependency, or change to navigation semantics. The fallback is a CSS glass lens. To rebuild with upstream source in a sibling directory, bundle adapter.ts with the upstream engine.ts and dom-snapshot.ts beside it using esbuild --bundle --minify --target=safari16,chrome110 --format=iife.
