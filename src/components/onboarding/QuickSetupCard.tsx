import { useState, type FormEvent } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { AppSettings, Weekday } from '../../types';
import { formatCurrency, WEEKDAY_NAMES_SHORT } from '../../lib/dates';

interface QuickSetupCardProps {
  settings: AppSettings;
  onComplete: (partial: Partial<AppSettings>) => void;
  onLoadSampleData: () => void;
}

const DAILY_PRESETS = [150, 200, 300, 400, 500];

export function QuickSetupCard({
  settings,
  onComplete,
  onLoadSampleData,
}: QuickSetupCardProps) {
  const [dailyInput, setDailyInput] = useState(String(settings.dailyMinimum));
  const [restDay, setRestDay] = useState<Weekday>(settings.defaultRestDay);
  const [nameInput, setNameInput] = useState(settings.userName ?? '');

  const parsedDaily = Number.parseFloat(dailyInput);
  const validDaily = Number.isFinite(parsedDaily) && parsedDaily > 0 ? parsedDaily : 300;
  const weeklyTotal = validDaily * settings.workdaysPerWeek;
  const cur = settings.currencySymbol;

  function handleStart(e: FormEvent) {
    e.preventDefault();
    onComplete({
      dailyMinimum: Math.round(validDaily * 100) / 100,
      defaultRestDay: restDay,
      userName: nameInput.trim(),
    });
  }

  return (
    <section className="surface-card mb-5 rounded-[24px] border border-[#B4E4E5]/80 bg-white p-5 sm:mb-6 sm:p-6 dark:border-[#274B52] dark:bg-[#171C2B]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7F4] px-3 py-1 text-[11px] font-semibold text-[#11684E] dark:bg-[#193338] dark:text-[#8CE3CB]">
            <Sparkles className="h-3.5 w-3.5" />
            30-second setup
          </span>
          <h2 className="mt-2 text-lg font-bold text-[#161B2E] sm:text-xl dark:text-[#F2F5FA]">
            Set your daily income floor
          </h2>
          <p className="mt-0.5 text-xs text-[#64708A] sm:text-sm dark:text-[#8E9AB2]">
            We’ll track every workday against your minimum and flag any unmade balance for weekly &
            monthly reports.
          </p>
        </div>

        <div className="rounded-2xl bg-[#CCEFEF] px-4 py-2.5 text-[#161B2E] sm:text-right dark:border dark:border-[#274B52] dark:bg-[#193338] dark:text-[#F2F5FA]">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#155E63] dark:text-[#8CE3CB]">
            Weekly goal ({settings.workdaysPerWeek} days)
          </p>
          <p className="text-xl font-bold tabular-nums">{formatCurrency(weeklyTotal, cur)}</p>
        </div>
      </div>

      <form onSubmit={handleStart} className="mt-5 space-y-4">
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Step 1: Daily Minimum */}
          <div className="lg:col-span-5">
            <label
              htmlFor="setup-daily-min"
              className="block text-xs font-semibold text-[#4C5870] dark:text-[#A0ADC6]"
            >
              1. Daily minimum target
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DAILY_PRESETS.map((val) => {
                const active = validDaily === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDailyInput(String(val))}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                      active
                        ? 'bg-[#1E2438] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                        : 'bg-[#F3F5F8] text-[#4C5870] hover:bg-[#E7EBF2] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#29324A]'
                    }`}
                  >
                    {formatCurrency(val, cur)}
                  </button>
                );
              })}
              <div className="relative flex-1 min-w-[92px]">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-bold text-[#7B879E]">
                  {cur}
                </span>
                <input
                  id="setup-daily-min"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="decimal"
                  value={dailyInput}
                  onChange={(e) => setDailyInput(e.target.value)}
                  aria-label="Custom daily minimum"
                  className="h-8 w-full rounded-full border border-slate-200 bg-[#F5F7FA] pl-6 pr-3 text-base font-bold text-[#161B2E] tabular-nums outline-none focus:border-[#1E2438] sm:text-xs dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:focus:border-[#8CE3CB]"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Usual Day Off */}
          <div className="lg:col-span-4">
            <span className="block text-xs font-semibold text-[#4C5870] dark:text-[#A0ADC6]">
              2. Usual day off (flexible per week)
            </span>
            <div className="mt-2 grid grid-cols-7 gap-1">
              {WEEKDAY_NAMES_SHORT.map((dayName, idx) => {
                const active = restDay === idx;
                return (
                  <button
                    key={dayName}
                    type="button"
                    onClick={() => setRestDay(idx as Weekday)}
                    className={`h-8 rounded-full text-[11px] font-semibold transition ${
                      active
                        ? 'bg-[#1E2438] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                        : 'bg-[#F3F5F8] text-[#4C5870] hover:bg-[#E7EBF2] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#29324A]'
                    }`}
                  >
                    {dayName.slice(0, 2)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional First Name */}
          <div className="lg:col-span-3">
            <label
              htmlFor="setup-name"
              className="block text-xs font-semibold text-[#4C5870] dark:text-[#A0ADC6]"
            >
              3. First name (optional)
            </label>
            <input
              id="setup-name"
              type="text"
              placeholder="e.g., Alex"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-2 h-8 w-full rounded-full border border-slate-200 bg-[#F5F7FA] px-3.5 text-base text-[#161B2E] outline-none placeholder:text-[#8B97AE] focus:border-[#1E2438] sm:text-xs dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:placeholder:text-[#6E7A94] dark:focus:border-[#8CE3CB]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200/90 bg-[#F5F7FA] px-4 text-xs font-semibold text-[#39455E] transition hover:bg-[#ECEFF5] dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#283047]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#1B7A7E] dark:text-[#8CE3CB]" />
            Try with Sample Data
          </button>

          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1E2438] px-5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#2B334E] dark:bg-[#8CE3CB] dark:text-[#141926] dark:hover:bg-[#76D8BD]"
          >
            Start Tracking
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </section>
  );
}
