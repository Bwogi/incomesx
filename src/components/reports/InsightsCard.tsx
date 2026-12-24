import { Award, Layers, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import type { InsightKind, PlainEnglishInsight } from '../../lib/insights';

interface InsightsCardProps {
  insights: PlainEnglishInsight[];
  periodLabel: string;
}

function getInsightIcon(kind: InsightKind) {
  switch (kind) {
    case 'best_day':
      return Award;
    case 'gap_closer':
      return Layers;
    case 'recovery':
      return ShieldCheck;
    case 'consistency':
      return TrendingUp;
  }
}

export function InsightsCard({ insights, periodLabel }: InsightsCardProps) {
  if (insights.length === 0) return null;

  return (
    <section className="surface-card rounded-[24px] border border-slate-200/70 bg-white p-5 sm:p-6 dark:border-[#262E43] dark:bg-[#171C2B]">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E6F7F4] text-[#11684E] dark:bg-[#193338] dark:text-[#8CE3CB]">
          <Sparkles className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#161B2E] dark:text-[#F2F5FA]">
            Where Your Wins Come From
          </h2>
          <p className="text-xs text-[#64708A] dark:text-[#8E9AB2]">
            Plain-English coaching insights for {periodLabel}
          </p>
        </div>
      </div>

      <div
        className={`mt-4 grid gap-3 ${
          insights.length >= 4
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            : insights.length === 3
              ? 'grid-cols-1 sm:grid-cols-3'
              : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {insights.map((item) => {
          const Icon = getInsightIcon(item.kind);
          const toneClasses =
            item.tone === 'positive'
              ? 'border-[#8CE3CB]/50 bg-[#E6F7F4]/55 dark:border-[#274B52] dark:bg-[#193338]/75'
              : item.tone === 'warm'
                ? 'border-[#F3D79B]/70 bg-[#FFF8E6]/70 dark:border-[#5D4C2D]/70 dark:bg-[#3A3122]/65'
                : 'border-[#C5D8FA]/70 bg-[#EEF4FF]/70 dark:border-[#303E5E] dark:bg-[#20293E]/75';

          const badgeClasses =
            item.tone === 'positive'
              ? 'text-[#11684E] dark:text-[#8CE3CB]'
              : item.tone === 'warm'
                ? 'text-[#8A5300] dark:text-[#F7CE76]'
                : 'text-[#3156A8] dark:text-[#93B4FF]';

          return (
            <div key={item.kind} className={`rounded-2xl border p-3.5 ${toneClasses}`}>
              <p
                className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${badgeClasses}`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {item.label}
              </p>
              <p className="mt-1.5 text-sm font-extrabold text-[#161B2E] tabular-nums dark:text-[#F2F5FA]">
                {item.headline}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#4C5870] dark:text-[#A0ADC6]">
                {item.detail}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
