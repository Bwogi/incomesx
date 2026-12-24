import type { AppData, DaySummary, MonthSummary, WeekSummary } from '../types';
import { formatCurrency, formatWeekRange, WEEKDAY_NAMES_SHORT } from './dates';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function daysToCsvRows(days: DaySummary[]): string[] {
  const header = [
    'Date',
    'Day',
    'Day Type',
    'Target',
    'Gross Earned',
    'Shift Expenses',
    'Net Take-Home',
    'Unmade Balance (Shortfall)',
    'Surplus',
    'Net vs Target',
    'Status',
    'Notes',
  ].join(',');

  const rows = days.map((d) => {
    const notes = d.entries
      .map((e) => {
        const expStr = e.expense && e.expense > 0 ? ` - ${e.expense} exp` : '';
        return e.note ? `${e.note} (${e.amount}${expStr})` : `${e.amount}${expStr}`;
      })
      .join(' | ');
    return [
      d.date,
      WEEKDAY_NAMES_SHORT[d.weekday],
      d.isRestDay ? 'Rest Day' : d.isExcusedDay ? 'Excused Off' : 'Workday',
      d.target.toFixed(2),
      d.grossEarned.toFixed(2),
      d.totalExpenses.toFixed(2),
      d.netTakeHome.toFixed(2),
      d.shortfall.toFixed(2),
      d.surplus.toFixed(2),
      d.netDelta.toFixed(2),
      d.status,
      notes,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [header, ...rows];
}

export function buildWeekReportCsv(week: WeekSummary): string {
  const rows = daysToCsvRows(week.days);
  rows.push('');
  rows.push(
    [
      'WEEK TOTAL',
      '',
      `${week.workdaysTotal} workdays`,
      week.weeklyTarget.toFixed(2),
      week.totalGrossEarned.toFixed(2),
      week.totalExpenses.toFixed(2),
      week.totalNetTakeHome.toFixed(2),
      week.grossShortfall.toFixed(2),
      week.totalSurplus.toFixed(2),
      week.netBalanceToDate.toFixed(2),
      `${week.daysHit}/${week.workdaysTotal} hit`,
      week.estimatedTaxReserve > 0 ? `Tax Reserve: ${week.estimatedTaxReserve.toFixed(2)}` : '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return rows.join('\n');
}

export function buildMonthReportCsv(month: MonthSummary): string {
  const rows = daysToCsvRows(month.days);
  rows.push('');
  rows.push(
    [
      'MONTH TOTAL',
      '',
      `${month.workdaysTotal} workdays`,
      month.monthlyTarget.toFixed(2),
      month.totalGrossEarned.toFixed(2),
      month.totalExpenses.toFixed(2),
      month.totalNetTakeHome.toFixed(2),
      month.grossShortfall.toFixed(2),
      month.totalSurplus.toFixed(2),
      month.netBalanceToDate.toFixed(2),
      `${month.daysHit} hit / ${month.daysShortfall} missed (${month.hitRate}%)`,
      month.estimatedTaxReserve > 0 ? `Tax Reserve: ${month.estimatedTaxReserve.toFixed(2)}` : '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return rows.join('\n');
}

export function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportBackupJson(data: AppData): void {
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `more2day-backup-${stamp}.json`,
    JSON.stringify(data, null, 2),
    'application/json;charset=utf-8'
  );
}

export function buildWeekTextSummary(week: WeekSummary, currency: string): string {
  const lines = [
    `more2day — Weekly Summary (${formatWeekRange(week.weekStartKey)})`,
    `• Earned: ${formatCurrency(week.totalEarned, currency)} / ${formatCurrency(week.weeklyTarget, currency)} (${week.daysHit}/${week.workdaysTotal} workdays hit)`,
    `• Unmade Daily Balances: ${week.grossShortfall > 0 ? `-${formatCurrency(week.grossShortfall, currency)}` : formatCurrency(0, currency)}`,
    `• Extra Surplus: +${formatCurrency(week.totalSurplus, currency)}`,
    `• Net Balance: ${formatCurrency(week.netBalanceToDate, currency, true)}`,
  ];
  if (week.totalExpenses > 0 || week.estimatedTaxReserve > 0) {
    lines.push(
      `• Take-Home: ${formatCurrency(week.totalNetTakeHome, currency)} (Gross ${formatCurrency(week.totalGrossEarned, currency)} − ${formatCurrency(week.totalExpenses, currency)} expenses${
        week.estimatedTaxReserve > 0
          ? ` · Est. Tax Reserve ${formatCurrency(week.estimatedTaxReserve, currency)}`
          : ''
      })`
    );
  }
  if (week.remainingForWeeklyGoal > 0 && week.remainingWorkdays > 0) {
    lines.push(
      `• Pace Needed: ${formatCurrency(week.requiredDailyPace, currency)}/day across ${week.remainingWorkdays} remaining ${week.remainingWorkdays === 1 ? 'workday' : 'workdays'}`
    );
  }
  return lines.join('\n');
}

export function buildMonthTextSummary(month: MonthSummary, currency: string): string {
  const lines = [
    `more2day — Monthly Summary (${month.label})`,
    `• Earned: ${formatCurrency(month.totalEarned, currency)} / ${formatCurrency(month.monthlyTarget, currency)} (${month.hitRate}% hit rate)`,
    `• Unmade Daily Balances: ${month.grossShortfall > 0 ? `-${formatCurrency(month.grossShortfall, currency)}` : formatCurrency(0, currency)} (${month.daysShortfall} missed ${month.daysShortfall === 1 ? 'day' : 'days'})`,
    `• Extra Surplus: +${formatCurrency(month.totalSurplus, currency)}`,
    `• Net Balance: ${formatCurrency(month.netBalanceToDate, currency, true)}`,
  ];
  if (month.totalExpenses > 0 || month.estimatedTaxReserve > 0) {
    lines.push(
      `• Take-Home: ${formatCurrency(month.totalNetTakeHome, currency)} (Gross ${formatCurrency(month.totalGrossEarned, currency)} − ${formatCurrency(month.totalExpenses, currency)} expenses${
        month.estimatedTaxReserve > 0
          ? ` · Est. Tax Reserve ${formatCurrency(month.estimatedTaxReserve, currency)}`
          : ''
      })`
    );
  }
  return lines.join('\n');
}
