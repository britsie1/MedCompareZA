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
  Sparkles,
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
import { formatRand } from '../lib/pricing';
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
  onOpenGuidedSetup?: () => void;
}

const PERSONA_SHORT_LABELS: Record<PersonaId, string> = {
  balanced: 'Balanced',
  young_healthy: 'Budget & Healthy',
  family_kids: 'Family & Kids',
  maternity: 'Planning a Baby',
  chronic_care: 'Chronic & Cancer',
  senior_comprehensive: 'Senior / Full Cover',
};

const WEIGHT_SLIDERS: Array<{
  key: keyof PriorityWeights;
  label: string;
  hint: string;
}> = [
  {
    key: 'affordability',
    label: 'Affordable Monthly Price',
    hint: 'Favours lower monthly household premiums',
  },
  {
    key: 'hospital',
    label: 'Hospital & Specialists',
    hint: 'Higher doctor pay rates (200–300%) and fewer co-payments',
  },
  {
    key: 'dayToDay',
    label: 'Everyday GP & Dental Cover',
    hint: 'GP visits, medical savings, and extra day-to-day safety nets',
  },
  {
    key: 'chronicOncology',
    label: 'Chronic Illness & Cancer',
    hint: 'Extra chronic conditions and strong cancer treatment limits',
  },
  {
    key: 'maternityFamily',
    label: 'Maternity & Children',
    hint: 'Pregnancy care, free extra-child caps, and child age limits',
  },
  {
    key: 'networkFreedom',
    label: 'Any Private Hospital',
    hint: 'Freedom to choose any hospital vs scheme network hospitals',
  },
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
  onOpenGuidedSetup,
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
      ? `, ${household.children} ${household.children === 1 ? 'Child' : 'Children'}`
      : ''
  } · ${formatRand(household.monthlyIncome)}/mo income`;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      {/* Row 1: Step 1 Household + Step 2 Optional Current Plan + Helper Controls */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* 1. Household */}
          <button
            type="button"
            onClick={() => togglePanel('household')}
            aria-expanded={openPanel === 'household'}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
              openPanel === 'household'
                ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100'
            }`}
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-extrabold text-white">
              1
            </span>
            <Users className="h-4 w-4 shrink-0 text-emerald-700" />
            <span className="tabular-nums">{householdSummary}</span>
            <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-emerald-800 shadow-2xs">
              Change
            </span>
          </button>

          {/* 2. Optional Current Plan */}
          {onOpenCurrentPlanPicker &&
            (currentPlan ? (
              <div className="inline-flex min-h-[42px] max-w-full items-center rounded-xl border border-sky-300 bg-sky-50 text-sm font-semibold text-sky-950">
                <button
                  type="button"
                  onClick={onOpenCurrentPlanPicker}
                  title={`Current plan: ${currentPlan.schemeName} ${currentPlan.name}`}
                  className="inline-flex min-w-0 items-center gap-2 px-3 py-2 hover:text-sky-800"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-extrabold text-white">
                    2
                  </span>
                  <BookmarkCheck className="h-4 w-4 shrink-0 text-sky-700" />
                  <span className="max-w-[200px] truncate">
                    Current: {SCHEMES[currentPlan.schemeId].shortName}{' '}
                    {currentPlan.name}
                  </span>
                  <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-sky-800">
                    Change
                  </span>
                </button>
                {onClearCurrentPlan && (
                  <button
                    type="button"
                    onClick={onClearCurrentPlan}
                    aria-label="Clear current plan"
                    title="Clear current plan"
                    className="flex min-h-[42px] items-center rounded-r-xl border-l border-sky-200 px-2.5 text-sky-700 hover:bg-sky-100 hover:text-rose-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenCurrentPlanPicker}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 transition hover:border-sky-300 hover:bg-sky-50/70 hover:text-sky-950"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-extrabold text-slate-700">
                  2
                </span>
                <Bookmark className="h-4 w-4 shrink-0 text-sky-700" />
                <span>Compare vs my current plan (optional)</span>
              </button>
            ))}
        </div>

        {/* Right Controls: Help Me Choose + Fine-tune priorities */}
        <div className="flex flex-wrap items-center gap-2">
          {onOpenGuidedSetup && (
            <button
              type="button"
              onClick={onOpenGuidedSetup}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-bold text-emerald-900 transition hover:bg-emerald-100"
            >
              <Sparkles className="h-4 w-4 text-emerald-700" />
              <span>Help Me Choose</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => togglePanel('weights')}
            aria-expanded={openPanel === 'weights'}
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
              openPanel === 'weights' || isCustomWeights
                ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Fine-tune priorities</span>
            {isCustomWeights && (
              <span
                className="h-2.5 w-2.5 rounded-full bg-emerald-600"
                title="Custom priorities active"
              />
            )}
          </button>
        </div>
      </div>

      {/* Row 2: What matters most to you? */}
      <div className="pt-3.5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <span className="text-sm font-extrabold text-slate-900">
            What matters most to you?
          </span>
          <p className="text-sm text-slate-600">
            <span className="font-semibold text-slate-800">{activePersona.title}:</span>{' '}
            {activePersona.subtitle}
            {isCustomWeights && (
              <span className="ml-1.5 font-semibold text-emerald-700">
                (Customised)
              </span>
            )}
          </p>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {PERSONAS.map((persona) => {
            const isActive = persona.id === personaId;
            return (
              <button
                key={persona.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectPersona(persona.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <PersonaIcon
                  icon={persona.icon}
                  className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-600'}`}
                />
                <span>{PERSONA_SHORT_LABELS[persona.id]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapsible Household Editor */}
      {openPanel === 'household' && (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Adjust Household Size &amp; Monthly Income
              </h3>
              <p className="text-xs text-slate-600">
                Monthly income is only used for lower-cost income-based plans (like KeyCare, BonCap, or Ingwe).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpenPanel('none')}
              className="min-h-[38px] shrink-0 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              Done
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Adults */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3">
              <div>
                <div className="text-sm font-bold text-slate-900">Adults</div>
                <div className="text-xs text-slate-600">
                  {totalAdults === 1
                    ? 'Main member only'
                    : `Main + ${household.adults} adult${
                        household.adults > 1 ? 's' : ''
                      }`}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateTotalAdults(-1)}
                  disabled={totalAdults <= 1}
                  aria-label="Decrease adults"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-6 text-center text-base font-extrabold tabular-nums text-slate-900">
                  {totalAdults}
                </span>
                <button
                  type="button"
                  onClick={() => updateTotalAdults(1)}
                  disabled={totalAdults >= 5}
                  aria-label="Increase adults"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Children */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3">
              <div>
                <div className="text-sm font-bold text-slate-900">Children</div>
                <div className="text-xs text-slate-600">
                  {household.children === 0
                    ? 'No child dependants'
                    : `${household.children} dependant${
                        household.children > 1 ? 's' : ''
                      }`}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateChildren(-1)}
                  disabled={household.children <= 0}
                  aria-label="Decrease children"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-6 text-center text-base font-extrabold tabular-nums text-slate-900">
                  {household.children}
                </span>
                <button
                  type="button"
                  onClick={() => updateChildren(1)}
                  disabled={household.children >= 6}
                  aria-label="Increase children"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Monthly Income */}
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">
                  Monthly Income
                </span>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-2.5 text-sm font-bold text-slate-600">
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
                    className="w-28 rounded-lg border border-slate-300 bg-slate-50 py-1.5 pr-2 pl-6 text-sm font-extrabold tabular-nums text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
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
                      className={`min-h-[34px] rounded-lg text-xs font-bold transition ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-bold text-slate-900">
              Adjust how much each benefit matters to you{' '}
              <span className="font-normal text-slate-600">
                (starting from: {activePersona.title})
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isCustomWeights && (
                <button
                  type="button"
                  onClick={onResetWeights}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100 sm:text-sm"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset to {PERSONA_SHORT_LABELS[personaId]}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpenPanel('none')}
                className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-bold text-slate-800 hover:bg-slate-100"
              >
                Done
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {WEIGHT_SLIDERS.map((slider) => {
              const value = weights[slider.key];
              return (
                <label
                  key={slider.key}
                  className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-slate-900">{slider.label}</span>
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-extrabold tabular-nums text-emerald-800">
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
                    className="h-2.5 w-full cursor-pointer accent-emerald-600"
                  />
                  <span className="text-xs text-slate-600">{slider.hint}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
