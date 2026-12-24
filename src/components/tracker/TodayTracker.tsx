import { AlertCircle, CalendarCheck2, Scale } from 'lucide-react';
import type {
  AllTimeSummary,
  AppData,
  DaySummary,
  MilestoneScope,
  MilestoneSource,
  MonthSummary,
  WeekSummary,
} from '../../types';
import { formatCurrency } from '../../lib/dates';
import { KpiCard } from '../ui/KpiCard';
import { ProgressRing } from '../ui/ProgressRing';
import { TodayMissionHero } from './TodayMissionHero';
import { WeekStrip } from './WeekStrip';
import { EntriesListCard } from './EntriesListCard';
import { MilestonesCard } from './MilestonesCard';

interface TodayTrackerProps {
  data: AppData;
  todayKey: string;
  selectedDate: string;
  selectedDay: DaySummary;
  weekSummary: WeekSummary;
  currentMonthSummary: MonthSummary;
  allTimeSummary: AllTimeSummary;
  isPro?: boolean;
  onRequirePro?: (reason: string) => void;
  onSelectDate: (dateKey: string) => void;
  onOpenLogModal: () => void;
  onAddEntry: (dateKey: string, amount: number, note: string, expense?: number) => void;
  onUpdateEntry: (
    dateKey: string,
    entryId: string,
    amount: number,
    note: string,
    expense?: number
  ) => void;
  onDeleteEntry: (dateKey: string, entryId: string) => void;
  onAddMilestone: (
    title: string,
    targetAmount: number,
    scope: MilestoneScope,
    source: MilestoneSource
  ) => void;
  onUpdateMilestone: (
    milestoneId: string,
    title: string,
    targetAmount: number,
    scope: MilestoneScope,
    source: MilestoneSource
  ) => void;
  onDeleteMilestone: (milestoneId: string) => void;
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
  currentMonthSummary,
  allTimeSummary,
  isPro = false,
  onRequirePro,
  onSelectDate,
  onOpenLogModal,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onAddMilestone,
  onUpdateMilestone,
  onDeleteMilestone,
  onSetWeekRestDay,
  onToggleExcusedDay,
  onChangeDailyMinimum,
  onJumpToReports,
}: TodayTrackerProps) {
  const { currencySymbol: cur, dailyMinimum } = data.settings;

  const amountStillNeededForDay =
    selectedDay.isRestDay || selectedDay.isExcusedDay
      ? 0
      : Math.max(0, Math.round((selectedDay.target - selectedDay.earned) * 100) / 100);

  const weeklyPct =
    weekSummary.effectiveWeeklyTarget > 0
      ? Math.min(
          100,
          Math.round((weekSummary.totalEarned / weekSummary.effectiveWeeklyTarget) * 100)
        )
      : 0;

  function handleToggleRestDay() {
    onSetWeekRestDay(weekSummary.weekStartKey, selectedDate);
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
              label={
                weekSummary.carryoverFromPrevWeek > 0
                  ? `Week (${weekSummary.workdaysTotal}d + rollover)`
                  : `Week (${weekSummary.workdaysTotal}d)`
              }
              value={formatCurrency(weekSummary.totalEarned, cur)}
              valueSuffix={`/ ${formatCurrency(weekSummary.effectiveWeeklyTarget, cur)}`}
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
          onOpenLogModal={onOpenLogModal}
          onUpdateEntry={onUpdateEntry}
          onDeleteEntry={onDeleteEntry}
        />
      </div>

      {/* 3. "What Am I Earning For?" Bills & Savings Milestones */}
      <MilestonesCard
        milestones={data.milestones ?? []}
        currentMonthSummary={currentMonthSummary}
        allTimeSummary={allTimeSummary}
        currency={cur}
        isPro={isPro}
        onRequirePro={onRequirePro}
        onAddMilestone={onAddMilestone}
        onUpdateMilestone={onUpdateMilestone}
        onDeleteMilestone={onDeleteMilestone}
      />
    </div>
  );
}
