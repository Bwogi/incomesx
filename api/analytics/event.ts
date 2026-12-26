import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema, getPool } from '../_lib/db.js';
import { assertSameOrigin, parseJsonBody, sendJson } from '../_lib/http.js';

const ALLOWED_EVENTS = new Set([
  'landing_view',
  'app_launch',
  'onboarding_complete',
  'first_log',
  'signup',
  'pro_modal_open',
  'pro_checkout_start',
  'in_app_copy_link',
]);

function sanitizeToken(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._:/-]/g, '')
    .slice(0, maxLen);
  return cleaned || fallback;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  if (!assertSameOrigin(req, res)) {
    return;
  }

  const body = parseJsonBody<Record<string, unknown>>(req);
  if (!body) {
    sendJson(res, 400, { error: 'Invalid payload.' });
    return;
  }

  const eventName = typeof body.eventName === 'string' ? body.eventName.trim() : '';
  if (!ALLOWED_EVENTS.has(eventName)) {
    sendJson(res, 400, { error: 'Unsupported event.' });
    return;
  }

  const visitorId = sanitizeToken(body.visitorId, 64);
  if (!visitorId || visitorId.length < 8) {
    sendJson(res, 400, { error: 'Invalid visitorId.' });
    return;
  }

  const utmSource = sanitizeToken(body.utmSource, 48, 'direct');
  const utmMedium = sanitizeToken(body.utmMedium, 48, '');
  const utmCampaign = sanitizeToken(body.utmCampaign, 64, '');
  const referrerHost = sanitizeToken(body.referrerHost, 80, '');
  const inAppBrowser = sanitizeToken(body.inAppBrowser, 32, '');

  try {
    await ensureSchema();
    await getPool().query(
      `
      INSERT INTO funnel_events (
        event_name,
        visitor_id,
        utm_source,
        utm_medium,
        utm_campaign,
        referrer_host,
        in_app_browser
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      `,
      [eventName, visitorId, utmSource, utmMedium, utmCampaign, referrerHost, inAppBrowser]
    );

    sendJson(res, 200, { ok: true });
  } catch (err) {
    console.error('[api/analytics/event] Error:', err);
    sendJson(res, 500, { error: 'Could not record analytics event.' });
  }
}
