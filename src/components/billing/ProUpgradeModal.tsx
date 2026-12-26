import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Crown,
  Download,
  ExternalLink,
  Landmark,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import {
  createBillingPortalSession,
  createCheckoutSession,
  type AuthUser,
  type PlanInterval,
} from '../../lib/api';
import { trackFunnelEvent } from '../../lib/analytics';
import { BrandLogo } from '../ui/BrandLogo';

interface ProUpgradeModalProps {
  isOpen: boolean;
  reason?: string | null;
  initialPlan?: PlanInterval;
  user: AuthUser | null;
  onClose: () => void;
  onRequireAuth: (plan: PlanInterval) => void;
}

const PRO_BENEFITS = [
  {
    icon: Cloud,
    title: 'Multi-Device Cloud Sync',
    desc: 'Instant encrypted Postgres sync across iPhone, Android, and desktop.',
  },
  {
    icon: Landmark,
    title: 'Tax Set-Aside & Net-Floor Mode',
    desc: 'Auto-calculate 15%–30% tax reserves and track daily minimums after gas & fees.',
  },
  {
    icon: Target,
    title: 'Unlimited “Earning For” Milestones',
    desc: 'Track Rent, Debt Payoff, Emergency Fund, and up to 12 real-life targets at once.',
  },
  {
    icon: Download,
    title: 'Tax-Ready CSV Report Exports',
    desc: 'Download full Weekly & Monthly spreadsheets with Gross, Expenses, Net, and Tax columns.',
  },
] as const;

export function ProUpgradeModal({
  isOpen,
  reason,
  initialPlan = 'annual',
  user,
  onClose,
  onRequireAuth,
}: ProUpgradeModalProps) {
  const [plan, setPlan] = useState<PlanInterval>(initialPlan);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    setPlan(initialPlan);
    setErrorMsg('');
    setBusy(false);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onCloseRef.current();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, initialPlan]);

  if (!isOpen) return null;

  const isPro = Boolean(user?.billing?.isPro || user?.isAdmin);
  const trialEligible = user ? user.billing?.trialEligible !== false : true;

  async function handleStartCheckout() {
    setErrorMsg('');
    trackFunnelEvent('pro_checkout_start');
    if (!user) {
      onRequireAuth(plan);
      return;
    }

    setBusy(true);
    try {
      const { url } = await createCheckoutSession(plan);
      window.location.assign(url);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not open Stripe Checkout. Please try again.'
      );
      setBusy(false);
    }
  }

  async function handleOpenPortal() {
    setErrorMsg('');
    setBusy(true);
    try {
      const { url } = await createBillingPortalSession();
      window.location.assign(url);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not open billing portal. Please try again.'
      );
      setBusy(false);
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0D111C]/70 px-3.5 pt-8 pb-6 backdrop-blur-xs sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-upgrade-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="surface-card w-full max-w-lg rounded-[28px] border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#262E43] dark:bg-[#171C2B]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#1D2437] shadow-sm dark:ring-1 dark:ring-white/10">
              <BrandLogo className="h-9 w-9" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="pro-upgrade-title"
                  className="text-lg font-extrabold tracking-tight text-[#161B2E] dark:text-[#F2F5FA]"
                >
                  more2day Pro
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F9E6BE] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#8A5300] dark:bg-[#3A3122] dark:text-[#F7CE76]">
                  <Crown className="h-3 w-3" />
                  {trialEligible ? '7-Day Free Trial' : 'Pro'}
                </span>
              </div>
              <p className="text-xs text-[#64708A] dark:text-[#8E9AB2]">
                Core daily tracking stays free forever. Upgrade for sync, tax &amp; goals.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F5F8] text-[#4C5870] transition hover:bg-[#E7EBF2] dark:bg-[#1F2537] dark:text-[#A0ADC6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Contextual Reason Pill */}
        {reason && !isPro && (
          <div className="mt-4 rounded-2xl border border-[#B4E4E5]/80 bg-[#E9F8F8]/70 px-3.5 py-2.5 text-xs font-semibold text-[#155E63] dark:border-[#274B52] dark:bg-[#193338]/80 dark:text-[#8CE3CB]">
            Unlock <strong>{reason}</strong> with more2day Pro
            {trialEligible ? ' — try free for 7 days, cancel anytime.' : '.'}
          </div>
        )}

        {/* Feature Checklist */}
        <ul className="mt-4 space-y-2.5">
          {PRO_BENEFITS.map(({ icon: Icon, title, desc }) => (
            <li
              key={title}
              className="flex items-start gap-3 rounded-2xl bg-[#F8F9FC] p-3 dark:border dark:border-[#242B40] dark:bg-[#131826]"
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#D9F2EC] text-[#11684E] dark:bg-[#193338] dark:text-[#8CE3CB]">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#161B2E] dark:text-[#F2F5FA]">{title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#64708A] dark:text-[#8E9AB2]">
                  {desc}
                </p>
              </div>
            </li>
          ))}
        </ul>

        {/* Plan Selector (Monthly vs Annual) */}
        {!isPro && (
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPlan('annual')}
              className={`relative rounded-2xl border p-3.5 text-left transition ${
                plan === 'annual'
                  ? 'border-[#1E2438] bg-[#1E2438] text-white shadow-sm dark:border-[#8CE3CB] dark:bg-[#193338] dark:text-[#F2F5FA]'
                  : 'border-slate-200/90 bg-[#F5F7FA] text-[#161B2E] hover:bg-[#ECEFF5] dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#F2F5FA]'
              }`}
            >
              <span className="inline-flex rounded-full bg-[#8CE3CB] px-2 py-0.5 text-[10px] font-extrabold text-[#141926]">
                Save 34%
              </span>
              <p className="mt-1.5 text-xl font-extrabold tabular-nums">
                $79
                <span className="text-xs font-semibold opacity-75">/year</span>
              </p>
              <p className="mt-0.5 text-[11px] opacity-80">Just $6.58/month</p>
            </button>

            <button
              type="button"
              onClick={() => setPlan('monthly')}
              className={`rounded-2xl border p-3.5 text-left transition ${
                plan === 'monthly'
                  ? 'border-[#1E2438] bg-[#1E2438] text-white shadow-sm dark:border-[#8CE3CB] dark:bg-[#193338] dark:text-[#F2F5FA]'
                  : 'border-slate-200/90 bg-[#F5F7FA] text-[#161B2E] hover:bg-[#ECEFF5] dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#F2F5FA]'
              }`}
            >
              <span className="inline-flex rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-[#4C5870] dark:bg-white/10 dark:text-[#A0ADC6]">
                Flexible
              </span>
              <p className="mt-1.5 text-xl font-extrabold tabular-nums">
                $9.99
                <span className="text-xs font-semibold opacity-75">/month</span>
              </p>
              <p className="mt-0.5 text-[11px] opacity-80">Cancel anytime</p>
            </button>
          </div>
        )}

        {errorMsg && (
          <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/12 dark:text-rose-300">
            {errorMsg}
          </p>
        )}

        {/* Primary Action */}
        <div className="mt-5 space-y-2.5">
          {isPro ? (
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#E6F7F4] py-2.5 text-xs font-bold text-[#11684E] dark:bg-[#193338] dark:text-[#8CE3CB]">
                <Check className="h-4 w-4" />
                Your account already has more2day Pro unlocked!
              </div>
              {user?.billing?.hasStripeCustomer && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleOpenPortal()}
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-[#F5F7FA] px-5 text-xs font-semibold text-[#161B2E] transition hover:bg-[#ECEFF5] disabled:opacity-50 dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#F2F5FA]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {busy ? 'Opening Stripe Portal…' : 'Manage Billing & Invoices'}
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStartCheckout()}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1E2438] px-6 text-sm font-semibold text-white shadow-md transition hover:bg-[#2B334E] active:scale-[0.99] disabled:opacity-60 dark:bg-[#8CE3CB] dark:text-[#141926] dark:hover:bg-[#76D8BD]"
            >
              <Crown className="h-4 w-4" />
              <span>
                {busy
                  ? 'Redirecting to Stripe…'
                  : !user
                    ? `Sign in & ${trialEligible ? 'Start 7-Day Free Trial' : 'Upgrade to Pro'}`
                    : trialEligible
                      ? `Start 7-Day Free Trial (${plan === 'annual' ? '$79/yr' : '$9.99/mo'} after)`
                      : `Upgrade to Pro (${plan === 'annual' ? '$79/yr' : '$9.99/mo'})`}
              </span>
            </button>
          )}

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#7B879E] dark:text-[#7E8BA3]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1B7A7E] dark:text-[#8CE3CB]" />
            Secured by Stripe · 1-click cancel in Customer Portal anytime
          </p>
        </div>
      </div>
    </div>
  );
}
