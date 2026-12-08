import { useMemo } from 'react';
import {
  Calculator,
  CheckCircle2,
  ChevronDown,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import type {
  HouseholdConfig,
  MedicalAidPlan,
  ScoredPlanEntry,
} from '../types/medicalAid';
import type { CoverHistoryStatus } from '../types/switchAnalysis';
import { SCHEMES } from '../data/schemes';
import { calculateHouseholdPricing, formatRand } from '../lib/pricing';
import {
  assessWaitingPeriods,
  calculateLateJoinerPenalty,
} from '../lib/switchAnalysis';

interface LateJoinerSectionProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  applicantAge: number;
  creditableYearsSince35: number;
  coverStatus: CoverHistoryStatus;
  onChangeAge: (age: number) => void;
  onChangeCreditableYears: (years: number) => void;
  onChangeCoverStatus: (status: CoverHistoryStatus) => void;
  currentPlan: MedicalAidPlan | null;
  comparedPlans: MedicalAidPlan[];
  scoredMap: Record<string, ScoredPlanEntry>;
  household: HouseholdConfig;
}

const COVER_STATUS_OPTIONS: Array<{
  id: CoverHistoryStatus;
  label: string;
}> = [
  { id: 'continuous_24m_plus', label: 'Covered 2+ years (no big gap)' },
  { id: 'continuous_under_24m', label: 'Covered under 2 years' },
  { id: 'gap_over_90_days', label: 'First time or 90+ day gap' },
];

export function LateJoinerSection({
  isOpen,
  onToggleOpen,
  applicantAge,
  creditableYearsSince35,
  coverStatus,
  onChangeAge,
  onChangeCreditableYears,
  onChangeCoverStatus,
  currentPlan,
  comparedPlans,
  scoredMap,
  household,
}: LateJoinerSectionProps) {
  const maxCreditable = Math.max(0, applicantAge - 35);
  const clampedCreditable = Math.min(creditableYearsSince35, maxCreditable);

  const ljp = useMemo(
    () =>
      calculateLateJoinerPenalty({
        applicantAge,
        creditableYearsSince35: clampedCreditable,
        coverStatus,
      }),
    [applicantAge, clampedCreditable, coverStatus],
  );

  const crossSchemeWait = useMemo(
    () => assessWaitingPeriods(false, coverStatus),
    [coverStatus],
  );

  const currentScheme = currentPlan ? SCHEMES[currentPlan.schemeId] : null;
  const currentPricing = useMemo(() => {
    if (!currentPlan) return null;
    return (
      scoredMap[currentPlan.id]?.pricing ??
      calculateHouseholdPricing(currentPlan, household)
    );
  }, [currentPlan, scoredMap, household]);

  const currentRiskLjpRand = currentPricing
    ? Math.round(currentPricing.monthlyNetRiskCost * (ljp.penaltyPercent / 100))
    : 0;

  const comparedLjpRange = useMemo(() => {
    if (!ljp.applies || comparedPlans.length === 0) return null;
    const amounts = comparedPlans.map((plan) => {
      const pricing =
        scoredMap[plan.id]?.pricing ??
        calculateHouseholdPricing(plan, household);
      return Math.round(pricing.monthlyNetRiskCost * (ljp.penaltyPercent / 100));
    });
    return {
      min: Math.min(...amounts),
      max: Math.max(...amounts),
    };
  }, [ljp.applies, ljp.penaltyPercent, comparedPlans, scoredMap, household]);

  const hasNonDefaultCover = coverStatus !== 'continuous_24m_plus';

  return (
    <section
      id="late-joiner-section"
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-slate-50/80 sm:px-5 sm:py-4 dark:hover:bg-slate-800/40"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              ljp.applies
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                : hasNonDefaultCover
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Calculator className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-sm font-extrabold text-slate-900 sm:text-base dark:text-slate-50">
              Late-Joiner Fees &amp; Waiting Periods
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm dark:text-slate-400">
              Estimate South African age-35+ penalties and scheme switching waiting periods
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {ljp.applies ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold tabular-nums text-white">
              <ShieldAlert className="h-3.5 w-3.5" />
              +{ljp.penaltyPercent}% fee
            </span>
          ) : hasNonDefaultCover ? (
            <span
              className={`hidden items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold sm:inline-flex ${
                crossSchemeWait.severity === 'high'
                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                  : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {crossSchemeWait.conditionSpecificMonths > 0
                ? '12-mo condition wait'
                : '3-mo general wait'}
            </span>
          ) : (
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Check rules
            </span>
          )}
          <ChevronDown
            className={`h-5 w-5 text-slate-500 transition-transform dark:text-slate-400 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-slate-100 bg-slate-50/75 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Left Inputs */}
            <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
              <div className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                Your Age &amp; Cover History
              </div>

              <label className="block">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Oldest Adult Joining Age
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-extrabold tabular-nums text-slate-900 dark:bg-slate-800 dark:text-slate-50">
                    Age {applicantAge}
                  </span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={80}
                  step={1}
                  value={applicantAge}
                  onChange={(e) => onChangeAge(Number(e.target.value))}
                  className="mt-2 h-2.5 w-full cursor-pointer accent-emerald-600 dark:accent-emerald-500"
                />
              </label>

              <label className="block">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Years on SA Medical Aid Since Age 35
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-extrabold tabular-nums text-slate-900 dark:bg-slate-800 dark:text-slate-50">
                    {applicantAge < 35
                      ? 'Under 35'
                      : `${clampedCreditable} / ${maxCreditable} yrs`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={maxCreditable}
                  step={1}
                  disabled={applicantAge < 35}
                  value={clampedCreditable}
                  onChange={(e) =>
                    onChangeCreditableYears(Number(e.target.value))
                  }
                  className="mt-2 h-2.5 w-full cursor-pointer accent-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 dark:accent-emerald-500"
                />
              </label>

              <div>
                <div className="mb-2 text-xs font-bold text-slate-800 sm:text-sm dark:text-slate-200">
                  Your Previous Medical Aid Cover
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {COVER_STATUS_OPTIONS.map((opt) => {
                    const active = coverStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeCoverStatus(opt.id)}
                        className={`min-h-[40px] rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                          active
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-2xs'
                            : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Live Results */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                  Estimated Fee &amp; Waiting Periods
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                    ljp.penaltyPercent === 0
                      ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : ljp.penaltyPercent === 5
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {ljp.bandLabel}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-700 sm:text-sm dark:text-slate-300">
                South African late-joiner fees apply only to the{' '}
                <strong>hospital &amp; cover portion</strong> (not your Medical Savings).{' '}
                {ljp.applies ? (
                  currentPricing ? (
                    <span className="font-bold text-rose-700 dark:text-rose-400">
                      On your current plan&apos;s cover portion (
                      {formatRand(currentPricing.monthlyNetRiskCost)}/mo), a{' '}
                      {ljp.penaltyPercent}% fee adds ~
                      {formatRand(currentRiskLjpRand)}/mo. Estimated fees also update in the comparison columns above.
                    </span>
                  ) : comparedLjpRange ? (
                    <span className="font-bold text-rose-700 dark:text-rose-400">
                      Across your compared plans, a {ljp.penaltyPercent}% fee adds ~
                      {comparedLjpRange.min === comparedLjpRange.max
                        ? `${formatRand(comparedLjpRange.min)}/mo`
                        : `${formatRand(comparedLjpRange.min)}–${formatRand(comparedLjpRange.max)}/mo`}{' '}
                      on the cover portion.
                    </span>
                  ) : (
                    <span className="font-bold text-rose-700 dark:text-rose-400">
                      A {ljp.penaltyPercent}% late-joiner fee would apply to the risk portion of a new plan.
                    </span>
                  )
                ) : (
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    No late-joiner fee applies.
                  </span>
                )}
              </p>

              <div className="space-y-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/45 dark:text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    <strong>
                      Same Scheme{currentScheme ? ` (${currentScheme.shortName})` : ' Option Change'}:
                    </strong>{' '}
                    0-month waiting periods when changing plans at year-end.
                  </span>
                </div>

                <div
                  className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                    crossSchemeWait.severity === 'high'
                      ? 'border-rose-200 bg-rose-50/80 text-rose-950 dark:border-rose-800/70 dark:bg-rose-950/45 dark:text-rose-200'
                      : 'border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200'
                  }`}
                >
                  <Clock
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      crossSchemeWait.severity === 'high'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  />
                  <div>
                    <strong>Switching to Another Scheme: {crossSchemeWait.headline}</strong>
                    <div className="mt-0.5 opacity-95">
                      {crossSchemeWait.explanation}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
