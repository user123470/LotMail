// Server statis tanpa dependensi (Node.js 18+)
const http = require('http');
const fs = require('fs');
const path = require('path');

// Muat .env (kalau ada) untuk dijalankan di komputer sendiri.
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch { /* tidak ada .env */ }
const mailslurp = require('./lib/mailslurp');

const ROOT = path.join(__dirname, 'public');
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

const UPSTREAM = { tm: 'https://api.mail.tm', gw: 'https://api.mail.gw', gr: 'https://api.guerrillamail.com' };

async function proxy(req, res, name, rest) {
  try {
    const chunks = [];
    let size = 0;
    for await (const c of req) {
      if ((size += c.length) > 1e5) return res.writeHead(413).end();
      chunks.push(c);
    }
    const headers = {};
    for (const h of ['accept', 'content-type', 'authorization']) if (req.headers[h]) headers[h] = req.headers[h];
    const up = await fetch(UPSTREAM[name] + rest, {
      method: req.method, headers, body: size ? Buffer.concat(chunks) : undefined,
      signal: AbortSignal.timeout(12000),
    });
    const data = Buffer.from(await up.arrayBuffer());
    res.writeHead(up.status, up.status === 204 ? {} : { 'Content-Type': up.headers.get('content-type') || 'application/json' });
    res.end(data);
  } catch {
    res.writeHead(502).end();
  }
}

http.createServer((req, res) => {
  if (req.url.startsWith('/proxy/ms/')) {
    return mailslurp(req.method, req.url.slice('/proxy/ms'.length).split('?')[0]).then(({ status, body }) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(body);
    });
  }
  const m = req.url.match(/^\/proxy\/(tm|gw|gr)(\/.*)$/);
  if (m) return proxy(req, res, m[1], m[2]);
  let file;
  try {
    const url = decodeURIComponent(req.url.split('?')[0]);
    file = path.join(ROOT, url === '/' ? 'index.html' : url);
  } catch {
    res.writeHead(400).end('Permintaan tidak valid');
    return;
  }
  if (!file.startsWith(ROOT + path.sep)) {
    res.writeHead(403).end('Ditolak');
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) return res.writeHead(404).end('Tidak ditemukan');
    res.writeHead(200, {
      'Content-Type': (TYPES[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(data);
  });
}).listen(PORT, HOST, () => console.log(`Temp Mail jalan di http://localhost:${PORT}`));
