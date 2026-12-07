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
        className={`inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 font-bold text-emerald-700 ${
          compact ? 'px-1.5 py-0.2 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'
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
        className={`inline-flex items-center rounded-md border border-amber-200 bg-amber-50 font-bold text-amber-800 ${
          compact ? 'px-1.5 py-0.2 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'
        }`}
      >
        Merged &apos;27
      </span>
    );
  }

  if (!yoy) return null;

  const toneClass =
    yoy.percentChange <= 0
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : yoy.percentChange <= 8
        ? 'border-slate-200 bg-slate-100 text-slate-700'
        : yoy.percentChange <= 10
          ? 'border-amber-200 bg-amber-50 text-amber-800'
          : 'border-rose-200 bg-rose-50 text-rose-700';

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
        compact ? 'px-1.5 py-0.2 text-[9px]' : 'px-1.5 py-0.5 text-[10px]'
      }`}
    >
      {formatYoYPercent(yoy.percentChange)} YoY
    </span>
  );
}
