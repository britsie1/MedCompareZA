import type { MedicalAidPlan, YoYChange } from '../types/medicalAid';
import { formatRand, formatYoYPercent } from '../lib/pricing';

interface PlanYearBadgeProps {
  plan: MedicalAidPlan;
  yoy?: YoYChange | null;
  compact?: boolean;
}

export function PlanYearBadge({ plan, yoy, compact = false }: PlanYearBadgeProps) {
  if (plan.isNewInYear) {
    return (
      <span
        title="Newly launched for 2027 — no 2026 comparator"
        className={`inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 font-bold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300 ${
          compact ? 'px-2 py-0.5 text-xs' : 'px-2 py-0.5 text-xs'
        }`}
      >
        New 2027
      </span>
    );
  }

  if (plan.discontinuedAfterYear === 2026) {
    return (
      <span
        title={plan.discontinuedNote ?? 'Discontinued or merged after 2026'}
        className={`inline-flex items-center rounded-md border border-amber-200 bg-amber-50 font-bold text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300 ${
          compact ? 'px-2 py-0.5 text-xs' : 'px-2 py-0.5 text-xs'
        }`}
      >
        Merged &apos;27
      </span>
    );
  }

  if (!yoy) return null;

  const toneClass =
    yoy.percentChange <= 0
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
      : yoy.percentChange <= 8
        ? 'border-slate-200 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
        : yoy.percentChange <= 10
          ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300'
          : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300';

  const sign = yoy.monthlyDiff >= 0 ? '+' : '-';
  const tooltip = `${yoy.previousYear}: ${formatRand(
    yoy.previousMonthlyTotal,
  )}/mo → ${plan.year ?? 2027}: ${formatRand(
    yoy.previousMonthlyTotal + yoy.monthlyDiff,
  )}/mo (${sign}${formatRand(Math.abs(yoy.monthlyDiff))}/mo)`;

  return (
    <span
      title={tooltip}
      className={`inline-flex items-center rounded-md border font-bold tabular-nums ${toneClass} ${
        compact ? 'px-2 py-0.5 text-xs' : 'px-2 py-0.5 text-xs'
      }`}
    >
      {formatYoYPercent(yoy.percentChange)} vs {yoy.previousYear}
    </span>
  );
}
