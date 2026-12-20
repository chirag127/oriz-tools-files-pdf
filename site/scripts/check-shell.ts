// After build: every page must use the shared Oriz shell (see shell-scan.ts). Home, 404 and tool pages
// have link grids, so they must use kit link cards.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { findShellProblems } from './shell-scan.ts';

const dist = resolve(process.cwd(), process.argv[2] ?? 'dist');
if (!existsSync(dist)) {
  console.error(`Missing ${dist}. Run pnpm build first.`);
  process.exit(1);
}

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(full);
    return entry.name.endsWith('.html') ? [full] : [];
  });
}

const NO_CARDS = new Set(['privacy/index.html', 'terms/index.html']);
const failures: string[] = [];
const pages = htmlFiles(dist);
for (const file of pages) {
  const page = relative(dist, file).replaceAll('\\', '/');
  const problems = findShellProblems(readFileSync(file, 'utf8'), { requireCards: !NO_CARDS.has(page) });
  for (const problem of problems) failures.push(`${page}: ${problem}`);
}
if (failures.length > 0) {
  console.error(failures.join('\n'));
  console.error(`Shell check FAILED: ${failures.length} problem(s) in ${pages.length} pages`);
  process.exit(1);
}
console.log(`Shell check OK: ${pages.length} pages use the kit header, sidebar, frame, cards and footer`);
