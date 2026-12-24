import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyActiveUserSession } from '../_lib/auth.js';
import { getPool } from '../_lib/db.js';
import { assertSameOrigin, parseJsonBody, sendJson } from '../_lib/http.js';
import {
  getAppOrigin,
  getStripePriceId,
  isStripeConfigured,
  stripeRequest,
  type PlanInterval,
} from '../_lib/stripe.js';

interface CheckoutBody {
  plan?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!assertSameOrigin(req, res)) return;

  if (!isStripeConfigured()) {
    sendJson(res, 503, {
      error: 'Stripe billing is not yet active on this server. Add STRIPE_SECRET_KEY in Vercel.',
    });
    return;
  }

  try {
    const user = await verifyActiveUserSession(req, res);
    if (!user) {
      sendJson(res, 401, { error: 'Please sign in before upgrading to more2day Pro.' });
      return;
    }

    const body = parseJsonBody<CheckoutBody>(req);
    const plan: PlanInterval = body?.plan === 'monthly' ? 'monthly' : 'annual';
    const priceId = getStripePriceId(plan);

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const created = await stripeRequest<{ id: string }>('POST', '/customers', {
        email: user.email,
        ...(user.displayName ? { name: user.displayName } : {}),
        metadata: { userId: user.id, app: 'more2day' },
      });
      customerId = created.id;
      await getPool().query('UPDATE users SET stripe_customer_id = $1 WHERE id = $2', [
        customerId,
        user.id,
      ]);
    }

    const origin = getAppOrigin(req);
    const subscriptionData: Record<string, unknown> = {
      metadata: {
        userId: user.id,
        plan,
        app: 'more2day',
      },
    };
    if (user.billing.trialEligible) {
      subscriptionData.trial_period_days = 7;
    }

    const session = await stripeRequest<{ id: string; url?: string }>(
      'POST',
      '/checkout/sessions',
      {
        mode: 'subscription',
        customer: customerId,
        client_reference_id: user.id,
        payment_method_collection: 'always',
        automatic_tax: { enabled: true },
        customer_update: { address: 'auto' },
        line_items: [{ price: priceId, quantity: 1 }],
        allow_promotion_codes: true,
        subscription_data: subscriptionData,
        metadata: { userId: user.id, plan, app: 'more2day' },
        success_url: `${origin}/?billing=success&session_id={CHECKOUT_SESSION_ID}#app`,
        cancel_url: `${origin}/?billing=cancelled#app`,
      }
    );

    if (!session.url) {
      sendJson(res, 502, { error: 'Could not create Stripe Checkout session.' });
      return;
    }

    sendJson(res, 200, { url: session.url, sessionId: session.id });
  } catch (err) {
    console.error('[api/billing/checkout] Error:', err);
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Could not start checkout. Please try again.',
    });
  }
}
