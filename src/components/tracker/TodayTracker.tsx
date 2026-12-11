import { AlertCircle, CalendarCheck2, Scale, Target } from 'lucide-react';
import type { AppData, DaySummary, WeekSummary } from '../../types';
import { formatCurrency } from '../../lib/dates';
import { KpiCard } from '../ui/KpiCard';
import { ProgressRing } from '../ui/ProgressRing';
import { WeekStrip } from './WeekStrip';
import { DayProgressCard } from './DayProgressCard';
import { QuickLogForm } from './QuickLogForm';

interface TodayTrackerProps {
  data: AppData;
  todayKey: string;
  selectedDate: string;
  selectedDay: DaySummary;
  weekSummary: WeekSummary;
  onSelectDate: (dateKey: string) => void;
  onAddEntry: (dateKey: string, amount: number, note: string) => void;
  onUpdateEntry: (dateKey: string, entryId: string, amount: number, note: string) => void;
  onDeleteEntry: (dateKey: string, entryId: string) => void;
  onSetWeekRestDay: (weekStartKey: string, restDayDate: string) => void;
  onToggleExcusedDay: (dateKey: string) => void;
  onJumpToReports: (tab: 'weekly' | 'monthly') => void;
}

export function TodayTracker({
  data,
  todayKey,
  selectedDate,
  selectedDay,
  weekSummary,
  onSelectDate,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onSetWeekRestDay,
  onToggleExcusedDay,
  onJumpToReports,
}: TodayTrackerProps) {
  const { currencySymbol: cur, dailyMinimum, workdaysPerWeek } = data.settings;

  const amountStillNeededForDay =
    selectedDay.isRestDay || selectedDay.isExcusedDay
      ? 0
      : Math.max(0, Math.round((selectedDay.target - selectedDay.earned) * 100) / 100);

  const dayPct =
    selectedDay.target > 0
      ? Math.min(100, Math.round((selectedDay.earned / selectedDay.target) * 100))
      : selectedDay.earned > 0
        ? 100
        : 0;

  const weeklyPct =
    weekSummary.weeklyTarget > 0
      ? Math.min(100, Math.round((weekSummary.totalEarned / weekSummary.weeklyTarget) * 100))
      : 0;

  function handleToggleRestDay() {
    if (selectedDay.isRestDay) {
      const fallback =
        weekSummary.days.find(
          (d) => d.weekday === data.settings.defaultRestDay && d.date !== selectedDate
        )?.date ??
        weekSummary.days.find((d) => d.date !== selectedDate)?.date ??
        selectedDate;
      onSetWeekRestDay(weekSummary.weekStartKey, fallback);
    } else {
      onSetWeekRestDay(weekSummary.weekStartKey, selectedDate);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 4 Signature Pastel KPI Cards (matches reference Light & Dark palette) */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {/* Card 1: Sand — Unmade Daily Balances (Strict Shortfall) */}
        <KpiCard
          tone="sand"
          icon={<AlertCircle className="h-3.5 w-3.5" />}
          label="Unmade balances"
          value={
            weekSummary.grossShortfall > 0
              ? `-${formatCurrency(weekSummary.grossShortfall, cur)}`
              : formatCurrency(0, cur)
          }
          valueTone={weekSummary.grossShortfall > 0 ? 'negative' : 'default'}
          badge={
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                weekSummary.daysShortfall > 0
                  ? 'bg-rose-600/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300'
                  : 'bg-white/70 text-[#11684E] dark:bg-white/10 dark:text-[#8CE3CB]'
              }`}
            >
              {weekSummary.daysShortfall === 0
                ? '0 missed'
                : `${weekSummary.daysShortfall} missed`}
            </span>
          }
          footer={
            <span className="truncate">
              strict shortfall under {formatCurrency(dailyMinimum, cur)}
            </span>
          }
        />

        {/* Card 2: Periwinkle — Selected Day Target */}
        <KpiCard
          tone="periwinkle"
          icon={<Target className="h-3.5 w-3.5" />}
          label={selectedDay.isToday ? 'Earned today' : 'Selected day'}
          value={formatCurrency(selectedDay.earned, cur)}
          valueSuffix={
            selectedDay.isRestDay ? 'rest day' : `/ ${formatCurrency(selectedDay.target, cur)}`
          }
          rightVisual={
            !selectedDay.isRestDay && (
              <ProgressRing
                percent={dayPct}
                label={`${dayPct}%`}
                size={48}
                strokeWidth={4.5}
                trackClassName="stroke-[#2B4380]/15 dark:stroke-white/15"
                indicatorClassName="stroke-[#3156A8] dark:stroke-[#93B4FF]"
              />
            )
          }
          footer={
            selectedDay.isRestDay
              ? 'No required minimum today'
              : amountStillNeededForDay > 0
                ? `${formatCurrency(amountStillNeededForDay, cur)} under daily goal`
                : selectedDay.surplus > 0
                  ? `+${formatCurrency(selectedDay.surplus, cur)} above minimum`
                  : 'Daily minimum reached'
          }
        />

        {/* Card 3: Aqua — Weekly Goal ($1,800) with Iconic Teal Ring */}
        <KpiCard
          tone="aqua"
          icon={<CalendarCheck2 className="h-3.5 w-3.5" />}
          label={`Weekly goal (${workdaysPerWeek}d)`}
          value={formatCurrency(weekSummary.totalEarned, cur)}
          valueSuffix={`/ ${formatCurrency(weekSummary.weeklyTarget, cur)}`}
          rightVisual={
            <ProgressRing
              percent={weeklyPct}
              label={`${weeklyPct}%`}
              size={50}
              strokeWidth={5}
            />
          }
          footer={
            <button
              type="button"
              onClick={() => onJumpToReports('weekly')}
              className="font-semibold text-[#155E63] hover:underline dark:text-[#8CE3CB]"
            >
              {weekSummary.daysHit} of {weekSummary.workdaysTotal} workdays hit →
            </button>
          }
        />

        {/* Card 4: Sage — Net Balance (Surplus Offset) with Reference Status Pill */}
        <KpiCard
          tone="sage"
          icon={<Scale className="h-3.5 w-3.5" />}
          label="Net balance"
          value={formatCurrency(weekSummary.netBalanceToDate, cur, true)}
          valueTone={
            weekSummary.netBalanceToDate > 0
              ? 'positive'
              : weekSummary.netBalanceToDate < 0
                ? 'negative'
                : 'default'
          }
          badge={
            <span
              className={`inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold dark:bg-white/10 ${
                weekSummary.netBalanceToDate >= 0
                  ? 'text-[#11684E] dark:text-[#8CE3CB]'
                  : 'text-rose-700 dark:text-rose-300'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  weekSummary.netBalanceToDate >= 0 ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
              {weekSummary.netBalanceToDate >= 0 ? 'On pace' : 'Behind'}
            </span>
          }
          footer={
            <button
              type="button"
              onClick={() => onJumpToReports('monthly')}
              className="tabular-nums hover:underline"
            >
              +{formatCurrency(weekSummary.totalSurplus, cur)} surplus · Monthly →
            </button>
          }
        />
      </section>

      {/* Interactive 7-Day Selector */}
      <WeekStrip
        weekSummary={weekSummary}
        todayKey={todayKey}
        selectedDate={selectedDate}
        currency={cur}
        onSelectDate={onSelectDate}
      />

      {/* Asymmetric 7 + 5 Workspace matching Reference */}
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-12">
        <DayProgressCard
          settings={data.settings}
          selectedDate={selectedDate}
          selectedDay={selectedDay}
          weekSummary={weekSummary}
          amountStillNeededForDay={amountStillNeededForDay}
          onSelectDate={onSelectDate}
          onToggleRestDay={handleToggleRestDay}
          onToggleExcusedDay={() => onToggleExcusedDay(selectedDate)}
        />

        <QuickLogForm
          currency={cur}
          dailyMinimum={dailyMinimum}
          selectedDate={selectedDate}
          selectedDay={selectedDay}
          weekSummary={weekSummary}
          amountStillNeededForDay={amountStillNeededForDay}
          onAddEntry={(amount, note) => onAddEntry(selectedDate, amount, note)}
          onUpdateEntry={onUpdateEntry}
          onDeleteEntry={onDeleteEntry}
        />
      </div>
    </div>
  );
}
