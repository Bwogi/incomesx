import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  CalendarDays,
  Cloud,
  Flame,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { formatCurrency } from '../../lib/dates';

interface GuideViewProps {
  currency?: string;
  dailyMinimum?: number;
  workdaysPerWeek?: number;
  standalone?: boolean;
  onBackToApp: () => void;
}

export function GuideView({
  currency = '$',
  dailyMinimum = 300,
  workdaysPerWeek = 6,
  standalone = false,
  onBackToApp,
}: GuideViewProps) {
  const cur = currency || '$';
  const weeklyGoal = dailyMinimum * workdaysPerWeek;
  const exMonEarned = Math.round(dailyMinimum * 0.42);
  const exMonMissed = dailyMinimum - exMonEarned;
  const exTueEarned = Math.round(dailyMinimum * 0.1);
  const exTueRemaining = dailyMinimum - exTueEarned;
  const exWeekEarned = exMonEarned + exTueEarned;
  const exWeekPct = weeklyGoal > 0 ? Math.round((exWeekEarned / weeklyGoal) * 100) : 0;
  const exRemainingDays = Math.max(1, workdaysPerWeek - 1);
  const exRecoveryPace = Math.round((weeklyGoal - exMonEarned) / exRemainingDays);
  const exSurplusBoost = Math.round(dailyMinimum * 0.25);
  const exSurplusDayTotal = dailyMinimum + exSurplusBoost;
  const exImprovedNet = exSurplusBoost - exMonMissed;

  return (
    <div className={standalone ? 'mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8' : 'space-y-5 sm:space-y-6'}>
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7F4] px-3 py-1 text-xs font-semibold text-[#11684E] dark:bg-[#193338] dark:text-[#8CE3CB]">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Documentation &amp; How It Works</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#161B2E] sm:text-3xl dark:text-[#F2F5FA]">
            more2day User Guide
          </h1>
          <p className="mt-1 text-xs text-[#64708A] sm:text-sm dark:text-[#8E9AB2]">
            Exactly where every number comes from, how flexible schedules work, and how cloud sync
            keeps your data safe.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToApp}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1E2438] px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-[#2B334E] dark:bg-[#8CE3CB] dark:text-[#141926] dark:hover:bg-[#76D8BD]"
          >
            {standalone ? (
              <>
                <span>Open more2day</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Today</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className={standalone ? 'mt-6 space-y-5 sm:space-y-6' : 'space-y-5 sm:space-y-6'}>
        {/* 1. How Every Number Works (Exact Math + Live Example) */}
        <section className="surface-card rounded-[24px] border border-slate-200/70 bg-white p-5 sm:p-6 dark:border-[#262E43] dark:bg-[#171C2B]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#CCEFEF] text-[#155E63] dark:bg-[#193338] dark:text-[#8CE3CB]">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#161B2E] sm:text-lg dark:text-[#F2F5FA]">
                Where Every Number Comes From
              </h2>
              <p className="text-xs text-[#64708A] dark:text-[#8E9AB2]">
                Worked example using your current {formatCurrency(dailyMinimum, cur)}/day ×{' '}
                {workdaysPerWeek} workdays ({formatCurrency(weeklyGoal, cur)}/week) plan
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-[#F5F7FA] p-4 text-xs leading-relaxed text-[#39455E] dark:border dark:border-[#242B40] dark:bg-[#121725] dark:text-[#C5CFE3]">
            <p className="font-bold text-[#161B2E] dark:text-[#F2F5FA]">
              Suppose Monday (yesterday) finished at {formatCurrency(exMonEarned, cur)} and today
              (Tuesday) has {formatCurrency(exTueEarned, cur)} logged so far:
            </p>
            <ul className="mt-2 space-y-1.5">
              <li>
                • <strong>Today’s Mission:</strong>{' '}
                <span className="font-semibold tabular-nums">
                  {formatCurrency(exTueRemaining, cur)} left to win today
                </span>{' '}
                ({formatCurrency(dailyMinimum, cur)} − {formatCurrency(exTueEarned, cur)}). Today is
                still in progress, so it is <strong>not</strong> counted as a missed shortfall yet.
              </li>
              <li>
                • <strong>Week ({workdaysPerWeek}d) tile:</strong>{' '}
                <span className="font-semibold tabular-nums">
                  {formatCurrency(exWeekEarned, cur)} / {formatCurrency(weeklyGoal, cur)} ({exWeekPct}%)
                </span>{' '}
                — sum of all earnings logged this week divided by your active weekly target.
              </li>
              <li>
                • <strong>Unmade tile:</strong>{' '}
                <span className="font-semibold text-rose-600 tabular-nums dark:text-rose-300">
                  -{formatCurrency(exMonMissed, cur)}
                </span>{' '}
                — strict sum of missed daily floors on <strong>completed past workdays</strong> only
                ({formatCurrency(dailyMinimum, cur)} − {formatCurrency(exMonEarned, cur)}). Future
                surpluses never erase this card so you always keep an honest record of missed days.
              </li>
              <li>
                • <strong>Net balance tile:</strong>{' '}
                <span className="font-semibold tabular-nums">
                  Total Surplus − Unmade
                </span>{' '}
                = {formatCurrency(0, cur)} − {formatCurrency(exMonMissed, cur)} ={' '}
                <span className="font-semibold text-rose-600 tabular-nums dark:text-rose-300">
                  -{formatCurrency(exMonMissed, cur)}
                </span>
                . If you later finish a day at {formatCurrency(exSurplusDayTotal, cur)} (+
                {formatCurrency(exSurplusBoost, cur)} surplus), <strong>Unmade</strong> stays -
                {formatCurrency(exMonMissed, cur)} while <strong>Net balance</strong> improves to{' '}
                <span className="font-semibold tabular-nums">
                  {formatCurrency(exImprovedNet, cur, true)}
                </span>
                .
              </li>
              <li>
                • <strong>Weekly pace banner:</strong> Spreads what remains from the start of today
                across your {exRemainingDays} remaining workdays:{' '}
                <span className="font-semibold tabular-nums">
                  ({formatCurrency(weeklyGoal, cur)} − {formatCurrency(exMonEarned, cur)}) ÷{' '}
                  {exRemainingDays} = {formatCurrency(exRecoveryPace, cur)}/day
                </span>{' '}
                — or hit {formatCurrency(dailyMinimum, cur)}/day and earn{' '}
                {formatCurrency(exMonMissed, cur)} on a day off.
              </li>
            </ul>
          </div>
        </section>

        {/* 2. Flexible Schedule & Daily Controls */}
        <section className="surface-card rounded-[24px] border border-slate-200/70 bg-white p-5 sm:p-6 dark:border-[#262E43] dark:bg-[#171C2B]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D7E3FA] text-[#3156A8] dark:bg-[#20293E] dark:text-[#93B4FF]">
              <CalendarDays className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#161B2E] sm:text-lg dark:text-[#F2F5FA]">
                Flexible Schedules, Days Off &amp; Per-Day Goals
              </h2>
              <p className="text-xs text-[#64708A] dark:text-[#8E9AB2]">
                Designed for real-world schedules combining day jobs, gig shifts, and variable days
                off
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#F5F7FA] p-4 dark:border dark:border-[#242B40] dark:bg-[#121725]">
              <h3 className="text-xs font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                Multiple Usual Days Off (0–6/week)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#54607A] dark:text-[#98A4BC]">
                In Setup or Settings, tap any combination of weekdays (e.g., Sun off for 6d/wk, Sat
                &amp; Sun off for 5d/wk, or any custom schedule). Weekly &amp; monthly goals adjust
                automatically.
              </p>
            </div>

            <div className="rounded-2xl bg-[#F5F7FA] p-4 dark:border dark:border-[#242B40] dark:bg-[#121725]">
              <h3 className="text-xs font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                Per-Week Day Off &amp; Sick / Holiday
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#54607A] dark:text-[#98A4BC]">
                Tap any date on the Week Strip and press <strong>Set as Day Off</strong> (toggle 1
                or more days off for that specific week) or <strong>Sick / Holiday</strong> for an
                excused {formatCurrency(0, cur)} day. Neither breaks your streak.
              </p>
            </div>

            <div className="rounded-2xl bg-[#F5F7FA] p-4 dark:border dark:border-[#242B40] dark:bg-[#121725]">
              <h3 className="text-xs font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                Per-Day vs. Ongoing Daily Minimum
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#54607A] dark:text-[#98A4BC]">
                Clicking <strong>Change</strong> on <strong>Today</strong> updates your ongoing
                daily floor from today forward (protecting past reports). Clicking{' '}
                <strong>Change</strong> on <strong>yesterday</strong> or another date overrides
                just that specific day’s target and unmade balance.
              </p>
            </div>

            <div className="rounded-2xl bg-[#F5F7FA] p-4 dark:border dark:border-[#242B40] dark:bg-[#121725]">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                Workday Streaks &amp; Rest-Day Bonuses
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#54607A] dark:text-[#98A4BC]">
                Your streak counts consecutive workdays meeting your minimum. Scheduled days off and
                excused days are skipped cleanly, and any income logged on a day off counts 100% as
                surplus!
              </p>
            </div>
          </div>
        </section>

        {/* 3. Reports, Sync & Security */}
        <div className="grid gap-5 sm:grid-cols-2">
          <section className="surface-card rounded-[24px] border border-slate-200/70 bg-white p-5 sm:p-6 dark:border-[#262E43] dark:bg-[#171C2B]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DFEEC7] text-[#36522C] dark:bg-[#243222] dark:text-[#A8CFA0]">
                <BarChart3 className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                Weekly &amp; Monthly Reports
              </h2>
            </div>
            <ul className="mt-3.5 space-y-2 text-xs leading-relaxed text-[#54607A] dark:text-[#98A4BC]">
              <li>
                • <strong>Missed Days Ledger:</strong> Click any missed day directly from a report
                to jump back and edit or log forgotten shifts.
              </li>
              <li>
                • <strong>Income Sources:</strong> Tag shifts (<em>Day Job</em>,{' '}
                <em>Uber / Lyft</em>, <em>Delivery</em>, <em>Tips</em>) to see your earnings mix.
              </li>
              <li>
                • <strong>All-Time Carryover:</strong> Monthly Report shows cumulative surplus vs.
                unmade balances since your first logged day, plus 1-click CSV &amp; Print export.
              </li>
            </ul>
          </section>

          <section className="surface-card rounded-[24px] border border-slate-200/70 bg-white p-5 sm:p-6 dark:border-[#262E43] dark:bg-[#171C2B]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F9E6BE] text-[#8A5300] dark:bg-[#3A3122] dark:text-[#F7CE76]">
                <Cloud className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                Offline-First Sync &amp; Security
              </h2>
            </div>
            <ul className="mt-3.5 space-y-2 text-xs leading-relaxed text-[#54607A] dark:text-[#98A4BC]">
              <li>
                • <strong>Works Offline:</strong> Every shift saves instantly to your device and
                auto-syncs to Postgres (~650ms) when online, or queues until signal returns.
              </li>
              <li>
                • <strong>Guest → Cloud Migration:</strong> Start immediately with no signup wall;
                creating an account later migrates your local shifts automatically.
              </li>
              <li className="flex items-start gap-1.5">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#11684E] dark:text-[#8CE3CB]" />
                <span>
                  <strong>Hardened Auth:</strong> Salted <code className="font-mono">scrypt</code>{' '}
                  passwords, <code className="font-mono">HttpOnly</code> signed cookies, rate
                  limiting, and instant multi-device revocation in Settings.
                </span>
              </li>
            </ul>
          </section>
        </div>

        {/* 4. App Link & PWA Install Banner */}
        <section className="rounded-[24px] border border-[#2A334B] bg-[#20273C] p-5 text-white shadow-xs sm:p-6 dark:border-[#274B52] dark:bg-[#193338]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8CE3CB]/20 text-[#8CE3CB]">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold">Use more2day Anywhere</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Live app:{' '}
                  <a
                    href="https://more2day.com/"
                    className="font-semibold text-[#8CE3CB] underline underline-offset-2 hover:opacity-90"
                  >
                    https://more2day.com/
                  </a>{' '}
                  · Install to your home screen via Safari (Share → Add to Home Screen) or Chrome
                  (Install app).
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#8CE3CB] px-5 text-xs font-semibold text-[#141926] transition hover:bg-[#76D8BD]"
            >
              <span>Go to Tracker</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
