# oriz-pdf

Free browser-only PDF tools at `oriz.in/tools/files/pdf/`. Astro static site with React islands and
shadcn/ui (default look). Files never leave the device.

## Commands

| Job | Command | Healthy output |
| --- | --- | --- |
| Install | `pnpm install --frozen-lockfile` | `added N packages` |
| Build | `ORIZ_PATH_PREFIX=tools/files/pdf pnpm build` | `dist-worker OK: 99/18000 files, 0 oversized, 0 .map leaks` |
| Typecheck | `pnpm typecheck` | `0 errors, 0 warnings, 0 hints` |
| Lint | `pnpm lint` | `Checked 35 files ... No fixes applied.` |
| Unit tests | `pnpm test` | `Tests 34 passed (34)` |
| E2E tests | `pnpm test:e2e` (after build) | `10 passed` |
| Speed budget | `pnpm check:budget` (after build) | `Budget OK (limit 100 KB gzip per page)` |
| No trackers | `pnpm check:trackers` (after build) | `Tracker check OK: 0 hits ...` |
| Kit shell | `pnpm check:shell` (after build) | `Shell check OK: 20 pages use the kit header, sidebar, frame, cards and footer` |
| Deploy preview | `pnpm run deploy` | `https://oriz-pdf.<subdomain>.workers.dev` |

## Layout

- `src/lib/`: pure processing (`pdf-ops.ts`, `pdf-utils.ts`, `options.ts`, `image-utils.ts`),
  browser-only helpers (`browser.ts`), tool catalogue with how-to steps and FAQs (`tools.ts`).
- `src/components/tools/`: one React island per tool. `src/components/ui/`: shadcn components (not linted).
- `src/pages/<tool>/index.astro`: each page = tool, how-to, FAQ, related tools, HowTo/FAQ JSON-LD.
- `scripts/`: pdf.js asset copy, postbuild layout for the Worker, budget check, icon generator.
- `tests/unit/`: Vitest on processing functions. `tests/e2e/`: one Playwright test per tool plus axe.

## Rules

- No GA4, Clarity, PostHog, AdSense or consent banner (owner 2026-12-20). Cloudflare Web Analytics is
  added at deploy time by oriz-site, so the site loads no analytics itself.
- Heavy libraries (pdf-lib, pdf.js, fflate) load only via `import()`; keep each page under 100 KB gzip JS.
- Only permissive licenses (MIT, Apache-2.0, BSD, ISC, MPL). No AGPL or GPL code.
- Deploy to workers.dev only. Do not add routes on oriz.in until the owner switches the domain.
- Knowledge notes: `okf/index.md`.
