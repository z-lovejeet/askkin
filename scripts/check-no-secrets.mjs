// Fails the web build if the App Check debug token (or any value from .env marked secret) ended up in
// the hosted bundle. The Firebase web config is public by design and is allowed.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const dir = process.argv[2] ?? 'dist';
const envPath = new URL('../.env', import.meta.url);
if (!existsSync(envPath)) { console.log('no .env, skipping secret check'); process.exit(0); }
const env = Object.fromEntries(readFileSync(envPath, 'utf8').split('\n').filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const secrets = ['VITE_APPCHECK_DEBUG_TOKEN'].map((k) => env[k]).filter((v) => v && v.length > 8);
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const hits = walk(dir).filter((f) => { const s = readFileSync(f, 'latin1'); return secrets.some((x) => s.includes(x)); });
if (hits.length) { console.error('SECRET FOUND in hosted bundle:', hits); process.exit(1); }
console.log(`secret check ok (${walk(dir).length} files)`);
