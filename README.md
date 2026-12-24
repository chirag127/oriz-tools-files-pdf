# Oriz PDF

Free PDF tools that run entirely in your browser. Your files never leave your device.

Live (coming): <https://oriz.in/tools/files/pdf/>

## Tools

- **Merge PDF**: join two or more PDFs in any order.
- **Split PDF**: by page ranges, every page, or every N pages. Download all as a ZIP.
- **Compress PDF**: lossless rewrite with metadata removal, or strong JPEG re-encoding for scans.
- **PDF to Images**: PNG, JPEG or WebP at 72 to 144 DPI, single files or a ZIP.
- **Images to PDF**: JPG, PNG and WebP on A4, US Letter or image-sized pages.

Installable as a PWA and usable offline after the first visit.

## Stack

Astro (static) with React islands and shadcn/ui, deployed as a Cloudflare Worker with static
assets. PDF work uses [pdf-lib (cantoo fork)](https://github.com/cantoo-scribe/pdf-lib) (MIT),
[PDF.js](https://github.com/mozilla/pdf.js) (Apache-2.0) and [fflate](https://github.com/101arrowz/fflate) (MIT).
Why no fork of an existing toolkit: [okf/decisions.md](okf/decisions.md).

## Develop

Run from `site/` with Node and pnpm versions specified in `site/package.json`.

```bash
cd site
pnpm install --frozen-lockfile
pnpm run dev
```

Checks (after dependencies are installed):

```bash
pnpm run build
pnpm run test
pnpm run lint
pnpm run check:budget
pnpm run test:e2e
```

Compression removes document info by default. Uncheck **Remove document info**
to preserve title, author, subject, keywords, creator, producer, and document dates
in either lossless or strong mode. This option concerns document info fields, not
all possible confidential content within a PDF.

## License

MIT
