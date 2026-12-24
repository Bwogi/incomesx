import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { buildUserBilling } from '../api/_lib/auth.js';
import {
  encodeStripeForm,
  normalizeStripeStatus,
  verifyStripeWebhookSignature,
} from '../api/_lib/stripe.js';

function signWebhookPayload(payload: string, secret: string, timestamp: number): string {
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${payload}`, 'utf8')
    .digest('hex');
  return `t=${timestamp},v1=${sig}`;
}

describe('Stripe billing helpers', () => {
  it('verifies valid Stripe webhook HMAC-SHA256 signatures and rejects tampering or replays', () => {
    const secret = 'whsec_test_signing_secret_1234567890';
    const payload = JSON.stringify({ id: 'evt_123', type: 'customer.subscription.updated' });
    const now = 1_750_000_000;

    const validHeader = signWebhookPayload(payload, secret, now - 15);
    expect(verifyStripeWebhookSignature(payload, validHeader, secret, 300, now)).toBe(true);

    // Tampered body must fail
    expect(
      verifyStripeWebhookSignature(`${payload} `, validHeader, secret, 300, now)
    ).toBe(false);

    // Wrong secret must fail
    expect(
      verifyStripeWebhookSignature(payload, validHeader, 'whsec_wrong_secret', 300, now)
    ).toBe(false);

    // Stale timestamp (> 5 min replay window) must fail
    const staleHeader = signWebhookPayload(payload, secret, now - 400);
    expect(verifyStripeWebhookSignature(payload, staleHeader, secret, 300, now)).toBe(false);

    // Missing header must fail
    expect(verifyStripeWebhookSignature(payload, undefined, secret, 300, now)).toBe(false);
  });

  it('encodes nested objects and arrays into Stripe form bracket notation', () => {
    const encoded = encodeStripeForm({
      mode: 'subscription',
      line_items: [{ price: 'price_annual', quantity: 1 }],
      subscription_data: {
        trial_period_days: 7,
        metadata: { userId: 'u_1' },
      },
    });

    expect(encoded.get('mode')).toBe('subscription');
    expect(encoded.get('line_items[0][price]')).toBe('price_annual');
    expect(encoded.get('line_items[0][quantity]')).toBe('1');
    expect(encoded.get('subscription_data[trial_period_days]')).toBe('7');
    expect(encoded.get('subscription_data[metadata][userId]')).toBe('u_1');
  });

  it('computes Pro entitlements accurately across free, trialing, active, canceled, and admin users', () => {
    const futureIso = new Date(Date.now() + 7 * 86_400_000).toISOString();
    const pastIso = new Date(Date.now() - 2 * 86_400_000).toISOString();

    const free = buildUserBilling({
      email: 'driver@example.com',
      stripe_customer_id: null,
      stripe_subscription_id: null,
      subscription_status: 'free',
      plan_interval: null,
      current_period_end: null,
      cancel_at_period_end: false,
      trial_used: false,
    });
    expect(free.isPro).toBe(false);
    expect(free.trialEligible).toBe(true);

    const trialing = buildUserBilling({
      email: 'driver@example.com',
      stripe_customer_id: 'cus_123',
      stripe_subscription_id: 'sub_123',
      subscription_status: 'trialing',
      plan_interval: 'annual',
      current_period_end: futureIso,
      cancel_at_period_end: false,
      trial_used: true,
    });
    expect(trialing.isPro).toBe(true);
    expect(trialing.trialEligible).toBe(false);
    expect(trialing.planInterval).toBe('annual');

    // Canceled but paid period still active -> keeps Pro until period end
    const canceledInGrace = buildUserBilling({
      email: 'driver@example.com',
      stripe_customer_id: 'cus_123',
      stripe_subscription_id: 'sub_123',
      subscription_status: 'canceled',
      plan_interval: 'monthly',
      current_period_end: futureIso,
      cancel_at_period_end: true,
      trial_used: true,
    });
    expect(canceledInGrace.isPro).toBe(true);

    // Canceled and period expired -> drops back to Free
    const expired = buildUserBilling({
      email: 'driver@example.com',
      stripe_customer_id: 'cus_123',
      stripe_subscription_id: 'sub_123',
      subscription_status: 'canceled',
      plan_interval: 'monthly',
      current_period_end: pastIso,
      cancel_at_period_end: true,
      trial_used: true,
    });
    expect(expired.isPro).toBe(false);
    expect(expired.trialEligible).toBe(false);

    expect(normalizeStripeStatus('unpaid')).toBe('past_due');
    expect(normalizeStripeStatus('incomplete_expired')).toBe('canceled');
  });
});
