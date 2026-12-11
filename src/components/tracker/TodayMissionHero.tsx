import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Coffee,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import type { AppSettings, DaySummary, WeekSummary } from '../../types';
import { formatCurrency, formatLongDate } from '../../lib/dates';
import { StatusBadge } from '../ui/StatusBadge';

interface TodayMissionHeroProps {
  settings: AppSettings;
  todayKey: string;
  selectedDate: string;
  selectedDay: DaySummary;
  weekSummary: WeekSummary;
  amountStillNeededForDay: number;
  onSelectDate: (dateKey: string) => void;
  onAddEntry: (amount: number, note: string) => void;
  onToggleRestDay: () => void;
  onToggleExcusedDay: () => void;
  onChangeDailyMinimum: (dailyMinimum: number) => void;
}

const SOURCE_CHIPS = [
  'Day Job',
  'Uber / Lyft',
  'Delivery',
  'Client',
  'Tips',
  'Side Gig',
] as const;

export function TodayMissionHero({
  settings,
  todayKey,
  selectedDate,
  selectedDay,
  weekSummary,
  amountStillNeededForDay,
  onSelectDate,
  onAddEntry,
  onToggleRestDay,
  onToggleExcusedDay,
  onChangeDailyMinimum,
}: TodayMissionHeroProps) {
  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [selectedSource, setSelectedSource] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(settings.dailyMinimum));

  const { currencySymbol: cur, dailyMinimum, workdaysPerWeek } = settings;

  const pct =
    selectedDay.target > 0
      ? Math.min(100, Math.round((selectedDay.earned / selectedDay.target) * 100))
      : selectedDay.earned > 0
        ? 100
        : 0;

  const halfShiftPreset = Math.round((dailyMinimum * 0.5) / 5) * 5;

  function resolveNote(fallback: string): string {
    const trimmed = noteInput.trim();
    if (trimmed && selectedSource && !trimmed.toLowerCase().includes(selectedSource.toLowerCase())) {
      return `${selectedSource} — ${trimmed}`;
    }
    return trimmed || selectedSource || fallback;
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = Number.parseFloat(amountInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setErrorMsg('Enter an amount greater than 0.');
      return;
    }
    onAddEntry(parsed, resolveNote('Income entry'));
    setAmountInput('');
    setNoteInput('');
    setErrorMsg('');
  }

  function handleQuickAdd(amount: number, label: string) {
    if (amount <= 0) return;
    onAddEntry(amount, selectedSource ? `${selectedSource} — ${label}` : label);
    setErrorMsg('');
  }

  function handleSaveGoal(e: FormEvent) {
    e.preventDefault();
    const parsed = Number.parseFloat(goalDraft);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onChangeDailyMinimum(Math.round(parsed * 100) / 100);
    setIsEditingGoal(false);
  }

  // Clear single-glance mission headline
  let missionTitle: string;
  let missionToneClass = 'text-[#161B2E] dark:text-[#F2F5FA]';

  if (selectedDay.isRestDay) {
    missionTitle =
      selectedDay.earned > 0
        ? `Rest day bonus: +${formatCurrency(selectedDay.earned, cur)}`
        : 'Rest day — recharge';
    missionToneClass = 'text-[#1B7A7E] dark:text-[#8CE3CB]';
  } else if (selectedDay.isExcusedDay) {
    missionTitle = 'Excused day off';
    missionToneClass = 'text-indigo-700 dark:text-indigo-300';
  } else if (selectedDay.status === 'hit') {
    missionTitle = selectedDay.isToday ? 'You won today!' : 'Day won!';
    missionToneClass = 'text-[#11684E] dark:text-[#8CE3CB]';
  } else if (selectedDay.isPast) {
    missionTitle = `${formatCurrency(selectedDay.shortfall, cur)} unmade balance`;
    missionToneClass = 'text-rose-600 dark:text-rose-300';
  } else if (selectedDay.isToday) {
    missionTitle = `${formatCurrency(amountStillNeededForDay, cur)} left to win today`;
  } else {
    missionTitle = `${formatCurrency(selectedDay.target, cur)} daily goal`;
  }

  return (
    <section className="surface-card rounded-[26px] border border-slate-200/80 bg-white p-5 sm:p-6 dark:border-[#262E43] dark:bg-[#171C2B]">
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left: Today's Mission Status */}
        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#64708A] dark:text-[#8E9AB2]">
                {selectedDay.isToday ? 'Today’s Mission' : formatLongDate(selectedDate)}
              </span>
              <StatusBadge
                status={selectedDay.status}
                shortfall={selectedDay.shortfall}
                surplus={selectedDay.surplus}
                todayRemaining={selectedDay.todayRemaining}
                currency={cur}
                compact
              />
              {!selectedDay.isToday && (
                <button
                  type="button"
                  onClick={() => onSelectDate(todayKey)}
                  className="rounded-full bg-[#1E2438] px-2.5 py-0.5 text-[11px] font-semibold text-white transition hover:opacity-90 dark:bg-[#8CE3CB] dark:text-[#141926]"
                >
                  Back to Today
                </button>
              )}
            </div>

            <h2
              className={`mt-2.5 text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl ${missionToneClass}`}
            >
              {missionTitle}
            </h2>

            {/* Earned / Target Readout + Inline Daily Goal Switcher */}
            <div className="mt-3 flex flex-wrap items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-[#161B2E] tabular-nums sm:text-4xl dark:text-[#F2F5FA]">
                {formatCurrency(selectedDay.earned, cur)}
              </span>
              {!selectedDay.isRestDay && !selectedDay.isExcusedDay ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#7B879E] tabular-nums sm:text-base dark:text-[#7E8BA3]">
                    of {formatCurrency(selectedDay.target, cur)} daily minimum
                  </span>
                  {!isEditingGoal && (
                    <button
                      type="button"
                      onClick={() => {
                        setGoalDraft(String(dailyMinimum));
                        setIsEditingGoal(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F3F5F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#4C5870] transition hover:bg-[#E7EBF2] hover:text-[#161B2E] dark:bg-[#1F2537] dark:text-[#A0ADC6] dark:hover:bg-[#29324A] dark:hover:text-white"
                    >
                      <Pencil className="h-3 w-3" />
                      Change
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-sm font-medium text-[#7B879E] dark:text-[#7E8BA3]">
                  earned ({formatCurrency(0, cur)} required)
                </span>
              )}
            </div>

            {isEditingGoal && (
              <form
                onSubmit={handleSaveGoal}
                className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-[#B4E4E5] bg-[#F5F7FA] p-2.5 dark:border-[#274B52] dark:bg-[#1F2537]"
              >
                <span className="text-xs font-semibold text-[#4C5870] dark:text-[#A0ADC6]">
                  New daily goal:
                </span>
                <div className="relative w-28">
                  <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs font-bold text-[#7B879E]">
                    {cur}
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    inputMode="decimal"
                    value={goalDraft}
                    onChange={(e) => setGoalDraft(e.target.value)}
                    aria-label="New daily minimum"
                    className="h-8 w-full rounded-full border border-slate-200 bg-white pl-6 pr-2.5 text-base font-bold text-[#161B2E] tabular-nums outline-none focus:border-[#1E2438] sm:text-xs dark:border-[#343E57] dark:bg-[#171C2B] dark:text-[#F2F5FA] dark:focus:border-[#8CE3CB] dark:focus:bg-[#242C42]"
                  />
                </div>
                {[150, 200, 300, 400].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      onChangeDailyMinimum(preset);
                      setIsEditingGoal(false);
                    }}
                    className="h-8 rounded-full bg-white px-2.5 text-xs font-semibold text-[#39455E] shadow-2xs hover:bg-[#E6F7F4] dark:bg-[#171C2B] dark:text-[#CBD5E1] dark:hover:bg-[#193338]"
                  >
                    {formatCurrency(preset, cur)}
                  </button>
                ))}
                <button
                  type="submit"
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-[#1E2438] px-3 text-xs font-semibold text-white dark:bg-[#8CE3CB] dark:text-[#141926]"
                >
                  <Check className="h-3.5 w-3.5" />
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingGoal(false)}
                  aria-label="Cancel editing daily goal"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#64708A] hover:bg-black/5 dark:text-[#A0ADC6] dark:hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </form>
            )}

            {/* Progress Bar */}
            {!selectedDay.isRestDay && !selectedDay.isExcusedDay && (
              <div className="mt-4">
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#ECEFF5] dark:bg-[#232A3E]">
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
                <div className="mt-1.5 flex items-center justify-between text-xs text-[#64708A] tabular-nums dark:text-[#8E9AB2]">
                  <span>{pct}% complete</span>
                  {selectedDay.surplus > 0 ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#11684E] dark:text-[#8CE3CB]">
                      <CheckCircle2 className="h-3.5 w-3.5" />+
                      {formatCurrency(selectedDay.surplus, cur)} surplus
                    </span>
                  ) : (
                    <span>
                      {selectedDay.entries.length}{' '}
                      {selectedDay.entries.length === 1 ? 'entry' : 'entries'}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Concise Catch-Up / Pace Note */}
            <div className="mt-4 rounded-2xl bg-[#F4F6FA] p-3.5 dark:border dark:border-[#2A3248] dark:bg-[#1F2537]">
              <div className="flex items-start gap-2.5">
                {weekSummary.remainingForWeeklyGoal === 0 ? (
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#11684E] dark:text-[#8CE3CB]" />
                ) : weekSummary.requiredDailyPace > dailyMinimum ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                ) : (
                  <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#1B7A7E] dark:text-[#8CE3CB]" />
                )}
                <p className="text-xs leading-relaxed text-[#39455E] dark:text-[#C5CFE3]">
                  {weekSummary.remainingForWeeklyGoal === 0 ? (
                    <>
                      <strong className="text-[#11684E] dark:text-[#8CE3CB]">
                        Weekly {formatCurrency(weekSummary.weeklyTarget, cur)} goal hit!
                      </strong>{' '}
                      Everything else this week is pure surplus.
                    </>
                  ) : weekSummary.remainingWorkdays > 0 ? (
                    <>
                      <strong className="text-[#161B2E] dark:text-[#F2F5FA]">Weekly pace:</strong>{' '}
                      Need{' '}
                      <strong className="tabular-nums text-[#161B2E] dark:text-white">
                        {formatCurrency(weekSummary.requiredDailyPace, cur)}/day
                      </strong>{' '}
                      across {weekSummary.remainingWorkdays} remaining{' '}
                      {weekSummary.remainingWorkdays === 1 ? 'workday' : 'workdays'}
                      {weekSummary.requiredDailyPace > dailyMinimum
                        ? ` — or earn ${formatCurrency(Math.abs(weekSummary.netBalanceToDate), cur)} on your day off to wipe out earlier shortfalls.`
                        : ` to finish at ${formatCurrency(weekSummary.weeklyTarget, cur)}.`}
                    </>
                  ) : (
                    <>
                      Week finished {formatCurrency(weekSummary.remainingForWeeklyGoal, cur)} under{' '}
                      {formatCurrency(weekSummary.weeklyTarget, cur)}.
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Subtle Day-Type Controls */}
          <div className="mt-4 flex flex-wrap items-center gap-2 pt-1">
            {workdaysPerWeek < 7 && (
              <button
                type="button"
                onClick={onToggleRestDay}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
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
                title="Sick day or holiday ($0 required without moving your normal rest day)"
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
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

        {/* Right: Instant Log Shift / Income Form */}
        <div className="flex flex-col justify-between rounded-[22px] bg-[#F5F7FA] p-4 sm:p-5 lg:col-span-6 dark:border dark:border-[#262E43] dark:bg-[#131826]">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                Log a shift or payment
              </h3>
              <span className="text-[11px] font-medium text-[#64708A] dark:text-[#8E9AB2]">
                Stack sources to reach {formatCurrency(dailyMinimum, cur)}
              </span>
            </div>

            {/* 1-Tap Realistic Source Chips */}
            <div className="flex flex-wrap gap-1.5">
              {SOURCE_CHIPS.map((tag) => {
                const active = selectedSource === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedSource((prev) => (prev === tag ? '' : tag))}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-[#1B7A7E] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                        : 'bg-white text-[#4C5870] shadow-2xs hover:bg-[#E7EBF2] dark:bg-[#1F2537] dark:text-[#A0ADC6] dark:hover:bg-[#29324A]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            {/* Amount + Optional Note Row */}
            <div className="grid gap-2.5 sm:grid-cols-12">
              <div className="relative sm:col-span-5">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-lg font-bold text-[#7B879E]">
                  {cur}
                </span>
                <input
                  id="income-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  aria-label="Income amount"
                  className="h-12 w-full rounded-2xl border border-slate-200/90 bg-white pl-8 pr-3 text-xl font-bold text-[#161B2E] tabular-nums outline-none transition placeholder:text-[#8B97AE] focus:border-[#1E2438] dark:border-[#2A3248] dark:bg-[#1C2233] dark:text-[#F2F5FA] dark:placeholder:text-[#6E7A94] dark:focus:border-[#8CE3CB] dark:focus:bg-[#242C42]"
                />
              </div>

              <input
                id="income-note"
                type="text"
                placeholder="Optional note (e.g. evening rush)"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                aria-label="Optional note"
                className="h-12 w-full rounded-2xl border border-slate-200/90 bg-white px-3.5 text-base text-[#161B2E] outline-none transition placeholder:text-[#8B97AE] focus:border-[#1E2438] sm:col-span-7 sm:text-sm dark:border-[#2A3248] dark:bg-[#1C2233] dark:text-[#F2F5FA] dark:placeholder:text-[#6E7A94] dark:focus:border-[#8CE3CB] dark:focus:bg-[#242C42]"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-300">{errorMsg}</p>
            )}

            <button
              type="submit"
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1E2438] px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#2B334E] active:scale-[0.99] dark:bg-[#8CE3CB] dark:text-[#141926] dark:hover:bg-[#76D8BD]"
            >
              <Plus className="h-4 w-4" />
              Add Income
            </button>
          </form>

          {/* One-Tap Quick Adds */}
          <div className="mt-4 border-t border-slate-200/70 pt-3.5 dark:border-[#242B40]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-[#7B879E] dark:text-[#7E8BA3]">
                Quick tap:
              </span>
              {amountStillNeededForDay > 0 && amountStillNeededForDay !== dailyMinimum && (
                <button
                  type="button"
                  onClick={() =>
                    handleQuickAdd(amountStillNeededForDay, 'Completed daily minimum')
                  }
                  className="rounded-full bg-[#1B7A7E] px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 tabular-nums dark:bg-[#8CE3CB] dark:text-[#141926]"
                >
                  +{formatCurrency(amountStillNeededForDay, cur)} (Win Day)
                </button>
              )}
              <button
                type="button"
                onClick={() => handleQuickAdd(halfShiftPreset, 'Day Job — Shift')}
                className="rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-[#39455E] transition hover:bg-[#ECEFF5] tabular-nums dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#29324A]"
              >
                +{formatCurrency(halfShiftPreset, cur)} Day Job
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdd(100, 'Delivery — Shift')}
                className="rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-[#39455E] transition hover:bg-[#ECEFF5] tabular-nums dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#29324A]"
              >
                +{formatCurrency(100, cur)}
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdd(50, 'Tips — Quick add')}
                className="rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-[#39455E] transition hover:bg-[#ECEFF5] tabular-nums dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#29324A]"
              >
                +{formatCurrency(50, cur)}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
