// Máy chủ tĩnh nhỏ để chạy thử.
//   node scripts/serve.mjs [port]                 -> bản web (PWA) trong www/
//   node scripts/serve.mjs [port] extension       -> tiện ích Chrome trong extension/, gửi kèm đúng CSP sandbox
//                                                    của manifest để mô phỏng môi trường tiện ích (mở /game.html)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] || 5173);
const mode = process.argv[3] === 'extension' ? 'extension' : 'www';
const dir = path.join(root, mode);
const csp = mode === 'extension'
  ? JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')).content_security_policy.sandbox
  : null;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json' };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += mode === 'extension' ? 'game.html' : 'index.html';
  const file = path.join(dir, p);
  if (!file.startsWith(dir) || !fs.existsSync(file)) { res.writeHead(404); return res.end('404'); }
  const headers = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' };
  if (csp && file.endsWith('.html')) headers['Content-Security-Policy'] = csp;
  res.writeHead(200, headers);
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port} (${mode})`));
