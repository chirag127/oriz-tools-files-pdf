// Checks one built HTML page against the shared Oriz shell (owner decision 2026-12-20): kit header with no
// pill buttons, kit sidebar, kit page frame, kit footer with the AGPL-3.0-or-later line and the Cookies link,
// kit link cards where the page has a link grid, nothing sticky, and no "MIT" license wording.

export interface ShellCheckOptions {
  /** The page has a link grid, so it must use kit link cards. */
  readonly requireCards?: boolean;
  /** aria-label of the site sidebar. */
  readonly sidebarLabel?: string;
}

function between(html: string, open: RegExp, close: string): string {
  const start = html.search(open);
  if (start < 0) return '';
  const end = html.indexOf(close, start);
  return end < 0 ? html.slice(start) : html.slice(start, end + close.length);
}

/** Visible text: scripts, styles and tags removed. */
export function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
}

export function findShellProblems(html: string, options: ShellCheckOptions = {}): string[] {
  const { requireCards = false, sidebarLabel = 'PDF tools' } = options;
  const problems: string[] = [];
  const header = between(html, /<header\b[^>]*data-oriz-header/, '</header>');
  if (!header) problems.push('no kit header (data-oriz-header)');
  else if (/rounded-full/.test(header)) problems.push('header uses rounded-full (pill) classes');
  if (!html.includes('data-oriz-frame-grid')) problems.push('no kit page frame (data-oriz-frame-grid)');
  if (!new RegExp(`<nav aria-label="${sidebarLabel}"[^>]*border-r`).test(html)) {
    problems.push(`no kit sidebar (nav "${sidebarLabel}")`);
  }
  const footer = between(html, /<footer\b/, '</footer>');
  if (!footer) problems.push('no footer');
  else {
    if (!footer.includes('AGPL-3.0-or-later')) problems.push('footer does not say AGPL-3.0-or-later');
    if (!/>\s*Cookies\s*</.test(footer)) problems.push('footer has no "Cookies" legal link');
    if (/Cookie policy/i.test(footer)) problems.push('footer still says "Cookie policy"');
  }
  if (/class="[^"]*\bsticky\b/.test(html)) problems.push('a sticky class is present');
  if (/\bMIT\b/.test(visibleText(html))) problems.push('page text still says MIT');
  if (requireCards && !html.includes('group/card')) problems.push('link grid does not use kit LinkCard');
  return problems;
}
