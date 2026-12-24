import { Fuel, Landmark, Wallet } from 'lucide-react';
import { formatCurrency } from '../../lib/dates';

interface TakeHomeSummaryCardProps {
  periodLabel: string;
  currency: string;
  grossEarned: number;
  totalExpenses: number;
  netTakeHome: number;
  taxReservePercent: number;
  estimatedTaxReserve: number;
  afterTaxTakeHome: number;
  countExpensesAgainstFloor?: boolean;
}

export function TakeHomeSummaryCard({
  periodLabel,
  currency,
  grossEarned,
  totalExpenses,
  netTakeHome,
  taxReservePercent,
  estimatedTaxReserve,
  afterTaxTakeHome,
  countExpensesAgainstFloor,
}: TakeHomeSummaryCardProps) {
  if (totalExpenses <= 0 && taxReservePercent <= 0) {
    return null;
  }

  return (
    <section className="surface-card rounded-[24px] border border-slate-200/70 bg-white p-5 sm:p-6 dark:border-[#262E43] dark:bg-[#171C2B]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F9E6BE] text-[#8A5300] dark:bg-[#3A3122] dark:text-[#F7CE76]">
            <Wallet className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#161B2E] dark:text-[#F2F5FA]">
              Real Take-Home &amp; Tax Reserve
            </h2>
            <p className="text-xs text-[#64708A] dark:text-[#8E9AB2]">
              {periodLabel}
              {countExpensesAgainstFloor
                ? ' · Daily floor measured on Net take-home'
                : ' · Daily floor measured on Gross earnings'}
            </p>
          </div>
        </div>
      </div>

      <div
        className={`mt-4 grid gap-3 ${
          taxReservePercent > 0 ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-3'
        }`}
      >
        <div className="rounded-2xl bg-[#F5F7FA] p-3.5 dark:border dark:border-[#242B40] dark:bg-[#131826]">
          <p className="text-[11px] font-semibold text-[#64708A] dark:text-[#8E9AB2]">
            Gross Earned
          </p>
          <p className="mt-1 text-lg font-extrabold text-[#161B2E] tabular-nums dark:text-[#F2F5FA]">
            {formatCurrency(grossEarned, currency)}
          </p>
        </div>

        <div className="rounded-2xl bg-amber-50/70 p-3.5 dark:border dark:border-amber-500/25 dark:bg-amber-500/8">
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
            <Fuel className="h-3 w-3" />
            Shift Expenses
          </p>
          <p className="mt-1 text-lg font-extrabold text-amber-800 tabular-nums dark:text-amber-300">
            {totalExpenses > 0 ? `-${formatCurrency(totalExpenses, currency)}` : formatCurrency(0, currency)}
          </p>
        </div>

        <div className="rounded-2xl bg-[#E6F7F4] p-3.5 dark:border dark:border-[#274B52] dark:bg-[#193338]">
          <p className="text-[11px] font-semibold text-[#155E63] dark:text-[#9FD3D7]">
            Net Take-Home
          </p>
          <p className="mt-1 text-lg font-extrabold text-[#11684E] tabular-nums dark:text-[#8CE3CB]">
            {formatCurrency(netTakeHome, currency)}
          </p>
        </div>

        {taxReservePercent > 0 && (
          <div className="rounded-2xl bg-[#EEF2FF] p-3.5 dark:border dark:border-[#303E5E] dark:bg-[#20293E]">
            <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3156A8] dark:text-[#93B4FF]">
              <Landmark className="h-3 w-3" />
              Tax Set-Aside ({taxReservePercent}%)
            </p>
            <p className="mt-1 text-lg font-extrabold text-[#161B2E] tabular-nums dark:text-[#F2F5FA]">
              {formatCurrency(estimatedTaxReserve, currency)}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[#354B7A] tabular-nums dark:text-[#A3B9E6]">
              Est. after-tax: {formatCurrency(afterTaxTakeHome, currency)}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
