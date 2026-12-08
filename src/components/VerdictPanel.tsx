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
  <Wallet key="cost" className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />,
  <Hospital key="hosp" className="h-4 w-4 text-sky-700 dark:text-sky-400" />,
  <Sparkles key="d2d" className="h-4 w-4 text-indigo-700 dark:text-indigo-400" />,
  <HeartPulse key="chron" className="h-4 w-4 text-rose-700 dark:text-rose-400" />,
];

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  'Lowest Monthly Cost': 'Lowest Monthly Price',
  'Strongest Hospital Cover': 'Best Hospital Cover',
  'Richest Day-to-Day & MSA': 'Best Day-to-Day Cover',
  'Best Chronic & Oncology': 'Best Chronic & Cancer',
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
    <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs dark:border-emerald-800/70 dark:bg-slate-900">
      {/* Main Top Verdict Row */}
      <div className="flex flex-col gap-4 bg-gradient-to-r from-emerald-50/80 via-white to-white p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:p-6 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
              <Award className="h-3.5 w-3.5 shrink-0" />
              <span>Top Pick for {persona.title}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <span className={`h-2.5 w-2.5 rounded-full ${topScheme.dotClass}`} />
              {topScheme.shortName}
            </span>
          </div>

          <h2 className="font-display text-xl font-extrabold text-slate-900 sm:text-2xl dark:text-slate-50">
            {topPlan.schemeName} {topPlan.name}
          </h2>

          <p className="mt-1.5 text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300">
            {verdict.summary}
          </p>

          {showMajorCaveat && (
            <div className="mt-3 inline-flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong className="font-bold">Important to know:</strong>{' '}
                {topPlan.watchOuts[0]}
              </span>
            </div>
          )}
        </div>

        {/* Metric Cluster + Clear Action Buttons */}
        <div className="flex shrink-0 flex-col gap-3 rounded-2xl border border-emerald-200/90 bg-white p-4 shadow-2xs lg:items-end lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none dark:border-emerald-800/60 dark:bg-slate-900/80 lg:dark:bg-transparent">
          <div className="flex w-full items-center justify-between gap-4 lg:w-auto lg:justify-end">
            <div className="text-left lg:text-right">
              <div className="flex flex-wrap items-baseline gap-2 lg:justify-end">
                <div className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatRand(topEntry.pricing.monthlyTotal)}
                  <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">/mo</span>
                </div>
                <PlanYearBadge plan={topPlan} yoy={topEntry.yoy} compact />
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-400">
                {topEntry.pricing.annualMsa > 0
                  ? `Includes ${formatRand(topEntry.pricing.annualMsa)}/yr for day-to-day bills`
                  : 'Hospital plan — no day-to-day savings'}
              </div>
            </div>

            <div className="shrink-0 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-center dark:border-emerald-800/70 dark:bg-emerald-950/60">
              <div className="text-lg font-extrabold leading-tight tabular-nums text-emerald-800 dark:text-emerald-300">
                {topEntry.score.overall}
                <span className="text-xs font-semibold opacity-75">/100</span>
              </div>
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                {topEntry.score.fitLabel}
              </div>
              <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Match Score
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-emerald-100 pt-3 lg:border-0 lg:pt-0 dark:border-emerald-900/50">
            <button
              type="button"
              onClick={() => onInspectPlan(topPlan.id)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-bold text-white shadow-2xs transition hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              <span>View Full Plan Details</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            {onOpenSimulator && (
              <button
                type="button"
                onClick={onOpenSimulator}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-sm font-bold text-violet-900 transition hover:bg-violet-100 dark:border-violet-800/70 dark:bg-violet-950/50 dark:text-violet-200 dark:hover:bg-violet-900/60"
              >
                <Calculator className="h-4 w-4" />
                <span>Estimate Yearly Cost</span>
              </button>
            )}
            {topPlan.brochureUrl && (
              <a
                href={topPlan.brochureUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-emerald-300"
              >
                <FileText className="h-4 w-4" />
                <span>Official Brochure (PDF)</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Integrated 4-Column Category Winners Strip */}
      <div className="grid grid-cols-1 gap-px border-t border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-800">
        {verdict.categoryWinners.map((winner, index) => {
          const scheme = SCHEMES[winner.plan.schemeId];
          const shortLabel =
            SHORT_CATEGORY_LABELS[winner.category] ?? winner.category;

          return (
            <button
              key={winner.category}
              type="button"
              onClick={() => onInspectPlan(winner.plan.id)}
              className="flex min-w-0 flex-col justify-between overflow-hidden bg-slate-50/90 px-4 py-3 text-left transition hover:bg-emerald-50/60 dark:bg-slate-900/95 dark:hover:bg-emerald-950/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                  {shortLabel}
                </span>
                {WINNER_ICONS[index]}
              </div>

              <div className="mt-1.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${scheme.dotClass}`}
                  />
                  <span className="truncate font-display text-sm font-extrabold text-slate-900 sm:text-base dark:text-slate-50">
                    {scheme.shortName} {winner.plan.name}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-xs font-bold tabular-nums text-emerald-800 sm:text-sm dark:text-emerald-400">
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
