import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyActiveUserSession } from '../_lib/auth.js';
import { assertSameOrigin, sendJson } from '../_lib/http.js';
import {
  getAppOrigin,
  getStripePortalConfigId,
  isStripeConfigured,
  stripeRequest,
} from '../_lib/stripe.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  if (!assertSameOrigin(req, res)) return;

  if (!isStripeConfigured()) {
    sendJson(res, 503, { error: 'Stripe billing is not yet active on this server.' });
    return;
  }

  try {
    const user = await verifyActiveUserSession(req, res);
    if (!user) {
      sendJson(res, 401, { error: 'Not authenticated.' });
      return;
    }

    if (!user.stripeCustomerId) {
      sendJson(res, 400, {
        error: 'No Stripe subscription found for this account yet.',
      });
      return;
    }

    const origin = getAppOrigin(req);
    const portalSession = await stripeRequest<{ url?: string }>(
      'POST',
      '/billing_portal/sessions',
      {
        customer: user.stripeCustomerId,
        configuration: getStripePortalConfigId(),
        return_url: `${origin}/#app`,
      }
    );

    if (!portalSession.url) {
      sendJson(res, 502, { error: 'Could not open billing portal.' });
      return;
    }

    sendJson(res, 200, { url: portalSession.url });
  } catch (err) {
    console.error('[api/billing/portal] Error:', err);
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Could not open billing portal.',
    });
  }
}
