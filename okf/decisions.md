---
type: Reference
title: "PDF toolkit decision (decision r18, round 7 q23 to q27)"
description: "Why oriz-pdf is built on permissive PDF libraries instead of forking an existing browser PDF toolkit."
tags: [pdf, licensing, architecture, decision]
generated: { by: "omp/gemini-4-carbon", at: "2026-12-22T20:00:00Z" }
sources:
  - id: gh-api
    resource: https://api.github.com/repos/
    title: GitHub REST API repository data (license, stars, last push), queried 2026-12-10
  - id: npm
    resource: https://registry.npmjs.org/
    title: npm registry package versions and licenses, queried 2026-12-10
stale_after: 2027-06-10
---

# PDF toolkit decision (decision r18, round 7 q23 to q27)

Date: 2026-12-10.

## Decision

Build on libraries. Do not fork an app.

- `@cantoo/pdf-lib` 2.11.1 (MIT) for merge, split, lossless compress and images to PDF.
- `pdfjs-dist` 6.5.438 (Apache-2.0) for page rendering (PDF to images, strong compress).
- `fflate` 0.8.4 (MIT) for ZIP downloads.
- Own code reused from `chirag127/oriz-in` `src/tools/files/` (MIT, same owner).
- Next candidate: `@neslinesli93/qpdf-wasm` 0.3.1 (ISC, qpdf is Apache-2.0) for
  encrypt, decrypt, linearize and real stream recompression.

## Why not fork

- The best browser-only app, BentoPDF, is AGPL-3.0. It changed from Apache-2.0
  on 2025-10-25 (commit "Change Licence to AGPL v3"). The Apache fork
  `goodtab/bentopdf` predates that change but has not been pushed since 2025-10-16.
- The permissive apps are small or tied to other stacks: pdkef is Preact plus
  Vercel functions; fizzdoc is a 96-tool Vite app (207 MB repo) without shadcn/ui;
  iHatePDF has an Express server, so it is not browser-only.
- The site needs Astro + React islands + shadcn/ui and a 100 KB JS budget.
  Adapting any of these apps costs more than wiring the three libraries.
- MuPDF.js, CoherentPDF.js and Ghostscript WASM are AGPL-3.0, so they are excluded.

## Apps compared (GitHub API, 2026-12-10)[^gh-api]

| Repo | License | Stars | Last push | Notes |
| --- | --- | --- | --- | --- |
| [alam00000/bentopdf](https://github.com/alam00000/bentopdf) | AGPL-3.0 | 16,663 | 2026-12-09 | Most complete browser toolkit. Excluded by license. |
| [Stirling-Tools/Stirling-PDF](https://github.com/Stirling-Tools/Stirling-PDF) | NOASSERTION | 98,541 | 2026-12-10 | Java server app, not browser-only. |
| [goodtab/bentopdf](https://github.com/goodtab/bentopdf) | Apache-2.0 (LICENSE file) | 470 | 2025-10-16 | Pre-relicense fork, stale. |
| [kingrishabdugar/fizzdoc](https://github.com/kingrishabdugar/fizzdoc) | Apache-2.0 | 49 | 2026-12-08 | 96 tools (PDF, video, photo), Vite, about 400 commits. |
| [cu-sanjay/iHatePDF](https://github.com/cu-sanjay/iHatePDF) | MIT | 46 | 2026-08-01 | Has a server folder (Express, Drizzle). |
| [shlomsh/pdkef](https://github.com/shlomsh/pdkef) | MIT | 9 | 2026-12-09 | Astro + Preact, @cantoo/pdf-lib, Vercel functions. |
| [Kavyansh-55/ConvertOcean](https://github.com/Kavyansh-55/ConvertOcean) | MIT | 4 | 2026-12-01 | 67 converters, Astro, few PDF edit tools. |
| [amdnaji/mnshor](https://github.com/amdnaji/mnshor) | MIT | 2 | 2026-12-08 | C# solution, not a web fit. |
| [TechArcanist/open-source-pdf](https://github.com/TechArcanist/open-source-pdf) | MIT | 0 | 2026-12-09 | About 19 commits, no package.json. |
| [Saint-Pedro/PDF](https://github.com/Saint-Pedro/PDF) | AGPL-3.0 | 0 | 2026-11-03 | Excluded by license. |

## Libraries compared (GitHub API and npm, 2026-12-10)[^gh-api][^npm]

| Library | License | Stars | Last push | Use |
| --- | --- | --- | --- | --- |
| [mozilla/pdf.js](https://github.com/mozilla/pdf.js) (`pdfjs-dist` 6.5.438) | Apache-2.0 | 54,269 | 2026-12-10 | Rendering. 132 KB gzip main, 379 KB gzip worker, lazy. |
| [Hopding/pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1 | MIT | 8,719 | 2024-07-17 | Unmaintained upstream. |
| [cantoo-scribe/pdf-lib](https://github.com/cantoo-scribe/pdf-lib) (`@cantoo/pdf-lib` 2.11.1) | MIT | 373 | 2026-11-18 | Maintained fork. Used. 243 KB gzip, lazy. |
| [parallax/jsPDF](https://github.com/parallax/jsPDF) | MIT | 31,322 | 2026-12-06 | Generation only, cannot edit existing PDFs. |
| [qpdf/qpdf](https://github.com/qpdf/qpdf) | Apache-2.0 | 5,652 | 2026-12-05 | Via `@neslinesli93/qpdf-wasm` (ISC, 40 stars, 1.38 MB). Next step. |
| [pdfcpu/pdfcpu](https://github.com/pdfcpu/pdfcpu) | Apache-2.0 | 8,940 | 2026-11-02 | Go; needs an own WASM build. |
| [ArtifexSoftware/mupdf.js](https://github.com/ArtifexSoftware/mupdf.js) | AGPL-3.0 | 615 | 2026-07-01 | Excluded. |
| [coherentgraphics/coherentpdf.js](https://github.com/coherentgraphics/coherentpdf.js) | AGPL-3.0 | 52 | 2026-12-09 | Excluded. |
| `fflate` 0.8.4 | MIT | n/a | n/a | ZIP export. |

## Bundle budget

Tool pages load about 95 KB gzip of JS before user action (React runtime 65 KB,
shadcn/radix shared 20 KB, tool code 2 KB). pdf-lib, pdf.js and fflate load
only through `import()` when a tool runs. `npm run check:budget` enforces 100 KB.

[^gh-api]: GitHub REST API repository data, queried 2026-12-10.
[^npm]: npm registry, queried 2026-12-10.
