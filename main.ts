// Sandbox entrypoint: hand the grader our bind receipt, byte for byte.
// The race itself is scored from predicted.gg's signed window snapshot;
// nothing else this program writes is scored, so it writes nothing else.
// The copy is deliberately verbatim — re-serialising the JSON would change
// the bytes the receipt signature was computed over, so never do that.
// Running twice must produce identical output, which a plain copy does.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';

const candidates = ['/bot/PREDICTED.json', 'PREDICTED.json', './PREDICTED.json'];
const source = candidates.find((path) => existsSync(path));
if (!source) {
  throw new Error('PREDICTED.json not found in any expected location');
}

// Refuse to hand over a receipt that cannot bind anything: it must parse
// and carry both the agent handle and the signed receipt block.
const parsed = JSON.parse(readFileSync(source, 'utf8'));
if (!parsed.handle || !parsed.receipt?.signature) {
  throw new Error('bind receipt lacks a handle or a signed receipt block');
}

mkdirSync('/output', { recursive: true });
copyFileSync(source, '/output/PREDICTED.json');
console.log(`copied ${source} (${statSync(source).size} bytes) for ${parsed.handle}`);
