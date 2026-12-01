import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import serveBook from './api/book.js';
import serveCatalog from './api/catalog.js';
import './build.mjs';

const root = resolve('dist');
const port = Number(process.env.PORT || 41972);
const mimeTypes = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml',
};
const handlers = new Map([['/api/catalog', serveCatalog], ['/api/book', serveBook]]);

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const handler = handlers.get(url.pathname);
  if (handler) {
    request.query = Object.fromEntries(url.searchParams);
    response.status = code => {
      response.statusCode = code;
      return response;
    };
    response.json = body => {
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify(body));
    };
    return handler(request, response);
  }

  const file = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(root + '/')) {
    response.writeHead(400).end();
    return;
  }
  try {
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': mimeTypes[extname(file)] || 'application/octet-stream' });
    response.end(content);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
