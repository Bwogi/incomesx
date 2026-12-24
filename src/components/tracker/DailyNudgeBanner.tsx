import { BellRing, Plus, X } from 'lucide-react';
import type { DailyNudgePayload } from '../../lib/nudges';
import { formatCurrency } from '../../lib/dates';

interface DailyNudgeBannerProps {
  nudge: DailyNudgePayload;
  currency: string;
  onLogShift: () => void;
  onQuickWinDay: (remainingAmount: number) => void;
  onDismiss: (dateKey: string) => void;
}

export function DailyNudgeBanner({
  nudge,
  currency,
  onLogShift,
  onQuickWinDay,
  onDismiss,
}: DailyNudgeBannerProps) {
  return (
    <div
      role="status"
      className="no-print mb-5 flex flex-col gap-3 rounded-[24px] border border-[#3F949C]/35 bg-gradient-to-r from-[#E9F8F8] via-white to-[#F9E6BE]/45 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-[#2C5B63] dark:from-[#162C33] dark:via-[#171C2B] dark:to-[#2C271E]"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1E2438] text-[#8CE3CB] dark:bg-[#8CE3CB] dark:text-[#141926]">
          <BellRing className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#1E2438]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#155E63] dark:bg-[#8CE3CB]/15 dark:text-[#8CE3CB]">
              Daily Catch-Up · {nudge.scheduledTimeLabel}
            </span>
          </div>
          <p className="mt-1 text-sm font-extrabold text-[#161B2E] dark:text-[#F2F5FA]">
            {nudge.title}
          </p>
          <p className="mt-0.5 text-xs text-[#4C5870] dark:text-[#98A4BC]">{nudge.body}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
        {nudge.remaining > 0 && (
          <button
            type="button"
            onClick={() => onQuickWinDay(nudge.remaining)}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-[#1B7A7E] px-3.5 text-xs font-semibold text-white transition hover:opacity-90 tabular-nums dark:bg-[#8CE3CB] dark:text-[#141926]"
          >
            +{formatCurrency(nudge.remaining, currency)} (Win Day)
          </button>
        )}
        <button
          type="button"
          onClick={onLogShift}
          className="inline-flex h-9 items-center gap-1 rounded-full bg-[#1E2438] px-3.5 text-xs font-semibold text-white transition hover:bg-[#2B334E] dark:bg-white/12 dark:text-[#F2F5FA] dark:hover:bg-white/20"
        >
          <Plus className="h-3.5 w-3.5" />
          Log shift
        </button>
        <button
          type="button"
          onClick={() => onDismiss(nudge.dateKey)}
          aria-label="Snooze nudge until tomorrow"
          title="Snooze until tomorrow"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-[#64708A] transition hover:text-[#161B2E] dark:border-[#2C354D] dark:bg-[#1F2537] dark:text-[#8E9AB2] dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
