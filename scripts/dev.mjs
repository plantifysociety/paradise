// Local copy for `npm run dev`: http://localhost:4321/paradise/admin/index.html
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const BASE = '/paradise/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
createServer((req, res) => {
	const path = decodeURI(new URL(req.url, 'http://x').pathname);
	if (path === '/') { res.writeHead(302, { location: BASE }).end(); return; }
	const rel = normalize((path.startsWith(BASE) ? path.slice(BASE.length) : path.slice(1)) || 'index.html').replace(/^(\.\.[/\\])+/, '');
	if (rel === 'index.html') execFileSync('node', ['scripts/build.mjs'], { stdio: 'inherit' });
	const file = [join('_site', rel), rel].find((f) => existsSync(f) && statSync(f).isFile());
	if (!file) { res.writeHead(404).end('Not found'); return; }
	res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
	createReadStream(file).pipe(res);
}).listen(4321, () => console.log('http://localhost:4321/paradise/admin/index.html'));
