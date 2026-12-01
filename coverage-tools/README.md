# Authored coverage (report only)

This measures all authored application code (game.ts) before TypeScript transpilation. Generated game.js, assets, developer scripts and test files are not application code. The runner uses the actual game entry with deterministic DOM, Canvas command, timer and storage doubles. It does not test actual graphics, media, sprites, browser layout or browser input fidelity.

Run with Node 24.20.0: npm ci --prefix coverage-tools --ignore-scripts --no-audit --no-fund; npm run --prefix coverage-tools coverage. The untouched Verify game workflow independently runs browser startup on loopback. This workflow reports coverage without imposing thresholds or changing deployment or screenshot review.
