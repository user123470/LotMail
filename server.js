// Server statis tanpa dependensi (Node.js 18+)
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'public');
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

http.createServer((req, res) => {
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
