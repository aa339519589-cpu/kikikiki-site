'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { createAppServer, resolveStaticFile } = require('../server');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function walkHtmlFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkHtmlFiles(full));
    } else if (entry.isFile() && /\.html?$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

test('healthz, homepage, 404, and path traversal protection', async () => {
  const server = createAppServer({ publicDir: PUBLIC_DIR });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    const health = await fetch(`${baseUrl}/healthz`);
    assert.equal(health.status, 200);
    const healthBody = await health.json();
    assert.equal(healthBody.ok, true);

    const home = await fetch(`${baseUrl}/`);
    assert.equal(home.status, 200);
    assert.match(home.headers.get('content-type') || '', /text\/html/);
    const html = await home.text();
    assert.match(html, /<!DOCTYPE html>/i);

    const missing = await fetch(`${baseUrl}/does-not-exist-404`);
    assert.equal(missing.status, 404);

    const traversal = await fetch(`${baseUrl}/%2e%2e/package.json`);
    assert.ok(traversal.status === 403 || traversal.status === 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('all internal relative links in public/*.html resolve to existing files', () => {
  const htmlFiles = walkHtmlFiles(PUBLIC_DIR);
  assert.ok(htmlFiles.length > 0, 'public/ must contain at least index.html');

  const attrPattern = /\b(?:href|src)\s*=\s*["']([^"']+)["']/gi;
  const broken = [];

  for (const filePath of htmlFiles) {
    const html = fs.readFileSync(filePath, 'utf8');
    const relDir = path.relative(PUBLIC_DIR, path.dirname(filePath));
    let match;

    while ((match = attrPattern.exec(html)) !== null) {
      const rawRef = match[1].trim();
      if (
        !rawRef ||
        rawRef.startsWith('#') ||
        rawRef.startsWith('http://') ||
        rawRef.startsWith('https://') ||
        rawRef.startsWith('mailto:') ||
        rawRef.startsWith('tel:') ||
        rawRef.startsWith('data:') ||
        rawRef.startsWith('javascript:')
      ) {
        continue;
      }

      const cleanRef = rawRef.split('#')[0].split('?')[0];
      if (!cleanRef) continue;

      const pathname = cleanRef.startsWith('/')
        ? cleanRef
        : '/' + path.posix.normalize(path.posix.join(relDir.replace(/\\/g, '/'), cleanRef));

      const resolved = resolveStaticFile(PUBLIC_DIR, pathname);
      if (resolved.status !== 200) {
        broken.push(`${path.relative(PUBLIC_DIR, filePath)} -> ${rawRef} (resolved: ${pathname})`);
      }
    }
  }

  assert.deepEqual(broken, [], `Broken internal links found:\n${broken.join('\n')}`);
});
