import { useState } from 'react';
import {
  Baby,
  Bookmark,
  BookmarkCheck,
  Compass,
  HeartPulse,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {
  HouseholdConfig,
  MedicalAidPlan,
  PersonaDefinition,
  PersonaId,
  PriorityWeights,
} from '../types/medicalAid';
import { SCHEMES } from '../data/schemes';
import { PERSONAS, getPersonaById } from '../lib/scoring';

interface SetupBarProps {
  personaId: PersonaId;
  onSelectPersona: (id: PersonaId) => void;
  weights: PriorityWeights;
  onChangeWeights: (next: PriorityWeights) => void;
  isCustomWeights: boolean;
  onResetWeights: () => void;
  household: HouseholdConfig;
  onChangeHousehold: (next: HouseholdConfig) => void;
  currentPlan?: MedicalAidPlan | null;
  onOpenCurrentPlanPicker?: () => void;
  onClearCurrentPlan?: () => void;
}

const PERSONA_SHORT_LABELS: Record<PersonaId, string> = {
  balanced: 'Balanced',
  young_healthy: 'Young & Healthy',
  family_kids: 'Family',
  maternity: 'Maternity',
  chronic_care: 'Chronic',
  senior_comprehensive: 'Max Cover',
};

const WEIGHT_SLIDERS: Array<{
  key: keyof PriorityWeights;
  label: string;
  hint: string;
}> = [
  { key: 'affordability', label: 'Affordability', hint: 'Lower monthly household cost' },
  { key: 'hospital', label: 'Hospital & Specialists', hint: '200–300% rate & R0 co-pays' },
  { key: 'dayToDay', label: 'Day-to-Day & MSA', hint: 'GP visits, MSA %, ATB safety net' },
  { key: 'chronicOncology', label: 'Chronic & Oncology', hint: 'Extra conditions & cancer limits' },
  { key: 'maternityFamily', label: 'Maternity & Kids', hint: 'Antenatal care, child cap & age' },
  { key: 'networkFreedom', label: 'Hospital Freedom', hint: 'Any private hospital vs network' },
];

const INCOME_QUICK_BRACKETS = [
  { label: 'R8k', value: 8000 },
  { label: 'R12k', value: 12000 },
  { label: 'R18k', value: 18000 },
  { label: 'R25k', value: 25000 },
  { label: 'R40k+', value: 40000 },
];

function PersonaIcon({
  icon,
  className,
}: {
  icon: PersonaDefinition['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'compass':
      return <Compass className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'baby':
      return <Baby className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'shield-check':
      return <ShieldCheck className={className} />;
  }
}

function formatCompactIncome(income: number): string {
  if (income >= 1000) {
    const k = Math.round(income / 100) / 10;
    return `R${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `R${income}`;
}

export function SetupBar({
  personaId,
  onSelectPersona,
  weights,
  onChangeWeights,
  isCustomWeights,
  onResetWeights,
  household,
  onChangeHousehold,
  currentPlan = null,
  onOpenCurrentPlanPicker,
  onClearCurrentPlan,
}: SetupBarProps) {
  const [openPanel, setOpenPanel] = useState<'none' | 'household' | 'weights'>('none');
  const activePersona = getPersonaById(personaId);
  const totalAdults = 1 + household.adults;

  const togglePanel = (panel: 'household' | 'weights') => {
    setOpenPanel((prev) => (prev === panel ? 'none' : panel));
  };

  const updateTotalAdults = (delta: number) => {
    const nextTotal = Math.max(1, Math.min(5, totalAdults + delta));
    onChangeHousehold({ ...household, adults: nextTotal - 1 });
  };

  const updateChildren = (delta: number) => {
    const next = Math.max(0, Math.min(6, household.children + delta));
    onChangeHousehold({ ...household, children: next });
  };

  const updateIncome = (val: number) => {
    const next = Math.max(0, Math.min(500000, Math.round(val)));
    onChangeHousehold({ ...household, monthlyIncome: next });
  };

  const householdSummary = `${totalAdults} ${totalAdults === 1 ? 'Adult' : 'Adults'}${
    household.children > 0
      ? `, ${household.children} ${household.children === 1 ? 'Kid' : 'Kids'}`
      : ''
  } · ${formatCompactIncome(household.monthlyIncome)}/mo`;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 shadow-xs sm:px-4">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        {/* Priority Profile Pill Strip */}
        <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <span className="hidden shrink-0 text-xs font-semibold text-slate-500 sm:inline">
            Priority:
          </span>
          {PERSONAS.map((persona) => {
            const isActive = persona.id === personaId;
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => onSelectPersona(persona.id)}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-2 text-xs font-semibold transition sm:min-h-0 sm:py-1.5 ${
                  isActive
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <PersonaIcon
                  icon={persona.icon}
                  className={`h-3.5 w-3.5 ${isActive ? 'text-white' : 'text-slate-500'}`}
                />
                <span>{PERSONA_SHORT_LABELS[persona.id]}</span>
              </button>
            );
          })}
        </div>

        {/* Right Controls: Household Edit + Tune Weights + My Current Plan */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => togglePanel('household')}
            className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition sm:min-h-0 sm:flex-none ${
              openPanel === 'household'
                ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Users className="h-3.5 w-3.5 text-emerald-600" />
            <span className="tabular-nums">{householdSummary}</span>
            <span className="text-emerald-700">Edit</span>
          </button>

          <button
            type="button"
            onClick={() => togglePanel('weights')}
            className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition sm:min-h-0 sm:flex-none ${
              openPanel === 'weights' || isCustomWeights
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Tune weights</span>
            {isCustomWeights && (
              <span
                className="h-2 w-2 rounded-full bg-emerald-600"
                title="Custom weights active"
              />
            )}
          </button>

          {onOpenCurrentPlanPicker &&
            (currentPlan ? (
              <div className="inline-flex min-h-[38px] max-w-full items-center rounded-xl border border-sky-300 bg-sky-50 text-xs font-semibold text-sky-900 sm:min-h-0">
                <button
                  type="button"
                  onClick={onOpenCurrentPlanPicker}
                  title={`Current plan: ${currentPlan.schemeName} ${currentPlan.name}`}
                  className="inline-flex min-w-0 items-center gap-1.5 px-2.5 py-1.5 hover:text-sky-700"
                >
                  <BookmarkCheck className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                  <span className="max-w-[165px] truncate">
                    Current: {SCHEMES[currentPlan.schemeId].shortName}{' '}
                    {currentPlan.name}
                  </span>
                </button>
                {onClearCurrentPlan && (
                  <button
                    type="button"
                    onClick={onClearCurrentPlan}
                    aria-label="Clear current plan"
                    title="Clear current plan"
                    className="rounded-r-xl border-l border-sky-200 px-1.5 py-1.5 text-sky-700 hover:bg-sky-100 hover:text-rose-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenCurrentPlanPicker}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50/70 hover:text-sky-900 sm:min-h-0 sm:flex-none"
              >
                <Bookmark className="h-3.5 w-3.5 text-sky-600" />
                <span>My current plan</span>
              </button>
            ))}
        </div>
      </div>

      {/* Quiet Single-Line Active Profile Caption */}
      <p className="mt-1.5 text-xs text-slate-500">
        <span className="font-semibold text-slate-700">{activePersona.title}</span> —{' '}
        {activePersona.subtitle}
        {isCustomWeights && (
          <span className="ml-1.5 font-semibold text-emerald-700">
            (Custom weights active)
          </span>
        )}
      </p>

      {/* Collapsible Household Editor */}
      {openPanel === 'household' && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Adjust Household Size &amp; Monthly Income
            </span>
            <button
              type="button"
              onClick={() => setOpenPanel('none')}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
            >
              Done
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Adults */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2">
              <div>
                <div className="text-xs font-bold text-slate-800">Adults</div>
                <div className="text-[11px] text-slate-500">
                  {totalAdults === 1
                    ? 'Main member only'
                    : `Main + ${household.adults} dependant${
                        household.adults > 1 ? 's' : ''
                      }`}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateTotalAdults(-1)}
                  disabled={totalAdults <= 1}
                  aria-label="Decrease adults"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 sm:h-7 sm:w-7"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-5 text-center text-xs font-extrabold tabular-nums text-slate-900">
                  {totalAdults}
                </span>
                <button
                  type="button"
                  onClick={() => updateTotalAdults(1)}
                  disabled={totalAdults >= 5}
                  aria-label="Increase adults"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 sm:h-7 sm:w-7"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Children */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2">
              <div>
                <div className="text-xs font-bold text-slate-800">Children</div>
                <div className="text-[11px] text-slate-500">
                  {household.children === 0
                    ? 'No child dependants'
                    : `${household.children} dependant${
                        household.children > 1 ? 's' : ''
                      }`}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateChildren(-1)}
                  disabled={household.children <= 0}
                  aria-label="Decrease children"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 sm:h-7 sm:w-7"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-5 text-center text-xs font-extrabold tabular-nums text-slate-900">
                  {household.children}
                </span>
                <button
                  type="button"
                  onClick={() => updateChildren(1)}
                  disabled={household.children >= 6}
                  aria-label="Increase children"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 sm:h-7 sm:w-7"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Monthly Income */}
            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">Monthly Income</span>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-2 text-xs font-semibold text-slate-500">
                    R
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={500000}
                    step={500}
                    aria-label="Gross monthly household income in Rands"
                    value={household.monthlyIncome}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) updateIncome(val);
                    }}
                    className="w-28 rounded-lg border border-slate-200 bg-slate-50 py-1 pr-2 pl-5 text-base font-bold tabular-nums text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none sm:w-24 sm:py-0.5 sm:text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {INCOME_QUICK_BRACKETS.map((bracket) => {
                  const isSelected =
                    bracket.value === 40000
                      ? household.monthlyIncome >= 35000
                      : Math.abs(household.monthlyIncome - bracket.value) < 1500;
                  return (
                    <button
                      key={bracket.value}
                      type="button"
                      onClick={() => updateIncome(bracket.value)}
                      className={`rounded-md py-2 text-[11px] font-semibold transition sm:py-1 ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {bracket.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Priority Weights Sliders */}
      {openPanel === 'weights' && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-700">
              Fine-tune priority weights{' '}
              <span className="font-normal text-slate-500">
                (base profile: {activePersona.title})
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isCustomWeights && (
                <button
                  type="button"
                  onClick={onResetWeights}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:py-1"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset to {PERSONA_SHORT_LABELS[personaId]}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpenPanel('none')}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:py-1"
              >
                Done
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {WEIGHT_SLIDERS.map((slider) => {
              const value = weights[slider.key];
              return (
                <label
                  key={slider.key}
                  className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-white p-2.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{slider.label}</span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-bold tabular-nums text-emerald-700">
                      {value}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    step={2}
                    value={value}
                    onChange={(e) =>
                      onChangeWeights({
                        ...weights,
                        [slider.key]: Number(e.target.value),
                      })
                    }
                    className="h-2 w-full cursor-pointer py-2 accent-emerald-600 sm:h-1.5 sm:py-0"
                  />
                  <span className="text-[11px] text-slate-500">{slider.hint}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
