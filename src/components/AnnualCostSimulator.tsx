import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ambulance,
  ArrowRight,
  Award,
  Baby,
  Calculator,
  ChevronDown,
  Heart,
  Info,
  LayoutGrid,
  Pill,
  Plus,
  RotateCcw,
  Scissors,
  ShieldPlus,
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
  { value: 100, label: '100% DSP' },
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
      {/* Top Card: Title, Plan Actions & 5 Stress-Test Scenario Cards */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-800 uppercase">
                <Calculator className="h-3 w-3" />
                {planYear} Stress-Test
              </span>
              <span className="text-xs font-medium text-slate-500">
                {comparedPlans.length} plan{comparedPlans.length === 1 ? '' : 's'} in simulation
              </span>
            </div>
            <h2 className="mt-1 font-display text-base font-extrabold text-slate-900 sm:text-lg">
              True Annual Cost &amp; Medical Stress-Test Simulator
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
              See what each plan really costs over a full year after MSA depletion, specialist tariff gaps, hospital co-pays, Gap Cover, and SARS tax credits.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add / Edit Plans</span>
            </button>

            <div className="relative" ref={presetsMenuRef}>
              <button
                type="button"
                onClick={() => setShowPresetsMenu((prev) => !prev)}
                aria-expanded={showPresetsMenu}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                <span>Presets</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                    showPresetsMenu ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showPresetsMenu && (
                <div className="absolute right-0 z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                  <div className="px-2.5 py-1.5 text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                    Load Comparison Preset ({planYear})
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
                        className="w-full rounded-xl px-2.5 py-2 text-left transition hover:bg-emerald-50"
                      >
                        <div className="text-xs font-bold text-slate-900">
                          {preset.label}
                        </div>
                        <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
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
              title="Reset sliders to scenario defaults"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* 5 Stress-Test Scenario Cards */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar lg:grid lg:grid-cols-5 lg:overflow-visible lg:pb-0">
          {SCENARIO_PRESETS.map((scenario) => {
            const isActive = scenario.id === config.scenarioId;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => handleSelectScenario(scenario.id)}
                className={`flex w-48 shrink-0 flex-col justify-between rounded-xl border p-3 text-left transition lg:w-auto ${
                  isActive
                    ? 'border-emerald-600 bg-emerald-50/80 ring-1 ring-emerald-600/20'
                    : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                      isActive
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white text-slate-600 shadow-2xs'
                    }`}
                  >
                    <ScenarioIcon icon={scenario.icon} className="h-3.5 w-3.5" />
                  </span>
                  {scenario.hasHospitalEvent && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                        scenario.isEmergencyPmb
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {scenario.isEmergencyPmb ? 'PMB Event' : 'Hospital'}
                    </span>
                  )}
                </div>
                <div className="mt-2.5">
                  <div className="font-display text-xs font-bold text-slate-900">
                    {scenario.shortLabel}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    {scenario.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2-Column Interactive Controls */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Card A: Gap Cover, Tax Credit & Hospital Rules */}
        <section className="flex flex-col justify-between gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Gap Cover, Tax Credit &amp; Hospital Rules
            </h3>

            {/* Prominent + Add Gap Cover Card */}
            <div
              className={`rounded-xl border p-3.5 transition ${
                config.includeGapCover
                  ? 'border-violet-300 bg-violet-50/70'
                  : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <ShieldPlus
                      className={`h-4 w-4 shrink-0 ${
                        config.includeGapCover ? 'text-violet-700' : 'text-slate-500'
                      }`}
                    />
                    <span className="text-xs font-bold text-slate-900">
                      + Add Private Gap Cover
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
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
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    config.includeGapCover ? 'bg-violet-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      config.includeGapCover ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {config.includeGapCover && (
                <div className="mt-3 border-t border-violet-200/80 pt-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-violet-950">
                      Gap Cover Monthly Premium
                    </span>
                    <span className="font-bold tabular-nums text-violet-800">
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
                    className="mt-1.5 h-2 w-full cursor-pointer accent-violet-600 sm:h-1.5"
                  />
                </div>
              )}
            </div>

            {/* SARS Section 6A Medical Tax Credit Toggle */}
            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 transition hover:bg-slate-50/70">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900">
                    SARS Section 6A Medical Tax Credit
                  </span>
                  <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-emerald-700">
                    -{formatRand(monthlyTaxCredit)}/mo (-{formatRand(annualTaxCredit)}/yr)
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Deducts R364 main + R364 1st dependant + R246 each additional dependant from premiums.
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
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded accent-emerald-600"
              />
            </label>

            {/* Credit Unused MSA Rollover Toggle */}
            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 transition hover:bg-slate-50/70">
              <div className="min-w-0">
                <span className="text-xs font-bold text-slate-900">
                  Credit Unused MSA Rollover
                </span>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Subtracts unspent year-end Medical Savings from Effective Annual Cost (since savings remain yours).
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
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded accent-emerald-600"
              />
            </label>

            {/* Hospital Event Controls */}
            {activeScenario.hasHospitalEvent && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      In-Hospital Specialist Billing Rate
                    </span>
                    <span className="text-[11px] font-medium tabular-nums text-slate-500">
                      Base tariff: {formatRand(activeScenario.specialistBaseTariff)}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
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
                          className={`rounded-lg border py-1.5 text-xs font-bold tabular-nums transition ${
                            active
                              ? 'border-emerald-600 bg-emerald-600 text-white shadow-2xs'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeScenario.isEmergencyPmb ? (
                  <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] text-sky-900">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" />
                    <span>
                      <strong>PMB Emergency:</strong> R0 non-network hospital co-payment by South African law (nearest hospital covered for emergency stabilisation).
                    </span>
                  </div>
                ) : (
                  <div>
                    <div className="mb-1.5 text-xs font-bold text-slate-800">
                      Hospital Choice for Planned Admission
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeConfig({ ...config, useNetworkHospital: true })
                        }
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                          config.useNetworkHospital
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-2xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        Plan&apos;s Network Hospital
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeConfig({ ...config, useNetworkHospital: false })
                        }
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                          !config.useNetworkHospital
                            ? 'border-amber-600 bg-amber-600 text-white shadow-2xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        Prefer Any Hospital
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Card B: Routine Annual Usage Sliders */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Routine Annual Usage Assumptions
            </h3>
            <span className="text-[11px] font-medium text-slate-500">
              Scenario: <strong className="text-slate-700">{activeScenario.label}</strong>
            </span>
          </div>

          <div className="space-y-3.5">
            {/* GP Visits + Acute Meds */}
            <label className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800">
                  GP Visits + Acute Meds / yr
                </span>
                <span className="font-bold tabular-nums text-emerald-700">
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
                className="mt-2 h-2 w-full cursor-pointer accent-emerald-600 sm:h-1.5"
              />
            </label>

            {/* Dental & Optometry */}
            <label className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800">
                  Dental &amp; Optometry Spend / yr
                </span>
                <span className="font-bold tabular-nums text-emerald-700">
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
                className="mt-2 h-2 w-full cursor-pointer accent-emerald-600 sm:h-1.5"
              />
            </label>

            {/* Out-of-Hospital Specialist Consults */}
            <label className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800">
                  Out-of-Hospital Specialists / yr
                </span>
                <span className="font-bold tabular-nums text-emerald-700">
                  {config.specialistVisitsPerYear} consults × R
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
                className="mt-2 h-2 w-full cursor-pointer accent-emerald-600 sm:h-1.5"
              />
            </label>

            {/* Non-PMB Chronic Meds */}
            <label className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800">
                  Non-PMB Chronic Meds / mo
                </span>
                <span className="font-bold tabular-nums text-emerald-700">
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
                className="mt-2 h-2 w-full cursor-pointer accent-emerald-600 sm:h-1.5"
              />
              <span className="mt-1 block text-[11px] text-slate-500">
                Statutory 27 CDL chronic conditions are PMB-covered on all plans; this models extra non-PMB conditions (e.g. ADHD, depression, arthritis).
              </span>
            </label>
          </div>
        </section>
      </div>

      {/* Empty State when no plans are selected */}
      {comparedPlans.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-xs">
          <Calculator className="mx-auto h-9 w-9 text-emerald-600" />
          <h3 className="mt-3 font-display text-base font-bold text-slate-900">
            No plans selected to simulate
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            Add 2 to 5 medical aid plans or load a preset to compare their true annual cash outflow, MSA run-out month, and Gap Cover impact.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Select Plans</span>
            </button>
            {presets[0] && (
              <button
                type="button"
                onClick={() => onApplyPreset(presets[0]!.planIds)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                <span>Load {presets[0]!.label}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSwitchToBrowse}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Explore Plans</span>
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
                    ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950'
                    : insight.tone === 'amber'
                      ? 'border-amber-200 bg-amber-50/90 text-amber-950'
                      : 'border-sky-200 bg-sky-50/80 text-sky-950';

                return (
                  <div
                    key={insight.id}
                    className={`flex flex-col justify-between gap-2.5 rounded-2xl border p-4 shadow-2xs sm:flex-row sm:items-center ${toneStyles}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold">
                        {insight.tone === 'amber' ? (
                          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                        ) : (
                          <Sparkles
                            className={`h-4 w-4 shrink-0 ${
                              insight.tone === 'emerald'
                                ? 'text-emerald-600'
                                : 'text-sky-600'
                            }`}
                          />
                        )}
                        <span>{insight.title}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed opacity-90">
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
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-violet-700"
                        >
                          <ShieldPlus className="h-3.5 w-3.5" />
                          <span>{insight.actionLabel}</span>
                        </button>
                      )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Ranked True Annual Cost Results */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-sm font-extrabold text-slate-900">
                  Simulated Annual Cost Breakdown
                </h3>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setSortBy('lowest_cost')}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      sortBy === 'lowest_cost'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Lowest True Cost
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortBy('compare_order')}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      sortBy === 'compare_order'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Compare Order
                  </button>
                </div>
              </div>

              {/* Stacked Bar Legend */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-slate-700" />
                  Net Premiums
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
                  Day-to-Day OOP
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
                  Hospital &amp; Shortfalls
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" />
                  Gap Cover
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-3.5">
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
                    className={`rounded-2xl border p-3.5 transition sm:p-4 ${
                      isWinner
                        ? 'border-emerald-300 bg-emerald-50/30'
                        : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    {/* Header Row */}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              isWinner
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {isWinner && <Award className="h-3 w-3" />}#{rank}{' '}
                            {isWinner ? 'Lowest Annual Cost' : ''}
                          </span>
                          {!isWinner &&
                            rankedResults.displayList.length > 1 &&
                            deltaVsBest > 0 && (
                              <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                                +{formatRand(deltaVsBest)}/yr vs #1
                              </span>
                            )}
                          <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-700">
                            {plan.specialistRatePercent}% tariff
                          </span>
                          {plan.id === currentPlanId && (
                            <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800">
                              My Current Plan
                            </span>
                          )}
                          <PlanYearBadge plan={plan} yoy={entry?.yoy} compact />
                        </div>

                        <div className="mt-1.5 flex items-center gap-1.5">
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full ${scheme.dotClass}`}
                          />
                          <h4 className="truncate font-display text-sm font-extrabold text-slate-900 sm:text-base">
                            {plan.schemeName} {plan.name}
                          </h4>
                        </div>
                      </div>

                      <div className="shrink-0 text-left sm:text-right">
                        <div className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">
                          {config.creditUnusedMsa
                            ? 'Effective Annual Cost'
                            : 'True Annual Outflow'}
                        </div>
                        <div className="font-display text-lg font-extrabold tabular-nums text-slate-900 sm:text-xl">
                          {formatRand(result.effectiveAnnualCost)}
                          <span className="text-xs font-medium text-slate-500">
                            /yr
                          </span>
                        </div>
                        <div className="text-xs font-semibold tabular-nums text-emerald-700">
                          {formatRand(result.effectiveMonthlyCost)}/mo effective
                        </div>
                        {rankedResults.currentEffectiveCost !== undefined &&
                          plan.id !== currentPlanId &&
                          result.effectiveAnnualCost !==
                            rankedResults.currentEffectiveCost && (
                            <div
                              className={`text-[11px] font-bold tabular-nums ${
                                result.effectiveAnnualCost <
                                rankedResults.currentEffectiveCost
                                  ? 'text-emerald-700'
                                  : 'text-rose-700'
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
                    <div className="mt-3">
                      <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                        {premWidthPct > 0 && (
                          <div
                            style={{ width: `${premWidthPct}%` }}
                            title={`Net Premiums: ${formatRand(result.netAnnualPremiums)}`}
                            className="h-full bg-slate-700 transition-all"
                          />
                        )}
                        {d2dWidthPct > 0 && (
                          <div
                            style={{ width: `${d2dWidthPct}%` }}
                            title={`Day-to-Day Out-of-Pocket: ${formatRand(result.dayToDayOutOfPocket)}`}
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

                    {/* 4-Item Compact Breakdown Grid */}
                    <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
                      {/* 1. Net Premiums */}
                      <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white px-3 py-2">
                        <div className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">
                          Net Premiums
                        </div>
                        <div className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900">
                          {formatRand(result.netAnnualPremiums)}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] tabular-nums text-slate-500">
                          {formatRand(pricing.monthlyTotal)}/mo
                          {result.sarsTaxCredit > 0
                            ? ` · -${formatRand(result.sarsTaxCredit)} SARS`
                            : ''}
                        </div>
                      </div>

                      {/* 2. MSA & Day-to-Day */}
                      <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white px-3 py-2">
                        <div className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">
                          Day-to-Day OOP
                        </div>
                        <div className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900">
                          {formatRand(result.dayToDayOutOfPocket)}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px]">
                          {result.msaDepletionMonth !== null ? (
                            <span className="rounded bg-amber-100 px-1.5 py-0.2 font-semibold text-amber-800">
                              MSA out in {getMonthName(result.msaDepletionMonth)}
                            </span>
                          ) : pricing.annualMsa > 0 ? (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.2 font-semibold tabular-nums text-emerald-800">
                              {formatRand(result.unusedMsa)} MSA rolls over
                            </span>
                          ) : plan.dayToDayModel === 'medivault' ? (
                            <span className="text-slate-500">
                              MediVault pay-as-you-use
                            </span>
                          ) : (
                            <span className="text-slate-500">No personal MSA</span>
                          )}
                          {result.atbCovered > 0 && (
                            <span className="text-emerald-700 tabular-nums">
                              · ATB covered {formatRand(result.atbCovered)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 3. Hospital & Shortfalls */}
                      <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white px-3 py-2">
                        <div className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">
                          Hospital &amp; Shortfalls
                        </div>
                        <div
                          className={`mt-0.5 text-sm font-extrabold tabular-nums ${
                            hospitalAndShortfall > 0
                              ? 'text-rose-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {formatRand(hospitalAndShortfall)}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] tabular-nums">
                          {result.gapCoverSaved > 0 ? (
                            <span className="font-semibold text-violet-700">
                              Gap Cover saved {formatRand(result.gapCoverSaved)}
                            </span>
                          ) : hospitalAndShortfall === 0 ? (
                            <span className="text-emerald-700">R0 shortfall</span>
                          ) : (
                            <span className="text-slate-500">
                              Co-pay {formatRand(result.netHospitalCopay)} · Tariff{' '}
                              {formatRand(result.netSpecialistShortfall)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 4. Gap Cover */}
                      <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white px-3 py-2">
                        <div className="text-[10px] font-bold tracking-wide text-slate-500 uppercase">
                          Gap Cover
                        </div>
                        <div className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900">
                          {result.annualGapCoverPremium > 0
                            ? formatRand(result.annualGapCoverPremium)
                            : 'Not included'}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] tabular-nums text-slate-500">
                          {result.annualGapCoverPremium > 0
                            ? `${formatRand(config.gapCoverMonthly)}/mo policy`
                            : result.rawSpecialistShortfall + result.rawHospitalCopay > 0
                              ? `${formatRand(result.rawSpecialistShortfall + result.rawHospitalCopay)} exposed`
                              : 'No exposure in scenario'}
                        </div>
                      </div>
                    </div>

                    {/* Plan-Specific Warnings */}
                    {result.warnings.length > 0 && (
                      <div className="mt-2.5 space-y-1">
                        {result.warnings.map((warning) => (
                          <div
                            key={warning}
                            className="flex items-start gap-1.5 rounded-lg border border-amber-200/80 bg-amber-50/90 px-2.5 py-1.5 text-[11px] text-amber-950"
                          >
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                            <span>{warning}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Footer Actions */}
                    <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5">
                      <button
                        type="button"
                        onClick={() => onInspectPlan(plan.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                      >
                        <span>Full breakdown</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemovePlan(plan.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
      <section className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <button
          type="button"
          onClick={() => setShowAssumptions((prev) => !prev)}
          aria-expanded={showAssumptions}
          className="flex w-full items-center justify-between gap-2 text-left text-xs font-bold text-slate-700"
        >
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 text-slate-400" />
            <span>Model assumptions &amp; South African medical aid rules</span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform ${
              showAssumptions ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showAssumptions && (
          <ul className="mt-2.5 list-disc space-y-1.5 border-t border-slate-100 pl-5 pt-2.5 text-[11px] leading-relaxed text-slate-600">
            <li>
              <strong>SARS Section 6A Medical Tax Credits:</strong> R364/mo for the main member, R364/mo for the first dependant, and R246/mo for each additional dependant (capped at actual annual contributions).
            </li>
            <li>
              <strong>Routine Unit Costs:</strong> Private GP consultations + acute medication are modeled at R{GP_VISIT_UNIT_COST}/visit and out-of-hospital specialist consults at R{SPECIALIST_CONSULT_UNIT_COST.toLocaleString('en-US')}/visit.
            </li>
            <li>
              <strong>Gap Cover Limits:</strong> Modeled with the statutory R210,000/yr overall annual limit per beneficiary (up to 500% of scheme tariff) and up to R10,000 for eligible non-network co-payments.
            </li>
            <li>
              <strong>PMB Emergencies:</strong> Under South African Medical Schemes Act regulations, life-threatening emergency stabilisation is covered as a Prescribed Minimum Benefit with R0 non-network co-payment.
            </li>
            <li>
              <strong>Informational Estimates:</strong> Actual Self-Payment Gaps, scheme thresholds, and DSP contract rates vary by scheme rules and ICD-10 coding; confirm exact limits in the official scheme brochure.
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
