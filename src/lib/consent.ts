// Consent state and flag-gated loaders for GA4, Microsoft Clarity, and PostHog.
// Cloudflare Web Analytics is cookieless and loaded in AnalyticsHead.astro.
// GA4 and Clarity load only after consent; PostHog loads on app (tool) pages only after consent.

export interface ConsentChoice {
  readonly analytics: boolean;
  readonly behaviour: boolean;
  readonly product: boolean;
  readonly updatedAt: string;
}

const STORAGE_KEY = 'oriz_consent_v1';

export function isGpcEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl);
}

export function readConsent(): ConsentChoice | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentChoice>;
    if (
      typeof parsed.analytics !== 'boolean' ||
      typeof parsed.behaviour !== 'boolean' ||
      typeof parsed.product !== 'boolean'
    ) {
      return null;
    }
    return {
      analytics: parsed.analytics,
      behaviour: parsed.behaviour,
      product: parsed.product,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return null;
  }
}

export function saveConsent(choice: Omit<ConsentChoice, 'updatedAt'>): ConsentChoice {
  const full: ConsentChoice = { ...choice, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(full));
  } catch {
    // Ignore storage errors in private or restricted browsers.
  }
  return full;
}

export interface AnalyticsConfig {
  readonly gaId?: string;
  readonly clarityId?: string;
  readonly posthogKey?: string;
  readonly posthogHost?: string;
  readonly isAppPage: boolean;
}

let gaLoaded = false;
let clarityLoaded = false;
let posthogLoaded = false;

export function applyConsent(choice: ConsentChoice, config: AnalyticsConfig): void {
  const win = window as Window & {
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
    posthog?: { init?: (key: string, opts: Record<string, unknown>) => void };
  };

  if (config.gaId) {
    const status = choice.analytics ? 'granted' : 'denied';
    win.gtag?.('consent', 'update', {
      analytics_storage: status,
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    if (choice.analytics && !gaLoaded) {
      gaLoaded = true;
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.gaId)}`;
      document.head.appendChild(script);
      win.gtag?.('js', new Date());
      win.gtag?.('config', config.gaId, { anonymize_ip: true });
    }
  }

  if (config.clarityId && choice.behaviour && !clarityLoaded) {
    clarityLoaded = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${encodeURIComponent(config.clarityId)}`;
    document.head.appendChild(script);
  }

  if (config.isAppPage && config.posthogKey && choice.product && !posthogLoaded) {
    posthogLoaded = true;
    const host = config.posthogHost || 'https://us.i.posthog.com';
    const script = document.createElement('script');
    script.async = true;
    script.src = `${host.replace(/\/+$/, '')}/static/array.js`;
    script.onload = () => {
      win.posthog?.init?.(config.posthogKey ?? '', {
        api_host: host,
        person_profiles: 'identified_only',
      });
    };
    document.head.appendChild(script);
  }
}
