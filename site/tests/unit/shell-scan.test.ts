import { describe, expect, it } from 'vitest';
import { findShellProblems, visibleText } from '../../scripts/shell-scan';

const header = '<header data-oriz-header class="border-b"><a class="rounded-[0.5rem]">PDF</a></header>';
const sidebar = '<nav aria-label="PDF tools" class="hidden w-56 shrink-0 border-r p-3 md:block"></nav>';
const frame = '<div data-oriz-frame-grid class="mx-auto"></div>';
const card = '<a href="/x/" class="group/card flex rounded-xl border">Merge PDF</a>';
const footer =
  '<footer><a href="/legal/cookies/">Cookies</a><p>Open source under <a>AGPL-3.0-or-later</a></p></footer>';
const good = `<body>${header}${sidebar}${frame}${card}${footer}</body>`;

describe('findShellProblems', () => {
  it('passes a page built on the kit shell', () => {
    expect(findShellProblems(good, { requireCards: true })).toEqual([]);
  });

  it('flags the old shell: pills, no sidebar or frame, MIT, cookie policy, sticky, home-made cards', () => {
    const old =
      '<header data-oriz-header class="sticky top-0"><a class="rounded-full border">Tools</a></header>' +
      '<a class="rounded-lg border p-4">Merge PDF</a>' +
      '<footer><a>Cookie policy</a><p>Source code (MIT)</p></footer>';
    expect(findShellProblems(old, { requireCards: true })).toEqual([
      'header uses rounded-full (pill) classes',
      'no kit page frame (data-oriz-frame-grid)',
      'no kit sidebar (nav "PDF tools")',
      'footer does not say AGPL-3.0-or-later',
      'footer has no "Cookies" legal link',
      'footer still says "Cookie policy"',
      'a sticky class is present',
      'page text still says MIT',
      'link grid does not use kit LinkCard',
    ]);
  });

  it('flags MIT wording outside the footer, but not inside scripts', () => {
    expect(
      findShellProblems(good.replace('</body>', '<p>free software under the MIT license</p></body>')),
    ).toEqual(['page text still says MIT']);
    expect(visibleText('<script>"MIT"</script><p>ok</p>').trim()).toBe('ok');
  });
});
