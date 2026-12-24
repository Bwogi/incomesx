import type { DaySummary, Weekday } from '../types';
import { computeSourceBreakdown, roundMoney } from './calculator';
import { formatCurrency, WEEKDAY_NAMES_FULL } from './dates';

export type InsightKind = 'best_day' | 'gap_closer' | 'recovery' | 'consistency';

export interface PlainEnglishInsight {
  kind: InsightKind;
  label: string;
  headline: string;
  detail: string;
  tone: 'positive' | 'info' | 'warm';
}

/**
 * Generates concise, human-readable coaching insights from a period's DaySummary list
 * ("Best day", "Top gap-closing source", "Shortfalls recovered", and "Daily average").
 */
export function computePeriodInsights(
  days: DaySummary[],
  dailyMinimum: number,
  currency: string
): PlainEnglishInsight[] {
  const loggedDays = days.filter((d) => d.earned > 0);
  if (loggedDays.length === 0) return [];

  const insights: PlainEnglishInsight[] = [];

  // 1. Best Day of the Week (highest average earned across logged workdays/bonus days)
  const byWeekday = new Map<Weekday, { sum: number; count: number; targetSum: number }>();
  for (const day of loggedDays) {
    const stat = byWeekday.get(day.weekday) ?? { sum: 0, count: 0, targetSum: 0 };
    stat.sum = roundMoney(stat.sum + day.earned);
    stat.count += 1;
    stat.targetSum = roundMoney(stat.targetSum + (day.target > 0 ? day.target : dailyMinimum));
    byWeekday.set(day.weekday, stat);
  }

  let bestWeekday: { weekday: Weekday; avg: number; avgTarget: number; count: number } | null = null;
  for (const [weekday, stat] of byWeekday.entries()) {
    const avg = roundMoney(stat.sum / stat.count);
    const avgTarget = roundMoney(stat.targetSum / stat.count);
    if (!bestWeekday || avg > bestWeekday.avg) {
      bestWeekday = { weekday, avg, avgTarget, count: stat.count };
    }
  }

  if (bestWeekday) {
    const dayName = WEEKDAY_NAMES_FULL[bestWeekday.weekday];
    const diffPct =
      bestWeekday.avgTarget > 0
        ? Math.round(((bestWeekday.avg - bestWeekday.avgTarget) / bestWeekday.avgTarget) * 100)
        : 0;
    const plural = bestWeekday.count > 1 ? `${dayName}s` : dayName;
    insights.push({
      kind: 'best_day',
      label: 'Best day',
      headline: `${plural} average ${formatCurrency(bestWeekday.avg, currency)}`,
      detail:
        diffPct > 0
          ? `${diffPct}% above your ${formatCurrency(bestWeekday.avgTarget, currency)} daily floor.`
          : diffPct === 0
            ? `Right on your ${formatCurrency(bestWeekday.avgTarget, currency)} daily floor.`
            : `${formatCurrency(roundMoney(bestWeekday.avgTarget - bestWeekday.avg), currency)} shy of your floor on average.`,
      tone: diffPct >= 0 ? 'positive' : 'warm',
    });
  }

  // 2. Top Gap-Closing Source (side/gig source if paired with Day Job, otherwise #1 source)
  const sources = computeSourceBreakdown(days);
  if (sources.length > 0) {
    const hasDayJob = sources.some((s) => s.source.toLowerCase() === 'day job');
    const gapCloser = hasDayJob
      ? sources.find((s) => s.source.toLowerCase() !== 'day job' && s.source !== 'General') ??
        sources[0]
      : sources[0];

    const isSecondaryBoost = hasDayJob && gapCloser.source.toLowerCase() !== 'day job';
    insights.push({
      kind: 'gap_closer',
      label: isSecondaryBoost ? 'Top gap-closing source' : 'Top income source',
      headline: `${gapCloser.source} · ${formatCurrency(gapCloser.total, currency)}`,
      detail: isSecondaryBoost
        ? `Covers ${gapCloser.percent}% of your total across ${gapCloser.count} ${
            gapCloser.count === 1 ? 'shift' : 'shifts'
          } alongside your Day Job.`
        : `Drives ${gapCloser.percent}% of your earnings across ${gapCloser.count} ${
            gapCloser.count === 1 ? 'entry' : 'entries'
          }.`,
      tone: 'info',
    });
  }

  // 3. Shortfalls Recovered (how much extra surplus wiped out earlier missed balances)
  const grossShortfall = roundMoney(days.reduce((s, d) => s + d.shortfall, 0));
  const totalSurplus = roundMoney(days.reduce((s, d) => s + d.surplus, 0));

  if (grossShortfall > 0) {
    const recovered = roundMoney(Math.min(grossShortfall, totalSurplus));
    const recoveryPct = Math.round((recovered / grossShortfall) * 100);
    const remainingDeficit = roundMoney(Math.max(0, grossShortfall - totalSurplus));

    insights.push({
      kind: 'recovery',
      label: 'Shortfalls recovered',
      headline:
        recovered > 0
          ? `${formatCurrency(recovered, currency)} recovered (${recoveryPct}%)`
          : `${formatCurrency(grossShortfall, currency)} unmade so far`,
      detail:
        remainingDeficit === 0
          ? `Your extra surplus fully wiped out all ${formatCurrency(grossShortfall, currency)} of missed balances.`
          : recovered > 0
            ? `Extra surplus covered ${formatCurrency(recovered, currency)} — ${formatCurrency(
                remainingDeficit,
                currency
              )} left to break even.`
            : `Earn ${formatCurrency(grossShortfall, currency)} extra above floor (or on a day off) to wipe out earlier dips.`,
      tone: remainingDeficit === 0 ? 'positive' : 'warm',
    });
  } else if (totalSurplus > 0) {
    insights.push({
      kind: 'recovery',
      label: 'Zero shortfalls',
      headline: `+${formatCurrency(totalSurplus, currency)} pure surplus`,
      detail: 'No missed days to recover — every extra dollar above your floor goes straight ahead.',
      tone: 'positive',
    });
  }

  // 4. Workday Average & Consistency
  const evaluatedWorkdays = days.filter(
    (d) => !d.isRestDay && !d.isExcusedDay && (d.isPast || d.status === 'hit')
  );
  if (evaluatedWorkdays.length >= 2) {
    const avgWorkday = roundMoney(
      evaluatedWorkdays.reduce((s, d) => s + d.earned, 0) / evaluatedWorkdays.length
    );
    const hits = evaluatedWorkdays.filter((d) => d.status === 'hit').length;
    const hitRate = Math.round((hits / evaluatedWorkdays.length) * 100);

    insights.push({
      kind: 'consistency',
      label: 'Workday pace',
      headline: `${formatCurrency(avgWorkday, currency)}/workday avg`,
      detail: `Won ${hits} of ${evaluatedWorkdays.length} completed workdays (${hitRate}% hit rate).`,
      tone: avgWorkday >= dailyMinimum ? 'positive' : 'info',
    });
  }

  return insights.slice(0, 4);
}
