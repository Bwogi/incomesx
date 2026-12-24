export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sun, 1 = Mon, ..., 6 = Sat

export interface IncomeEntry {
  id: string;
  amount: number;
  /** Optional shift expense (gas, tolls, platform fees) deducted to compute Net Take-Home. */
  expense?: number;
  note: string;
  createdAt: string;
}

export type MilestoneScope = 'month' | 'all_time';
export type MilestoneSource = 'earned' | 'surplus';

export interface SavingsMilestone {
  id: string;
  title: string;
  targetAmount: number;
  scope: MilestoneScope;
  source: MilestoneSource;
  createdAt: string;
}

export interface DayRecord {
  date: string; // YYYY-MM-DD (local date)
  entries: IncomeEntry[];
}

export interface DailyNudgeSettings {
  enabled: boolean;
  /** Local 24h time in "HH:MM" format (default "19:30"). */
  time: string;
  /** Skip nudges on scheduled rest days and excused days off (default true). */
  skipRestDays: boolean;
}

export interface AppSettings {
  dailyMinimum: number; // default 300
  workdaysPerWeek: number; // derived: 7 - defaultRestDays.length (default 6)
  defaultRestDay: Weekday; // legacy primary rest day (default 0 = Sunday)
  defaultRestDays?: Weekday[]; // 0 to 6 weekdays off (default [0] = Sunday)
  weekStartsOn: 0 | 1; // 1 = Monday (default), 0 = Sunday
  currencySymbol: string; // default '$'
  userName?: string;
  onboardingCompleted?: boolean;
  /** Optional tax set-aside percentage (0-50, default 0 = off). */
  taxReservePercent?: number;
  /** When true, daily minimum & unmade balances are measured against net take-home (gross - expenses). */
  countExpensesAgainstFloor?: boolean;
  /** Optional daily evening catch-up nudge schedule. */
  dailyNudge?: DailyNudgeSettings;
  /** When true, unmade net deficit from the prior logged week carries into this week's catch-up pace. */
  weeklyRolloverEnabled?: boolean;
  /** Optional max dollar cap on weekly rollover (0 or omitted = uncapped). */
  weeklyRolloverCap?: number;
}

export interface TargetHistoryEntry {
  effectiveFrom: string; // YYYY-MM-DD (inclusive)
  dailyMinimum: number;
}

export interface AppData {
  version: number;
  settings: AppSettings;
  days: Record<string, DayRecord>;
  /**
   * Maps a weekStartKey (YYYY-MM-DD) -> date string (legacy single day) or array of date strings (YYYY-MM-DD)
   * of the chosen rest days for that week. Allows flexible 0..6 days off per week.
   */
  weekRestDayOverrides: Record<string, string | string[]>;
  /**
   * Effective-dated dailyMinimum history so raising/lowering your goal never rewrites past reports.
   */
  targetHistory?: TargetHistoryEntry[];
  /**
   * Optional per-date daily minimum overrides (YYYY-MM-DD -> amount) so users can adjust
   * yesterday's or any specific day's target & unmade balance directly.
   */
  dayTargetOverrides?: Record<string, number>;
  /**
   * Extra excused days off (sick days, holidays, vacation) with $0 required target.
   */
  excusedDates?: string[];
  /**
   * Date key (YYYY-MM-DD) of a "Yesterday Check-In" nudge the user explicitly dismissed.
   */
  dismissedCheckInDate?: string;
  /**
   * Date key (YYYY-MM-DD) when the user snoozed/dismissed today's Daily Catch-Up Nudge.
   */
  dismissedNudgeDate?: string;
  /**
   * Optional "What You're Earning For" bills & savings milestones.
   */
  milestones?: SavingsMilestone[];
}

export type DayStatus =
  | 'hit' // workday & earned >= target
  | 'shortfall' // past workday & earned < target
  | 'in_progress' // today workday & earned < target
  | 'upcoming' // future workday
  | 'rest' // rest day with $0 earned
  | 'rest_bonus' // rest day with >$0 earned
  | 'excused'; // sick/holiday day off

export interface DaySummary {
  date: string;
  weekday: Weekday;
  weekStartKey: string;
  isRestDay: boolean;
  isExcusedDay: boolean;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  target: number; // dailyMinimum on workday, 0 on rest day
  earned: number;
  grossEarned: number;
  totalExpenses: number;
  netTakeHome: number;
  entries: IncomeEntry[];
  /**
   * Unmade daily balance for elapsed (past) workdays.
   * For today (still in progress), shortfall is 0 and todayRemaining holds remaining target.
   * For future days or rest days, shortfall is 0.
   */
  shortfall: number;
  /**
   * Amount still needed today to reach dailyMinimum (only > 0 when isToday && workday && earned < target).
   */
  todayRemaining: number;
  /**
   * Extra earned above dailyMinimum on a workday, or any income earned on a rest day.
   */
  surplus: number;
  /**
   * earned - target (for elapsed days or days with earnings; 0 for untouched future workdays).
   */
  netDelta: number;
  status: DayStatus;
}

export interface WeekSummary {
  weekStartKey: string;
  weekEndKey: string;
  restDayDate: string;
  restDayDates: string[];
  days: DaySummary[];
  weeklyTarget: number;
  elapsedTarget: number; // includes past workdays; optionally excludes/includes today cleanly
  targetIncludingToday: number;
  totalEarned: number;
  totalGrossEarned: number;
  totalExpenses: number;
  totalNetTakeHome: number;
  estimatedTaxReserve: number;
  afterTaxTakeHome: number;
  /**
   * Sum of missed daily balances on elapsed past workdays (never offset by surplus).
   */
  grossShortfall: number;
  /**
   * Gross shortfall including today's still-unmade remainder if today is in this week.
   */
  grossShortfallWithToday: number;
  /**
   * Amount still needed today (if today falls in this week).
   */
  todayRemaining: number;
  /**
   * Sum of daily surpluses above dailyMinimum (plus any rest-day bonus earnings).
   */
  totalSurplus: number;
  /**
   * Net balance vs elapsed workdays (surpluses DO offset shortfalls).
   * Computed as totalEarned - elapsedWorkdaysTarget (or including today if today has hit/elapsed).
   */
  netBalanceToDate: number;
  /**
   * Net balance vs full weekly target (totalEarned - weeklyTarget).
   */
  netVsFullWeek: number;
  /**
   * Unmade deficit carried forward from the previous logged week when Weekly Rollover is enabled.
   */
  carryoverFromPrevWeek: number;
  /**
   * weeklyTarget + carryoverFromPrevWeek (equals weeklyTarget when rollover is off or 0).
   */
  effectiveWeeklyTarget: number;
  /**
   * Remaining dollars needed to reach the full weeklyTarget (or effectiveWeeklyTarget with rollover).
   */
  remainingForWeeklyGoal: number;
  /**
   * Number of workdays remaining in the week (including today if today is a workday).
   */
  remainingWorkdays: number;
  /**
   * Dynamic required average per remaining workday to still reach the full weeklyTarget.
   */
  requiredDailyPace: number;
  workdaysTotal: number;
  workdaysElapsed: number; // past workdays + today if workday
  daysHit: number;
  daysShortfall: number;
  missedDays: DaySummary[];
}

export interface MonthWeekSlice {
  weekStartKey: string;
  weekEndKey: string;
  label: string;
  daysInMonth: number;
  workdaysInMonth: number;
  target: number;
  earned: number;
  grossShortfall: number;
  totalSurplus: number;
  netBalanceToDate: number;
  daysHit: number;
  daysShortfall: number;
}

export interface MonthSummary {
  year: number;
  month: number; // 0-11
  monthKey: string; // YYYY-MM
  label: string;
  days: DaySummary[];
  workdaysTotal: number;
  restDaysTotal: number;
  workdaysElapsed: number; // past workdays (and today if earned >= target or included in live)
  monthlyTarget: number;
  elapsedTarget: number;
  totalEarned: number;
  totalGrossEarned: number;
  totalExpenses: number;
  totalNetTakeHome: number;
  estimatedTaxReserve: number;
  afterTaxTakeHome: number;
  /**
   * Strict sum of missed daily balances across all elapsed past workdays in the month.
   */
  grossShortfall: number;
  grossShortfallWithToday: number;
  todayRemaining: number;
  totalSurplus: number;
  /**
   * Net balance to date (surpluses offset shortfalls).
   */
  netBalanceToDate: number;
  netVsFullMonth: number;
  remainingForMonthlyGoal: number;
  remainingWorkdays: number;
  requiredDailyPace: number;
  daysHit: number;
  daysShortfall: number;
  hitRate: number; // 0-100
  missedDays: DaySummary[];
  weekSlices: MonthWeekSlice[];
}

export interface SourceBreakdownItem {
  source: string;
  total: number;
  count: number;
  percent: number; // 0-100
}

export interface AllTimeSummary {
  firstLoggedDate: string | null;
  totalDaysTracked: number;
  totalEarned: number;
  totalGrossEarned: number;
  totalExpenses: number;
  totalNetTakeHome: number;
  grossShortfall: number;
  totalSurplus: number;
  cumulativeNetBalance: number;
  daysHit: number;
  daysShortfall: number;
}
