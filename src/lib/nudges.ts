import type { DailyNudgeSettings, DaySummary, WeekSummary } from '../types';
import { formatCurrency } from './dates';

export const DEFAULT_DAILY_NUDGE: DailyNudgeSettings = {
  enabled: false,
  time: '19:30',
  skipRestDays: true,
};

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function normalizeDailyNudge(input?: Partial<DailyNudgeSettings> | null): DailyNudgeSettings {
  const time =
    typeof input?.time === 'string' && TIME_RE.test(input.time.trim())
      ? input.time.trim()
      : DEFAULT_DAILY_NUDGE.time;
  return {
    enabled: Boolean(input?.enabled),
    time,
    skipRestDays: input?.skipRestDays !== false,
  };
}

export function parseTimeHHMM(time: string): { hour: number; minute: number } {
  const match = TIME_RE.exec(time.trim());
  if (!match) return { hour: 19, minute: 30 };
  return {
    hour: Number.parseInt(match[1], 10),
    minute: Number.parseInt(match[2], 10),
  };
}

export function formatTime12h(time: string): string {
  const { hour, minute } = parseTimeHHMM(time);
  const period = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const mm = String(minute).padStart(2, '0');
  return `${h12}:${mm} ${period}`;
}

export interface DailyNudgePayload {
  dateKey: string;
  remaining: number;
  target: number;
  earned: number;
  title: string;
  body: string;
  scheduledTimeLabel: string;
}

export interface EvaluateDailyNudgeInput {
  now: Date;
  nudgeSettings?: Partial<DailyNudgeSettings>;
  todaySummary: DaySummary;
  weekSummary: WeekSummary;
  workdayStreak: number;
  currency: string;
  dismissedNudgeDate?: string;
  /** When true, ignores clock time (used for Preview / Test Notification). */
  ignoreClock?: boolean;
}

/**
 * Determines whether the Daily Catch-Up Nudge should surface right now
 * and builds the motivating, action-oriented message payload.
 */
export function evaluateDailyNudge({
  now,
  nudgeSettings,
  todaySummary,
  weekSummary,
  workdayStreak,
  currency,
  dismissedNudgeDate,
  ignoreClock = false,
}: EvaluateDailyNudgeInput): DailyNudgePayload | null {
  const cfg = normalizeDailyNudge(nudgeSettings);
  if (!ignoreClock && !cfg.enabled) return null;
  if (!ignoreClock && dismissedNudgeDate === todaySummary.date) return null;

  const isOffDay = todaySummary.isRestDay || todaySummary.isExcusedDay;
  if (cfg.skipRestDays && isOffDay) {
    if (!ignoreClock) return null;
  }

  // Already hit today's daily minimum — no catch-up needed!
  if (!ignoreClock && (todaySummary.status === 'hit' || todaySummary.todayRemaining <= 0)) {
    return null;
  }

  if (!ignoreClock) {
    const { hour, minute } = parseTimeHHMM(cfg.time);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const targetMinutes = hour * 60 + minute;
    if (currentMinutes < targetMinutes) {
      return null;
    }
  }

  const remaining = todaySummary.todayRemaining;
  const scheduledTimeLabel = formatTime12h(cfg.time);

  if (remaining <= 0) {
    return {
      dateKey: todaySummary.date,
      remaining: 0,
      target: todaySummary.target,
      earned: todaySummary.earned,
      title: 'Today’s floor is already locked in!',
      body: `You've logged ${formatCurrency(todaySummary.earned, currency)} today. Your Daily Catch-Up Nudge is set for ${scheduledTimeLabel}.`,
      scheduledTimeLabel,
    };
  }

  const title =
    todaySummary.earned > 0
      ? `${formatCurrency(remaining, currency)} left to win today`
      : `${formatCurrency(remaining, currency)} target waiting today`;

  const streakSuffix =
    workdayStreak > 0 ? ` Keep your ${workdayStreak}-day winning streak alive!` : '';

  const paceNote =
    weekSummary.grossShortfall > 0 && weekSummary.remainingWorkdays > 0
      ? ` Weekly recovery pace: ${formatCurrency(weekSummary.requiredDailyPace, currency)}/day.`
      : '';

  const body =
    todaySummary.earned > 0
      ? `You've logged ${formatCurrency(todaySummary.earned, currency)} of ${formatCurrency(
          todaySummary.target,
          currency
        )} today — log your next shift to close the gap.${streakSuffix}${paceNote}`
      : `Nothing logged yet toward your ${formatCurrency(
          todaySummary.target,
          currency
        )} daily floor. Tap to log a shift before midnight.${streakSuffix}${paceNote}`;

  return {
    dateKey: todaySummary.date,
    remaining,
    target: todaySummary.target,
    earned: todaySummary.earned,
    title,
    body,
    scheduledTimeLabel,
  };
}

/**
 * Generates a recurring RFC 5545 .ics calendar file so iPhone, Android, Google Calendar,
 * and Apple Calendar users get guaranteed offline daily catch-up reminders even when the app is closed.
 */
export function buildDailyReminderIcs(options: {
  time: string;
  dailyMinimum: number;
  currency: string;
  appUrl?: string;
  now?: Date;
}): string {
  const { hour, minute } = parseTimeHHMM(options.time);
  const now = options.now ?? new Date();
  const appUrl = options.appUrl ?? 'https://more2day.com/#app';

  const pad = (n: number) => String(n).padStart(2, '0');
  const y = now.getFullYear();
  const m = pad(now.getMonth() + 1);
  const d = pad(now.getDate());
  const hh = pad(hour);
  const mm = pad(minute);

  const endTotalMinutes = hour * 60 + minute + 10;
  const endHour = pad(Math.floor(endTotalMinutes / 60) % 24);
  const endMin = pad(endTotalMinutes % 60);

  const dtStamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(
    now.getUTCDate()
  )}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const dtStart = `${y}${m}${d}T${hh}${mm}00`;
  const dtEnd = `${y}${m}${d}T${endHour}${endMin}00`;
  const targetStr = formatCurrency(options.dailyMinimum, options.currency);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Odelabs LLC//Daily Catch-Up Nudge//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:daily-catchup-nudge-${y}${m}${d}@more2day.com`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    'RRULE:FREQ=DAILY',
    `SUMMARY:Daily Catch-Up: Check your ${targetStr} floor`,
    `DESCRIPTION:Log your remaining shifts and close today's gap before midnight. Open tracker: ${appUrl}`,
    `URL:${appUrl}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:Check your ${targetStr} daily floor and log today's shifts`,
    'TRIGGER:-PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
