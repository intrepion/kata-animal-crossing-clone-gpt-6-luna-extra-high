import { copyFile } from 'node:fs/promises';

// Pages serves the checked-in browser module directly, without a build step.
await copyFile(new URL('../.generated/game.js', import.meta.url), new URL('../game.js', import.meta.url));
