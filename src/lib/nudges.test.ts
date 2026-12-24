import { describe, expect, it } from 'vitest';
import { computeDaySummary, computeWeekSummary, createInitialAppData } from './calculator';
import {
  buildDailyReminderIcs,
  evaluateDailyNudge,
  formatTime12h,
  normalizeDailyNudge,
} from './nudges';
import { normalizeAppData } from './storage';

describe('daily catch-up nudges', () => {
  it('formats 24h nudge times into clean 12h labels and normalizes invalid inputs', () => {
    expect(formatTime12h('19:30')).toBe('7:30 PM');
    expect(formatTime12h('00:05')).toBe('12:05 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');

    expect(normalizeDailyNudge({ enabled: true, time: '99:99', skipRestDays: false })).toEqual({
      enabled: true,
      time: '19:30',
      skipRestDays: false,
    });
  });

  it('triggers only after scheduled time when a balance remains today, and stops once goal is hit or dismissed', () => {
    const data = createInitialAppData({
      dailyMinimum: 300,
      dailyNudge: { enabled: true, time: '19:30', skipRestDays: true },
    });
    // Today is Thursday 2026-12-10 with $215 logged ($85 remaining)
    data.days['2026-12-10'] = {
      date: '2026-12-10',
      entries: [{ id: '1', amount: 215, note: 'Day Job', createdAt: '2026-12-10T15:00:00' }],
    };

    const todaySummary = computeDaySummary('2026-12-10', data, '2026-12-10');
    const weekSummary = computeWeekSummary('2026-12-07', data, '2026-12-10');

    // Before 7:30 PM -> no nudge yet
    const early = evaluateDailyNudge({
      now: new Date(2026, 11, 10, 18, 45),
      nudgeSettings: data.settings.dailyNudge,
      todaySummary,
      weekSummary,
      workdayStreak: 4,
      currency: '$',
    });
    expect(early).toBeNull();

    // At 7:35 PM -> active nudge with $85 remaining and streak reminder
    const evening = evaluateDailyNudge({
      now: new Date(2026, 11, 10, 19, 35),
      nudgeSettings: data.settings.dailyNudge,
      todaySummary,
      weekSummary,
      workdayStreak: 4,
      currency: '$',
    });
    expect(evening).not.toBeNull();
    expect(evening?.remaining).toBe(85);
    expect(evening?.title).toContain('$85');
    expect(evening?.body).toContain('4-day winning streak');

    // Dismissing for today silences it
    const dismissed = evaluateDailyNudge({
      now: new Date(2026, 11, 10, 20, 0),
      nudgeSettings: data.settings.dailyNudge,
      todaySummary,
      weekSummary,
      workdayStreak: 4,
      currency: '$',
      dismissedNudgeDate: '2026-12-10',
    });
    expect(dismissed).toBeNull();

    // Hitting the $300 minimum silences it automatically
    data.days['2026-12-10'].entries.push({
      id: '2',
      amount: 85,
      note: 'Delivery',
      createdAt: '2026-12-10T20:10:00',
    });
    const hitToday = computeDaySummary('2026-12-10', data, '2026-12-10');
    const afterHit = evaluateDailyNudge({
      now: new Date(2026, 11, 10, 20, 15),
      nudgeSettings: data.settings.dailyNudge,
      todaySummary: hitToday,
      weekSummary,
      workdayStreak: 5,
      currency: '$',
    });
    expect(afterHit).toBeNull();
  });

  it('skips scheduled rest days when skipRestDays is enabled and preserves nudge settings via normalizeAppData', () => {
    const data = createInitialAppData({
      dailyMinimum: 300,
      defaultRestDays: [0], // Sunday
      dailyNudge: { enabled: true, time: '18:00', skipRestDays: true },
    });
    // Sunday 2026-12-13 is a rest day
    const sunday = computeDaySummary('2026-12-13', data, '2026-12-13');
    const week = computeWeekSummary('2026-12-07', data, '2026-12-13');

    const result = evaluateDailyNudge({
      now: new Date(2026, 11, 13, 19, 0),
      nudgeSettings: data.settings.dailyNudge,
      todaySummary: sunday,
      weekSummary: week,
      workdayStreak: 6,
      currency: '$',
    });
    expect(result).toBeNull();

    const normalized = normalizeAppData({
      ...data,
      dismissedNudgeDate: '2026-12-12',
    });
    expect(normalized.settings.dailyNudge).toEqual({
      enabled: true,
      time: '18:00',
      skipRestDays: true,
    });
    expect(normalized.dismissedNudgeDate).toBe('2026-12-12');
  });

  it('builds a valid daily recurring RFC 5545 .ics calendar reminder', () => {
    const ics = buildDailyReminderIcs({
      time: '19:30',
      dailyMinimum: 300,
      currency: '$',
      appUrl: 'https://more2day.com/#app',
      now: new Date(2026, 11, 24, 10, 0, 0),
    });

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('DTSTART:20261224T193000');
    expect(ics).toContain('DTEND:20261224T194000');
    expect(ics).toContain('SUMMARY:Daily Catch-Up: Check your $300 floor');
    expect(ics).toContain('URL:https://more2day.com/#app');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('END:VCALENDAR');
  });
});
