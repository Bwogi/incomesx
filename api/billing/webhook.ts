import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ensureSchema } from '../_lib/db.js';
import { sendJson } from '../_lib/http.js';
import {
  getStripeWebhookSecret,
  isStripeConfigured,
  readRawBody,
  stripeRequest,
  syncSubscriptionToDb,
  verifyStripeWebhookSignature,
  type StripeSubscriptionObject,
} from '../_lib/stripe.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

interface StripeWebhookEvent {
  id: string;
  type: string;
  data?: {
    object?: Record<string, unknown>;
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  let webhookSecret: string;
  try {
    webhookSecret = getStripeWebhookSecret();
  } catch {
    sendJson(res, 503, { error: 'Webhook secret not configured.' });
    return;
  }

  const rawBody = await readRawBody(req);
  const sigHeader =
    typeof req.headers['stripe-signature'] === 'string'
      ? req.headers['stripe-signature']
      : undefined;

  if (!verifyStripeWebhookSignature(rawBody, sigHeader, webhookSecret)) {
    sendJson(res, 400, { error: 'Invalid Stripe webhook signature.' });
    return;
  }

  let event: StripeWebhookEvent;
  try {
    event = JSON.parse(rawBody) as StripeWebhookEvent;
  } catch {
    sendJson(res, 400, { error: 'Malformed webhook JSON payload.' });
    return;
  }

  try {
    await ensureSchema();
    const obj = event.data?.object ?? {};

    switch (event.type) {
      case 'checkout.session.completed': {
        const subscriptionId = typeof obj.subscription === 'string' ? obj.subscription : null;
        const clientUserId =
          typeof obj.client_reference_id === 'string'
            ? obj.client_reference_id
            : typeof (obj.metadata as Record<string, unknown> | undefined)?.userId === 'string'
              ? String((obj.metadata as Record<string, unknown>).userId)
              : undefined;

        if (subscriptionId && isStripeConfigured()) {
          const sub = await stripeRequest<StripeSubscriptionObject>(
            'GET',
            `/subscriptions/${encodeURIComponent(subscriptionId)}`
          );
          await syncSubscriptionToDb(sub, clientUserId);
        }
        break;
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = obj as unknown as StripeSubscriptionObject;
        if (typeof sub.id === 'string') {
          await syncSubscriptionToDb(sub);
        }
        break;
      }

      case 'invoice.paid':
      case 'invoice.payment_failed': {
        const subscriptionId = typeof obj.subscription === 'string' ? obj.subscription : null;
        if (subscriptionId && isStripeConfigured()) {
          const sub = await stripeRequest<StripeSubscriptionObject>(
            'GET',
            `/subscriptions/${encodeURIComponent(subscriptionId)}`
          );
          await syncSubscriptionToDb(sub);
        }
        break;
      }

      default:
        // Ignore unhandled event types cleanly with 200 OK
        break;
    }

    sendJson(res, 200, { received: true });
  } catch (err) {
    console.error('[api/billing/webhook] Processing error:', err);
    sendJson(res, 500, { error: 'Webhook processing failed.' });
  }
}
