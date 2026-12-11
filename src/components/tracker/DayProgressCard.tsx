import {
  AlertTriangle,
  CheckCircle2,
  Coffee,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { AppSettings, DaySummary, WeekSummary } from '../../types';
import { formatCurrency, formatLongDate } from '../../lib/dates';
import { StatusBadge } from '../ui/StatusBadge';
import { WeeklyBarChart } from '../reports/WeeklyBarChart';

interface DayProgressCardProps {
  settings: AppSettings;
  selectedDate: string;
  selectedDay: DaySummary;
  weekSummary: WeekSummary;
  amountStillNeededForDay: number;
  onSelectDate: (dateKey: string) => void;
  onToggleRestDay: () => void;
  onToggleExcusedDay: () => void;
}

export function DayProgressCard({
  settings,
  selectedDate,
  selectedDay,
  weekSummary,
  amountStillNeededForDay,
  onSelectDate,
  onToggleRestDay,
  onToggleExcusedDay,
}: DayProgressCardProps) {
  const { currencySymbol: cur, dailyMinimum, workdaysPerWeek } = settings;

  const pct =
    selectedDay.target > 0
      ? Math.min(100, Math.round((selectedDay.earned / selectedDay.target) * 100))
      : selectedDay.earned > 0
        ? 100
        : 0;

  return (
    <div className="space-y-5 lg:col-span-7">
      {/* Main Selected Day Card */}
      <section className="surface-card rounded-[24px] border border-slate-200/70 bg-white p-5 sm:p-6 dark:border-[#262E43] dark:bg-[#171C2B]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#64708A] dark:text-[#8E9AB2]">
                {selectedDay.isToday
                  ? 'Selected · Today'
                  : selectedDay.isPast
                    ? 'Selected · Past Day'
                    : 'Selected · Upcoming'}
              </span>
              <StatusBadge
                status={selectedDay.status}
                shortfall={selectedDay.shortfall}
                surplus={selectedDay.surplus}
                todayRemaining={selectedDay.todayRemaining}
                currency={cur}
              />
            </div>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-[#161B2E] sm:text-xl dark:text-[#F2F5FA]">
              {formatLongDate(selectedDate)}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {workdaysPerWeek < 7 && (
              <button
                type="button"
                onClick={onToggleRestDay}
                className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${
                  selectedDay.isRestDay
                    ? 'border-[#8CE3CB]/60 bg-[#E6F7F4] text-[#11684E] dark:border-[#8CE3CB]/40 dark:bg-[#1B3A3A] dark:text-[#8CE3CB]'
                    : 'border-slate-200/80 bg-[#F5F7FA] text-[#4C5870] hover:bg-[#ECEFF5] dark:border-[#2C354D] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#283047]'
                }`}
              >
                <Coffee className="h-3.5 w-3.5" />
                {selectedDay.isRestDay ? 'Switch to Workday' : 'Set as Day Off'}
              </button>
            )}

            {!selectedDay.isRestDay && (
              <button
                type="button"
                onClick={onToggleExcusedDay}
                title="Sick day or holiday (sets target to $0 without moving your regular day off)"
                className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${
                  selectedDay.isExcusedDay
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-200/80 bg-white text-[#64708A] hover:bg-[#F5F7FA] dark:border-[#2C354D] dark:bg-[#171C2B] dark:text-[#9AA6BE] dark:hover:bg-[#1F2537]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {selectedDay.isExcusedDay ? 'Excused Off' : 'Sick / Holiday'}
              </button>
            )}
          </div>
        </div>

        {/* Earned vs Target */}
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#64708A] dark:text-[#8E9AB2]">
              Earned {selectedDay.isToday ? 'Today' : 'This Day'}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-[#161B2E] tabular-nums sm:text-4xl dark:text-[#F2F5FA]">
                {formatCurrency(selectedDay.earned, cur)}
              </span>
              {!selectedDay.isRestDay && (
                <span className="text-base font-medium text-[#7B879E] tabular-nums dark:text-[#7E8BA3]">
                  / {formatCurrency(selectedDay.target, cur)}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-[#F5F7FA] px-4 py-2.5 sm:bg-transparent sm:p-0 sm:text-right dark:bg-[#1F2537] sm:dark:bg-transparent">
            {selectedDay.isRestDay || selectedDay.isExcusedDay ? (
              <>
                <p className="text-xs text-[#64708A] dark:text-[#8E9AB2]">Required Minimum</p>
                <p className="mt-0.5 text-base font-bold text-[#1B7A7E] sm:text-lg dark:text-[#8CE3CB]">
                  {formatCurrency(0, cur)} ({selectedDay.isExcusedDay ? 'Excused Off' : 'Rest Day'})
                </p>
              </>
            ) : amountStillNeededForDay > 0 ? (
              <>
                <p className="text-xs text-[#64708A] dark:text-[#8E9AB2]">
                  {selectedDay.isPast ? 'Unmade Balance (Shortfall)' : 'Still Needed'}
                </p>
                <p
                  className={`mt-0.5 text-xl font-bold tabular-nums sm:text-2xl ${
                    selectedDay.isPast
                      ? 'text-rose-600 dark:text-rose-300'
                      : 'text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {formatCurrency(amountStillNeededForDay, cur)}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-medium text-[#11684E] dark:text-[#8CE3CB]">
                  Daily Minimum Met
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xl font-bold text-[#11684E] tabular-nums sm:justify-end sm:text-2xl dark:text-[#8CE3CB]">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  {selectedDay.surplus > 0
                    ? `+${formatCurrency(selectedDay.surplus, cur)} extra`
                    : 'Target Hit'}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Daily Progress Track */}
        {!selectedDay.isRestDay && !selectedDay.isExcusedDay && (
          <div className="mt-5">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ECEFF5] dark:bg-[#232A3E]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  selectedDay.status === 'hit'
                    ? 'bg-[#2C8E89] dark:bg-[#8CE3CB]'
                    : selectedDay.status === 'shortfall'
                      ? 'bg-rose-500 dark:bg-rose-400'
                      : 'bg-[#469CA5] dark:bg-[#6CD9C8]'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-[#64708A] tabular-nums dark:text-[#8E9AB2]">
              <span>{pct}% of daily minimum</span>
              <span>
                {selectedDay.entries.length}{' '}
                {selectedDay.entries.length === 1 ? 'entry' : 'entries'} logged
              </span>
            </div>
          </div>
        )}

        {/* Dynamic Weekly Pace Callout */}
        <div className="mt-5 rounded-2xl bg-[#F4F6FA] p-3.5 dark:border dark:border-[#2A3248] dark:bg-[#1F2537]">
          <div className="flex items-start gap-2.5">
            {weekSummary.remainingForWeeklyGoal === 0 ? (
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#11684E] dark:text-[#8CE3CB]" />
            ) : weekSummary.requiredDailyPace > dailyMinimum ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
            ) : (
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#1B7A7E] dark:text-[#8CE3CB]" />
            )}
            <div className="text-xs leading-relaxed text-[#39455E] dark:text-[#C5CFE3]">
              {weekSummary.remainingForWeeklyGoal === 0 ? (
                <p>
                  <strong className="font-semibold text-[#11684E] dark:text-[#8CE3CB]">
                    Weekly target achieved!
                  </strong>{' '}
                  You reached {formatCurrency(weekSummary.totalEarned, cur)} against your{' '}
                  {formatCurrency(weekSummary.weeklyTarget, cur)} weekly goal.
                </p>
              ) : weekSummary.remainingWorkdays > 0 ? (
                <p>
                  <strong className="font-semibold text-[#161B2E] dark:text-[#F2F5FA]">
                    Weekly pace ({formatCurrency(weekSummary.weeklyTarget, cur)} goal):
                  </strong>{' '}
                  Need{' '}
                  <strong className="tabular-nums text-[#161B2E] dark:text-white">
                    {formatCurrency(weekSummary.remainingForWeeklyGoal, cur)}
                  </strong>{' '}
                  across{' '}
                  <strong>
                    {weekSummary.remainingWorkdays}{' '}
                    {weekSummary.remainingWorkdays === 1 ? 'workday' : 'workdays'}
                  </strong>{' '}
                  — average{' '}
                  <strong
                    className={`tabular-nums ${
                      weekSummary.requiredDailyPace > dailyMinimum
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-[#11684E] dark:text-[#8CE3CB]'
                    }`}
                  >
                    {formatCurrency(weekSummary.requiredDailyPace, cur)}/day
                  </strong>
                  {weekSummary.requiredDailyPace > dailyMinimum
                    ? ` (+${formatCurrency(weekSummary.requiredDailyPace - dailyMinimum, cur)}/day to recover shortfall — or log ${formatCurrency(Math.abs(weekSummary.netBalanceToDate), cur)} on your day off to wipe it out).`
                    : ' (on or ahead of your daily minimum).'}
                </p>
              ) : (
                <p>
                  <strong className="font-semibold text-rose-600 dark:text-rose-300">
                    Week closed:
                  </strong>{' '}
                  Finished {formatCurrency(weekSummary.remainingForWeeklyGoal, cur)} under your{' '}
                  {formatCurrency(weekSummary.weeklyTarget, cur)} weekly target.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Embedded Weekly Bar Chart (just like "Steps this week" in reference!) */}
      <WeeklyBarChart
        weekSummary={weekSummary}
        dailyMinimum={dailyMinimum}
        currency={cur}
        onEditDay={onSelectDate}
        title="Earnings this week"
      />
    </div>
  );
}
