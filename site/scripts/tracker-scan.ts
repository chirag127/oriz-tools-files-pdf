// Finds third-party tracker and consent-banner code in a folder (owner decision 2026-12-20: Cloudflare
// Web Analytics only, no GA4, no consent or cookie banner). The Cloudflare beacon is added at deploy time
// by oriz-site, so neither the source nor the build output should load any analytics or ads.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export const TRACKER_PATTERNS: readonly { readonly name: string; readonly pattern: RegExp }[] = [
  { name: 'Google Tag Manager / GA4 script', pattern: /googletagmanager\.com/ },
  { name: 'gtag() call', pattern: /\bgtag\(/ },
  { name: 'GA dataLayer', pattern: /\bdataLayer\b/ },
  { name: 'Microsoft Clarity', pattern: /clarity\.ms/ },
  { name: 'PostHog', pattern: /posthog/i },
  { name: 'Google AdSense', pattern: /adsbygoogle|googlesyndication\.com/ },
  { name: 'consent banner markup', pattern: /data-consent|consent-banner|oriz_consent_v1/ },
];

const SCANNED = /\.(html|js|mjs|ts|tsx|astro)$/;

export interface TrackerHit {
  readonly file: string;
  readonly name: string;
}

export function findTrackers(dir: string): TrackerHit[] {
  if (!existsSync(dir)) throw new Error(`Missing folder: ${dir}`);
  const hits: TrackerHit[] = [];
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!SCANNED.test(entry.name)) continue;
      const text = readFileSync(full, 'utf8');
      for (const { name, pattern } of TRACKER_PATTERNS) {
        if (pattern.test(text)) hits.push({ file: relative(dir, full).replaceAll('\\', '/'), name });
      }
    }
  };
  walk(dir);
  return hits;
}
