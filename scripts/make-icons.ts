// Generates the favicon, PWA icons and the default Open Graph image into public/ (neutral shadcn palette).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const pub = resolve(process.cwd(), 'public');
const icons = join(pub, 'icons');
mkdirSync(icons, { recursive: true });

const mark = (size: number, pad: number) => {
  const s = size - pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${pad === 0 ? size * 0.18 : 0}" fill="#171717"/>
  <g transform="translate(${pad} ${pad})">
    <path d="M${s * 0.28} ${s * 0.16}h${s * 0.3}l${s * 0.16} ${s * 0.16}v${s * 0.52}h-${s * 0.46}z" fill="#fafafa"/>
    <path d="M${s * 0.58} ${s * 0.16}v${s * 0.16}h${s * 0.16}" fill="#d4d4d4"/>
    <text x="${s * 0.51}" y="${s * 0.66}" font-family="Arial, sans-serif" font-weight="700" font-size="${s * 0.14}" text-anchor="middle" fill="#171717">PDF</text>
  </g>
</svg>`;
};

const favicon = mark(64, 0);
writeFileSync(join(pub, 'favicon.svg'), favicon);
await sharp(Buffer.from(mark(512, 0)))
  .resize(192, 192)
  .png()
  .toFile(join(icons, 'pwa-192.png'));
await sharp(Buffer.from(mark(512, 0)))
  .png()
  .toFile(join(icons, 'pwa-512.png'));
await sharp(Buffer.from(mark(512, 64).replace('rx="0"', '')))
  .png()
  .toFile(join(icons, 'pwa-512-maskable.png'));

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#ffffff"/>
  <rect x="48" y="48" width="1104" height="534" rx="24" fill="#fafafa" stroke="#e5e5e5" stroke-width="4"/>
  <text x="108" y="220" font-family="Arial, sans-serif" font-size="72" font-weight="700" fill="#171717">Oriz PDF</text>
  <text x="108" y="320" font-family="Arial, sans-serif" font-size="44" fill="#171717">Merge, split, compress and convert PDFs</text>
  <text x="108" y="400" font-family="Arial, sans-serif" font-size="32" fill="#525252">Free. Runs in your browser. Files never leave your device.</text>
  <text x="108" y="520" font-family="Arial, sans-serif" font-size="30" fill="#525252">oriz.in/tools/files/pdf</text>
</svg>`;
await sharp(Buffer.from(og)).png().toFile(join(pub, 'og-default.png'));
console.log('Generated favicon.svg, icons/pwa-*.png and og-default.png in public/');
