// Tiny local sink so extension pages / web pages can report kill-test results to the terminal.
import { createServer } from 'node:http';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
mkdirSync(new URL('./results/', import.meta.url), { recursive: true });
createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') return res.end();
  if (req.method === 'GET' && req.url === '/build-id') { try { return res.end(readFileSync(new URL('./dist-ext/build-id.txt', import.meta.url), 'utf8')); } catch { return res.end(''); } }
  const m = req.url.match(/^\/report\/([\w-]+)$/);
  if (req.method !== 'POST' || !m) { res.statusCode = 404; return res.end(); }
  let body = '';
  req.on('data', c => (body += c));
  req.on('end', () => {
    writeFileSync(new URL(`./results/${m[1]}.json`, import.meta.url), body);
    console.log(new Date().toISOString(), 'report', m[1], body.length, 'bytes');
    res.end('ok');
  });
}).listen(5199, '127.0.0.1', () => console.log('report server on http://localhost:5199'));
