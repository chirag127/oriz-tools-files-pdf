import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

it('preserves the previous package when new output fails validation', () => {
  const parent = resolve('test-results');
  mkdirSync(parent, { recursive: true });
  const root = mkdtempSync(join(parent, 'postbuild-'));
  try {
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist', '404.html'), 'not found');
    writeFileSync(join(root, 'dist', 'leak.js.map'), '{}');
    mkdirSync(join(root, 'dist-worker'));
    writeFileSync(join(root, 'dist-worker', 'index.html'), 'previous good package');
    expect(() => execFileSync(process.execPath, [resolve('scripts/postbuild.ts')], {
      cwd: root, stdio: 'pipe', timeout: 10_000,
    })).toThrow(/source map leaked/);
    expect(readFileSync(join(root, 'dist-worker', 'index.html'), 'utf8')).toBe('previous good package');
    rmSync(join(root, 'dist', 'leak.js.map'));
    execFileSync(process.execPath, [resolve('scripts/postbuild.ts')], {
      cwd: root, stdio: 'pipe', timeout: 10_000,
    });
    expect(readFileSync(join(root, 'dist-worker', 'tools', 'files', 'pdf', '404.html'), 'utf8')).toBe('not found');
    expect(readFileSync(join(root, 'dist-worker', 'index.html'), 'utf8')).toContain('/tools/files/pdf/');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
