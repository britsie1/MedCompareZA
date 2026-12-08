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
  { id: 'continuous_24m_plus', label: 'Covered 2+ years (no big gap)' },
  { id: 'continuous_under_24m', label: 'Covered under 2 years' },
  { id: 'gap_over_90_days', label: 'First time or 90+ day gap' },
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
      <div className="flex flex-col gap-3 bg-gradient-to-r from-sky-50/80 via-white to-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-3 py-0.5 text-xs font-bold tracking-wide text-white uppercase">
              <BookmarkCheck className="h-3.5 w-3.5" />
              My Current Plan
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 sm:text-sm">
              <span className={`h-2.5 w-2.5 rounded-full ${currentScheme.dotClass}`} />
              {currentScheme.shortName}
            </span>
            <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-slate-800">
              {currentPlan.specialistRatePercent}% specialist rate
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg">
              {currentPlan.schemeName} {currentPlan.name}
            </h2>
            <span className="text-sm font-extrabold tabular-nums text-slate-900">
              {formatRand(currentPricing.monthlyTotal)}/mo
            </span>
            <span className="text-xs tabular-nums text-slate-600 sm:text-sm">
              ({formatRand(currentPricing.monthlyTotal * 12)}/yr ·{' '}
              {currentPricing.annualMsa > 0
                ? `${formatRand(currentPricing.annualMsa)}/yr savings`
                : 'No personal savings'}
              )
            </span>
          </div>
        </div>

        {/* Right Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isCurrentInMatrix && (
            <button
              type="button"
              onClick={() => onAddPlanToCompare(currentPlan.id)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Add to comparison</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowLjpPanel((prev) => !prev)}
            aria-expanded={showLjpPanel}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition sm:text-sm ${
              showLjpPanel || ljp.applies
                ? 'border-amber-300 bg-amber-50 text-amber-950'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Calculator className="h-4 w-4" />
            <span>Late-Joiner Fees &amp; Waiting Periods</span>
            {ljp.applies && (
              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold tabular-nums text-white">
                +{ljp.penaltyPercent}%
              </span>
            )}
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                showLjpPanel ? 'rotate-180' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onOpenPicker}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-50 sm:text-sm"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Change</span>
          </button>

          <button
            type="button"
            onClick={onClearCurrentPlan}
            aria-label="Clear current plan"
            title="Clear current plan"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:text-sm"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </div>

      {/* Collapsible LJP & Waiting Periods Calculator */}
      {showLjpPanel && (
        <div className="border-t border-sky-100 bg-slate-50/80 p-4 sm:px-5 sm:py-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Left Inputs */}
            <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-sm font-extrabold text-slate-900">
                Late-Joiner Fee &amp; Cover History
              </div>

              <label className="block">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-semibold text-slate-800">
                    Oldest Adult Joining Age
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-extrabold tabular-nums text-slate-900">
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
                  className="mt-2 h-2.5 w-full cursor-pointer accent-sky-600"
                />
              </label>

              <label className="block">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-semibold text-slate-800">
                    Years on SA Medical Aid Since Age 35
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-extrabold tabular-nums text-slate-900">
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
                  className="mt-2 h-2.5 w-full cursor-pointer accent-sky-600 disabled:cursor-not-allowed disabled:opacity-40"
                />
              </label>

              <div>
                <div className="mb-2 text-xs font-bold text-slate-800 sm:text-sm">
                  Your Previous Medical Aid Cover
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {COVER_STATUS_OPTIONS.map((opt) => {
                    const active = coverStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCoverStatus(opt.id)}
                        className={`min-h-[40px] rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                          active
                            ? 'border-sky-600 bg-sky-600 text-white shadow-2xs'
                            : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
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
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-slate-900">
                  Late-Joiner Fee &amp; Waiting Period Result
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                    ljp.penaltyPercent === 0
                      ? 'bg-emerald-100 text-emerald-900'
                      : ljp.penaltyPercent === 5
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-rose-100 text-rose-900'
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {ljp.bandLabel}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
                South African late-joiner fees apply only to the{' '}
                <strong>hospital &amp; cover portion</strong> (not your Medical Savings).{' '}
                {ljp.applies ? (
                  <span className="font-bold text-rose-700">
                    On your current plan&apos;s cover portion (
                    {formatRand(currentPricing.monthlyNetRiskCost)}/mo), a{' '}
                    {ljp.penaltyPercent}% fee adds ~
                    {formatRand(currentRiskLjpRand)}/mo.
                  </span>
                ) : (
                  <span className="font-bold text-emerald-700">
                    No late-joiner fee applies.
                  </span>
                )}
              </p>

              <div className="space-y-2 border-t border-slate-100 pt-2.5">
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-950">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    <strong>Same Scheme ({currentScheme.shortName}):</strong> 0-month waiting periods when changing plans at year-end.
                  </span>
                </div>

                <div
                  className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                    crossSchemeWait.severity === 'high'
                      ? 'border-rose-200 bg-rose-50/80 text-rose-950'
                      : 'border-amber-200 bg-amber-50/80 text-amber-950'
                  }`}
                >
                  <Clock
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      crossSchemeWait.severity === 'high'
                        ? 'text-rose-600'
                        : 'text-amber-600'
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
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {/* Gains */}
                      <div className="rounded-xl border border-emerald-200 bg-white p-3">
                        <div className="mb-1.5 text-xs font-extrabold tracking-wide text-emerald-800 uppercase">
                          What You Gain
                        </div>
                        {analysis.gains.length === 0 ? (
                          <div className="text-xs text-slate-500">
                            No major benefit upgrades
                          </div>
                        ) : (
                          <ul className="space-y-1.5">
                            {analysis.gains.slice(0, 4).map((item) => (
                              <li
                                key={`${item.category}-${item.label}`}
                                className="flex items-start gap-2 text-xs leading-snug text-slate-800 sm:text-sm"
                              >
                                <PlusCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                <span>
                                  <strong className="font-bold text-slate-900">
                                    {item.label}
                                  </strong>{' '}
                                  <span className="text-slate-600">
                                    ({item.detail})
                                  </span>
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Losses */}
                      <div className="rounded-xl border border-amber-200 bg-white p-3">
                        <div className="mb-1.5 text-xs font-extrabold tracking-wide text-amber-900 uppercase">
                          What You Lose
                        </div>
                        {analysis.losses.length === 0 ? (
                          <div className="text-xs font-semibold text-emerald-700">
                            No major benefit downgrades
                          </div>
                        ) : (
                          <ul className="space-y-1.5">
                            {analysis.losses.slice(0, 4).map((item) => (
                              <li
                                key={`${item.category}-${item.label}`}
                                className="flex items-start gap-2 text-xs leading-snug text-slate-800 sm:text-sm"
                              >
                                <MinusCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                                <span>
                                  <strong className="font-bold text-slate-900">
                                    {item.label}
                                  </strong>{' '}
                                  <span className="text-slate-600">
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
