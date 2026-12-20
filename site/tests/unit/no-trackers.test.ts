import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { findTrackers } from '../../scripts/tracker-scan';

const temps: string[] = [];
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('findTrackers', () => {
  it('flags GA4, gtag(), Clarity, PostHog, AdSense and banner markup', () => {
    const dir = mkdtempSync(join(tmpdir(), 'oriz-pdf-trackers-'));
    temps.push(dir);
    mkdirSync(join(dir, '_astro'));
    writeFileSync(
      join(dir, 'index.html'),
      '<script src="https://www.googletagmanager.com/gtag/js?id=G-X"></script><button data-consent-accept>',
    );
    writeFileSync(
      join(dir, '_astro', 'a.js'),
      'gtag("js");s.src="https://www.clarity.ms/tag/x";posthog.init();',
    );
    writeFileSync(join(dir, '_astro', 'b.js'), 'window.adsbygoogle=[];');
    const names = new Set(findTrackers(dir).map((hit) => hit.name));
    expect([...names].sort()).toEqual(
      [
        'Google Tag Manager / GA4 script',
        'gtag() call',
        'Microsoft Clarity',
        'PostHog',
        'Google AdSense',
        'consent banner markup',
      ].sort(),
    );
  });

  it('passes clean HTML that only has the Cloudflare beacon', () => {
    const dir = mkdtempSync(join(tmpdir(), 'oriz-pdf-trackers-'));
    temps.push(dir);
    writeFileSync(
      join(dir, 'index.html'),
      '<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon="{}"></script>',
    );
    expect(findTrackers(dir)).toEqual([]);
  });
});

describe('site source', () => {
  it('loads no GA4, Clarity, PostHog, AdSense or consent banner', () => {
    expect(findTrackers(resolve(process.cwd(), 'src'))).toEqual([]);
  });
});
