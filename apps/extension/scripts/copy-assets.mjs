// Bundles tesseract.js worker, the LSTM core and English traineddata inside the extension (no CDN).
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const tjs = dirname(require.resolve('tesseract.js/package.json'));
const core = dirname(require.resolve('tesseract.js-core/package.json', { paths: [tjs] }));
const eng = dirname(require.resolve('@tesseract.js-data/eng/package.json'));
mkdirSync('public/tesseract/core', { recursive: true });
mkdirSync('public/tesseract/lang', { recursive: true });
cpSync(join(tjs, 'dist/worker.min.js'), 'public/tesseract/worker.min.js');
// Only the SIMD + plain LSTM .wasm.js builds (Chrome desktop picks SIMD); keeps the zip small.
for (const f of readdirSync(core)) if (/^tesseract-core-(relaxedsimd-|simd-)?lstm\.wasm\.js$/.test(f)) cpSync(join(core, f), join('public/tesseract/core', f));
cpSync(join(eng, '4.0.0_best_int/eng.traineddata.gz'), 'public/tesseract/lang/eng.traineddata.gz');
console.log('tesseract assets copied');
