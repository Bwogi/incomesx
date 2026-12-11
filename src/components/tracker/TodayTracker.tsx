import { AlertCircle, CalendarCheck2, Scale } from 'lucide-react';
import type { AppData, DaySummary, WeekSummary } from '../../types';
import { formatCurrency } from '../../lib/dates';
import { KpiCard } from '../ui/KpiCard';
import { ProgressRing } from '../ui/ProgressRing';
import { TodayMissionHero } from './TodayMissionHero';
import { WeekStrip } from './WeekStrip';
import { EntriesListCard } from './EntriesListCard';

interface TodayTrackerProps {
  data: AppData;
  todayKey: string;
  selectedDate: string;
  selectedDay: DaySummary;
  weekSummary: WeekSummary;
  onSelectDate: (dateKey: string) => void;
  onOpenLogModal: () => void;
  onAddEntry: (dateKey: string, amount: number, note: string) => void;
  onUpdateEntry: (dateKey: string, entryId: string, amount: number, note: string) => void;
  onDeleteEntry: (dateKey: string, entryId: string) => void;
  onSetWeekRestDay: (weekStartKey: string, restDayDate: string) => void;
  onToggleExcusedDay: (dateKey: string) => void;
  onChangeDailyMinimum: (dailyMinimum: number) => void;
  onJumpToReports: (tab: 'weekly' | 'monthly') => void;
}

export function TodayTracker({
  data,
  todayKey,
  selectedDate,
  selectedDay,
  weekSummary,
  onSelectDate,
  onOpenLogModal,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onSetWeekRestDay,
  onToggleExcusedDay,
  onChangeDailyMinimum,
  onJumpToReports,
}: TodayTrackerProps) {
  const { currencySymbol: cur, dailyMinimum, workdaysPerWeek } = data.settings;

  const amountStillNeededForDay =
    selectedDay.isRestDay || selectedDay.isExcusedDay
      ? 0
      : Math.max(0, Math.round((selectedDay.target - selectedDay.earned) * 100) / 100);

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
      {/* 1. Primary Action: Today's Mission + Instant Logger */}
      <TodayMissionHero
        settings={data.settings}
        todayKey={todayKey}
        selectedDate={selectedDate}
        selectedDay={selectedDay}
        weekSummary={weekSummary}
        amountStillNeededForDay={amountStillNeededForDay}
        onSelectDate={onSelectDate}
        onOpenLogModal={onOpenLogModal}
        onQuickAddEntry={(amount, note) => onAddEntry(selectedDate, amount, note)}
        onToggleRestDay={handleToggleRestDay}
        onToggleExcusedDay={() => onToggleExcusedDay(selectedDate)}
        onChangeDailyMinimum={onChangeDailyMinimum}
      />

      {/* 2. Secondary Context: Week Strip + Week Scorecard (left) & Logged Shifts (right) */}
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <WeekStrip
            weekSummary={weekSummary}
            todayKey={todayKey}
            selectedDate={selectedDate}
            currency={cur}
            onSelectDate={onSelectDate}
          />

          {/* Compact 3-Tile Week Scorecard */}
          <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <KpiCard
              tone="aqua"
              icon={<CalendarCheck2 className="h-3.5 w-3.5" />}
              label={`Week (${workdaysPerWeek}d)`}
              value={formatCurrency(weekSummary.totalEarned, cur)}
              valueSuffix={`/ ${formatCurrency(weekSummary.weeklyTarget, cur)}`}
              rightVisual={
                <ProgressRing percent={weeklyPct} label={`${weeklyPct}%`} size={46} strokeWidth={4.5} />
              }
              footer={
                <button
                  type="button"
                  onClick={() => onJumpToReports('weekly')}
                  className="font-semibold text-[#155E63] hover:underline dark:text-[#8CE3CB]"
                >
                  Weekly Report →
                </button>
              }
            />

            <KpiCard
              tone="sand"
              icon={<AlertCircle className="h-3.5 w-3.5" />}
              label="Unmade"
              value={
                weekSummary.grossShortfall > 0
                  ? `-${formatCurrency(weekSummary.grossShortfall, cur)}`
                  : formatCurrency(0, cur)
              }
              valueTone={weekSummary.grossShortfall > 0 ? 'negative' : 'default'}
              footer={
                weekSummary.daysShortfall === 0
                  ? '0 missed days this week'
                  : `${weekSummary.daysShortfall} missed under ${formatCurrency(dailyMinimum, cur)}`
              }
            />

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
              footer={
                <button
                  type="button"
                  onClick={() => onJumpToReports('monthly')}
                  className="font-semibold hover:underline"
                >
                  Monthly Report →
                </button>
              }
            />
          </section>
        </div>

        <EntriesListCard
          currency={cur}
          selectedDate={selectedDate}
          selectedDay={selectedDay}
          weekSummary={weekSummary}
          onUpdateEntry={onUpdateEntry}
          onDeleteEntry={onDeleteEntry}
        />
      </div>
    </div>
  );
}
