'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.pdf': 'application/pdf',
};

const DEFAULT_404_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>404 — Not Found</title>
  <style>
    :root { color-scheme: dark; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: #0a0a0c;
      color: #f4f4f6;
      font-family: system-ui, -apple-system, sans-serif;
    }
    main { text-align: center; padding: 2rem; }
    a { color: #93c5fd; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <main>
    <h1>404</h1>
    <p>这页暂时还不存在。</p>
    <p><a href="/">回到首页</a></p>
  </main>
</body>
</html>`;

function resolveStaticFile(publicDir, rawPathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(rawPathname);
  } catch {
    return { status: 400 };
  }

  // Normalize leading slash and strip null bytes
  if (decodedPath.includes('\0')) {
    return { status: 400 };
  }

  const relativePath = decodedPath.replace(/^\/+/, '');
  const resolvedBase = path.resolve(publicDir);

  const candidates = [];
  if (relativePath === '') {
    candidates.push('index.html');
  } else {
    candidates.push(relativePath);
    if (!path.extname(relativePath)) {
      candidates.push(`${relativePath}.html`);
      candidates.push(path.join(relativePath, 'index.html'));
    }
  }

  for (const candidate of candidates) {
    const fullPath = path.resolve(resolvedBase, candidate);
    if (fullPath !== resolvedBase && !fullPath.startsWith(resolvedBase + path.sep)) {
      return { status: 403 };
    }
    try {
      const stat = fs.statSync(fullPath);
      if (stat.isFile()) {
        return { status: 200, filePath: fullPath };
      }
    } catch {
      // Try next candidate
    }
  }

  return { status: 404 };
}

function createAppServer(options = {}) {
  const publicDir = options.publicDir || path.join(__dirname, 'public');

  return http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (url.pathname === '/healthz') {
      const body = JSON.stringify({ ok: true, service: 'kikikiki' });
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }

    const resolved = resolveStaticFile(publicDir, url.pathname);

    if (resolved.status === 200) {
      const ext = path.extname(resolved.filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      let content = fs.readFileSync(resolved.filePath);
      if (resolved.filePath === path.join(publicDir,'index.html')) {
        content = require('./gallery')(publicDir,content.toString(),url)
      }
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': ext === '.html' || ext === '.htm' ? 'no-cache' : 'public, max-age=300',
      });
      res.end(req.method === 'HEAD' ? undefined : content);
      return;
    }

    if (resolved.status === 400 || resolved.status === 403) {
      res.writeHead(resolved.status, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(resolved.status === 403 ? 'Forbidden' : 'Bad Request');
      return;
    }

    const custom404 = path.join(publicDir, '404.html');
    const body = fs.existsSync(custom404)
      ? fs.readFileSync(custom404)
      : DEFAULT_404_HTML;
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
}

if (require.main === module) {
  const host = '0.0.0.0';
  const port = Number.parseInt(process.env.PORT || '8080', 10);
  const server = createAppServer();
  server.listen(port, host, () => {
    console.log(`Server listening on http://localhost:${port} (bound to ${host}:${port})`);
  });
}

module.exports = { createAppServer, resolveStaticFile };
