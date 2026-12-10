import type {
  AppData,
  AppSettings,
  DaySummary,
  MonthSummary,
  MonthWeekSlice,
  WeekSummary,
} from '../types';
import {
  addDays,
  formatMonthLabel,
  formatShortDate,
  getMonthDates,
  getMonthKey,
  getWeekDates,
  getWeekStartKey,
  getWeekday,
} from './dates';

export const DEFAULT_SETTINGS: AppSettings = {
  dailyMinimum: 300,
  workdaysPerWeek: 6,
  defaultRestDay: 0, // Sunday
  weekStartsOn: 1, // Monday
  currencySymbol: '$',
  userName: '',
  onboardingCompleted: false,
};

export function createInitialAppData(settings: Partial<AppSettings> = {}): AppData {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS, ...settings },
    days: {},
    weekRestDayOverrides: {},
  };
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function computeRemainingPace(
  days: DaySummary[],
  workdays: DaySummary[],
  periodTarget: number,
  totalEarned: number,
  remainingForGoal: number
): { remainingWorkdays: number; requiredDailyPace: number } {
  const todayDay = days.find((d) => d.isToday);
  const futureWorkdays = workdays.filter((d) => d.isFuture);
  const todayInProgress = todayDay?.status === 'in_progress';
  const remainingWorkdays = futureWorkdays.length + (todayInProgress ? 1 : 0);

  if (remainingForGoal <= 0 || remainingWorkdays <= 0) {
    return { remainingWorkdays, requiredDailyPace: 0 };
  }

  if (todayInProgress && todayDay) {
    // Spread remaining goal evenly from start of today across [today, ...futureWorkdays]
    const earnedExcludingToday = roundMoney(totalEarned - todayDay.earned);
    const neededFromStartOfToday = Math.max(0, periodTarget - earnedExcludingToday);
    return {
      remainingWorkdays,
      requiredDailyPace: roundMoney(neededFromStartOfToday / remainingWorkdays),
    };
  }

  return {
    remainingWorkdays,
    requiredDailyPace: roundMoney(remainingForGoal / remainingWorkdays),
  };
}

/**
 * Resolves which date in a 7-day week is the designated rest day.
 * Returns '' if workdaysPerWeek === 7 (no rest day).
 */
export function getRestDayForWeek(weekStartKey: string, data: AppData): string {
  if (data.settings.workdaysPerWeek >= 7) return '';
  const dates = getWeekDates(weekStartKey);
  const override = data.weekRestDayOverrides[weekStartKey];
  if (override && dates.includes(override)) {
    return override;
  }
  const match = dates.find((d) => getWeekday(d) === data.settings.defaultRestDay);
  return match ?? dates[dates.length - 1];
}

export function computeDaySummary(
  dateKey: string,
  data: AppData,
  todayKey: string
): DaySummary {
  const weekStartKey = getWeekStartKey(dateKey, data.settings.weekStartsOn);
  const restDayDate = getRestDayForWeek(weekStartKey, data);
  const isRestDay = restDayDate !== '' && dateKey === restDayDate;
  const weekday = getWeekday(dateKey);

  const isToday = dateKey === todayKey;
  const isPast = dateKey < todayKey;
  const isFuture = dateKey > todayKey;

  const entries = data.days[dateKey]?.entries ?? [];
  const earned = roundMoney(entries.reduce((sum, e) => sum + e.amount, 0));
  const target = isRestDay ? 0 : roundMoney(data.settings.dailyMinimum);

  if (isRestDay) {
    return {
      date: dateKey,
      weekday,
      weekStartKey,
      isRestDay: true,
      isToday,
      isPast,
      isFuture,
      target: 0,
      earned,
      entries,
      shortfall: 0,
      todayRemaining: 0,
      surplus: earned,
      netDelta: earned,
      status: earned > 0 ? 'rest_bonus' : 'rest',
    };
  }

  if (earned >= target && target > 0) {
    const surplus = roundMoney(earned - target);
    return {
      date: dateKey,
      weekday,
      weekStartKey,
      isRestDay: false,
      isToday,
      isPast,
      isFuture,
      target,
      earned,
      entries,
      shortfall: 0,
      todayRemaining: 0,
      surplus,
      netDelta: surplus,
      status: 'hit',
    };
  }

  if (isPast) {
    const shortfall = roundMoney(Math.max(0, target - earned));
    return {
      date: dateKey,
      weekday,
      weekStartKey,
      isRestDay: false,
      isToday: false,
      isPast: true,
      isFuture: false,
      target,
      earned,
      entries,
      shortfall,
      todayRemaining: 0,
      surplus: 0,
      netDelta: roundMoney(-shortfall),
      status: 'shortfall',
    };
  }

  if (isToday) {
    const todayRemaining = roundMoney(Math.max(0, target - earned));
    return {
      date: dateKey,
      weekday,
      weekStartKey,
      isRestDay: false,
      isToday: true,
      isPast: false,
      isFuture: false,
      target,
      earned,
      entries,
      shortfall: 0,
      todayRemaining,
      surplus: 0,
      netDelta: roundMoney(earned - target),
      status: 'in_progress',
    };
  }

  // Future workday
  return {
    date: dateKey,
    weekday,
    weekStartKey,
    isRestDay: false,
    isToday: false,
    isPast: false,
    isFuture: true,
    target,
    earned,
    entries,
    shortfall: 0,
    todayRemaining: 0,
    surplus: 0,
    netDelta: earned > 0 ? roundMoney(earned - target) : 0,
    status: 'upcoming',
  };
}

export function computeWeekSummary(
  weekStartKey: string,
  data: AppData,
  todayKey: string
): WeekSummary {
  const weekDates = getWeekDates(weekStartKey);
  const weekEndKey = addDays(weekStartKey, 6);
  const restDayDate = getRestDayForWeek(weekStartKey, data);
  const days = weekDates.map((d) => computeDaySummary(d, data, todayKey));

  const workdays = days.filter((d) => !d.isRestDay);
  const weeklyTarget = roundMoney(workdays.reduce((s, d) => s + d.target, 0));
  const totalEarned = roundMoney(days.reduce((s, d) => s + d.earned, 0));

  const elapsedWorkdaysPast = workdays.filter((d) => d.isPast);
  const elapsedTarget = roundMoney(elapsedWorkdaysPast.reduce((s, d) => s + d.target, 0));
  const targetIncludingToday = roundMoney(
    workdays.filter((d) => d.isPast || d.isToday).reduce((s, d) => s + d.target, 0)
  );

  const grossShortfall = roundMoney(days.reduce((s, d) => s + d.shortfall, 0));
  const todayRemaining = roundMoney(days.reduce((s, d) => s + d.todayRemaining, 0));
  const grossShortfallWithToday = roundMoney(grossShortfall + todayRemaining);
  const totalSurplus = roundMoney(days.reduce((s, d) => s + d.surplus, 0));

  // Net balance across closed days + surplus (surpluses offset missed balances)
  const netBalanceToDate = roundMoney(totalSurplus - grossShortfall);
  const netVsFullWeek = roundMoney(totalEarned - weeklyTarget);
  const remainingForWeeklyGoal = roundMoney(Math.max(0, weeklyTarget - totalEarned));

  const { remainingWorkdays, requiredDailyPace } = computeRemainingPace(
    days,
    workdays,
    weeklyTarget,
    totalEarned,
    remainingForWeeklyGoal
  );

  const daysHit = workdays.filter((d) => d.status === 'hit').length;
  const daysShortfall = workdays.filter((d) => d.status === 'shortfall').length;
  const missedDays = workdays.filter((d) => d.status === 'shortfall');

  return {
    weekStartKey,
    weekEndKey,
    restDayDate,
    days,
    weeklyTarget,
    elapsedTarget,
    targetIncludingToday,
    totalEarned,
    grossShortfall,
    grossShortfallWithToday,
    todayRemaining,
    totalSurplus,
    netBalanceToDate,
    netVsFullWeek,
    remainingForWeeklyGoal,
    remainingWorkdays,
    requiredDailyPace,
    workdaysTotal: workdays.length,
    workdaysElapsed: workdays.filter((d) => d.isPast || d.status === 'hit').length,
    daysHit,
    daysShortfall,
    missedDays,
  };
}

export function computeMonthSummary(
  year: number,
  month: number,
  data: AppData,
  todayKey: string
): MonthSummary {
  const monthDates = getMonthDates(year, month);
  const days = monthDates.map((d) => computeDaySummary(d, data, todayKey));

  const workdays = days.filter((d) => !d.isRestDay);
  const restDaysTotal = days.length - workdays.length;
  const monthlyTarget = roundMoney(workdays.reduce((s, d) => s + d.target, 0));
  const totalEarned = roundMoney(days.reduce((s, d) => s + d.earned, 0));

  const elapsedClosedWorkdays = workdays.filter((d) => d.isPast || d.status === 'hit');
  const elapsedTarget = roundMoney(elapsedClosedWorkdays.reduce((s, d) => s + d.target, 0));

  const grossShortfall = roundMoney(days.reduce((s, d) => s + d.shortfall, 0));
  const todayRemaining = roundMoney(days.reduce((s, d) => s + d.todayRemaining, 0));
  const grossShortfallWithToday = roundMoney(grossShortfall + todayRemaining);
  const totalSurplus = roundMoney(days.reduce((s, d) => s + d.surplus, 0));
  const netBalanceToDate = roundMoney(totalSurplus - grossShortfall);
  const netVsFullMonth = roundMoney(totalEarned - monthlyTarget);
  const remainingForMonthlyGoal = roundMoney(Math.max(0, monthlyTarget - totalEarned));

  const { remainingWorkdays, requiredDailyPace } = computeRemainingPace(
    days,
    workdays,
    monthlyTarget,
    totalEarned,
    remainingForMonthlyGoal
  );

  const daysHit = workdays.filter((d) => d.status === 'hit').length;
  const daysShortfall = workdays.filter((d) => d.status === 'shortfall').length;
  const evaluatedDays = daysHit + daysShortfall;
  const hitRate = evaluatedDays > 0 ? Math.round((daysHit / evaluatedDays) * 100) : 0;
  const missedDays = workdays.filter((d) => d.status === 'shortfall');

  // Group month days by their weekStartKey for week-by-week breakdown inside this month
  const sliceMap = new Map<string, DaySummary[]>();
  for (const day of days) {
    const existing = sliceMap.get(day.weekStartKey);
    if (existing) {
      existing.push(day);
    } else {
      sliceMap.set(day.weekStartKey, [day]);
    }
  }

  const weekSlices: MonthWeekSlice[] = Array.from(sliceMap.entries()).map(
    ([weekStartKey, sliceDays]) => {
      const sliceWorkdays = sliceDays.filter((d) => !d.isRestDay);
      const sliceEarned = roundMoney(sliceDays.reduce((s, d) => s + d.earned, 0));
      const sliceTarget = roundMoney(sliceWorkdays.reduce((s, d) => s + d.target, 0));
      const sliceShortfall = roundMoney(sliceDays.reduce((s, d) => s + d.shortfall, 0));
      const sliceSurplus = roundMoney(sliceDays.reduce((s, d) => s + d.surplus, 0));
      const firstDate = sliceDays[0].date;
      const lastDate = sliceDays[sliceDays.length - 1].date;
      return {
        weekStartKey,
        weekEndKey: addDays(weekStartKey, 6),
        label:
          firstDate === lastDate
            ? formatShortDate(firstDate)
            : `${formatShortDate(firstDate)} – ${formatShortDate(lastDate)}`,
        daysInMonth: sliceDays.length,
        workdaysInMonth: sliceWorkdays.length,
        target: sliceTarget,
        earned: sliceEarned,
        grossShortfall: sliceShortfall,
        totalSurplus: sliceSurplus,
        netBalanceToDate: roundMoney(sliceSurplus - sliceShortfall),
        daysHit: sliceWorkdays.filter((d) => d.status === 'hit').length,
        daysShortfall: sliceWorkdays.filter((d) => d.status === 'shortfall').length,
      };
    }
  );

  return {
    year,
    month,
    monthKey: getMonthKey(year, month),
    label: formatMonthLabel(year, month),
    days,
    workdaysTotal: workdays.length,
    restDaysTotal,
    workdaysElapsed: elapsedClosedWorkdays.length,
    monthlyTarget,
    elapsedTarget,
    totalEarned,
    grossShortfall,
    grossShortfallWithToday,
    todayRemaining,
    totalSurplus,
    netBalanceToDate,
    netVsFullMonth,
    remainingForMonthlyGoal,
    remainingWorkdays,
    requiredDailyPace,
    daysHit,
    daysShortfall,
    hitRate,
    missedDays,
    weekSlices,
  };
}

/**
 * Counts consecutive workdays meeting the daily minimum up through today.
 * Scheduled rest days are skipped so taking a rest day never breaks a streak.
 * If today is still in progress, the streak carries from yesterday until today closes.
 */
export function computeWorkdayStreak(data: AppData, todayKey: string, maxLookbackDays = 365): number {
  let streak = 0;

  for (let offset = 0; offset < maxLookbackDays; offset++) {
    const dateKey = addDays(todayKey, -offset);
    const summary = computeDaySummary(dateKey, data, todayKey);

    if (summary.isRestDay) {
      continue;
    }

    if (offset === 0) {
      if (summary.status === 'hit') {
        streak++;
      }
      // If today is still in progress, continue checking yesterday without breaking
      continue;
    }

    if (summary.status === 'hit') {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Returns yesterday's DaySummary if yesterday was an unlogged workday ($0)
 * and the user hasn't already dismissed the check-in nudge for yesterday.
 */
export function getYesterdayCheckIn(data: AppData, todayKey: string): DaySummary | null {
  const hasAnyData = Object.values(data.days).some((d) => d.entries.length > 0);
  if (!hasAnyData) return null;

  const yesterdayKey = addDays(todayKey, -1);
  if (data.dismissedCheckInDate === yesterdayKey) return null;

  const yesterday = computeDaySummary(yesterdayKey, data, todayKey);
  if (!yesterday.isRestDay && yesterday.earned === 0) {
    return yesterday;
  }
  return null;
}
