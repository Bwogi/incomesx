import crypto from 'node:crypto';
import type { VercelRequest } from '@vercel/node';
import { getPool } from './db.js';

const STRIPE_API_BASE = 'https://api.stripe.com/v1';
const DEFAULT_MONTHLY_PRICE_ID = 'price_1UqKZEEsylmxmYSsdgYdLZdj';
const DEFAULT_ANNUAL_PRICE_ID = 'price_1UqKZFEsylmxmYSsVWPyDojl';
const DEFAULT_PORTAL_CONFIG_ID = 'bpc_1UqJGWEsylmxmYSsAoJkHUxS';

export type PlanInterval = 'monthly' | 'annual';

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function getStripeSecretKey(): string {
  const raw = process.env.STRIPE_SECRET_KEY?.trim() ?? '';
  const cleaned = raw
    .replace(/^['"]|['"]$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim();
  if (!cleaned) {
    throw new Error('Stripe billing is not configured yet (missing STRIPE_SECRET_KEY).');
  }
  if (cleaned.startsWith('pk_')) {
    throw new Error(
      'STRIPE_SECRET_KEY is set to a Publishable Key (pk_...). Replace it in Vercel with your Stripe Secret Key (sk_live_... or rk_live_...).'
    );
  }
  if (cleaned.startsWith('whsec_')) {
    throw new Error(
      'STRIPE_SECRET_KEY is set to a Webhook Secret (whsec_...). Replace it in Vercel with your Stripe Secret Key (sk_live_... or rk_live_...).'
    );
  }
  if (cleaned.includes('•') || cleaned.includes('*')) {
    throw new Error(
      'STRIPE_SECRET_KEY contains masked characters. Reveal/create the full secret key (sk_live_... or rk_live_...) in Stripe Dashboard before pasting into Vercel.'
    );
  }
  return cleaned;
}

export function getStripeWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) {
    throw new Error('Stripe webhook secret is not configured (missing STRIPE_WEBHOOK_SECRET).');
  }
  return secret;
}

export function getStripePriceId(plan: PlanInterval): string {
  if (plan === 'annual') {
    return process.env.STRIPE_PRICE_ANNUAL?.trim() || DEFAULT_ANNUAL_PRICE_ID;
  }
  return process.env.STRIPE_PRICE_MONTHLY?.trim() || DEFAULT_MONTHLY_PRICE_ID;
}

export function getStripePortalConfigId(): string {
  return process.env.STRIPE_PORTAL_CONFIGURATION_ID?.trim() || DEFAULT_PORTAL_CONFIG_ID;
}

export function resolvePlanIntervalFromPriceId(priceId: string | null | undefined): PlanInterval | null {
  if (!priceId) return null;
  if (priceId === getStripePriceId('annual')) return 'annual';
  if (priceId === getStripePriceId('monthly')) return 'monthly';
  return null;
}

/**
 * Encodes nested objects/arrays into Stripe's x-www-form-urlencoded bracket notation.
 */
export function encodeStripeForm(params: Record<string, unknown>, prefix = ''): URLSearchParams {
  const out = new URLSearchParams();

  function appendValue(key: string, value: unknown): void {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      value.forEach((item, idx) => appendValue(`${key}[${idx}]`, item));
      return;
    }
    if (typeof value === 'object') {
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        appendValue(`${key}[${k}]`, v);
      }
      return;
    }
    out.append(key, String(value));
  }

  for (const [k, v] of Object.entries(params)) {
    appendValue(prefix ? `${prefix}[${k}]` : k, v);
  }
  return out;
}

export async function stripeRequest<T = Record<string, unknown>>(
  method: 'GET' | 'POST',
  path: string,
  params?: Record<string, unknown>,
  idempotencyKey?: string
): Promise<T> {
  const apiKey = getStripeSecretKey();
  let url = `${STRIPE_API_BASE}${path}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    'Stripe-Version': '2025-02-24.acacia',
  };
  if (idempotencyKey) {
    headers['Idempotency-Key'] = idempotencyKey;
  }

  let body: string | undefined;
  if (method === 'GET' && params) {
    const qs = encodeStripeForm(params).toString();
    if (qs) url += (url.includes('?') ? '&' : '?') + qs;
  } else if (method === 'POST' && params) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = encodeStripeForm(params).toString();
  }

  const response = await fetch(url, { method, headers, body });
  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    const errObj = parsed.error as { message?: string } | undefined;
    throw new Error(errObj?.message || `Stripe API error (${response.status})`);
  }

  return parsed as T;
}

/**
 * Verifies a Stripe webhook signature header (HMAC-SHA256 + ±5 min replay protection).
 */
export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  webhookSecret: string,
  toleranceSeconds = 300,
  nowEpochSeconds = Math.floor(Date.now() / 1000)
): boolean {
  if (!signatureHeader || !webhookSecret) return false;

  let timestamp = 0;
  const signatures: string[] = [];

  for (const part of signatureHeader.split(',')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key === 't') {
      const parsed = Number.parseInt(val, 10);
      if (Number.isFinite(parsed) && parsed > 0) timestamp = parsed;
    } else if (key === 'v1' && val) {
      signatures.push(val);
    }
  }

  if (!timestamp || signatures.length === 0) return false;
  if (Math.abs(nowEpochSeconds - timestamp) > toleranceSeconds) return false;

  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(`${timestamp}.${rawBody}`, 'utf8')
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  for (const sig of signatures) {
    const sigBuf = Buffer.from(sig, 'utf8');
    if (sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return true;
    }
  }
  return false;
}

/**
 * Reads the unparsed UTF-8 raw body from a Vercel/Node request stream for webhook HMAC verification.
 */
export async function readRawBody(req: VercelRequest): Promise<string> {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

export function getAppOrigin(req: VercelRequest): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');

  const forwardedHost =
    typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0]?.trim()
      : '';
  const host = forwardedHost || (typeof req.headers.host === 'string' ? req.headers.host.trim() : '');
  const proto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0]?.trim()
      : host.startsWith('localhost')
        ? 'http'
        : 'https';

  if (host) return `${proto}://${host}`;
  return 'https://more2day.com';
}

export interface StripeSubscriptionObject {
  id: string;
  customer: string | { id: string };
  status: string;
  cancel_at_period_end?: boolean;
  current_period_end?: number;
  trial_end?: number | null;
  metadata?: Record<string, string>;
  items?: {
    data?: Array<{
      current_period_end?: number;
      price?: {
        id?: string;
        recurring?: { interval?: string };
      };
    }>;
  };
}

export function normalizeStripeStatus(raw: string | null | undefined): string {
  switch (raw) {
    case 'trialing':
    case 'active':
    case 'past_due':
    case 'canceled':
    case 'incomplete':
      return raw;
    case 'unpaid':
      return 'past_due';
    case 'incomplete_expired':
    case 'paused':
      return 'canceled';
    default:
      return 'free';
  }
}

/**
 * Persists a Stripe Subscription object cleanly onto the matching Postgres user row.
 */
export async function syncSubscriptionToDb(
  sub: StripeSubscriptionObject,
  fallbackUserId?: string
): Promise<void> {
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id;
  const userId = sub.metadata?.userId || fallbackUserId || null;

  const firstItem = sub.items?.data?.[0];
  const priceId = firstItem?.price?.id;
  const intervalRaw = firstItem?.price?.recurring?.interval;
  const planInterval: PlanInterval | null =
    resolvePlanIntervalFromPriceId(priceId) ??
    (intervalRaw === 'year' ? 'annual' : intervalRaw === 'month' ? 'monthly' : null);

  const periodEndEpoch = sub.current_period_end ?? firstItem?.current_period_end ?? null;
  const periodEndIso =
    typeof periodEndEpoch === 'number' && Number.isFinite(periodEndEpoch) && periodEndEpoch > 0
      ? new Date(periodEndEpoch * 1000).toISOString()
      : null;

  const status = normalizeStripeStatus(sub.status);
  const cancelAtPeriodEnd = Boolean(sub.cancel_at_period_end);
  const usedTrial = status === 'trialing' || Boolean(sub.trial_end);

  const pool = getPool();

  if (userId) {
    await pool.query(
      `UPDATE users
       SET stripe_customer_id = COALESCE($2, stripe_customer_id),
           stripe_subscription_id = $3,
           subscription_status = $4,
           plan_interval = COALESCE($5, plan_interval),
           current_period_end = $6::timestamptz,
           cancel_at_period_end = $7,
           trial_used = trial_used OR $8
       WHERE id = $1`,
      [
        userId,
        customerId ?? null,
        sub.id,
        status,
        planInterval,
        periodEndIso,
        cancelAtPeriodEnd,
        usedTrial,
      ]
    );
    return;
  }

  if (customerId) {
    await pool.query(
      `UPDATE users
       SET stripe_subscription_id = $2,
           subscription_status = $3,
           plan_interval = COALESCE($4, plan_interval),
           current_period_end = $5::timestamptz,
           cancel_at_period_end = $6,
           trial_used = trial_used OR $7
       WHERE stripe_customer_id = $1`,
      [
        customerId,
        sub.id,
        status,
        planInterval,
        periodEndIso,
        cancelAtPeriodEnd,
        usedTrial,
      ]
    );
  }
}
