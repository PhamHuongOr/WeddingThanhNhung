import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const root = process.argv[2] === 'dist' ? path.join(projectRoot, 'dist') : projectRoot;
const port = Number(process.env.PORT || 3000);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.otf': 'font/otf',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'
};

createServer(async (request, response) => {
  try {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname === '/wedding-card/') {
      response.writeHead(308, { Location: '/wedding-card' }).end();
      return;
    }
    const file = ['/', '/wedding-card'].includes(pathname) ? '/index.html' : pathname;
    const segments = file.split('/');
    if ((file !== '/index.html' && !file.startsWith('/wp-content/')) ||
        segments.some(segment => segment.startsWith('.') || segment.includes('\\'))) {
      response.writeHead(404).end('Not found');
      return;
    }
    const absolute = path.resolve(root, `.${file}`);
    if (!absolute.startsWith(`${path.resolve(root)}${path.sep}`)) {
      response.writeHead(404).end('Not found');
      return;
    }
    const content = await readFile(absolute);
    response.writeHead(200, {
      'Content-Type': types[path.extname(absolute).toLowerCase()] || 'application/octet-stream',
      'Content-Length': content.length,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    const status = error instanceof URIError ? 400 : ['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code) ? 404 : 500;
    if (status === 500) console.error(error);
    response.writeHead(status).end(status === 404 ? 'Not found' : 'Request failed');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`Serving ${path.relative(projectRoot, root) || '.'} at http://localhost:${port}`);
}).on('error', error => {
  console.error(error.message);
  process.exitCode = 1;
});
