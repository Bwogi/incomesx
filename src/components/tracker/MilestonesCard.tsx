import { useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Crown, Pencil, Plus, Target, Trash2, X } from 'lucide-react';
import type {
  AllTimeSummary,
  MilestoneScope,
  MilestoneSource,
  MonthSummary,
  SavingsMilestone,
} from '../../types';
import { computeMilestoneProgress } from '../../lib/calculator';
import { formatCurrency } from '../../lib/dates';

interface MilestonesCardProps {
  milestones: SavingsMilestone[];
  currentMonthSummary: MonthSummary;
  allTimeSummary: AllTimeSummary;
  currency: string;
  isPro?: boolean;
  onRequirePro?: (reason: string) => void;
  onAddMilestone: (
    title: string,
    targetAmount: number,
    scope: MilestoneScope,
    source: MilestoneSource
  ) => void;
  onUpdateMilestone: (
    milestoneId: string,
    title: string,
    targetAmount: number,
    scope: MilestoneScope,
    source: MilestoneSource
  ) => void;
  onDeleteMilestone: (milestoneId: string) => void;
}

const STARTER_PRESETS: Array<{
  title: string;
  targetAmount: number;
  scope: MilestoneScope;
  source: MilestoneSource;
}> = [
  { title: 'Rent / Housing', targetAmount: 2000, scope: 'month', source: 'earned' },
  { title: 'Monthly Bills', targetAmount: 800, scope: 'month', source: 'earned' },
  { title: 'Emergency Fund', targetAmount: 5000, scope: 'all_time', source: 'surplus' },
  { title: 'Debt Payoff', targetAmount: 3000, scope: 'all_time', source: 'surplus' },
];

function formatBucketLabel(scope: MilestoneScope, source: MilestoneSource): string {
  const period = scope === 'month' ? 'This month' : 'All-time';
  const pool = source === 'surplus' ? 'extra surplus' : 'take-home';
  return `${period} · ${pool}`;
}

export function MilestonesCard({
  milestones,
  currentMonthSummary,
  allTimeSummary,
  currency,
  isPro = false,
  onRequirePro,
  onAddMilestone,
  onUpdateMilestone,
  onDeleteMilestone,
}: MilestonesCardProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [scope, setScope] = useState<MilestoneScope>('month');
  const [source, setSource] = useState<MilestoneSource>('earned');

  const hitFreeMilestoneLimit = !isPro && milestones.length >= 1;

  function openNewForm(preset?: (typeof STARTER_PRESETS)[number]) {
    if (hitFreeMilestoneLimit && onRequirePro) {
      onRequirePro('Unlimited “Earning For” Milestones');
      return;
    }
    setEditingId(null);
    setTitle(preset?.title ?? '');
    setTargetInput(preset ? String(preset.targetAmount) : '');
    setScope(preset?.scope ?? 'month');
    setSource(preset?.source ?? 'earned');
    setFormOpen(true);
  }

  function openEditForm(m: SavingsMilestone) {
    setEditingId(m.id);
    setTitle(m.title);
    setTargetInput(String(m.targetAmount));
    setScope(m.scope);
    setSource(m.source);
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setTitle('');
    setTargetInput('');
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsedTarget = Number.parseFloat(targetInput);
    if (!title.trim() || !Number.isFinite(parsedTarget) || parsedTarget <= 0) return;

    if (editingId) {
      onUpdateMilestone(editingId, title, parsedTarget, scope, source);
    } else {
      onAddMilestone(title, parsedTarget, scope, source);
    }
    closeForm();
  }

  const progressList = milestones.map((m) =>
    computeMilestoneProgress(m, currentMonthSummary, allTimeSummary)
  );

  return (
    <section className="surface-card rounded-[24px] border border-slate-200/70 bg-white p-5 sm:p-6 dark:border-[#262E43] dark:bg-[#171C2B]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D7E3FA] text-[#2B4380] dark:bg-[#20293E] dark:text-[#93B4FF]">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#161B2E] dark:text-[#F2F5FA]">
              What you’re earning for
            </h2>
            <p className="text-xs text-[#64708A] dark:text-[#8E9AB2]">
              Watch every shift cover real bills &amp; savings milestones
            </p>
          </div>
        </div>

        {!formOpen && milestones.length < 12 && (
          <button
            type="button"
            onClick={() => openNewForm()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200/90 bg-[#F5F7FA] px-3.5 text-xs font-semibold text-[#161B2E] transition hover:bg-[#ECEFF5] dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:hover:bg-[#283047]"
          >
            {hitFreeMilestoneLimit ? (
              <Crown className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            {hitFreeMilestoneLimit ? 'Add more (Pro)' : 'Add goal'}
          </button>
        )}
      </div>

      {/* Add / Edit Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3 rounded-2xl border border-slate-200/80 bg-[#F5F7FA] p-4 dark:border-[#2A3248] dark:bg-[#131826]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#161B2E] dark:text-[#F2F5FA]">
              {editingId ? 'Edit milestone' : 'New bill or savings milestone'}
            </span>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close goal form"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#64708A] hover:bg-black/5 hover:text-[#161B2E] dark:text-[#8E9AB2] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-12">
            <input
              type="text"
              required
              maxLength={60}
              placeholder="e.g., Rent, Credit Card, Emergency Fund"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Milestone name"
              className="h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-base text-[#161B2E] outline-none placeholder:text-[#8B97AE] focus:border-[#1E2438] sm:col-span-7 sm:text-sm dark:border-[#343E57] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:placeholder:text-[#6E7A94] dark:focus:border-[#8CE3CB] dark:focus:bg-[#242C42]"
            />
            <div className="relative sm:col-span-5">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-bold text-[#7B879E]">
                {currency}
              </span>
              <input
                type="number"
                required
                min="1"
                step="1"
                inputMode="decimal"
                placeholder="Target amount"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                aria-label="Milestone target amount"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-7 pr-3 text-base font-bold text-[#161B2E] tabular-nums outline-none placeholder:text-[#8B97AE] focus:border-[#1E2438] sm:text-sm dark:border-[#343E57] dark:bg-[#1F2537] dark:text-[#F2F5FA] dark:placeholder:text-[#6E7A94] dark:focus:border-[#8CE3CB] dark:focus:bg-[#242C42]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-semibold text-[#64708A] dark:text-[#8E9AB2]">Track with:</span>
              <button
                type="button"
                onClick={() => {
                  setScope('month');
                  setSource('earned');
                }}
                className={`rounded-full px-3 py-1 font-semibold transition ${
                  scope === 'month' && source === 'earned'
                    ? 'bg-[#1E2438] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                    : 'bg-white text-[#4C5870] hover:bg-slate-100 dark:bg-[#1F2537] dark:text-[#A0ADC6]'
                }`}
              >
                This month’s take-home
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope('all_time');
                  setSource('surplus');
                }}
                className={`rounded-full px-3 py-1 font-semibold transition ${
                  scope === 'all_time' && source === 'surplus'
                    ? 'bg-[#1E2438] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                    : 'bg-white text-[#4C5870] hover:bg-slate-100 dark:bg-[#1F2537] dark:text-[#A0ADC6]'
                }`}
              >
                All-time surplus
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope('all_time');
                  setSource('earned');
                }}
                className={`rounded-full px-3 py-1 font-semibold transition ${
                  scope === 'all_time' && source === 'earned'
                    ? 'bg-[#1E2438] text-white dark:bg-[#8CE3CB] dark:text-[#141926]'
                    : 'bg-white text-[#4C5870] hover:bg-slate-100 dark:bg-[#1F2537] dark:text-[#A0ADC6]'
                }`}
              >
                All-time take-home
              </button>
            </div>

            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1E2438] px-4 text-xs font-semibold text-white transition hover:bg-[#2B334E] dark:bg-[#8CE3CB] dark:text-[#141926] dark:hover:bg-[#76D8BD]"
            >
              <Check className="h-3.5 w-3.5" />
              {editingId ? 'Save Goal' : 'Add Goal'}
            </button>
          </div>
        </form>
      )}

      {/* Empty Starter Strip */}
      {progressList.length === 0 && !formOpen && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#7B879E] dark:text-[#7E8BA3]">
            Quick start:
          </span>
          {STARTER_PRESETS.map((preset) => (
            <button
              key={preset.title}
              type="button"
              onClick={() => openNewForm(preset)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-[#F5F7FA] px-3 py-1.5 text-xs font-semibold text-[#39455E] transition hover:bg-[#ECEFF5] dark:border-[#2A3248] dark:bg-[#1F2537] dark:text-[#CBD5E1] dark:hover:bg-[#29324A]"
            >
              <Plus className="h-3 w-3 text-[#1B7A7E] dark:text-[#8CE3CB]" />
              {preset.title}
            </button>
          ))}
        </div>
      )}

      {/* Active Milestone Progress Bars */}
      {progressList.length > 0 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {progressList.map(({ milestone, currentAmount, remainingAmount, percent, completed }) => (
            <div
              key={milestone.id}
              className={`rounded-2xl border p-3.5 transition ${
                completed
                  ? 'border-[#8CE3CB]/70 bg-[#E6F7F4]/60 dark:border-[#274B52] dark:bg-[#193338]/75'
                  : 'border-slate-200/70 bg-[#F8F9FC] dark:border-[#262E43] dark:bg-[#131826]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="truncate text-sm font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                      {milestone.title}
                    </h3>
                    {completed && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#11684E] px-2 py-0.5 text-[10px] font-bold text-white dark:bg-[#8CE3CB] dark:text-[#141926]">
                        <CheckCircle2 className="h-3 w-3" />
                        Covered
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#64708A] dark:text-[#8E9AB2]">
                    {formatBucketLabel(milestone.scope, milestone.source)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => openEditForm(milestone)}
                    aria-label={`Edit ${milestone.title}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[#7B879E] hover:bg-black/5 hover:text-[#161B2E] dark:text-[#8E9AB2] dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMilestone(milestone.id)}
                    aria-label={`Delete ${milestone.title}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-[#7B879E] hover:bg-rose-500/12 hover:text-rose-600 dark:text-[#8E9AB2] dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-[#232B40]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    completed
                      ? 'bg-[#11684E] dark:bg-[#8CE3CB]'
                      : 'bg-[#3F949C] dark:bg-[#66B7B0]'
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 text-xs tabular-nums">
                <span className="font-bold text-[#161B2E] dark:text-[#F2F5FA]">
                  {formatCurrency(Math.min(currentAmount, milestone.targetAmount), currency)}
                  <span className="font-medium text-[#64708A] dark:text-[#8E9AB2]">
                    {' '}
                    / {formatCurrency(milestone.targetAmount, currency)}
                  </span>
                </span>
                <span
                  className={`font-semibold ${
                    completed
                      ? 'text-[#11684E] dark:text-[#8CE3CB]'
                      : 'text-[#64708A] dark:text-[#8E9AB2]'
                  }`}
                >
                  {completed ? '100%' : `${percent}% · ${formatCurrency(remainingAmount, currency)} left`}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
