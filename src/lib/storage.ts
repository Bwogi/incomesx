import type { AppData, SavingsMilestone, Weekday } from '../types';
import { createInitialAppData, DEFAULT_SETTINGS, normalizeRestDays } from './calculator';
import { normalizeDailyNudge } from './nudges';

const STORAGE_KEY = 'more2day:data:v1';
const LEGACY_STORAGE_KEY = 'income-stabilizer:data:v1';

export function loadAppData(): AppData {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return createInitialAppData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return normalizeAppData(parsed);
  } catch {
    return createInitialAppData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function normalizeAppData(input: Partial<AppData> | null | undefined): AppData {
  if (!input || typeof input !== 'object') {
    return createInitialAppData();
  }
  const rawWorkdays =
    typeof input.settings?.workdaysPerWeek === 'number' &&
    input.settings.workdaysPerWeek >= 1 &&
    input.settings.workdaysPerWeek <= 7
      ? Math.round(input.settings.workdaysPerWeek)
      : DEFAULT_SETTINGS.workdaysPerWeek;
  const rawLegacyRestDay =
    typeof input.settings?.defaultRestDay === 'number' &&
    input.settings.defaultRestDay >= 0 &&
    input.settings.defaultRestDay <= 6
      ? (Math.round(input.settings.defaultRestDay) as Weekday)
      : DEFAULT_SETTINGS.defaultRestDay;
  const defaultRestDays = normalizeRestDays(
    input.settings?.defaultRestDays,
    rawLegacyRestDay,
    rawWorkdays
  );

  const settings = {
    ...DEFAULT_SETTINGS,
    ...(input.settings ?? {}),
    dailyMinimum:
      typeof input.settings?.dailyMinimum === 'number' && input.settings.dailyMinimum > 0
        ? input.settings.dailyMinimum
        : DEFAULT_SETTINGS.dailyMinimum,
    defaultRestDays,
    defaultRestDay: defaultRestDays[0] ?? DEFAULT_SETTINGS.defaultRestDay,
    workdaysPerWeek: 7 - defaultRestDays.length,
    taxReservePercent:
      typeof input.settings?.taxReservePercent === 'number' &&
      Number.isFinite(input.settings.taxReservePercent) &&
      input.settings.taxReservePercent >= 0 &&
      input.settings.taxReservePercent <= 50
        ? Math.round(input.settings.taxReservePercent * 10) / 10
        : 0,
    countExpensesAgainstFloor: Boolean(input.settings?.countExpensesAgainstFloor),
    dailyNudge: normalizeDailyNudge(input.settings?.dailyNudge),
    weeklyRolloverEnabled: Boolean(input.settings?.weeklyRolloverEnabled),
    weeklyRolloverCap:
      typeof input.settings?.weeklyRolloverCap === 'number' &&
      Number.isFinite(input.settings.weeklyRolloverCap) &&
      input.settings.weeklyRolloverCap > 0
        ? Math.round(input.settings.weeklyRolloverCap * 100) / 100
        : 0,
  };

  const days =
    input.days && typeof input.days === 'object' ? input.days : {};
  const rawOverrides =
    input.weekRestDayOverrides && typeof input.weekRestDayOverrides === 'object'
      ? input.weekRestDayOverrides
      : {};
  const weekRestDayOverrides: Record<string, string | string[]> = {};
  for (const [weekKey, val] of Object.entries(rawOverrides)) {
    if (typeof val === 'string') {
      weekRestDayOverrides[weekKey] = val;
    } else if (Array.isArray(val)) {
      weekRestDayOverrides[weekKey] = Array.from(
        new Set(val.filter((d): d is string => typeof d === 'string'))
      );
    }
  }
  const targetHistory = Array.isArray(input.targetHistory)
    ? input.targetHistory
        .filter(
          (entry) =>
            entry &&
            typeof entry.effectiveFrom === 'string' &&
            typeof entry.dailyMinimum === 'number' &&
            entry.dailyMinimum > 0
        )
        .sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom))
    : [];
  const excusedDates = Array.isArray(input.excusedDates)
    ? Array.from(new Set(input.excusedDates.filter((d): d is string => typeof d === 'string')))
    : [];
  const rawDayTargetOverrides =
    input.dayTargetOverrides && typeof input.dayTargetOverrides === 'object'
      ? input.dayTargetOverrides
      : {};
  const dayTargetOverrides: Record<string, number> = {};
  for (const [dateKey, amount] of Object.entries(rawDayTargetOverrides)) {
    if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0) {
      dayTargetOverrides[dateKey] = amount;
    }
  }
  const milestones: SavingsMilestone[] = Array.isArray(input.milestones)
    ? input.milestones
        .filter(
          (m): m is SavingsMilestone =>
            Boolean(m) &&
            typeof m.id === 'string' &&
            typeof m.title === 'string' &&
            m.title.trim().length > 0 &&
            typeof m.targetAmount === 'number' &&
            Number.isFinite(m.targetAmount) &&
            m.targetAmount > 0
        )
        .map((m) => ({
          id: m.id,
          title: m.title.trim().slice(0, 60),
          targetAmount: Math.round(m.targetAmount * 100) / 100,
          scope: m.scope === 'all_time' ? ('all_time' as const) : ('month' as const),
          source: m.source === 'surplus' ? ('surplus' as const) : ('earned' as const),
          createdAt: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
        }))
        .slice(0, 12)
    : [];
  // Automatically purge any legacy demo/sample data saved from earlier versions
  if ((input as { isSampleData?: boolean }).isSampleData === true) {
    return createInitialAppData({
      ...settings,
      userName: typeof input.settings?.userName === 'string' ? input.settings.userName : '',
      onboardingCompleted: false,
    });
  }

  const hasLoggedEntries = Object.values(days).some(
    (d) => Array.isArray(d?.entries) && d.entries.length > 0
  );
  const cleanTargetHistory =
    hasLoggedEntries &&
    targetHistory.length > 0 &&
    targetHistory[targetHistory.length - 1].dailyMinimum === settings.dailyMinimum
      ? targetHistory
      : [];

  return {
    version: 1,
    settings: {
      ...settings,
      userName: typeof input.settings?.userName === 'string' ? input.settings.userName : '',
      onboardingCompleted:
        typeof input.settings?.onboardingCompleted === 'boolean'
          ? input.settings.onboardingCompleted
          : hasLoggedEntries,
    },
    days,
    weekRestDayOverrides,
    targetHistory: cleanTargetHistory,
    dayTargetOverrides,
    excusedDates,
    dismissedCheckInDate:
      typeof input.dismissedCheckInDate === 'string' ? input.dismissedCheckInDate : undefined,
    dismissedNudgeDate:
      typeof input.dismissedNudgeDate === 'string' ? input.dismissedNudgeDate : undefined,
    milestones,
  };
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `entry_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
