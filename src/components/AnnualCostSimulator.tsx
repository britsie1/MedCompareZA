import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ambulance,
  ArrowRight,
  Award,
  Baby,
  Calculator,
  Check,
  ChevronDown,
  Heart,
  Info,
  LayoutGrid,
  Pill,
  Plus,
  RotateCcw,
  Scissors,
  ShieldPlus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  HouseholdConfig,
  MedicalAidPlan,
  PlanYear,
  ScoredPlanEntry,
} from '../types/medicalAid';
import type {
  ScenarioPreset,
  SimulationConfig,
  SpecialistBillingPercent,
} from '../types/simulator';
import { getComparisonPresets } from '../data/plans';
import { SCHEMES } from '../data/schemes';
import { formatRand } from '../lib/pricing';
import {
  GP_VISIT_UNIT_COST,
  SCENARIO_PRESETS,
  SPECIALIST_CONSULT_UNIT_COST,
  calculateAnnualSarsTaxCredit,
  calculateMonthlySarsTaxCredit,
  createDefaultSimulationConfig,
  generateSimulationInsights,
  getMonthName,
  getScenarioPreset,
  simulateComparedPlans,
} from '../lib/simulator';
import { AddPlanModal } from './AddPlanModal';
import { PlanYearBadge } from './PlanYearBadge';

interface AnnualCostSimulatorProps {
  allPlans: MedicalAidPlan[];
  comparedPlans: MedicalAidPlan[];
  planYear: PlanYear;
  scoredMap: Record<string, ScoredPlanEntry>;
  household: HouseholdConfig;
  currentPlanId?: string | null;
  config: SimulationConfig;
  onChangeConfig: (next: SimulationConfig) => void;
  onTogglePlan: (planId: string) => void;
  onRemovePlan: (planId: string) => void;
  onApplyPreset: (planIds: string[]) => void;
  onSwitchToBrowse: () => void;
  onInspectPlan: (planId: string) => void;
}

const SPECIALIST_BILLING_OPTIONS: Array<{
  value: SpecialistBillingPercent;
  label: string;
}> = [
  { value: 100, label: '100% Network' },
  { value: 200, label: '200%' },
  { value: 250, label: '250%' },
  { value: 300, label: '300%' },
];

function ScenarioIcon({
  icon,
  className,
}: {
  icon: ScenarioPreset['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'heart':
      return <Heart className={className} />;
    case 'scissors':
      return <Scissors className={className} />;
    case 'baby':
      return <Baby className={className} />;
    case 'ambulance':
      return <Ambulance className={className} />;
    case 'pill':
      return <Pill className={className} />;
  }
}

export function AnnualCostSimulator({
  allPlans,
  comparedPlans,
  planYear,
  scoredMap,
  household,
  currentPlanId = null,
  config,
  onChangeConfig,
  onTogglePlan,
  onRemovePlan,
  onApplyPreset,
  onSwitchToBrowse,
  onInspectPlan,
}: AnnualCostSimulatorProps) {
  const [sortBy, setSortBy] = useState<'lowest_cost' | 'compare_order'>('lowest_cost');
  const [showCustomizeControls, setShowCustomizeControls] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPresetsMenu, setShowPresetsMenu] = useState(false);
  const [showAssumptions, setShowAssumptions] = useState(false);
  const presetsMenuRef = useRef<HTMLDivElement>(null);

  const presets = useMemo(() => getComparisonPresets(planYear), [planYear]);
  const activeScenario = useMemo(
    () => getScenarioPreset(config.scenarioId),
    [config.scenarioId],
  );

  useEffect(() => {
    if (!showPresetsMenu) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPresetsMenu(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        presetsMenuRef.current &&
        !presetsMenuRef.current.contains(e.target as Node)
      ) {
        setShowPresetsMenu(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showPresetsMenu]);

  const rawResults = useMemo(
    () => simulateComparedPlans(comparedPlans, household, config),
    [comparedPlans, household, config],
  );

  const insights = useMemo(
    () => generateSimulationInsights(rawResults, household, config),
    [rawResults, household, config],
  );

  const rankedResults = useMemo(() => {
    const sorted = [...rawResults].sort(
      (a, b) => a.effectiveAnnualCost - b.effectiveAnnualCost,
    );
    const rankMap = new Map<string, number>();
    sorted.forEach((r, idx) => rankMap.set(r.plan.id, idx + 1));

    const minEffectiveCost = sorted[0]?.effectiveAnnualCost ?? 0;
    const currentEffectiveCost = currentPlanId
      ? rawResults.find((r) => r.plan.id === currentPlanId)?.effectiveAnnualCost
      : undefined;
    const displayList = sortBy === 'lowest_cost' ? sorted : rawResults;
    const maxBarTotal = Math.max(
      1,
      ...rawResults.map((r) => Math.max(r.annualCashOutflow, r.effectiveAnnualCost)),
    );

    return {
      displayList,
      rankMap,
      minEffectiveCost,
      currentEffectiveCost,
      maxBarTotal,
    };
  }, [rawResults, sortBy, currentPlanId]);

  const monthlyTaxCredit = calculateMonthlySarsTaxCredit(household);
  const annualTaxCredit = calculateAnnualSarsTaxCredit(household);

  const handleSelectScenario = (scenarioId: ScenarioPreset['id']) => {
    onChangeConfig(
      createDefaultSimulationConfig(scenarioId, household, {
        includeGapCover: config.includeGapCover,
        gapCoverMonthly: config.gapCoverMonthly,
        includeSarsTaxCredit: config.includeSarsTaxCredit,
        creditUnusedMsa: config.creditUnusedMsa,
        specialistBillingPercent: config.specialistBillingPercent,
        useNetworkHospital: config.useNetworkHospital,
      }),
    );
  };

  const handleReset = () => {
    onChangeConfig(createDefaultSimulationConfig(config.scenarioId, household));
  };

  const gpAnnualEstimate = config.gpVisitsPerYear * GP_VISIT_UNIT_COST;
  const specialistConsultAnnualEstimate =
    config.specialistVisitsPerYear * SPECIALIST_CONSULT_UNIT_COST;
  const nonPmbChronicAnnualEstimate = config.nonPmbChronicMonthly * 12;

  return (
    <div className="space-y-4">
      {/* Top Card: Title, Plan Actions & 5 Typical Year Scenarios */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold tracking-wide text-emerald-800 uppercase dark:bg-emerald-950/70 dark:text-emerald-300">
                <Calculator className="h-3.5 w-3.5" />
                {planYear} Yearly Cost Estimator
              </span>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                {comparedPlans.length} plan{comparedPlans.length === 1 ? '' : 's'} included
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-lg font-extrabold text-slate-900 sm:text-xl dark:text-slate-50">
              Yearly Cost Calculator
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Choose a typical year below to see what each plan could really cost you — including monthly fees and out-of-pocket medical bills.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-600 px-3.5 py-2 text-sm font-bold text-white shadow-2xs transition hover:bg-emerald-700 dark:hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
              <span>Add / Edit Plans</span>
            </button>

            <div className="relative" ref={presetsMenuRef}>
              <button
                type="button"
                onClick={() => setShowPresetsMenu((prev) => !prev)}
                aria-expanded={showPresetsMenu}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Sparkles className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                <span>Popular Sets</span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-500 transition-transform dark:text-slate-400 ${
                    showPresetsMenu ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showPresetsMenu && (
                <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="px-2.5 py-1.5 text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                    Load Popular Plan Set ({planYear})
                  </div>
                  <div className="space-y-1">
                    {presets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onApplyPreset(preset.planIds);
                          setShowPresetsMenu(false);
                        }}
                        className="w-full rounded-xl px-3 py-2.5 text-left transition hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                      >
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                          {preset.label}
                        </div>
                        <div className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400">
                          {preset.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleReset}
              title="Reset numbers to scenario defaults"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset Numbers</span>
            </button>
          </div>
        </div>

        {/* Step 1: 5 Typical Year Scenarios */}
        <div className="mt-4">
          <div className="mb-2 text-xs font-extrabold tracking-wide text-slate-600 uppercase dark:text-slate-400">
            Step 1 — Pick a typical year for your household
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar lg:grid lg:grid-cols-5 lg:overflow-visible lg:pb-0">
            {SCENARIO_PRESETS.map((scenario) => {
              const isActive = scenario.id === config.scenarioId;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSelectScenario(scenario.id)}
                  className={`flex w-52 shrink-0 flex-col justify-between rounded-2xl border p-3.5 text-left transition lg:w-auto ${
                    isActive
                      ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/20 dark:border-emerald-500 dark:bg-emerald-950/50'
                      : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                        isActive
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-slate-700 shadow-2xs dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      <ScenarioIcon icon={scenario.icon} className="h-4 w-4" />
                    </span>
                    <div className="flex items-center gap-1">
                      {scenario.hasHospitalEvent && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            scenario.isEmergencyPmb
                              ? 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-300'
                              : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                          }`}
                        >
                          {scenario.isEmergencyPmb ? 'Emergency' : 'Hospital'}
                        </span>
                      )}
                      {isActive && (
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-2.5">
                    <div className="font-display text-sm font-extrabold text-slate-900 dark:text-slate-50">
                      {scenario.shortLabel}
                    </div>
                    <div className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400">
                      {scenario.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Progressive Disclosure Summary Bar (Collapsed by Default) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="text-xs font-extrabold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Active Year Assumptions
            </div>
            <p className="mt-0.5 text-sm font-medium text-slate-800 dark:text-slate-200">
              <span className="font-bold text-slate-900 dark:text-slate-50">
                Gap Cover {config.includeGapCover ? `On (${formatRand(config.gapCoverMonthly)}/mo)` : 'Off'}
              </span>{' '}
              · SARS Tax Credit {config.includeSarsTaxCredit ? 'On' : 'Off'} ·{' '}
              {config.gpVisitsPerYear} GP visits/yr ·{' '}
              {formatRand(config.dentalOpticalSpend)} dental &amp; optical
              {activeScenario.hasHospitalEvent
                ? ` · ${config.specialistBillingPercent}% doctor billing`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={config.includeGapCover}
              onClick={() =>
                onChangeConfig({
                  ...config,
                  includeGapCover: !config.includeGapCover,
                })
              }
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-bold transition ${
                config.includeGapCover
                  ? 'border-violet-400 bg-violet-50 text-violet-900 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-200'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <ShieldPlus
                className={`h-4 w-4 ${
                  config.includeGapCover
                    ? 'text-violet-700 dark:text-violet-400'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              />
              <span>
                {config.includeGapCover ? 'Gap Cover: On' : '+ Add Gap Cover'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowCustomizeControls((prev) => !prev)}
              aria-expanded={showCustomizeControls}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-bold transition ${
                showCustomizeControls
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <span>
                {showCustomizeControls
                  ? 'Hide Custom Options'
                  : 'Customise Usage & Options'}
              </span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  showCustomizeControls ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Collapsible 2-Column Detailed Controls */}
        {showCustomizeControls && (
          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 lg:grid-cols-2 dark:border-slate-800">
            {/* Card A: Gap Cover, Tax Credit & Hospital Rules */}
            <div className="flex flex-col justify-between gap-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50">
              <div className="space-y-3">
                <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-slate-50">
                  Gap Cover, Tax Credit &amp; Hospital Rules
                </h3>

                {/* Private Gap Cover Card */}
                <div
                  className={`rounded-xl border p-3.5 transition ${
                    config.includeGapCover
                      ? 'border-violet-300 bg-violet-50 dark:border-violet-800/70 dark:bg-violet-950/50'
                      : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <ShieldPlus
                          className={`h-4 w-4 shrink-0 ${
                            config.includeGapCover
                              ? 'text-violet-700 dark:text-violet-400'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        />
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                          Include Private Gap Cover
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        Covers in-hospital specialist shortfalls (up to 500% / R210k/yr) and eligible admission co-payments.
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={config.includeGapCover}
                      aria-label="Toggle private Gap Cover"
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          includeGapCover: !config.includeGapCover,
                        })
                      }
                      className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                        config.includeGapCover ? 'bg-violet-600' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                          config.includeGapCover ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {config.includeGapCover && (
                    <div className="mt-3 border-t border-violet-200 pt-3 dark:border-violet-800/70">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-bold text-violet-950 dark:text-violet-200">
                          Gap Cover Monthly Fee
                        </span>
                        <span className="font-extrabold tabular-nums text-violet-900 dark:text-violet-300">
                          {formatRand(config.gapCoverMonthly)}/mo ({formatRand(config.gapCoverMonthly * 12)}/yr)
                        </span>
                      </div>
                      <input
                        type="range"
                        min={200}
                        max={900}
                        step={50}
                        aria-label="Gap Cover monthly premium in Rands"
                        value={config.gapCoverMonthly}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            gapCoverMonthly: Number(e.target.value),
                          })
                        }
                        className="mt-2 h-2.5 w-full cursor-pointer accent-violet-600 dark:accent-violet-400"
                      />
                    </div>
                  )}
                </div>

                {/* SARS Section 6A Medical Tax Credit Toggle */}
                <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        SARS Medical Tax Credit
                      </span>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold tabular-nums text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        -{formatRand(monthlyTaxCredit)}/mo (-{formatRand(annualTaxCredit)}/yr)
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Subtracts the standard tax rebate (R364 main + R364 1st dependant + R246 per extra dependant).
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.includeSarsTaxCredit}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        includeSarsTaxCredit: e.target.checked,
                      })
                    }
                    className="mt-1 h-5 w-5 shrink-0 cursor-pointer rounded accent-emerald-600 dark:accent-emerald-500"
                  />
                </label>

                {/* Credit Unused MSA Rollover Toggle */}
                <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800">
                  <div className="min-w-0">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                      Count Unused Savings as Money Kept
                    </span>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Subtracts unspent year-end Medical Savings from your total (because unused savings stay yours).
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.creditUnusedMsa}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        creditUnusedMsa: e.target.checked,
                      })
                    }
                    className="mt-1 h-5 w-5 shrink-0 cursor-pointer rounded accent-emerald-600 dark:accent-emerald-500"
                  />
                </label>

                {/* Hospital Event Controls */}
                {activeScenario.hasHospitalEvent && (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
                    <div>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-xs sm:text-sm">
                        <span className="font-bold text-slate-900 dark:text-slate-50">
                          What Your Hospital Doctor Charges
                        </span>
                        <span className="text-xs font-medium tabular-nums text-slate-600 dark:text-slate-400">
                          Base rate: {formatRand(activeScenario.specialistBaseTariff)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {SPECIALIST_BILLING_OPTIONS.map((opt) => {
                          const active = config.specialistBillingPercent === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() =>
                                onChangeConfig({
                                  ...config,
                                  specialistBillingPercent: opt.value,
                                })
                              }
                              className={`min-h-[38px] rounded-xl border py-1.5 text-xs font-bold tabular-nums transition sm:text-sm ${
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

                    {activeScenario.isEmergencyPmb ? (
                      <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-xs text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/45 dark:text-sky-200">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
                        <span>
                          <strong>Emergency Rule:</strong> By South African law, emergency stabilisation is covered at the nearest hospital with R0 non-network penalty.
                        </span>
                      </div>
                    ) : (
                      <div>
                        <div className="mb-2 text-xs font-bold text-slate-900 sm:text-sm dark:text-slate-50">
                          Hospital Choice for Planned Admission
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <button
                            type="button"
                            onClick={() =>
                              onChangeConfig({ ...config, useNetworkHospital: true })
                            }
                            className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-bold transition sm:text-sm ${
                              config.useNetworkHospital
                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-2xs'
                                : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            Plan&apos;s Network Hospital
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onChangeConfig({ ...config, useNetworkHospital: false })
                            }
                            className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-bold transition sm:text-sm ${
                              !config.useNetworkHospital
                                ? 'border-amber-600 bg-amber-600 text-white shadow-2xs'
                                : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            Any Private Hospital
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Card B: Routine Annual Usage Sliders */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-slate-50">
                  Expected Routine Medical Use This Year
                </h3>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Based on: <strong className="text-slate-900 dark:text-slate-100">{activeScenario.label}</strong>
                </span>
              </div>

              <div className="space-y-3">
                {/* GP Visits + Acute Meds */}
                <label className="block rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-bold text-slate-900 dark:text-slate-50">
                      GP Visits + Medicine / year
                    </span>
                    <span className="font-extrabold tabular-nums text-emerald-800 dark:text-emerald-400">
                      {config.gpVisitsPerYear} visits × R{GP_VISIT_UNIT_COST} ={' '}
                      {formatRand(gpAnnualEstimate)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    step={1}
                    value={config.gpVisitsPerYear}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        gpVisitsPerYear: Number(e.target.value),
                      })
                    }
                    className="mt-2.5 h-2.5 w-full cursor-pointer accent-emerald-600 dark:accent-emerald-500"
                  />
                </label>

                {/* Dental & Optometry */}
                <label className="block rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-bold text-slate-900 dark:text-slate-50">
                      Dentist &amp; Glasses / year
                    </span>
                    <span className="font-extrabold tabular-nums text-emerald-800 dark:text-emerald-400">
                      {formatRand(config.dentalOpticalSpend)}/yr
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={25000}
                    step={500}
                    value={config.dentalOpticalSpend}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        dentalOpticalSpend: Number(e.target.value),
                      })
                    }
                    className="mt-2.5 h-2.5 w-full cursor-pointer accent-emerald-600 dark:accent-emerald-500"
                  />
                </label>

                {/* Out-of-Hospital Specialist Consults */}
                <label className="block rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-bold text-slate-900 dark:text-slate-50">
                      Out-of-Hospital Specialist Visits / year
                    </span>
                    <span className="font-extrabold tabular-nums text-emerald-800 dark:text-emerald-400">
                      {config.specialistVisitsPerYear} visits × R
                      {SPECIALIST_CONSULT_UNIT_COST.toLocaleString('en-US')} ={' '}
                      {formatRand(specialistConsultAnnualEstimate)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={1}
                    value={config.specialistVisitsPerYear}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        specialistVisitsPerYear: Number(e.target.value),
                      })
                    }
                    className="mt-2.5 h-2.5 w-full cursor-pointer accent-emerald-600 dark:accent-emerald-500"
                  />
                </label>

                {/* Non-PMB Chronic Meds */}
                <label className="block rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-bold text-slate-900 dark:text-slate-50">
                      Extra Chronic Medicine / month
                    </span>
                    <span className="font-extrabold tabular-nums text-emerald-800 dark:text-emerald-400">
                      {formatRand(config.nonPmbChronicMonthly)}/mo (
                      {formatRand(nonPmbChronicAnnualEstimate)}/yr)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4000}
                    step={100}
                    value={config.nonPmbChronicMonthly}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        nonPmbChronicMonthly: Number(e.target.value),
                      })
                    }
                    className="mt-2.5 h-2.5 w-full cursor-pointer accent-emerald-600 dark:accent-emerald-500"
                  />
                  <span className="mt-1.5 block text-xs text-slate-600 dark:text-slate-400">
                    Common chronic conditions (like high blood pressure or diabetes) are covered by law; this slider models extra chronic conditions like arthritis or depression.
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Empty State when no plans are selected */}
      {comparedPlans.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-xs dark:border-slate-700 dark:bg-slate-900">
          <Calculator className="mx-auto h-10 w-10 text-emerald-700 dark:text-emerald-400" />
          <h3 className="mt-3 font-display text-lg font-extrabold text-slate-900 dark:text-slate-50">
            No plans selected yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Add 2 to 5 medical aid plans or load a popular set to estimate their real yearly cost, savings run-out month, and Gap Cover benefit.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 dark:hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
              <span>Select Plans</span>
            </button>
            {presets[0] && (
              <button
                type="button"
                onClick={() => onApplyPreset(presets[0]!.planIds)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Sparkles className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                <span>Load {presets[0]!.label}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSwitchToBrowse}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <LayoutGrid className="h-4 w-4" />
              <span>Browse All Plans</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Smart Insights Strip */}
          {insights.length > 0 && (
            <div
              className={`grid grid-cols-1 gap-3 ${
                insights.length > 1 ? 'md:grid-cols-2' : ''
              }`}
            >
              {insights.map((insight) => {
                const toneStyles =
                  insight.tone === 'emerald'
                    ? 'border-emerald-200 bg-emerald-50/90 text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200'
                    : insight.tone === 'amber'
                      ? 'border-amber-200 bg-amber-50/90 text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200'
                      : 'border-sky-200 bg-sky-50/90 text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-200';

                return (
                  <div
                    key={insight.id}
                    className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 shadow-2xs sm:flex-row sm:items-center ${toneStyles}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-extrabold">
                        {insight.tone === 'amber' ? (
                          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        ) : (
                          <Sparkles
                            className={`h-4 w-4 shrink-0 ${
                              insight.tone === 'emerald'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-sky-700 dark:text-sky-400'
                            }`}
                          />
                        )}
                        <span>{insight.title}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed opacity-90 sm:text-sm">
                        {insight.body}
                      </p>
                    </div>

                    {insight.actionType === 'enable_gap_cover' &&
                      insight.actionLabel && (
                        <button
                          type="button"
                          onClick={() =>
                            onChangeConfig({ ...config, includeGapCover: true })
                          }
                          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-violet-700 sm:text-sm dark:hover:bg-violet-500"
                        >
                          <ShieldPlus className="h-4 w-4" />
                          <span>{insight.actionLabel}</span>
                        </button>
                      )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Ranked Yearly Cost Results */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-slate-50">
                  Estimated Yearly Cost Breakdown
                </h3>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setSortBy('lowest_cost')}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      sortBy === 'lowest_cost'
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-slate-50'
                        : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
                    }`}
                  >
                    Lowest Yearly Cost
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortBy('compare_order')}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      sortBy === 'compare_order'
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-slate-50'
                        : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
                    }`}
                  >
                    Keep My Order
                  </button>
                </div>
              </div>

              {/* Plain-English Stacked Bar Legend */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-sm bg-slate-700 dark:bg-slate-400" />
                  Yearly Plan Fees
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-sm bg-amber-500" />
                  Day-to-Day Bills You Pay
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-sm bg-rose-500" />
                  Hospital &amp; Shortfalls
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-sm bg-violet-500" />
                  Gap Cover
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {rankedResults.displayList.map((result) => {
                const { plan, pricing } = result;
                const scheme = SCHEMES[plan.schemeId];
                const entry = scoredMap[plan.id];
                const rank = rankedResults.rankMap.get(plan.id) ?? 1;
                const isWinner = rank === 1 && rankedResults.displayList.length > 1;
                const deltaVsBest =
                  result.effectiveAnnualCost - rankedResults.minEffectiveCost;

                const hospitalAndShortfall =
                  result.netHospitalCopay +
                  result.netSpecialistShortfall +
                  result.maternityWardOutOfPocket;

                const barDenominator = rankedResults.maxBarTotal;
                const premWidthPct =
                  (result.netAnnualPremiums / barDenominator) * 100;
                const d2dWidthPct =
                  (result.dayToDayOutOfPocket / barDenominator) * 100;
                const hospWidthPct =
                  (hospitalAndShortfall / barDenominator) * 100;
                const gapWidthPct =
                  (result.annualGapCoverPremium / barDenominator) * 100;

                return (
                  <article
                    key={plan.id}
                    className={`rounded-2xl border p-4 transition sm:p-5 ${
                      isWinner
                        ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-800/70 dark:bg-emerald-950/35'
                        : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/50'
                    }`}
                  >
                    {/* Header Row */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              isWinner
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {isWinner && <Award className="h-3.5 w-3.5" />}#{rank}{' '}
                            {isWinner ? 'Lowest Yearly Cost' : ''}
                          </span>
                          {!isWinner &&
                            rankedResults.displayList.length > 1 &&
                            deltaVsBest > 0 && (
                              <span className="text-xs font-bold tabular-nums text-slate-600 dark:text-slate-400">
                                +{formatRand(deltaVsBest)}/yr vs #1
                              </span>
                            )}
                          <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                            {plan.specialistRatePercent}% specialist rate
                          </span>
                          {plan.id === currentPlanId && (
                            <span className="rounded-md bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-900 dark:bg-sky-950/60 dark:text-sky-300">
                              My Current Plan
                            </span>
                          )}
                          <PlanYearBadge plan={plan} yoy={entry?.yoy} compact />
                        </div>

                        <div className="mt-2 flex items-center gap-2">
                          <span
                            className={`h-3 w-3 shrink-0 rounded-full ${scheme.dotClass}`}
                          />
                          <h4 className="truncate font-display text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-50">
                            {plan.schemeName} {plan.name}
                          </h4>
                        </div>
                      </div>

                      <div className="shrink-0 text-left sm:text-right">
                        <div className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                          {config.creditUnusedMsa
                            ? 'Estimated Yearly Total'
                            : 'Total Yearly Cash Outflow'}
                        </div>
                        <div className="font-display text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                          {formatRand(result.effectiveAnnualCost)}
                          <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                            /yr
                          </span>
                        </div>
                        <div className="text-sm font-bold tabular-nums text-emerald-800 dark:text-emerald-400">
                          About {formatRand(result.effectiveMonthlyCost)}/mo
                        </div>
                        {rankedResults.currentEffectiveCost !== undefined &&
                          plan.id !== currentPlanId &&
                          result.effectiveAnnualCost !==
                            rankedResults.currentEffectiveCost && (
                            <div
                              className={`mt-0.5 text-xs font-bold tabular-nums ${
                                result.effectiveAnnualCost <
                                rankedResults.currentEffectiveCost
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-rose-700 dark:text-rose-400'
                              }`}
                            >
                              {result.effectiveAnnualCost <
                              rankedResults.currentEffectiveCost
                                ? `Save ${formatRand(
                                    rankedResults.currentEffectiveCost -
                                      result.effectiveAnnualCost,
                                  )}/yr vs current`
                                : `+${formatRand(
                                    result.effectiveAnnualCost -
                                      rankedResults.currentEffectiveCost,
                                  )}/yr vs current`}
                            </div>
                          )}
                      </div>
                    </div>

                    {/* Stacked Cost Bar */}
                    <div className="mt-3.5">
                      <div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        {premWidthPct > 0 && (
                          <div
                            style={{ width: `${premWidthPct}%` }}
                            title={`Yearly Plan Fees: ${formatRand(result.netAnnualPremiums)}`}
                            className="h-full bg-slate-700 transition-all dark:bg-slate-400"
                          />
                        )}
                        {d2dWidthPct > 0 && (
                          <div
                            style={{ width: `${d2dWidthPct}%` }}
                            title={`Day-to-Day Bills You Pay: ${formatRand(result.dayToDayOutOfPocket)}`}
                            className="h-full bg-amber-500 transition-all"
                          />
                        )}
                        {hospWidthPct > 0 && (
                          <div
                            style={{ width: `${hospWidthPct}%` }}
                            title={`Hospital & Specialist Shortfalls: ${formatRand(hospitalAndShortfall)}`}
                            className="h-full bg-rose-500 transition-all"
                          />
                        )}
                        {gapWidthPct > 0 && (
                          <div
                            style={{ width: `${gapWidthPct}%` }}
                            title={`Gap Cover Premiums: ${formatRand(result.annualGapCoverPremium)}`}
                            className="h-full bg-violet-500 transition-all"
                          />
                        )}
                      </div>
                    </div>

                    {/* 4-Item Breakdown Grid */}
                    <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                      {/* 1. Yearly Plan Fees */}
                      <div className="min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900">
                        <div className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                          Yearly Plan Fees
                        </div>
                        <div className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                          {formatRand(result.netAnnualPremiums)}
                        </div>
                        <div className="mt-0.5 truncate text-xs tabular-nums text-slate-600 dark:text-slate-400">
                          {formatRand(pricing.monthlyTotal)}/mo
                          {result.sarsTaxCredit > 0
                            ? ` · -${formatRand(result.sarsTaxCredit)} SARS`
                            : ''}
                        </div>
                      </div>

                      {/* 2. Day-to-Day Bills You Pay */}
                      <div className="min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900">
                        <div className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                          Day-to-Day Bills You Pay
                        </div>
                        <div className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                          {formatRand(result.dayToDayOutOfPocket)}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                          {result.msaDepletionMonth !== null ? (
                            <span className="rounded-md bg-amber-100 px-2 py-0.5 font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                              Savings run out in {getMonthName(result.msaDepletionMonth)}
                            </span>
                          ) : pricing.annualMsa > 0 ? (
                            <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-bold tabular-nums text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {formatRand(result.unusedMsa)} savings roll over
                            </span>
                          ) : plan.dayToDayModel === 'medivault' ? (
                            <span className="text-slate-600 dark:text-slate-400">
                              MediVault pay-as-you-use
                            </span>
                          ) : (
                            <span className="text-slate-600 dark:text-slate-400">No medical savings</span>
                          )}
                          {result.atbCovered > 0 && (
                            <span className="font-semibold text-emerald-800 tabular-nums dark:text-emerald-400">
                              · Safety net covered {formatRand(result.atbCovered)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 3. Hospital & Shortfalls */}
                      <div className="min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900">
                        <div className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                          Hospital &amp; Shortfalls
                        </div>
                        <div
                          className={`mt-0.5 text-base font-extrabold tabular-nums ${
                            hospitalAndShortfall > 0
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-slate-900 dark:text-slate-50'
                          }`}
                        >
                          {formatRand(hospitalAndShortfall)}
                        </div>
                        <div className="mt-0.5 truncate text-xs tabular-nums">
                          {result.gapCoverSaved > 0 ? (
                            <span className="font-bold text-violet-800 dark:text-violet-300">
                              Gap Cover saved {formatRand(result.gapCoverSaved)}
                            </span>
                          ) : hospitalAndShortfall === 0 ? (
                            <span className="font-semibold text-emerald-800 dark:text-emerald-400">
                              R0 shortfall
                            </span>
                          ) : (
                            <span className="text-slate-600 dark:text-slate-400">
                              Co-pay {formatRand(result.netHospitalCopay)} · Gap{' '}
                              {formatRand(result.netSpecialistShortfall)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 4. Gap Cover */}
                      <div className="min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-900">
                        <div className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                          Gap Cover
                        </div>
                        <div className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                          {result.annualGapCoverPremium > 0
                            ? formatRand(result.annualGapCoverPremium)
                            : 'Not included'}
                        </div>
                        <div className="mt-0.5 truncate text-xs tabular-nums text-slate-600 dark:text-slate-400">
                          {result.annualGapCoverPremium > 0
                            ? `${formatRand(config.gapCoverMonthly)}/mo policy`
                            : result.rawSpecialistShortfall + result.rawHospitalCopay > 0
                              ? `${formatRand(result.rawSpecialistShortfall + result.rawHospitalCopay)} exposed`
                              : 'No extra bill risk'}
                        </div>
                      </div>
                    </div>

                    {/* Plan-Specific Warnings */}
                    {result.warnings.length > 0 && (
                      <div className="mt-3 space-y-1.5">
                        {result.warnings.map((warning) => (
                          <div
                            key={warning}
                            className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs text-amber-950 sm:text-sm dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200"
                          >
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <span>{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Footer Actions */}
                    <div className="mt-3.5 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-700/80">
                      <button
                        type="button"
                        onClick={() => onInspectPlan(plan.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800 hover:underline dark:text-emerald-400 dark:hover:text-emerald-300"
                      >
                        <span>View full plan details</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemovePlan(plan.id)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Collapsible Assumptions & Disclaimer */}
      <section className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setShowAssumptions((prev) => !prev)}
          aria-expanded={showAssumptions}
          className="flex min-h-[36px] w-full items-center justify-between gap-2 text-left text-sm font-bold text-slate-800 dark:text-slate-200"
        >
          <span className="inline-flex items-center gap-2">
            <Info className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            <span>How these yearly estimates work &amp; South African rules</span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-slate-500 transition-transform dark:text-slate-400 ${
              showAssumptions ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showAssumptions && (
          <ul className="mt-3 list-disc space-y-2 border-t border-slate-100 pl-5 pt-3 text-xs leading-relaxed text-slate-700 sm:text-sm dark:border-slate-800 dark:text-slate-300">
            <li>
              <strong>SARS Medical Tax Credits:</strong> R364/mo for the main member, R364/mo for the first dependant, and R246/mo for each additional dependant (capped at actual annual contributions).
            </li>
            <li>
              <strong>Routine Visit Costs:</strong> Private GP consultations + acute medication are estimated at R{GP_VISIT_UNIT_COST}/visit and out-of-hospital specialist consults at R{SPECIALIST_CONSULT_UNIT_COST.toLocaleString('en-US')}/visit.
            </li>
            <li>
              <strong>Gap Cover Limits:</strong> Modeled with the statutory R210,000/yr overall annual limit per person (up to 500% of scheme rate) and up to R10,000 for eligible non-network co-payments.
            </li>
            <li>
              <strong>Emergency Rule:</strong> Under South African law, life-threatening emergency stabilisation is covered at the nearest hospital with R0 non-network co-payment.
            </li>
            <li>
              <strong>Informational Estimates:</strong> Actual Self-Payment Gaps, scheme thresholds, and doctor contracts vary by scheme rules; confirm exact limits in the official scheme brochure.
            </li>
          </ul>
        )}
      </section>

      <AddPlanModal
        isOpen={showAddModal}
        allPlans={allPlans}
        comparedPlanIds={comparedPlans.map((p) => p.id)}
        scoredMap={scoredMap}
        onTogglePlan={onTogglePlan}
        onClose={() => setShowAddModal(false)}
      />
    </div>
  );
}
