import { describe, expect, it } from 'vitest';
import { computeWeekSummary, createInitialAppData } from './calculator';
import { computePeriodInsights } from './insights';
import { normalizeAppData } from './storage';
import type { AppData } from '../types';

function addIncome(data: AppData, date: string, amount: number, note: string): AppData {
  const existing = data.days[date]?.entries ?? [];
  return {
    ...data,
    days: {
      ...data.days,
      [date]: {
        date,
        entries: [
          ...existing,
          { id: `${date}-${existing.length}`, amount, note, createdAt: `${date}T12:00:00` },
        ],
      },
    },
  };
}

describe('Plain-English Insights & Optional Weekly Rollover', () => {
  it('generates Best Day, Top Gap-Closing Source, Shortfalls Recovered, and Workday Pace insights', () => {
    let data = createInitialAppData({ dailyMinimum: 300 });
    // Mon Dec 7: $200 Day Job (-$100 shortfall)
    // Tue Dec 8: $150 Day Job + $180 Uber / Lyft = $330 (+$30 surplus)
    // Wed Dec 9 & Thu Dec 10: $300 each (hit floor)
    // Fri Dec 11: $150 Day Job + $240 Uber / Lyft = $390 (+$90 surplus) -> strongest day!
    data = addIncome(data, '2026-12-07', 200, 'Day Job — Shift');
    data = addIncome(data, '2026-12-08', 150, 'Day Job — Shift');
    data = addIncome(data, '2026-12-08', 180, 'Uber / Lyft — Evening');
    data = addIncome(data, '2026-12-09', 300, 'Day Job — Shift');
    data = addIncome(data, '2026-12-10', 300, 'Day Job — Shift');
    data = addIncome(data, '2026-12-11', 150, 'Day Job — Shift');
    data = addIncome(data, '2026-12-11', 240, 'Uber / Lyft — Friday rush');

    const week = computeWeekSummary('2026-12-07', data, '2026-12-12');
    const insights = computePeriodInsights(week.days, 300, '$');

    const bestDay = insights.find((i) => i.kind === 'best_day');
    expect(bestDay?.headline).toContain('Friday');
    expect(bestDay?.headline).toContain('$390');
    expect(bestDay?.detail).toContain('30% above');

    const gapCloser = insights.find((i) => i.kind === 'gap_closer');
    expect(gapCloser?.label).toBe('Top gap-closing source');
    expect(gapCloser?.headline).toContain('Uber / Lyft');
    expect(gapCloser?.headline).toContain('$420');

    const recovery = insights.find((i) => i.kind === 'recovery');
    expect(recovery?.headline).toContain('$100 recovered');
    expect(recovery?.headline).toContain('100%');

    const consistency = insights.find((i) => i.kind === 'consistency');
    expect(consistency?.headline).toContain('/workday avg');
  });

  it('carries prior week net deficit into this week pace when Weekly Rollover is enabled (and respects cap)', () => {
    // Week 1: Mon Dec 7 – Sun Dec 13 (target $1,800). Log $1,500 across 6 workdays -> -$300 deficit.
    let data = createInitialAppData({
      dailyMinimum: 300,
      weeklyRolloverEnabled: true,
      weeklyRolloverCap: 0,
    });
    for (const day of [
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
    ]) {
      data = addIncome(data, day, 250, 'Day Job');
    }

    // Week 2: Mon Dec 14 – Sun Dec 20 (base $1,800 + $300 rollover = $2,100 -> $350/day across 6 days!)
    const week2Uncapped = computeWeekSummary('2026-12-14', data, '2026-12-14');
    expect(week2Uncapped.weeklyTarget).toBe(1800);
    expect(week2Uncapped.carryoverFromPrevWeek).toBe(300);
    expect(week2Uncapped.effectiveWeeklyTarget).toBe(2100);
    expect(week2Uncapped.requiredDailyPace).toBe(350);

    // With a $150 cap -> effective target is $1,950 ($325/day across 6 days)
    const cappedData = normalizeAppData({
      ...data,
      settings: { ...data.settings, weeklyRolloverCap: 150 },
    });
    const week2Capped = computeWeekSummary('2026-12-14', cappedData, '2026-12-14');
    expect(week2Capped.carryoverFromPrevWeek).toBe(150);
    expect(week2Capped.effectiveWeeklyTarget).toBe(1950);
    expect(week2Capped.requiredDailyPace).toBe(325);

    // With rollover disabled -> carryover is 0 and target stays $1,800
    const offData = normalizeAppData({
      ...data,
      settings: { ...data.settings, weeklyRolloverEnabled: false },
    });
    const week2Off = computeWeekSummary('2026-12-14', offData, '2026-12-14');
    expect(week2Off.carryoverFromPrevWeek).toBe(0);
    expect(week2Off.effectiveWeeklyTarget).toBe(1800);
    expect(week2Off.requiredDailyPace).toBe(300);
  });

  it('never rolls over unlogged ghost weeks before the user started tracking', () => {
    const fresh = createInitialAppData({
      dailyMinimum: 300,
      weeklyRolloverEnabled: true,
    });
    const week = computeWeekSummary('2026-12-14', fresh, '2026-12-14');
    expect(week.carryoverFromPrevWeek).toBe(0);
    expect(week.effectiveWeeklyTarget).toBe(1800);
  });
});
