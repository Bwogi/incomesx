import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CalendarRange,
  Check,
  Crown,
  Fuel,
  LayoutGrid,
  Lock,
  Moon,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
} from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';
import type { AuthUser, PlanInterval } from '../../lib/api';
import { formatCurrency } from '../../lib/dates';
import { BrandLogo } from '../ui/BrandLogo';
import { ProgressRing } from '../ui/ProgressRing';

interface LandingPageProps {
  theme: ThemeMode;
  currency: string;
  initialDailyMinimum: number;
  hasExistingData: boolean;
  user: AuthUser | null;
  onToggleTheme: () => void;
  onLaunchApp: (dailyMinimum?: number) => void;
  onOpenAuth: (mode?: 'login' | 'register', preferredDailyMinimum?: number) => void;
  onOpenProUpgrade: (reason?: string, initialPlan?: PlanInterval) => void;
  onOpenGuide: () => void;
}

const DAILY_OPTIONS = [150, 200, 300, 400, 500];

const MINI_BARS = [
  { label: 'M', height: 86, tone: 'hit' as const },
  { label: 'T', height: 56, tone: 'short' as const },
  { label: 'W', height: 78, tone: 'hit' as const },
  { label: 'T', height: 94, tone: 'hit' as const },
  { label: 'F', height: 76, tone: 'hit' as const },
  { label: 'S', height: 64, tone: 'today' as const },
  { label: 'S', height: 0, tone: 'off' as const },
];

export function LandingPage({
  theme,
  currency,
  initialDailyMinimum,
  hasExistingData,
  user,
  onToggleTheme,
  onLaunchApp,
  onOpenAuth,
  onOpenProUpgrade,
  onOpenGuide,
}: LandingPageProps) {
  const [selectedDaily, setSelectedDaily] = useState<number>(initialDailyMinimum || 300);
  const [billingCycle, setBillingCycle] = useState<PlanInterval>('annual');
  const isPro = Boolean(user?.billing?.isPro || user?.isAdmin);

  useEffect(() => {
    if (initialDailyMinimum > 0) {
      setSelectedDaily(initialDailyMinimum);
    }
  }, [initialDailyMinimum]);

  const weeklyGoal = selectedDaily * 6;
  const monthlyGoal = selectedDaily * 26;
  const sampleEarned = Math.round(weeklyGoal * 0.74);
  const sampleMissed = Math.round(selectedDaily * 0.25);
  const sampleSurplus = Math.round(selectedDaily * 0.35);
  const sampleNet = sampleSurplus - sampleMissed;

  // Realistic multi-source day breakdown (e.g. $150 day job + $100 Uber/delivery + $50 side/tips = $300)
  const dayJobShare = Math.round((selectedDaily * 0.5) / 5) * 5;
  const deliveryShare = Math.round((selectedDaily * 0.33) / 5) * 5;
  const otherShare = selectedDaily - dayJobShare - deliveryShare;
  const balanceAfterJob = selectedDaily - dayJobShare;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#F3F5F8] text-[#161B2E] transition-colors duration-200 dark:bg-[#0D111C] dark:text-[#F2F5FA]">
      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-[380px] max-w-4xl rounded-full bg-gradient-to-r from-[#8CE3CB]/30 via-[#93B4FF]/25 to-[#F9E6BE]/35 blur-3xl dark:from-[#8CE3CB]/12 dark:via-[#4F74C9]/15 dark:to-[#193338]/25"
      />

      {/* Floating Pill Header */}
      <header className="relative z-20 mx-auto w-full max-w-4xl px-3.5 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-6">
        <div className="flex items-center justify-between gap-2 rounded-full border border-white/80 bg-white/80 px-2.5 py-1.5 shadow-sm backdrop-blur-md sm:gap-3 sm:px-3 sm:py-2 dark:border-[#262E43] dark:bg-[#171C2B]/85">
          <div className="flex min-w-0 items-center gap-2 pl-0.5 sm:gap-2.5 sm:pl-1">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1D2437] dark:ring-1 dark:ring-white/10">
              <BrandLogo className="h-7 w-7" />
            </div>
            <span className="truncate text-sm font-extrabold tracking-tight">
              more2day
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() =>
                document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })
              }
              className="hidden h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold text-[#54607A] transition hover:bg-[#F5F7FA] hover:text-[#161B2E] sm:inline-flex dark:text-[#98A4BC] dark:hover:bg-[#1F2537] dark:hover:text-[#F2F5FA]"
            >
              <Crown className="h-3.5 w-3.5 text-amber-600 dark:text-[#F7CE76]" />
              <span>Pro</span>
            </button>

            {!user && (
              <button
                type="button"
                onClick={() => onOpenAuth('login', selectedDaily)}
                className="inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full border border-slate-200/90 bg-[#F5F7FA] px-2.5 text-xs font-semibold text-[#1E2438] transition hover:bg-slate-200/70 sm:h-9 sm:px-3.5 dark:border-[#303A54] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:hover:bg-[#2A334B]"
              >
                Sign in
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200/90 bg-[#F5F7FA] text-[#1E2438] transition hover:bg-slate-200/70 sm:h-9 sm:w-9 dark:border-[#303A54] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:hover:bg-[#2A334B]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => onLaunchApp()}
              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#1E2438] px-3 text-xs font-semibold text-white transition hover:bg-[#2B334E] sm:h-9 sm:gap-1.5 sm:px-4 dark:bg-[#8CE3CB] dark:text-[#141926] dark:hover:bg-[#76D8BD]"
            >
              <span className="sm:hidden">{hasExistingData || user ? 'Open' : 'Start'}</span>
              <span className="hidden sm:inline">
                {hasExistingData || user ? 'Open App' : 'Launch App'}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </header>

      {/* Centered Editorial Hero + Sleek App Showcase */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 py-5 sm:px-8 sm:py-6">
        {/* Centered Copy */}
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B4E4E5]/80 bg-white/85 px-3.5 py-1 text-xs font-semibold text-[#155E63] shadow-xs backdrop-blur-sm dark:border-[#274B52] dark:bg-[#193338]/85 dark:text-[#8CE3CB]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-[#8CE3CB]" />
            <span>Built for you · Win every day</span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
            Wouldn’t it be nice to make{' '}
            <span className="bg-gradient-to-r from-[#1B7A7E] to-[#3156A8] bg-clip-text text-transparent tabular-nums dark:from-[#8CE3CB] dark:to-[#93B4FF]">
              {formatCurrency(monthlyGoal, currency)}
            </span>{' '}
            this month?
          </h1>

          <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-[#54607A] sm:text-base dark:text-[#98A4BC]">
            Hit{' '}
            <strong className="font-semibold text-[#161B2E] tabular-nums dark:text-[#F2F5FA]">
              {formatCurrency(selectedDaily, currency)}/day
            </strong>{' '}
            × 6 days ({formatCurrency(weeklyGoal, currency)}/wk) — e.g.{' '}
            <strong className="font-semibold text-[#161B2E] tabular-nums dark:text-[#F2F5FA]">
              {formatCurrency(dayJobShare, currency)} day job
            </strong>{' '}
            +{' '}
            <strong className="font-semibold text-[#161B2E] tabular-nums dark:text-[#F2F5FA]">
              {formatCurrency(balanceAfterJob, currency)}
            </strong>{' '}
            from Uber, delivery, or side gigs. We track every missed dollar until your goal is
            covered.
          </p>

          {/* Above-the-Fold Interactive Target Picker */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold text-[#64708A] dark:text-[#8E9AB2]">
              Pick your daily floor:
            </span>
            {DAILY_OPTIONS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setSelectedDaily(amt)}
                className={`rounded-full px-3 py-1 text-xs font-bold tabular-nums transition ${
                  selectedDaily === amt
                    ? 'bg-[#1B7A7E] text-white shadow-xs dark:bg-[#8CE3CB] dark:text-[#141926]'
                    : 'border border-slate-200/80 bg-white/85 text-[#4C5870] hover:bg-white dark:border-[#2A3248] dark:bg-[#171C2B] dark:text-[#A0ADC6] dark:hover:bg-[#1F2537]'
                }`}
              >
                {formatCurrency(amt, currency)}/d
              </button>
            ))}
          </div>

          {/* Primary Action Pill + Zero-Friction Trust Line */}
          <div className="mt-5 flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => onLaunchApp(selectedDaily)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#1E2438] px-8 text-sm font-semibold text-white shadow-md transition hover:scale-[1.01] hover:bg-[#2B334E] active:scale-[0.99] dark:bg-[#8CE3CB] dark:text-[#141926] dark:hover:bg-[#76D8BD]"
            >
              <span>
                {hasExistingData
                  ? 'Open My Tracker'
                  : `Start my ${formatCurrency(selectedDaily, currency)}/day plan`}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#64708A] dark:text-[#8E9AB2]">
              <span className="inline-flex items-center gap-1">
                <Lock className="h-3 w-3 text-[#1B7A7E] dark:text-[#8CE3CB]" />
                No bank login required
              </span>
              <span>·</span>
              <span>Free forever</span>
              <span>·</span>
              <span>Ready in 15 seconds</span>
            </p>
          </div>
        </div>

        {/* Who It's Built For Identity Strip */}
        <p className="mt-5 text-center text-[11px] font-semibold tracking-wide text-[#7B879E] dark:text-[#7E8BA3]">
          Built for day-job + Uber · Lyft · DoorDash · Instacart · Tips · Freelance earners
        </p>

        {/* Sleek Live App Preview Frame (mirrors actual dashboard UI!) */}
        <div className="mt-6 w-full sm:mt-7">
          <div className="surface-card rounded-[28px] border border-slate-200/80 bg-white/95 p-3.5 shadow-xl backdrop-blur-sm sm:p-5 dark:border-[#262E43] dark:bg-[#171C2B]/95">
            {/* Interactive Goal Switcher Strip inside Showcase */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-[#242B40]">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-1.5 text-xs font-semibold text-[#64708A] dark:text-[#8E9AB2]">
                  Live preview · Pick your daily minimum
                </span>
              </div>

              <div className="flex flex-wrap gap-1">
                {DAILY_OPTIONS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSelectedDaily(amt)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums transition ${
                      selectedDaily === amt
                        ? 'bg-[#1E2438] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                        : 'bg-[#F3F5F8] text-[#4C5870] hover:bg-[#E7EBF2] dark:bg-[#1F2537] dark:text-[#A0ADC6] dark:hover:bg-[#29324A]'
                    }`}
                  >
                    {formatCurrency(amt, currency)}
                  </button>
                ))}
              </div>
            </div>

            {/* Mini App Shell: Slim Navy Rail + Pastel KPI Strip + Mini Chart */}
            <div className="flex gap-3.5 sm:gap-4">
              {/* Decorative Mini Navy Pill Sidebar (sm+) */}
              <div className="hidden w-12 shrink-0 flex-col items-center justify-between rounded-[24px] bg-[#22293F] py-3.5 sm:flex dark:bg-[#121725]">
                <div className="flex flex-col items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8CE3CB] text-[#182032]">
                    <LayoutGrid className="h-4 w-4" />
                  </div>
                  <BarChart3 className="h-4 w-4 text-[#8C98B5]" />
                  <CalendarRange className="h-4 w-4 text-[#8C98B5]" />
                </div>
                <Settings className="h-4 w-4 text-[#8C98B5]" />
              </div>

              {/* Preview Body */}
              <div className="min-w-0 flex-1 space-y-3">
                {/* 4 Pastel Tiles */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                  <div className="rounded-2xl bg-[#F9E6BE] p-3 dark:border dark:border-[#52452E] dark:bg-[#3A3122]">
                    <p className="text-[10px] font-medium text-[#5C5340] dark:text-[#C5B99E]">
                      Unmade
                    </p>
                    <p className="mt-1 text-lg font-bold text-rose-700 tabular-nums dark:text-rose-300">
                      -{formatCurrency(sampleMissed, currency)}
                    </p>
                    <p className="text-[10px] text-[#5C5340] dark:text-[#C5B99E]">1 missed day</p>
                  </div>

                  <div className="rounded-2xl bg-[#D7E3FA] p-3 dark:border dark:border-[#303E5E] dark:bg-[#20293E]">
                    <p className="text-[10px] font-medium text-[#354B7A] dark:text-[#A3B9E6]">
                      Monthly (26d)
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#161B2E] tabular-nums dark:text-[#F2F5FA]">
                      {formatCurrency(monthlyGoal, currency)}
                    </p>
                    <p className="text-[10px] text-[#354B7A] dark:text-[#A3B9E6]">Target pace</p>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 rounded-2xl bg-[#CCEFEF] p-3 dark:border dark:border-[#274B52] dark:bg-[#193338]">
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium text-[#155E63] dark:text-[#9FD3D7]">
                        Weekly (6d)
                      </p>
                      <p className="mt-1 truncate text-lg font-bold text-[#161B2E] tabular-nums dark:text-[#F2F5FA]">
                        {formatCurrency(sampleEarned, currency)}
                      </p>
                      <p className="text-[10px] text-[#155E63] tabular-nums dark:text-[#8CE3CB]">
                        / {formatCurrency(weeklyGoal, currency)}
                      </p>
                    </div>
                    <div className="hidden shrink-0 md:block">
                      <ProgressRing percent={74} label="74%" size={42} strokeWidth={4} />
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#DFEEC7] p-3 dark:border dark:border-[#364B33] dark:bg-[#243222]">
                    <p className="text-[10px] font-medium text-[#36522C] dark:text-[#A8CFA0]">
                      Net balance
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#11684E] tabular-nums dark:text-[#8CE3CB]">
                      {formatCurrency(sampleNet, currency, true)}
                    </p>
                    <p className="text-[10px] font-semibold text-[#11684E] dark:text-[#8CE3CB]">
                      ● Covered
                    </p>
                  </div>
                </div>

                {/* Realistic Daily Income Stack Example */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F5F7FA] px-3.5 py-2.5 text-[11px] dark:border dark:border-[#242B40] dark:bg-[#121725]">
                  <span className="font-semibold text-[#64708A] dark:text-[#8E9AB2]">
                    How a {formatCurrency(selectedDaily, currency)} day stacks up:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 font-semibold tabular-nums">
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[#161B2E] shadow-2xs dark:bg-[#1F2537] dark:text-[#F2F5FA]">
                      Day job {formatCurrency(dayJobShare, currency)}
                    </span>
                    <span className="text-[#8B97AE]">+</span>
                    <span className="rounded-full bg-[#E6F7F4] px-2.5 py-0.5 text-[#155E63] dark:bg-[#193338] dark:text-[#8CE3CB]">
                      Uber / Delivery {formatCurrency(deliveryShare, currency)}
                    </span>
                    <span className="text-[#8B97AE]">+</span>
                    <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[#3156A8] dark:bg-[#20293E] dark:text-[#93B4FF]">
                      Tips / Side {formatCurrency(otherShare, currency)}
                    </span>
                    <span className="text-[#8B97AE]">=</span>
                    <span className="font-bold text-[#11684E] dark:text-[#8CE3CB]">
                      {formatCurrency(selectedDaily, currency)}
                    </span>
                  </div>
                </div>

                {/* Compact 7-Day Bar Visualization */}
                <div className="rounded-2xl bg-[#F5F7FA] px-4 py-3 dark:border dark:border-[#242B40] dark:bg-[#121725]">
                  <div className="mb-2 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#161B2E] dark:text-[#F2F5FA]">
                      This week vs. {formatCurrency(selectedDaily, currency)}/day floor
                    </span>
                    <span className="font-medium text-[#64708A] dark:text-[#8E9AB2]">
                      5 / 6 days on track
                    </span>
                  </div>

                  <div className="relative flex h-16 items-end gap-2 pt-2">
                    <div
                      className="pointer-events-none absolute right-0 left-0 border-t border-dashed border-[#2C8E89]/70 dark:border-[#78DAC8]/70"
                      style={{ bottom: '70%' }}
                    />
                    {MINI_BARS.map((bar, idx) => (
                      <div
                        key={`${bar.label}-${idx}`}
                        className="flex h-full flex-1 flex-col items-center justify-end"
                      >
                        <div className="flex h-full w-full max-w-[34px] flex-col justify-end rounded-t-md bg-slate-200/50 dark:bg-[#1E2436]">
                          {bar.tone === 'short' && (
                            <div
                              className="w-full rounded-t-md border border-b-0 border-dashed border-rose-300 bg-rose-200/70 dark:border-rose-400/40 dark:bg-rose-500/20"
                              style={{ height: `${70 - bar.height}%` }}
                            />
                          )}
                          <div
                            className={`w-full ${
                              bar.tone === 'off'
                                ? 'bg-transparent'
                                : bar.tone === 'hit'
                                  ? 'rounded-t-md bg-[#3F949C] dark:bg-[#52BAC0]'
                                  : bar.tone === 'today'
                                    ? 'rounded-t-md bg-amber-400 dark:bg-amber-400/90'
                                    : 'bg-rose-500/85 dark:bg-rose-400/85'
                            }`}
                            style={{ height: `${bar.height}%` }}
                          />
                        </div>
                        <span className="mt-1 text-[10px] font-semibold text-[#64708A] dark:text-[#8E9AB2]">
                          {bar.tone === 'off' ? 'Off' : bar.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Step How It Works Flow */}
        <section className="mt-10 w-full sm:mt-12">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              {
                step: '1',
                title: 'Set your daily floor',
                desc: `Pick ${formatCurrency(selectedDaily, currency)}/day and your usual days off (0–6 days/week).`,
              },
              {
                step: '2',
                title: 'Log shifts in 3 seconds',
                desc: 'Tap in your day job, Uber/delivery shifts, tips, and optional gas or fees.',
              },
              {
                step: '3',
                title: 'Close every unmade dollar',
                desc: 'See your exact catch-up pace and recover slow days before the week ends.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="flex items-start gap-3 rounded-[22px] border border-slate-200/70 bg-white/80 p-4 dark:border-[#262E43] dark:bg-[#171C2B]/80"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1E2438] text-xs font-extrabold text-[#8CE3CB] dark:bg-[#8CE3CB] dark:text-[#141926]">
                  {item.step}
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                    {item.title}
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#64708A] dark:text-[#8E9AB2]">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Concise New Features Strip */}
        <section className="mt-6 w-full sm:mt-8">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="surface-card rounded-[22px] border border-slate-200/80 bg-white/90 p-4 dark:border-[#262E43] dark:bg-[#171C2B]/90">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F9E6BE] text-[#8A5300] dark:bg-[#3A3122] dark:text-[#F7CE76]">
                <Fuel className="h-4 w-4" />
              </div>
              <h2 className="mt-2.5 text-sm font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                Net Take-Home &amp; Tax
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#64708A] dark:text-[#8E9AB2]">
                Deduct gas, tolls, or fees in one tap and auto-estimate your tax set-aside.
              </p>
            </div>

            <div className="surface-card rounded-[22px] border border-slate-200/80 bg-white/90 p-4 dark:border-[#262E43] dark:bg-[#171C2B]/90">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#D7E3FA] text-[#2B4380] dark:bg-[#20293E] dark:text-[#93B4FF]">
                <Target className="h-4 w-4" />
              </div>
              <h2 className="mt-2.5 text-sm font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                “Earning For” Goals
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#64708A] dark:text-[#8E9AB2]">
                Pin Rent, Debt Payoff, or Savings targets and watch every shift fill the bar.
              </p>
            </div>

            <div className="surface-card rounded-[22px] border border-slate-200/80 bg-white/90 p-4 dark:border-[#262E43] dark:bg-[#171C2B]/90">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#CCEFEF] text-[#155E63] dark:bg-[#193338] dark:text-[#8CE3CB]">
                <BellRing className="h-4 w-4" />
              </div>
              <h2 className="mt-2.5 text-sm font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                Daily Catch-Up Nudges
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#64708A] dark:text-[#8E9AB2]">
                Evening alerts and phone calendar reminders whenever a balance remains today.
              </p>
            </div>

            <div className="surface-card rounded-[22px] border border-slate-200/80 bg-white/90 p-4 dark:border-[#262E43] dark:bg-[#171C2B]/90">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DFEEC7] text-[#36522C] dark:bg-[#243222] dark:text-[#A8CFA0]">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2 className="mt-2.5 text-sm font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                Insights &amp; Rollover
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#64708A] dark:text-[#8E9AB2]">
                See your strongest day, top gap-closing gig, and optional weekly shortfall rollover.
              </p>
            </div>
          </div>
        </section>

        {/* Clean Free vs. Pro Pricing Section */}
        <section id="pricing" className="mt-10 w-full scroll-mt-6 sm:mt-12">
          <div className="text-center">
            <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Free to start. Upgrade only when you want more.
            </h2>
            <p className="mt-1 text-xs text-[#64708A] sm:text-sm dark:text-[#8E9AB2]">
              The core daily tracker stays free forever — try more2day Pro free for 7 days anytime.
            </p>

            {/* Billing Cycle Toggle */}
            <div className="mt-4 inline-flex items-center rounded-full border border-slate-200/90 bg-white p-1 shadow-2xs dark:border-[#2A3248] dark:bg-[#171C2B]">
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  billingCycle === 'annual'
                    ? 'bg-[#1E2438] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                    : 'text-[#54607A] hover:text-[#161B2E] dark:text-[#98A4BC] dark:hover:text-white'
                }`}
              >
                <span>Annual</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                    billingCycle === 'annual'
                      ? 'bg-[#8CE3CB] text-[#141926] dark:bg-[#141926] dark:text-[#8CE3CB]'
                      : 'bg-[#E6F7F4] text-[#11684E] dark:bg-[#193338] dark:text-[#8CE3CB]'
                  }`}
                >
                  Save 34%
                </span>
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  billingCycle === 'monthly'
                    ? 'bg-[#1E2438] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                    : 'text-[#54607A] hover:text-[#161B2E] dark:text-[#98A4BC] dark:hover:text-white'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {/* Free Plan */}
            <div className="surface-card flex flex-col justify-between rounded-[24px] border border-slate-200/80 bg-white/95 p-5 sm:p-6 dark:border-[#262E43] dark:bg-[#171C2B]/95">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#161B2E] dark:text-[#F2F5FA]">
                    Free Forever
                  </span>
                  <span className="rounded-full bg-[#F3F5F8] px-2.5 py-0.5 text-[11px] font-bold text-[#54607A] dark:bg-[#1F2537] dark:text-[#98A4BC]">
                    No card needed
                  </span>
                </div>
                <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums">
                  {formatCurrency(0, currency)}
                  <span className="text-xs font-semibold text-[#64708A] dark:text-[#8E9AB2]">
                    {' '}
                    / forever
                  </span>
                </p>

                <ul className="mt-4 space-y-2 text-xs text-[#4C5870] dark:text-[#A0ADC6]">
                  {[
                    'Daily floor tracker, flexible days off & unmade balance math',
                    'Weekly & monthly reports + Plain-English Insights',
                    'Quick shift expenses, Daily Catch-Up Nudges & Weekly Rollover',
                    '1 “Earning For” milestone, Shareable Win Card & offline PWA',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1B7A7E] dark:text-[#8CE3CB]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onLaunchApp(selectedDaily)}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-slate-300/90 bg-[#F5F7FA] px-5 text-xs font-semibold text-[#161B2E] transition hover:bg-[#E7EBF2] dark:border-[#303A54] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:hover:bg-[#29324A]"
              >
                <span>{hasExistingData ? 'Open My Tracker' : 'Start Free Now'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Pro Plan */}
            <div className="surface-card relative flex flex-col justify-between rounded-[24px] border-2 border-[#1E2438] bg-gradient-to-br from-[#FFFDF7] via-white to-[#E9F8F8]/80 p-5 shadow-lg sm:p-6 dark:border-[#8CE3CB]/60 dark:from-[#1A2033] dark:via-[#171C2B] dark:to-[#162C33]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#161B2E] dark:text-[#F2F5FA]">
                    <Crown className="h-4 w-4 text-amber-600 dark:text-[#F7CE76]" />
                    more2day Pro
                  </span>
                  <span className="rounded-full bg-[#F9E6BE] px-2.5 py-0.5 text-[11px] font-bold text-[#8A5300] dark:bg-[#3A3122] dark:text-[#F7CE76]">
                    Most Popular · 7d Trial
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-baseline gap-2 tabular-nums">
                  <span className="text-3xl font-extrabold tracking-tight">
                    {billingCycle === 'annual' ? '$79' : '$9.99'}
                  </span>
                  <span className="text-xs font-semibold text-[#64708A] dark:text-[#8E9AB2]">
                    {billingCycle === 'annual'
                      ? '/year ($6.58/mo · + tax where applicable)'
                      : '/month (+ tax where applicable)'}
                  </span>
                </div>

                <ul className="mt-4 space-y-2 text-xs text-[#39455E] dark:text-[#CBD5E1]">
                  {[
                    'Everything in Free, plus automatic Multi-Device Cloud Sync',
                    'Estimated Tax Set-Aside (15%–30%) & Net-Floor daily target mode',
                    'Unlimited “Earning For” bill & savings milestones (up to 12)',
                    'Tax-ready CSV report exports & 1-click Stripe billing portal',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#11684E] dark:text-[#8CE3CB]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  onClick={() => (isPro ? onLaunchApp() : onOpenProUpgrade(undefined, billingCycle))}
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#1E2438] px-5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#2B334E] dark:bg-[#8CE3CB] dark:text-[#141926] dark:hover:bg-[#76D8BD]"
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>
                    {isPro
                      ? 'Open Pro Tracker'
                      : `Start 7-Day Free Trial (${billingCycle === 'annual' ? '$79/yr' : '$9.99/mo'})`}
                  </span>
                </button>
                <p className="flex items-center justify-center gap-1 text-[11px] text-[#64708A] dark:text-[#8E9AB2]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1B7A7E] dark:text-[#8CE3CB]" />
                  Cancel in 1 click before day 7 and pay $0
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Compact 3-Question FAQ Objection Buster */}
        <section className="mt-10 w-full sm:mt-12">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                q: 'Do I have to link my bank account?',
                a: 'Never. Log each shift in 3 seconds with zero bank credentials—100% private.',
              },
              {
                q: 'Does it work on iPhone & Android?',
                a: 'Yes. Tap “Add to Home Screen” to install it like a native app—works even offline.',
              },
              {
                q: 'What if I take 2 days off or get sick?',
                a: 'Choose 0 to 6 usual days off per week, plus a 1-tap Sick/Holiday button anytime.',
              },
            ].map((faq) => (
              <div
                key={faq.q}
                className="rounded-[20px] border border-slate-200/70 bg-white/75 p-4 dark:border-[#262E43] dark:bg-[#171C2B]/75"
              >
                <h3 className="text-xs font-bold text-[#161B2E] dark:text-[#F2F5FA]">{faq.q}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#64708A] dark:text-[#8E9AB2]">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Subtle 1-line Footer */}
      <footer className="relative z-10 mx-auto w-full max-w-4xl px-5 pb-5 text-center text-xs text-[#7B879E] sm:px-8 dark:text-[#6E7A94]">
        Free &amp; private · Works offline (PWA) ·{' '}
        <button
          type="button"
          onClick={onOpenGuide}
          className="font-semibold text-[#54607A] underline-offset-2 hover:text-[#161B2E] hover:underline dark:text-[#98A4BC] dark:hover:text-[#F2F5FA]"
        >
          User Guide
        </button>{' '}
        · Property of Odelabs LLC
      </footer>
    </div>
  );
}
