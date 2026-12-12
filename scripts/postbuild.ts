// After astro build: lay out dist-worker/ for the Cloudflare Worker so the site is served under /tools/files/pdf/
// (the same path it will have on oriz.in/tools/files/pdf/*). The worker root gets the 404 page and a redirect to /tools/files/pdf/.
// Also guards Cloudflare limits: 18,000 files (Free cap 20,000), 25 MiB per file, no source maps.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = process.cwd();
const dist = resolve(root, 'dist');
const out = resolve(root, 'dist-worker');
const FILE_LIMIT = 18_000;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

if (!existsSync(dist)) {
  console.error('Missing dist/. Run astro build first.');
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(dist, join(out, 'tools', 'files', 'pdf'), { recursive: true });
cpSync(join(dist, '404.html'), join(out, '404.html'));
writeFileSync(
  join(out, 'index.html'),
  '<!doctype html><meta charset="utf-8"><title>Oriz PDF</title><meta http-equiv="refresh" content="0; url=/tools/files/pdf/"><link rel="canonical" href="https://oriz.in/tools/files/pdf/"><a href="/tools/files/pdf/">Oriz PDF tools</a>\n',
);
// Old /pdf/ links keep working: permanent redirect to the new path.
writeFileSync(
  join(out, '_redirects'),
  ['/pdf /tools/files/pdf/ 301', '/pdf/* /tools/files/pdf/:splat 301', ''].join('\n'),
);
writeFileSync(
  join(out, '_headers'),
  [
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  X-Frame-Options: SAMEORIGIN',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
    '',
    '/tools/files/pdf/_astro/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    '/tools/files/pdf/sw.js',
    '  Cache-Control: public, max-age=0, must-revalidate',
    '',
  ].join('\n'),
);

let files = 0;
const problems: string[] = [];
function walk(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    files += 1;
    const rel = relative(out, full).replaceAll('\\', '/');
    if (statSync(full).size > MAX_FILE_BYTES) problems.push(`over 25 MiB: ${rel}`);
    if (rel.endsWith('.map')) problems.push(`source map leaked: ${rel}`);
  }
}
walk(out);
if (files > FILE_LIMIT) problems.push(`${files} files; limit is ${FILE_LIMIT}`);
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`dist-worker OK: ${files}/${FILE_LIMIT} files, 0 oversized, 0 .map leaks`);
