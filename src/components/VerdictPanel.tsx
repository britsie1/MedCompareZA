import {
  AlertTriangle,
  ArrowRight,
  Award,
  Calculator,
  ExternalLink,
  FileText,
  HeartPulse,
  Hospital,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type {
  HouseholdConfig,
  MedicalAidPlan,
  PersonaDefinition,
  ScoredPlanEntry,
} from '../types/medicalAid';
import { SCHEMES } from '../data/schemes';
import { formatRand } from '../lib/pricing';
import { generateComparisonVerdict } from '../lib/scoring';
import { PlanYearBadge } from './PlanYearBadge';

interface VerdictPanelProps {
  comparedPlans: MedicalAidPlan[];
  scoredMap: Record<string, ScoredPlanEntry>;
  persona: PersonaDefinition;
  household: HouseholdConfig;
  onInspectPlan: (planId: string) => void;
  onOpenSimulator?: () => void;
}

const WINNER_ICONS = [
  <Wallet key="cost" className="h-3.5 w-3.5 text-emerald-600" />,
  <Hospital key="hosp" className="h-3.5 w-3.5 text-sky-600" />,
  <Sparkles key="d2d" className="h-3.5 w-3.5 text-indigo-600" />,
  <HeartPulse key="chron" className="h-3.5 w-3.5 text-rose-600" />,
];

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  'Lowest Monthly Cost': 'Lowest Cost',
  'Strongest Hospital Cover': 'Best Hospital',
  'Richest Day-to-Day & MSA': 'Best Day-to-Day',
  'Best Chronic & Oncology': 'Best Chronic',
};

export function VerdictPanel({
  comparedPlans,
  scoredMap,
  persona,
  household,
  onInspectPlan,
  onOpenSimulator,
}: VerdictPanelProps) {
  if (comparedPlans.length < 2) return null;

  const verdict = generateComparisonVerdict(
    comparedPlans,
    scoredMap,
    persona,
    household,
  );
  if (!verdict) return null;

  const topPlan = verdict.topPlan;
  const topEntry = scoredMap[topPlan.id]!;
  const topScheme = SCHEMES[topPlan.schemeId];

  const showMajorCaveat =
    (topPlan.chronicChannel === 'state_only' ||
      topPlan.plannedAdmissionCopaySeverity === 'high' ||
      topPlan.specialistRatePercent === 100) &&
    Boolean(topPlan.watchOuts[0]);

  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-200/90 bg-white shadow-xs">
      {/* Main Top Verdict Row */}
      <div className="flex flex-col gap-3 bg-gradient-to-r from-emerald-50/70 via-white to-white p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5 sm:py-4">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
              <Award className="h-3 w-3" />
              #1 Match for {persona.title}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <span className={`h-2 w-2 rounded-full ${topScheme.dotClass}`} />
              {topScheme.shortName}
            </span>
          </div>

          <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg">
            {topPlan.schemeName} {topPlan.name}
          </h2>

          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
            {verdict.summary}
          </p>

          {showMajorCaveat && (
            <div className="mt-2 inline-flex items-start gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/80 px-2.5 py-1 text-[11px] text-amber-950">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                <strong className="font-semibold">Note:</strong> {topPlan.watchOuts[0]}
              </span>
            </div>
          )}
        </div>

        {/* Compact Metric Cluster + CTA */}
        <div className="flex shrink-0 flex-col gap-2.5 rounded-xl border border-emerald-200/80 bg-white p-3 shadow-2xs sm:items-end sm:gap-1.5 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
            <div className="text-left sm:text-right">
              <div className="flex flex-wrap items-baseline gap-1.5 sm:justify-end">
                <div className="text-base font-extrabold tabular-nums text-slate-900 sm:text-lg">
                  {formatRand(topEntry.pricing.monthlyTotal)}
                  <span className="text-xs font-medium text-slate-500">/mo</span>
                </div>
                <PlanYearBadge plan={topPlan} yoy={topEntry.yoy} compact />
              </div>
              <div className="text-[11px] text-slate-500">
                {topEntry.pricing.annualMsa > 0
                  ? `Incl. ${formatRand(topEntry.pricing.annualMsa)}/yr MSA`
                  : 'No personal MSA'}
              </div>
            </div>

            <div className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-center">
              <div className="text-sm font-extrabold leading-tight tabular-nums text-emerald-800 sm:text-base">
                {topEntry.score.overall}
                <span className="text-[10px] font-semibold opacity-70">/100</span>
              </div>
              <div className="text-[10px] font-bold text-emerald-700 uppercase">
                {topEntry.score.fitLabel}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-emerald-100 pt-2.5 sm:gap-3 sm:border-0 sm:pt-0">
            <button
              type="button"
              onClick={() => onInspectPlan(topPlan.id)}
              className="inline-flex items-center gap-1 py-1 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800 hover:underline sm:py-0"
            >
              <span>Full breakdown</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            {onOpenSimulator && (
              <button
                type="button"
                onClick={onOpenSimulator}
                className="inline-flex items-center gap-1 py-1 text-xs font-semibold text-violet-700 transition hover:text-violet-800 hover:underline sm:py-0"
              >
                <Calculator className="h-3.5 w-3.5" />
                <span>Simulate annual cost</span>
              </button>
            )}
            {topPlan.brochureUrl && (
              <a
                href={topPlan.brochureUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 py-1 text-xs font-semibold text-slate-600 transition hover:text-emerald-700 hover:underline sm:py-0"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Brochure</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Integrated 4-Column Category Winners Strip */}
      <div className="grid grid-cols-2 gap-px border-t border-slate-200/80 bg-slate-200/70 lg:grid-cols-4">
        {verdict.categoryWinners.map((winner, index) => {
          const scheme = SCHEMES[winner.plan.schemeId];
          const shortLabel =
            SHORT_CATEGORY_LABELS[winner.category] ?? winner.category;

          return (
            <button
              key={winner.category}
              type="button"
              onClick={() => onInspectPlan(winner.plan.id)}
              className="flex min-w-0 flex-col justify-between overflow-hidden bg-slate-50/90 px-3.5 py-2.5 text-left transition hover:bg-emerald-50/50"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate text-[10px] font-bold tracking-wide text-slate-500 uppercase">
                  {shortLabel}
                </span>
                {WINNER_ICONS[index]}
              </div>

              <div className="mt-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`inline-block h-2 w-2 shrink-0 rounded-full ${scheme.dotClass}`}
                  />
                  <span className="truncate font-display text-xs font-bold text-slate-900 sm:text-sm">
                    {scheme.shortName} {winner.plan.name}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[11px] font-semibold tabular-nums text-emerald-700">
                  {winner.stat}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
