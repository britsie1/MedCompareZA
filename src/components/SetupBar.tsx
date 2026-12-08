import { useState } from 'react';
import {
  Baby,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  Compass,
  HeartPulse,
  Minus,
  Plus,
  ShieldCheck,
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
} from '../types/medicalAid';
import { SCHEMES } from '../data/schemes';
import { formatRand } from '../lib/pricing';
import { PERSONAS, getPersonaById } from '../lib/scoring';

interface SetupBarProps {
  personaId: PersonaId;
  onSelectPersona: (id: PersonaId) => void;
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
  household,
  onChangeHousehold,
  currentPlan = null,
  onOpenCurrentPlanPicker,
  onClearCurrentPlan,
  onOpenGuidedSetup,
}: SetupBarProps) {
  const [isHouseholdOpen, setIsHouseholdOpen] = useState(false);
  const activePersona = getPersonaById(personaId);
  const totalAdults = 1 + household.adults;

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
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
      {/* Row 1: Step 1 Household + Step 2 Optional Current Plan + Helper Controls */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-3.5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* 1. Household */}
          <button
            type="button"
            onClick={() => setIsHouseholdOpen((prev) => !prev)}
            aria-expanded={isHouseholdOpen}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
              isHouseholdOpen
                ? 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-100'
                : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700'
            }`}
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-extrabold text-white">
              1
            </span>
            <Users className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span className="tabular-nums">{householdSummary}</span>
            <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-emerald-800 shadow-2xs dark:bg-slate-900 dark:text-emerald-300">
              Change
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-500 transition-transform dark:text-slate-400 ${
                isHouseholdOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* 2. Optional Current Plan */}
          {onOpenCurrentPlanPicker &&
            (currentPlan ? (
              <div className="inline-flex min-h-[42px] max-w-full items-center rounded-xl border border-sky-300 bg-sky-50 text-sm font-semibold text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-100">
                <button
                  type="button"
                  onClick={onOpenCurrentPlanPicker}
                  title={`Current plan: ${currentPlan.schemeName} ${currentPlan.name}`}
                  className="inline-flex min-w-0 items-center gap-2 px-3 py-2 hover:text-sky-800 dark:hover:text-sky-200"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-extrabold text-white">
                    2
                  </span>
                  <BookmarkCheck className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
                  <span className="max-w-[200px] truncate">
                    Current: {SCHEMES[currentPlan.schemeId].shortName}{' '}
                    {currentPlan.name}
                  </span>
                  <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-sky-800 dark:bg-slate-900 dark:text-sky-300">
                    Change
                  </span>
                </button>
                {onClearCurrentPlan && (
                  <button
                    type="button"
                    onClick={onClearCurrentPlan}
                    aria-label="Clear current plan"
                    title="Clear current plan"
                    className="flex min-h-[42px] items-center rounded-r-xl border-l border-sky-200 px-2.5 text-sky-700 hover:bg-sky-100 hover:text-rose-700 dark:border-sky-800/70 dark:text-sky-300 dark:hover:bg-sky-900/50 dark:hover:text-rose-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenCurrentPlanPicker}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 transition hover:border-sky-300 hover:bg-sky-50/70 hover:text-sky-950 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-700 dark:hover:bg-sky-950/50 dark:hover:text-sky-200"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-extrabold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                  2
                </span>
                <Bookmark className="h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
                <span>Compare vs my current plan (optional)</span>
              </button>
            ))}
        </div>

        {/* Right Controls: Help Me Choose */}
        {onOpenGuidedSetup && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenGuidedSetup}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-bold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
            >
              <Sparkles className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <span>Help Me Choose</span>
            </button>
          </div>
        )}
      </div>

      {/* Row 2: What matters most to you? */}
      <div className="pt-3.5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <span className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
            What matters most to you?
          </span>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200">{activePersona.title}:</span>{' '}
            {activePersona.subtitle}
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
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                }`}
              >
                <PersonaIcon
                  icon={persona.icon}
                  className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-600 dark:text-slate-400'}`}
                />
                <span>{PERSONA_SHORT_LABELS[persona.id]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Collapsible Household Editor */}
      {isHouseholdOpen && (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                Adjust Household Size &amp; Monthly Income
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Monthly income is only used for lower-cost income-based plans (like KeyCare, BonCap, or Ingwe).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsHouseholdOpen(false)}
              className="min-h-[38px] shrink-0 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Done
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Adults */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3 dark:border-slate-700 dark:bg-slate-900">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-50">Adults</div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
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
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-6 text-center text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {totalAdults}
                </span>
                <button
                  type="button"
                  onClick={() => updateTotalAdults(1)}
                  disabled={totalAdults >= 5}
                  aria-label="Increase adults"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Children */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3 dark:border-slate-700 dark:bg-slate-900">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-50">Children</div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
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
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-6 text-center text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {household.children}
                </span>
                <button
                  type="button"
                  onClick={() => updateChildren(1)}
                  disabled={household.children >= 6}
                  aria-label="Increase children"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Monthly Income */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  Monthly Income
                </span>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-2.5 text-sm font-bold text-slate-600 dark:text-slate-400">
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
                    className="w-28 rounded-lg border border-slate-300 bg-slate-50 py-1.5 pr-2 pl-6 text-sm font-extrabold tabular-nums text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-50 dark:focus:bg-slate-800"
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
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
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
    </section>
  );
}
