import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Clock,
  MinusCircle,
  Plus,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import type {
  HouseholdConfig,
  MedicalAidPlan,
  ScoredPlanEntry,
} from '../types/medicalAid';
import type { CoverHistoryStatus, SwitchVerdictTag } from '../types/switchAnalysis';
import { SCHEMES } from '../data/schemes';
import { calculateHouseholdPricing, formatRand } from '../lib/pricing';
import {
  analyzePlanSwitch,
  assessWaitingPeriods,
  calculateLateJoinerPenalty,
  suggestSwitchAlternatives,
} from '../lib/switchAnalysis';

interface SwitchAnalyzerPanelProps {
  currentPlan: MedicalAidPlan;
  comparedPlans: MedicalAidPlan[];
  allPlans: MedicalAidPlan[];
  scoredMap: Record<string, ScoredPlanEntry>;
  household: HouseholdConfig;
  onOpenPicker: () => void;
  onClearCurrentPlan: () => void;
  onAddPlanToCompare: (planId: string) => void;
  onInspectPlan: (planId: string) => void;
}

const COVER_STATUS_OPTIONS: Array<{
  id: CoverHistoryStatus;
  label: string;
}> = [
  { id: 'continuous_24m_plus', label: '24+ mos (<90d gap)' },
  { id: 'continuous_under_24m', label: '<24 mos (<90d gap)' },
  { id: 'gap_over_90_days', label: '>90d gap / First-time' },
];

const VERDICT_BADGE_CLASSES: Record<SwitchVerdictTag, string> = {
  save_and_upgrade: 'border-emerald-200 bg-emerald-100 text-emerald-800',
  save_with_tradeoffs: 'border-sky-200 bg-sky-100 text-sky-800',
  upgrade_more_cost: 'border-violet-200 bg-violet-100 text-violet-800',
  costly_downgrade: 'border-rose-200 bg-rose-100 text-rose-800',
  similar: 'border-slate-200 bg-slate-100 text-slate-700',
};

export function SwitchAnalyzerPanel({
  currentPlan,
  comparedPlans,
  allPlans,
  scoredMap,
  household,
  onOpenPicker,
  onClearCurrentPlan,
  onAddPlanToCompare,
  onInspectPlan,
}: SwitchAnalyzerPanelProps) {
  const [showLjpPanel, setShowLjpPanel] = useState(false);
  const [applicantAge, setApplicantAge] = useState(35);
  const [creditableYearsSince35, setCreditableYearsSince35] = useState(0);
  const [coverStatus, setCoverStatus] =
    useState<CoverHistoryStatus>('continuous_24m_plus');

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

  const currentPricing = useMemo(
    () =>
      scoredMap[currentPlan.id]?.pricing ??
      calculateHouseholdPricing(currentPlan, household),
    [scoredMap, currentPlan, household],
  );
  const currentScheme = SCHEMES[currentPlan.schemeId];
  const isCurrentInMatrix = comparedPlans.some((p) => p.id === currentPlan.id);

  const currentRiskLjpRand = Math.round(
    currentPricing.monthlyNetRiskCost * (ljp.penaltyPercent / 100),
  );

  const crossSchemeWait = useMemo(
    () => assessWaitingPeriods(false, coverStatus),
    [coverStatus],
  );

  const otherComparedPlans = useMemo(
    () => comparedPlans.filter((p) => p.id !== currentPlan.id),
    [comparedPlans, currentPlan.id],
  );

  const analyses = useMemo(
    () =>
      otherComparedPlans
        .map((candidate) =>
          analyzePlanSwitch(currentPlan, candidate, household, ljp.penaltyPercent),
        )
        .sort((a, b) => a.monthlyDiff - b.monthlyDiff),
    [otherComparedPlans, currentPlan, household, ljp.penaltyPercent],
  );

  const suggestedAlternatives = useMemo(
    () =>
      otherComparedPlans.length === 0
        ? suggestSwitchAlternatives(currentPlan, allPlans, scoredMap, 3)
        : [],
    [otherComparedPlans.length, currentPlan, allPlans, scoredMap],
  );

  const handleAgeChange = (nextAge: number) => {
    setApplicantAge(nextAge);
    const nextMax = Math.max(0, nextAge - 35);
    if (creditableYearsSince35 > nextMax) {
      setCreditableYearsSince35(nextMax);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-xs">
      {/* Anchor Header Strip */}
      <div className="flex flex-col gap-3 bg-gradient-to-r from-sky-50/80 via-white to-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
              <BookmarkCheck className="h-3 w-3" />
              My Current Plan
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <span className={`h-2 w-2 rounded-full ${currentScheme.dotClass}`} />
              {currentScheme.shortName}
            </span>
            <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-700">
              {currentPlan.specialistRatePercent}% tariff
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="font-display text-sm font-extrabold text-slate-900 sm:text-base">
              {currentPlan.schemeName} {currentPlan.name}
            </h2>
            <span className="text-xs font-bold tabular-nums text-slate-800">
              {formatRand(currentPricing.monthlyTotal)}/mo
            </span>
            <span className="text-[11px] tabular-nums text-slate-500">
              ({formatRand(currentPricing.monthlyTotal * 12)}/yr ·{' '}
              {currentPricing.annualMsa > 0
                ? `${formatRand(currentPricing.annualMsa)}/yr MSA`
                : 'No personal MSA'}
              )
            </span>
          </div>
        </div>

        {/* Right Action Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {!isCurrentInMatrix && (
            <button
              type="button"
              onClick={() => onAddPlanToCompare(currentPlan.id)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add to matrix</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowLjpPanel((prev) => !prev)}
            aria-expanded={showLjpPanel}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${
              showLjpPanel || ljp.applies
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Calculator className="h-3.5 w-3.5" />
            <span>LJP &amp; Waiting Periods</span>
            {ljp.applies && (
              <span className="rounded-full bg-rose-600 px-1.5 py-0.2 text-[10px] font-bold tabular-nums text-white">
                +{ljp.penaltyPercent}%
              </span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                showLjpPanel ? 'rotate-180' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onOpenPicker}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Change</span>
          </button>

          <button
            type="button"
            onClick={onClearCurrentPlan}
            aria-label="Clear current plan"
            title="Clear current plan"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </div>

      {/* Collapsible LJP & Waiting Periods Calculator */}
      {showLjpPanel && (
        <div className="border-t border-sky-100 bg-slate-50/80 p-3.5 sm:px-5 sm:py-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Left Inputs */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-xs font-extrabold text-slate-900">
                Late-Joiner Penalty (LJP) &amp; Cover History
              </div>

              <label className="block">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    Oldest Adult Joining Age
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold tabular-nums text-slate-900">
                    Age {applicantAge}
                  </span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={80}
                  step={1}
                  value={applicantAge}
                  onChange={(e) => handleAgeChange(Number(e.target.value))}
                  className="mt-1.5 h-2 w-full cursor-pointer accent-sky-600 sm:h-1.5"
                />
              </label>

              <label className="block">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    Years on SA Medical Aid Since Age 35
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold tabular-nums text-slate-900">
                    {clampedCreditable} / {maxCreditable} yrs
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
                    setCreditableYearsSince35(Number(e.target.value))
                  }
                  className="mt-1.5 h-2 w-full cursor-pointer accent-sky-600 disabled:cursor-not-allowed disabled:opacity-40 sm:h-1.5"
                />
              </label>

              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-700">
                  Prior SA Medical Aid Continuity
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {COVER_STATUS_OPTIONS.map((opt) => {
                    const active = coverStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCoverStatus(opt.id)}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                          active
                            ? 'border-sky-600 bg-sky-600 text-white shadow-2xs'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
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
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900">
                  Statutory Penalty &amp; Waiting Period Assessment
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                    ljp.penaltyPercent === 0
                      ? 'bg-emerald-100 text-emerald-800'
                      : ljp.penaltyPercent === 5
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  <ShieldAlert className="h-3 w-3" />
                  {ljp.bandLabel}
                </span>
              </div>

              <p className="text-[11px] leading-relaxed text-slate-600">
                Regulation 13 LJP applies only to the{' '}
                <strong>risk portion</strong> of contributions (not Medical Savings).{' '}
                {ljp.applies ? (
                  <span className="font-semibold text-rose-700">
                    On your current plan&apos;s risk portion (
                    {formatRand(currentPricing.monthlyNetRiskCost)}/mo), a{' '}
                    {ljp.penaltyPercent}% penalty adds ~
                    {formatRand(currentRiskLjpRand)}/mo.
                  </span>
                ) : (
                  <span className="font-semibold text-emerald-700">
                    No late-joiner surcharge applies.
                  </span>
                )}
              </p>

              <div className="space-y-1.5 border-t border-slate-100 pt-2">
                <div className="flex items-start gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1.5 text-[11px] text-emerald-950">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>
                    <strong>Same-Scheme ({currentScheme.shortName}):</strong> 0-month waiting periods during annual option change.
                  </span>
                </div>

                <div
                  className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    crossSchemeWait.severity === 'high'
                      ? 'border-rose-200 bg-rose-50/80 text-rose-950'
                      : 'border-amber-200 bg-amber-50/80 text-amber-950'
                  }`}
                >
                  <Clock
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      crossSchemeWait.severity === 'high'
                        ? 'text-rose-600'
                        : 'text-amber-600'
                    }`}
                  />
                  <div>
                    <strong>Cross-Scheme: {crossSchemeWait.headline}</strong>
                    <div className="mt-0.5 opacity-90">
                      {crossSchemeWait.explanation}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Candidate Switch Diff Cards */}
      <div className="border-t border-slate-100 p-3.5 sm:px-5 sm:py-4">
        {otherComparedPlans.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-4 text-center sm:text-left">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xs font-bold text-slate-900">
                  Add other plans to see a switch analysis vs {currentPlan.name}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Pick one of these top-matched alternatives to compare monthly savings and benefit trade-offs immediately:
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-end">
                {suggestedAlternatives.map((alt) => {
                  const altScheme = SCHEMES[alt.schemeId];
                  return (
                    <button
                      key={alt.id}
                      type="button"
                      onClick={() => onAddPlanToCompare(alt.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-emerald-400 hover:bg-emerald-50"
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${altScheme.dotClass}`}
                      />
                      <span>Compare {alt.name}</span>
                      <Plus className="h-3 w-3 text-emerald-600" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {analyses.map((analysis) => {
              const { candidatePlan } = analysis;
              const candidateScheme = SCHEMES[candidatePlan.schemeId];
              const waiting = assessWaitingPeriods(
                analysis.sameScheme,
                coverStatus,
              );

              return (
                <article
                  key={candidatePlan.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                >
                  <div>
                    {/* Header Row */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${candidateScheme.dotClass}`}
                          />
                          <h3 className="truncate font-display text-sm font-extrabold text-slate-900">
                            {candidateScheme.shortName} {candidatePlan.name}
                          </h3>
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${VERDICT_BADGE_CLASSES[analysis.verdictTag]}`}
                          >
                            {analysis.verdictLabel}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {analysis.sameScheme
                            ? 'Same scheme (0-mo option change)'
                            : 'Cross-scheme switch'}
                        </div>
                      </div>

                      {/* Prominent Cost Delta */}
                      <div className="shrink-0 text-right">
                        {analysis.monthlyDiff < 0 ? (
                          <>
                            <div className="text-sm font-extrabold tabular-nums text-emerald-700">
                              Save {formatRand(Math.abs(analysis.monthlyDiff))}/mo
                            </div>
                            <div className="text-[11px] font-semibold tabular-nums text-emerald-600">
                              Save {formatRand(Math.abs(analysis.annualDiff))}/yr
                            </div>
                          </>
                        ) : analysis.monthlyDiff > 0 ? (
                          <>
                            <div className="text-sm font-extrabold tabular-nums text-rose-700">
                              +{formatRand(analysis.monthlyDiff)}/mo
                            </div>
                            <div className="text-[11px] font-semibold tabular-nums text-rose-600">
                              +{formatRand(analysis.annualDiff)}/yr
                            </div>
                          </>
                        ) : (
                          <div className="text-sm font-extrabold text-slate-700">
                            Same monthly cost
                          </div>
                        )}
                        {ljp.applies && (
                          <div className="mt-0.5 text-[10px] font-semibold tabular-nums text-amber-800">
                            +{formatRand(analysis.estimatedMonthlyLjpRand)}/mo est. LJP ({ljp.penaltyPercent}% on risk)
                          </div>
                        )}
                      </div>
                    </div>

                    {/* What You Gain vs What You Lose */}
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {/* Gains */}
                      <div className="rounded-lg border border-emerald-200/70 bg-white p-2.5">
                        <div className="mb-1.5 text-[10px] font-bold tracking-wide text-emerald-800 uppercase">
                          What You Gain
                        </div>
                        {analysis.gains.length === 0 ? (
                          <div className="text-[11px] text-slate-400">
                            No major benefit upgrades
                          </div>
                        ) : (
                          <ul className="space-y-1">
                            {analysis.gains.slice(0, 4).map((item) => (
                              <li
                                key={`${item.category}-${item.label}`}
                                className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-700"
                              >
                                <PlusCircle className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                                <span>
                                  <strong className="font-semibold text-slate-900">
                                    {item.label}
                                  </strong>{' '}
                                  <span className="text-slate-500">
                                    ({item.detail})
                                  </span>
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Losses */}
                      <div className="rounded-lg border border-amber-200/70 bg-white p-2.5">
                        <div className="mb-1.5 text-[10px] font-bold tracking-wide text-amber-900 uppercase">
                          What You Lose
                        </div>
                        {analysis.losses.length === 0 ? (
                          <div className="text-[11px] font-medium text-emerald-700">
                            No major benefit downgrades
                          </div>
                        ) : (
                          <ul className="space-y-1">
                            {analysis.losses.slice(0, 4).map((item) => (
                              <li
                                key={`${item.category}-${item.label}`}
                                className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-700"
                              >
                                <MinusCircle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
                                <span>
                                  <strong className="font-semibold text-slate-900">
                                    {item.label}
                                  </strong>{' '}
                                  <span className="text-slate-500">
                                    ({item.detail})
                                  </span>
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Footer: Waiting Period Chip + Breakdown */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                        waiting.severity === 'none'
                          ? 'bg-emerald-100 text-emerald-800'
                          : waiting.severity === 'high'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {waiting.severity === 'high' ? (
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                      ) : (
                        <Clock className="h-3 w-3 shrink-0" />
                      )}
                      {waiting.headline}
                    </span>

                    <button
                      type="button"
                      onClick={() => onInspectPlan(candidatePlan.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      <span>Full breakdown</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
