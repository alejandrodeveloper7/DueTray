// Serves src/ to try the interface in a browser: npm run dev. There, data is kept in localStorage.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
const src = new URL('../src/', import.meta.url), port = 5180;
createServer(async (req, res) => {
  const url = new URL('.' + (req.url === '/' ? '/index.html' : new URL(req.url, 'http://x').pathname), src);
  const body = url.href.startsWith(src.href) && await readFile(url).catch(() => null);
  res.writeHead(body ? 200 : 404, { 'content-type': MIME[url.pathname.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body || '');
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
