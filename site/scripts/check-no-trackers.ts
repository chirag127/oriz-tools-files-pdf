// After build: fail if any built HTML or JS loads GA4, Clarity, PostHog, AdSense or a consent banner.
import { resolve } from 'node:path';
import { findTrackers } from './tracker-scan.ts';

const dist = resolve(process.cwd(), process.argv[2] ?? 'dist');
const hits = findTrackers(dist);
if (hits.length > 0) {
  console.error(hits.map((hit) => `${hit.name}: ${hit.file}`).join('\n'));
  console.error(`Tracker check FAILED: ${hits.length} hit(s) in ${dist}`);
  process.exit(1);
}
console.log('Tracker check OK: 0 hits (no GA4, Clarity, PostHog, AdSense or consent banner)');
