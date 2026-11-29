// Copies tesseract worker/core/lang + fixture PNGs into public/ (bundled, no CDN).
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const tjs = dirname(require.resolve('tesseract.js/package.json'));
const core = dirname(require.resolve('tesseract.js-core/package.json', { paths: [tjs] }));
const eng = dirname(require.resolve('@tesseract.js-data/eng/package.json'));
mkdirSync('public/tesseract/core', { recursive: true }); mkdirSync('public/tesseract/lang', { recursive: true }); mkdirSync('public/fixtures', { recursive: true });
cpSync(join(tjs, 'dist/worker.min.js'), 'public/tesseract/worker.min.js');
for (const f of readdirSync(core)) if (/lstm\.(wasm|wasm\.js|js)$/.test(f)) cpSync(join(core, f), join('public/tesseract/core', f));
cpSync(join(eng, '4.0.0_best_int/eng.traineddata.gz'), 'public/tesseract/lang/eng.traineddata.gz');
cpSync('../../tests/fixtures/screens', 'public/fixtures', { recursive: true });
console.log('assets copied');
