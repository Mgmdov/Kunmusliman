Motion spring-only bundle — motiondivision/motion.
- npm motion-dom@15.0.3 and motion-utils@15.0.0; both MIT notices included.
- Official sources https://github.com/motiondivision/motion
- Bundled entry exports spring from motion-dom/dist/es/animation/generators/spring.mjs and generateLinearEasing from motion-dom/dist/es/animation/waapi/utils/linear.mjs
- esbuild --bundle --format=esm --platform=browser --minify --define:process.env.NODE_ENV='"production"' --legal-comments=inline.
- No React, no analytics, no network access; 3899 bytes minified.
