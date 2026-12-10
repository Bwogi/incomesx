import { useState, type FormEvent } from 'react';
import { Banknote, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { DaySummary, IncomeEntry, WeekSummary } from '../../types';
import { formatCurrency, formatLongDate } from '../../lib/dates';
import { ProgressRing } from '../ui/ProgressRing';

interface QuickLogFormProps {
  currency: string;
  dailyMinimum: number;
  selectedDate: string;
  selectedDay: DaySummary;
  weekSummary: WeekSummary;
  amountStillNeededForDay: number;
  onAddEntry: (amount: number, note: string) => void;
  onUpdateEntry: (dateKey: string, entryId: string, amount: number, note: string) => void;
  onDeleteEntry: (dateKey: string, entryId: string) => void;
}

const SOURCE_CHIPS = ['Client', 'Gig / App', 'Cash', 'Card', 'Tips', 'Sales'] as const;

export function QuickLogForm({
  currency,
  dailyMinimum,
  selectedDate,
  selectedDay,
  weekSummary,
  amountStillNeededForDay,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
}: QuickLogFormProps) {
  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [selectedSource, setSelectedSource] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');

  // Inline entry edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');

  const workdaysHitPct =
    weekSummary.workdaysTotal > 0
      ? Math.round((weekSummary.daysHit / weekSummary.workdaysTotal) * 100)
      : 0;

  function resolveNote(fallback: string): string {
    const trimmed = noteInput.trim();
    if (trimmed && selectedSource && !trimmed.toLowerCase().includes(selectedSource.toLowerCase())) {
      return `${selectedSource} — ${trimmed}`;
    }
    return trimmed || selectedSource || fallback;
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = Number.parseFloat(amountInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setErrorMsg('Enter an amount greater than 0.');
      return;
    }
    onAddEntry(parsed, resolveNote('Income entry'));
    setAmountInput('');
    setNoteInput('');
    setErrorMsg('');
  }

  function handleQuickAdd(amount: number, label: string) {
    if (amount <= 0) return;
    onAddEntry(amount, selectedSource ? `${selectedSource} — ${label}` : label);
    setErrorMsg('');
  }

  function startEdit(entry: IncomeEntry) {
    setEditingId(entry.id);
    setEditAmount(String(entry.amount));
    setEditNote(entry.note);
  }

  function saveEdit(entryId: string) {
    const parsed = Number.parseFloat(editAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onUpdateEntry(selectedDate, entryId, parsed, editNote.trim());
    setEditingId(null);
  }

  const quickPresets = [
    { amount: 50, label: 'Quick entry' },
    { amount: 100, label: 'Quick entry' },
    { amount: 150, label: 'Quick entry' },
    { amount: dailyMinimum, label: 'Daily minimum' },
  ];

  return (
    <section className="surface-card flex flex-col justify-between rounded-[24px] border border-slate-200/70 bg-white p-5 sm:p-6 lg:col-span-5 dark:border-[#262E43] dark:bg-[#171C2B]">
      <div>
        {/* Panel Header with Circular Workdays Ring */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#161B2E] dark:text-[#F2F5FA]">
              {selectedDay.isToday ? "Today's earnings" : 'Day earnings'}
            </h2>
            <p className="mt-0.5 text-xs text-[#64708A] dark:text-[#8E9AB2]">
              Log each payment for {formatLongDate(selectedDate).split(',')[0]}
            </p>
          </div>
          <ProgressRing
            percent={workdaysHitPct}
            label={`${weekSummary.daysHit}/${weekSummary.workdaysTotal}`}
            size={48}
            strokeWidth={4.5}
          />
        </div>

        {/* Log Income Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label
              htmlFor="income-amount"
              className="block text-xs font-medium text-[#64708A] dark:text-[#8E9AB2]"
            >
              Amount ({currency})
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-lg font-bold text-[#7B879E] dark:text-[#7E8BA3]">
                {currency}
              </span>
              <input
                id="income-amount"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                placeholder="0.00"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                className="h-12 w-full rounded-2xl border border-slate-200/90 bg-[#F5F7FA] pl-9 pr-4 text-xl font-bold text-[#161B2E] tabular-nums outline-none transition focus:border-[#1E2438] focus:bg-white dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:focus:border-[#8CE3CB]"
              />
            </div>
            {errorMsg && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-300">
                {errorMsg}
              </p>
            )}
          </div>

          {/* 1-Tap Source Chips */}
          <div>
            <span className="block text-xs font-medium text-[#64708A] dark:text-[#8E9AB2]">
              Source tag (1-tap, optional)
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {SOURCE_CHIPS.map((tag) => {
                const active = selectedSource === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedSource((prev) => (prev === tag ? '' : tag))}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-[#1B7A7E] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                        : 'bg-[#F3F5F8] text-[#4C5870] hover:bg-[#E7EBF2] dark:bg-[#1F2537] dark:text-[#A0ADC6] dark:hover:bg-[#29324A]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="income-note"
              className="block text-xs font-medium text-[#64708A] dark:text-[#8E9AB2]"
            >
              Note (optional)
            </label>
            <input
              id="income-note"
              type="text"
              placeholder="e.g., Morning shift, invoice #12..."
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-2xl border border-slate-200/90 bg-[#F5F7FA] px-4 text-base text-[#161B2E] outline-none transition placeholder:text-[#8B97AE] focus:border-[#1E2438] focus:bg-white sm:text-sm dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:placeholder:text-[#6E7A94] dark:focus:border-[#8CE3CB]"
            />
          </div>

          <button
            type="submit"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1E2438] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#2B334E] active:scale-[0.99] dark:bg-[#8CE3CB] dark:text-[#141926] dark:hover:bg-[#76D8BD]"
          >
            <Plus className="h-4 w-4" />
            Add Income
          </button>
        </form>

        {/* One-Tap Quick Add Chips */}
        <div className="mt-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7B879E] dark:text-[#7E8BA3]">
            Quick add
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {amountStillNeededForDay > 0 && amountStillNeededForDay !== dailyMinimum && (
              <button
                type="button"
                onClick={() =>
                  handleQuickAdd(amountStillNeededForDay, 'Completed daily minimum')
                }
                className="min-h-[36px] rounded-full bg-[#1B7A7E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 tabular-nums dark:bg-[#8CE3CB] dark:text-[#141926]"
              >
                +{formatCurrency(amountStillNeededForDay, currency)} (Finish Day)
              </button>
            )}
            {quickPresets.map((preset) => (
              <button
                key={preset.amount}
                type="button"
                onClick={() => handleQuickAdd(preset.amount, preset.label)}
                className="min-h-[36px] rounded-full border border-slate-200/80 bg-[#F5F7FA] px-3.5 py-1.5 text-xs font-semibold text-[#39455E] transition hover:bg-[#E9EDF5] tabular-nums dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#29324A]"
              >
                +{formatCurrency(preset.amount, currency)}
              </button>
            ))}
          </div>
        </div>

        {/* Logged Entries List with Inline Edit */}
        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-[#242B40]">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#64708A] dark:text-[#8E9AB2]">
              Logged entries
            </h3>
            <span className="text-xs font-semibold text-[#161B2E] tabular-nums dark:text-[#F2F5FA]">
              {formatCurrency(selectedDay.earned, currency)}
            </span>
          </div>

          {selectedDay.entries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-[#7B879E] dark:border-[#2A3248] dark:text-[#7E8BA3]">
              No earnings logged yet for this day.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {selectedDay.entries.map((entry) => {
                const isEditing = editingId === entry.id;

                if (isEditing) {
                  return (
                    <li
                      key={entry.id}
                      className="space-y-2 rounded-2xl border border-[#1E2438]/30 bg-[#F5F7FA] p-3 dark:border-[#8CE3CB]/40 dark:bg-[#1F2537]"
                    >
                      <div className="flex items-center gap-2">
                        <div className="relative w-28 shrink-0">
                          <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs font-bold text-[#7B879E]">
                            {currency}
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            inputMode="decimal"
                            value={editAmount}
                            onChange={(e) => setEditAmount(e.target.value)}
                            aria-label="Edit entry amount"
                            className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-6 pr-2 text-base font-bold text-[#161B2E] tabular-nums outline-none sm:text-sm dark:border-[#343E57] dark:bg-[#171C2B] dark:text-[#F2F5FA]"
                          />
                        </div>
                        <input
                          type="text"
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Note"
                          aria-label="Edit entry note"
                          className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-base text-[#161B2E] outline-none sm:text-sm dark:border-[#343E57] dark:bg-[#171C2B] dark:text-[#F2F5FA]"
                        />
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-xs font-semibold text-[#64708A] hover:text-[#161B2E] dark:bg-[#171C2B] dark:text-[#A0ADC6]"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(entry.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-[#1E2438] px-3 text-xs font-semibold text-white hover:opacity-90 dark:bg-[#8CE3CB] dark:text-[#141926]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Save
                        </button>
                      </div>
                    </li>
                  );
                }

                return (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-2.5 rounded-2xl border border-transparent bg-[#F5F7FA] px-3.5 py-3 transition hover:border-slate-200/80 dark:border-[#2A3248] dark:bg-[#1F2537] dark:hover:border-[#37425E]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D9F2EC] text-[#11684E] dark:bg-[#1D3E3C] dark:text-[#8CE3CB]">
                        <Banknote className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#161B2E] dark:text-[#F2F5FA]">
                          {entry.note || 'Income entry'}
                        </p>
                        <p className="text-[11px] text-[#64708A] dark:text-[#8E9AB2]">
                          {new Date(entry.createdAt).toLocaleTimeString([], {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="mr-1 text-sm font-bold text-[#161B2E] tabular-nums dark:text-[#F2F5FA]">
                        +{formatCurrency(entry.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEdit(entry)}
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-[#7B879E] transition hover:bg-black/5 hover:text-[#161B2E] dark:text-[#8E9AB2] dark:hover:bg-white/10 dark:hover:text-white"
                        aria-label="Edit income entry"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(selectedDate, entry.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-[#7B879E] transition hover:bg-rose-500/12 hover:text-rose-600 dark:text-[#8E9AB2] dark:hover:text-rose-300"
                        aria-label="Delete income entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
