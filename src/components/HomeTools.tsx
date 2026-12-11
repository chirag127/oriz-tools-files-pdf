import {
  ArrowRightIcon,
  FileImageIcon,
  FilePlusIcon,
  LayersIcon,
  Minimize2Icon,
  ScissorsIcon,
  SearchIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

export interface HomeTool {
  readonly slug: string;
  readonly name: string;
  readonly tagline: string;
  readonly href: string;
  readonly icon: 'layers' | 'scissors' | 'minimize' | 'image' | 'file-plus';
  readonly category: string;
  readonly keywords: string;
}

const icons = {
  layers: LayersIcon,
  scissors: ScissorsIcon,
  minimize: Minimize2Icon,
  image: FileImageIcon,
  'file-plus': FilePlusIcon,
} as const;

const tints: Record<string, string> = {
  Organize: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  Optimize: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  Convert: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
};

const RECENT_KEY = 'oriz-pdf-recent';

function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function rememberTool(slug: string): void {
  try {
    const next = [slug, ...readRecent().filter((s) => s !== slug)].slice(0, 4);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: recent tools are a convenience only.
  }
}

export default function HomeTools({ tools }: { tools: readonly HomeTool[] }) {
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRecent(readRecent());
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      if ((event.key === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !typing)) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      tools.filter(
        (t) => !q || `${t.name} ${t.tagline} ${t.keywords} ${t.category}`.toLowerCase().includes(q),
      ),
    [tools, q],
  );
  const categories = [...new Set(tools.map((t) => t.category))];
  const recentTools = recent
    .map((s) => tools.find((t) => t.slug === s))
    .filter((t): t is HomeTool => Boolean(t));

  return (
    <div className="space-y-8">
      <div className="relative mx-auto max-w-xl">
        <label htmlFor="tool-search" className="sr-only">
          Search PDF tools
        </label>
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id="tool-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tools, for example join or shrink"
          className="h-12 w-full rounded-xl border bg-background pr-16 pl-12 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 rounded border bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground sm:block">
          Ctrl K
        </kbd>
      </div>

      {recentTools.length > 0 && !q && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">Recent:</span>
          {recentTools.map((t) => (
            <a
              key={t.slug}
              href={t.href}
              className="inline-flex h-9 items-center rounded-md border bg-background px-3 text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {t.name}
            </a>
          ))}
        </div>
      )}

      {filtered.length === 0 && (
        <p className="text-center text-base text-muted-foreground" role="status">
          No tool matches "{query}". Try merge, split, compress or images.
        </p>
      )}

      {categories.map((category) => {
        const items = filtered.filter((t) => t.category === category);
        if (items.length === 0) return null;
        return (
          <section key={category} aria-labelledby={`cat-${category}`} className="space-y-3">
            <h2
              id={`cat-${category}`}
              className="text-sm font-semibold tracking-wide text-muted-foreground uppercase"
            >
              {category} <span className="font-normal">({items.length})</span>
            </h2>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {items.map((tool) => {
                const Icon = icons[tool.icon];
                return (
                  <li key={tool.slug}>
                    <a
                      href={tool.href}
                      onClick={() => rememberTool(tool.slug)}
                      className="group relative flex h-full flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:p-5"
                    >
                      <span
                        className={`grid size-11 place-items-center rounded-lg ${tints[tool.category] ?? 'bg-muted'}`}
                      >
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="text-base font-semibold sm:text-lg">{tool.name}</span>
                      <span className="hidden text-base leading-relaxed text-foreground/80 sm:block">
                        {tool.tagline}
                      </span>
                      <ArrowRightIcon
                        className="absolute right-4 bottom-4 hidden size-5 opacity-0 transition group-hover:opacity-100 sm:block"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
