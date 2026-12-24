import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyActiveUserSession } from '../_lib/auth.js';
import { assertSameOrigin, parseJsonBody, sendJson } from '../_lib/http.js';
import {
  isStripeConfigured,
  stripeRequest,
  syncSubscriptionToDb,
  type StripeSubscriptionObject,
} from '../_lib/stripe.js';

interface VerifySessionBody {
  sessionId?: string;
}

interface CheckoutSessionExpanded {
  id: string;
  client_reference_id?: string | null;
  customer?: string | { id: string } | null;
  subscription?: string | StripeSubscriptionObject | null;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!assertSameOrigin(req, res)) return;

  if (!isStripeConfigured()) {
    sendJson(res, 503, { error: 'Stripe billing is not yet configured.' });
    return;
  }

  try {
    const user = await verifyActiveUserSession(req, res);
    if (!user) {
      sendJson(res, 401, { error: 'Not authenticated.' });
      return;
    }

    const body = parseJsonBody<VerifySessionBody>(req);
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!sessionId || !/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId)) {
      sendJson(res, 400, { error: 'Invalid checkout session ID.' });
      return;
    }

    const checkoutSession = await stripeRequest<CheckoutSessionExpanded>(
      'GET',
      `/checkout/sessions/${encodeURIComponent(sessionId)}`,
      { expand: ['subscription'] }
    );

    const sessionCustomerId =
      typeof checkoutSession.customer === 'string'
        ? checkoutSession.customer
        : checkoutSession.customer?.id;

    const ownsSession =
      checkoutSession.client_reference_id === user.id ||
      (Boolean(user.stripeCustomerId) && sessionCustomerId === user.stripeCustomerId);

    if (!ownsSession) {
      sendJson(res, 403, { error: 'Checkout session does not belong to this account.' });
      return;
    }

    if (checkoutSession.subscription && typeof checkoutSession.subscription === 'object') {
      await syncSubscriptionToDb(checkoutSession.subscription, user.id);
    } else if (typeof checkoutSession.subscription === 'string') {
      const sub = await stripeRequest<StripeSubscriptionObject>(
        'GET',
        `/subscriptions/${encodeURIComponent(checkoutSession.subscription)}`
      );
      await syncSubscriptionToDb(sub, user.id);
    }

    const refreshed = await verifyActiveUserSession(req, res);
    sendJson(res, 200, {
      ok: true,
      billing: refreshed?.billing ?? user.billing,
    });
  } catch (err) {
    console.error('[api/billing/verify-session] Error:', err);
    sendJson(res, 500, { error: 'Could not verify subscription status.' });
  }
}
