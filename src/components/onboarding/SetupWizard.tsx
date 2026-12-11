import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Moon, Plus, Sparkles, Sun } from 'lucide-react';
import type { AppSettings, Weekday } from '../../types';
import type { ThemeMode } from '../../hooks/useTheme';
import { formatCurrency, WEEKDAY_NAMES_SHORT } from '../../lib/dates';

interface SetupWizardProps {
  settings: AppSettings;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackToLanding: () => void;
  onComplete: (partial: Partial<AppSettings>) => void;
  onLoadSampleData: (dailyMinimum?: number) => void;
}

const DAILY_PRESETS = [150, 200, 300, 400, 500];

export function SetupWizard({
  settings,
  theme,
  onToggleTheme,
  onBackToLanding,
  onComplete,
  onLoadSampleData,
}: SetupWizardProps) {
  const [dailyInput, setDailyInput] = useState(String(settings.dailyMinimum));
  const [restDay, setRestDay] = useState<Weekday>(settings.defaultRestDay);
  const [nameInput, setNameInput] = useState(settings.userName ?? '');

  const parsedDaily = Number.parseFloat(dailyInput);
  const validDaily = Number.isFinite(parsedDaily) && parsedDaily > 0 ? parsedDaily : 300;
  const weeklyGoal = validDaily * settings.workdaysPerWeek;
  const monthlyGoal = validDaily * 26;
  const cur = settings.currencySymbol;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onComplete({
      dailyMinimum: Math.round(validDaily * 100) / 100,
      defaultRestDay: restDay,
      userName: nameInput.trim(),
    });
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#F3F5F8] text-[#161B2E] transition-colors duration-200 dark:bg-[#0D111C] dark:text-[#F2F5FA]">
      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-[340px] max-w-3xl rounded-full bg-gradient-to-r from-[#8CE3CB]/25 via-[#93B4FF]/20 to-[#F9E6BE]/30 blur-3xl dark:from-[#8CE3CB]/10 dark:via-[#4F74C9]/12 dark:to-[#193338]/20"
      />

      {/* Minimal Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-2xl items-center justify-between px-5 pt-5 sm:px-6 sm:pt-6">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 rounded-full px-2 py-1.5 text-xs font-semibold text-[#54607A] transition hover:text-[#161B2E] dark:text-[#98A4BC] dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#22293F] text-[#8CE3CB] dark:bg-[#1B2234]">
            <Plus className="h-3.5 w-3.5 stroke-[3]" />
          </div>
          <span className="font-extrabold text-[#161B2E] dark:text-[#F2F5FA]">more2day</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300/80 bg-white text-[#1E2438] shadow-xs transition hover:bg-slate-50 dark:border-[#343E57] dark:bg-[#171C2B] dark:text-[#F2F5FA] dark:hover:bg-[#20273B]"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* Centered Dedicated Setup Card */}
      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-5 py-8 sm:px-6">
        <div className="surface-card w-full rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-xl sm:p-8 dark:border-[#262E43] dark:bg-[#171C2B]">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7F4] px-3 py-1 text-xs font-semibold text-[#11684E] dark:bg-[#193338] dark:text-[#8CE3CB]">
              Step 1 of 1 · 15-second setup
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Set your daily plan to win every day
            </h1>
            <p className="mt-1.5 text-sm text-[#64708A] dark:text-[#8E9AB2]">
              Pick your daily minimum and usual day off. You can adjust either anytime.
            </p>
          </div>

          {/* Live Goal Summary Strip */}
          <div className="mt-6 grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl bg-[#CCEFEF] p-3 dark:border dark:border-[#274B52] dark:bg-[#193338]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#155E63] dark:text-[#9FD3D7]">
                Daily Floor
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-[#161B2E] tabular-nums sm:text-xl dark:text-[#F2F5FA]">
                {formatCurrency(validDaily, cur)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#D7E3FA] p-3 dark:border dark:border-[#303E5E] dark:bg-[#20293E]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#354B7A] dark:text-[#A3B9E6]">
                Weekly (6d)
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-[#161B2E] tabular-nums sm:text-xl dark:text-[#F2F5FA]">
                {formatCurrency(weeklyGoal, cur)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#DFEEC7] p-3 dark:border dark:border-[#364B33] dark:bg-[#243222]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#36522C] dark:text-[#A8CFA0]">
                Monthly (26d)
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-[#11684E] tabular-nums sm:text-xl dark:text-[#8CE3CB]">
                {formatCurrency(monthlyGoal, cur)}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* 1. Daily Minimum */}
            <div>
              <label
                htmlFor="wizard-daily-min"
                className="block text-xs font-semibold text-[#4C5870] dark:text-[#A0ADC6]"
              >
                1. Daily minimum target
              </label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {DAILY_PRESETS.map((val) => {
                  const active = validDaily === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDailyInput(String(val))}
                      className={`h-10 rounded-full px-4 text-xs font-bold tabular-nums transition ${
                        active
                          ? 'bg-[#1E2438] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                          : 'bg-[#F3F5F8] text-[#4C5870] hover:bg-[#E7EBF2] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#29324A]'
                      }`}
                    >
                      {formatCurrency(val, cur)}
                    </button>
                  );
                })}
                <div className="relative min-w-[110px] flex-1">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-[#7B879E]">
                    {cur}
                  </span>
                  <input
                    id="wizard-daily-min"
                    type="number"
                    min="1"
                    step="1"
                    inputMode="decimal"
                    value={dailyInput}
                    onChange={(e) => setDailyInput(e.target.value)}
                    aria-label="Custom daily minimum"
                    className="h-10 w-full rounded-full border border-slate-200 bg-[#F5F7FA] pl-8 pr-4 text-base font-bold text-[#161B2E] tabular-nums outline-none focus:border-[#1E2438] focus:bg-white dark:focus:bg-[#242C42] sm:text-sm dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:focus:border-[#8CE3CB]"
                  />
                </div>
              </div>
            </div>

            {/* 2. Usual Day Off */}
            <div>
              <span className="block text-xs font-semibold text-[#4C5870] dark:text-[#A0ADC6]">
                2. Usual day off (you can move it any week)
              </span>
              <div className="mt-2 grid grid-cols-7 gap-1.5">
                {WEEKDAY_NAMES_SHORT.map((dayName, idx) => {
                  const active = restDay === idx;
                  return (
                    <button
                      key={dayName}
                      type="button"
                      onClick={() => setRestDay(idx as Weekday)}
                      className={`h-10 rounded-full text-xs font-semibold transition ${
                        active
                          ? 'bg-[#1E2438] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                          : 'bg-[#F3F5F8] text-[#4C5870] hover:bg-[#E7EBF2] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#29324A]'
                      }`}
                    >
                      {dayName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. First Name (optional) */}
            <div>
              <label
                htmlFor="wizard-name"
                className="block text-xs font-semibold text-[#4C5870] dark:text-[#A0ADC6]"
              >
                3. Your first name (optional)
              </label>
              <input
                id="wizard-name"
                type="text"
                placeholder="e.g., Alex"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="mt-2 h-11 w-full rounded-2xl border border-slate-200 bg-[#F5F7FA] px-4 text-base text-[#161B2E] outline-none placeholder:text-[#8B97AE] focus:border-[#1E2438] focus:bg-white dark:focus:bg-[#242C42] sm:text-sm dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:placeholder:text-[#6E7A94] dark:focus:border-[#8CE3CB]"
              />
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => onLoadSampleData(validDaily)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-200/90 bg-[#F5F7FA] px-5 text-xs font-semibold text-[#39455E] transition hover:bg-[#ECEFF5] dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#283047]"
              >
                <Sparkles className="h-4 w-4 text-[#1B7A7E] dark:text-[#8CE3CB]" />
                Preview with Sample Data
              </button>

              <button
                type="submit"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#1E2438] px-7 text-sm font-semibold text-white shadow-md transition hover:bg-[#2B334E] active:scale-[0.99] dark:bg-[#8CE3CB] dark:text-[#141926] dark:hover:bg-[#76D8BD]"
              >
                <span>Start Winning Today</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-2xl px-5 pb-5 text-center text-xs text-[#7B879E] sm:px-6 dark:text-[#6E7A94]">
        Property of Odelabs LLC
      </footer>
    </div>
  );
}
