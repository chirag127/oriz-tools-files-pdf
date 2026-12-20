---
okf_version: "0.3"
title: oriz-pdf knowledge
description: Durable notes for the Oriz PDF tools served at oriz.in/tools/files/pdf/.
license: "AGPL-3.0-or-later"
---

# oriz-pdf knowledge

- [decisions.md](decisions.md): why the tools are built on @cantoo/pdf-lib, pdf.js and fflate
  instead of forking an app (2026-12-10), with the license and activity comparison.
- Stack: Astro 7.4.14 static with `base: '/tools/files/pdf'`, React 19 islands, shadcn/ui default look
  (light and dark), @vite-pwa/astro 2.0.5, one Cloudflare Worker with static assets only.
- Serving: `scripts/postbuild.ts` copies `dist/` to `dist-worker/tools/files/pdf/`, so the workers.dev preview
  uses the same `/tools/files/pdf/` paths as the future `oriz.in/tools/files/pdf/*` route. No route on oriz.in yet
  (oriz.in is still the old Pages project `oriz-app`).
- Analytics (owner decision 2026-12-20): Cloudflare Web Analytics only, added at deploy time by
  oriz-site `scripts/deploy.mjs`. The site itself loads no analytics, ads or consent banner: no GA4,
  Clarity, PostHog or AdSense. `pnpm check:trackers` (after build) and `tests/unit/no-trackers.test.ts`
  guard this.
- Commands and folder contract: `../AGENTS.md`.
