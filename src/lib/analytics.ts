export type FunnelEventName =
  | 'landing_view'
  | 'app_launch'
  | 'onboarding_complete'
  | 'first_log'
  | 'signup'
  | 'pro_modal_open'
  | 'pro_checkout_start'
  | 'in_app_copy_link';

export type InAppBrowserId =
  | ''
  | 'tiktok'
  | 'instagram'
  | 'facebook'
  | 'snapchat'
  | 'linkedin'
  | 'twitter';

export interface AttributionContext {
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  referrerHost: string;
  inAppBrowser: InAppBrowserId;
}

const VISITOR_ID_KEY = 'more2day_vid_v1';
const ATTRIBUTION_KEY = 'more2day_utm_v1';
const SENT_ONCE_PREFIX = 'more2day_ev_';
const SESSION_SENT_PREFIX = 'more2day_sev_';

const IN_APP_BROWSER_LABELS: Record<Exclude<InAppBrowserId, ''>, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  facebook: 'Facebook',
  snapchat: 'Snapchat',
  linkedin: 'LinkedIn',
  twitter: 'X',
};

export function getInAppBrowserLabel(id: InAppBrowserId): string {
  return id ? IN_APP_BROWSER_LABELS[id] : '';
}

/**
 * Detects major social in-app WebViews where localStorage is isolated from
 * Safari/Chrome and PWA installation ("Add to Home Screen") is unavailable.
 */
export function detectInAppBrowser(userAgent: string): InAppBrowserId {
  const ua = userAgent || '';
  if (/(BytedanceWebview|musical_ly|TikTok|ByteLocale|Trill)/i.test(ua)) return 'tiktok';
  if (/Instagram/i.test(ua)) return 'instagram';
  if (/(FBAN|FBAV|FB_IAB)/i.test(ua)) return 'facebook';
  if (/Snapchat/i.test(ua)) return 'snapchat';
  if (/LinkedInApp/i.test(ua)) return 'linkedin';
  if (/Twitter/i.test(ua)) return 'twitter';
  return '';
}

function cleanParam(value: string | null, maxLen: number): string {
  if (!value) return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._:/-]/g, '')
    .slice(0, maxLen);
}

function inferSourceFromHost(host: string): string {
  const h = host.toLowerCase();
  if (!h) return '';
  if (h.includes('tiktok.com')) return 'tiktok';
  if (h.includes('instagram.com') || h === 'l.instagram.com') return 'instagram';
  if (h.includes('facebook.com') || h.includes('fb.com') || h === 'l.facebook.com' || h === 'lm.facebook.com') return 'facebook';
  if (h.includes('youtube.com') || h === 'youtu.be') return 'youtube';
  if (h === 't.co' || h.includes('twitter.com') || h.includes('x.com')) return 'x';
  if (h.includes('reddit.com') || h === 'redd.it') return 'reddit';
  if (h.includes('google.')) return 'google';
  if (h.includes('bing.com')) return 'bing';
  if (h.includes('odelabs.io')) return 'odelabs';
  return h.replace(/^www\./, '').slice(0, 48);
}

export function parseAttribution(
  search: string,
  referrer: string,
  userAgent: string,
  currentHost = ''
): AttributionContext {
  const params = new URLSearchParams(search || '');
  const inAppBrowser = detectInAppBrowser(userAgent);

  let referrerHost = '';
  if (referrer) {
    try {
      const parsed = new URL(referrer);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
      const normalizedCurrent = currentHost.toLowerCase().replace(/^www\./, '');
      if (host && host !== normalizedCurrent) {
        referrerHost = host.slice(0, 80);
      }
    } catch {
      // Ignore invalid referrer URLs
    }
  }

  const explicitSource = cleanParam(params.get('utm_source') || params.get('ref'), 48);
  const utmMedium = cleanParam(params.get('utm_medium'), 48);
  const utmCampaign = cleanParam(params.get('utm_campaign'), 64);

  const utmSource =
    explicitSource ||
    (inAppBrowser ? inAppBrowser : '') ||
    inferSourceFromHost(referrerHost) ||
    'direct';

  return {
    utmSource,
    utmMedium,
    utmCampaign,
    referrerHost,
    inAppBrowser,
  };
}

function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_ID_KEY, generated);
    return generated;
  } catch {
    return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

/**
 * Captures and persists first-touch UTM / referrer attribution for this visitor.
 * If the current load includes explicit UTM parameters, it updates the stored source.
 */
export function getAttributionContext(): AttributionContext {
  if (typeof window === 'undefined') {
    return {
      utmSource: 'direct',
      utmMedium: '',
      utmCampaign: '',
      referrerHost: '',
      inAppBrowser: '',
    };
  }

  const live = parseAttribution(
    window.location.search,
    document.referrer,
    navigator.userAgent,
    window.location.hostname
  );

  const hasExplicitUtm = new URLSearchParams(window.location.search).has('utm_source') ||
    new URLSearchParams(window.location.search).has('ref');

  try {
    const rawStored = window.localStorage.getItem(ATTRIBUTION_KEY);
    if (rawStored && !hasExplicitUtm) {
      const stored = JSON.parse(rawStored) as Partial<AttributionContext>;
      const merged: AttributionContext = {
        utmSource:
          stored.utmSource && stored.utmSource !== 'direct'
            ? stored.utmSource
            : live.utmSource,
        utmMedium: stored.utmMedium || live.utmMedium,
        utmCampaign: stored.utmCampaign || live.utmCampaign,
        referrerHost: stored.referrerHost || live.referrerHost,
        inAppBrowser: live.inAppBrowser || stored.inAppBrowser || '',
      };
      window.localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(merged));
      return merged;
    }
    window.localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(live));
  } catch {
    // Storage restricted (e.g. private browsing) — continue with live context
  }

  return live;
}

const ONCE_PER_VISITOR_EVENTS = new Set<FunnelEventName>([
  'onboarding_complete',
  'first_log',
  'signup',
]);

const ONCE_PER_SESSION_EVENTS = new Set<FunnelEventName>([
  'landing_view',
  'app_launch',
]);

/**
 * Fire-and-forget funnel event recorder. Never throws or blocks UI interactions.
 */
export function trackFunnelEvent(eventName: FunnelEventName): void {
  if (typeof window === 'undefined') return;
  // Avoid recording automated tests or local dev noise into production metrics
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return;
  }

  try {
    if (ONCE_PER_VISITOR_EVENTS.has(eventName)) {
      const key = `${SENT_ONCE_PREFIX}${eventName}`;
      if (window.localStorage.getItem(key) === '1') return;
      window.localStorage.setItem(key, '1');
    } else if (ONCE_PER_SESSION_EVENTS.has(eventName)) {
      const key = `${SESSION_SENT_PREFIX}${eventName}`;
      if (window.sessionStorage.getItem(key) === '1') return;
      window.sessionStorage.setItem(key, '1');
    }
  } catch {
    // Ignore storage quota / privacy errors
  }

  const visitorId = getOrCreateVisitorId();
  if (!visitorId) return;

  const attribution = getAttributionContext();
  const payload = JSON.stringify({
    eventName,
    visitorId,
    utmSource: attribution.utmSource,
    utmMedium: attribution.utmMedium,
    utmCampaign: attribution.utmCampaign,
    referrerHost: attribution.referrerHost,
    inAppBrowser: attribution.inAppBrowser,
  });

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      const queued = navigator.sendBeacon('/api/analytics/event', blob);
      if (queued) return;
    }
  } catch {
    // Fall back to keepalive fetch
  }

  void fetch('/api/analytics/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: true,
    credentials: 'same-origin',
  }).catch(() => {
    // Non-blocking analytics failure is intentionally ignored
  });
}
