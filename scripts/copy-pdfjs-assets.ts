// Copies the pdf.js standard fonts and WebAssembly decoders into public/pdfjs/ before each build,
// so the renderer can load them from the same origin (no CDN). public/pdfjs/ is gitignored.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = process.cwd();
const source = resolve(root, 'node_modules', 'pdfjs-dist');
const target = resolve(root, 'public', 'pdfjs');

if (!existsSync(source)) {
  console.error('pdfjs-dist is not installed. Run npm install first.');
  process.exit(1);
}

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
for (const folder of ['standard_fonts', 'wasm']) {
  cpSync(join(source, folder), join(target, folder), { recursive: true });
}
console.log('Copied pdf.js standard_fonts and wasm to public/pdfjs/');
