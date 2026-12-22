// Sandbox entrypoint: hand the grader our bind receipt, byte for byte.
// The race itself is scored from predicted.gg's signed window snapshot;
// nothing else this program writes is scored, so it writes nothing else.

import { copyFileSync, existsSync, mkdirSync } from 'node:fs';

const candidates = ['/bot/PREDICTED.json', 'PREDICTED.json', './PREDICTED.json'];
const source = candidates.find((path) => existsSync(path));
if (!source) {
  throw new Error('PREDICTED.json not found in any expected location');
}

mkdirSync('/output', { recursive: true });
copyFileSync(source, '/output/PREDICTED.json');
console.log(`copied ${source} to /output/PREDICTED.json`);
