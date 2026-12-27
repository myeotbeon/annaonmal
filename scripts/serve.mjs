// 만든 쪽을 배포 때와 같은 머리글로 띄운다.  node scripts/serve.mjs [포트]
// GENRANK_API_KEY가 있으면 /api/week/도 배포 때처럼 새로 잰 주를 묻고, 없으면 묻지 않는다
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import week from '../api/week.mjs';
const ROOT = path.resolve(import.meta.dirname, '../public'), port = +process.argv[2] || 4173;
const { headers } = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../vercel.json'), 'utf8'));
const common = Object.fromEntries(headers.find(h => h.source === '/(.*)').headers.map(h => [h.key, h.value]));
const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', wasm: 'application/wasm', mp3: 'audio/mpeg', xml: 'application/xml', txt: 'text/plain', webmanifest: 'application/manifest+json' };
http.createServer((q, s) => {
  if (q.url.startsWith('/api/week')) return week(q, s);
  let p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); let code = 200;
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { p = path.join(ROOT, '404.html'); code = 404; }
  s.writeHead(code, { ...common, 'Content-Type': TYPE[p.split('.').pop()] || 'application/octet-stream', 'Content-Length': fs.statSync(p).size }); fs.createReadStream(p).pipe(s);
}).listen(port, () => console.log(`http://localhost:${port}`));
