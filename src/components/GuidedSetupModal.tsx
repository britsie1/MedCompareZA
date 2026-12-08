import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  Check,
  Compass,
  HeartPulse,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {
  HouseholdConfig,
  MedicalAidPlan,
  PersonaDefinition,
  PersonaId,
  PlanYear,
  ScoredPlanEntry,
} from '../types/medicalAid';
import { getComparisonPresets } from '../data/plans';
import { SCHEMES } from '../data/schemes';
import { formatRand } from '../lib/pricing';
import { getPersonaById, PERSONAS, scoreAllPlans } from '../lib/scoring';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';

export interface GuidedSetupResult {
  household: HouseholdConfig;
  personaId: PersonaId;
  currentPlanId: string | null;
  selectedPlanIds?: string[];
}

interface GuidedSetupModalProps {
  isOpen: boolean;
  planYear: PlanYear;
  allPlans: MedicalAidPlan[];
  scoredMap: Record<string, ScoredPlanEntry>;
  household: HouseholdConfig;
  personaId: PersonaId;
  currentPlanId: string | null;
  onComplete: (result: GuidedSetupResult) => void;
  onClose: () => void;
}

const INCOME_QUICK_BRACKETS = [
  { label: 'R8k', value: 8000 },
  { label: 'R12k', value: 12000 },
  { label: 'R18k', value: 18000 },
  { label: 'R25k', value: 25000 },
  { label: 'R40k+', value: 40000 },
];

const PERSONA_FRIENDLY_COPY: Record<
  PersonaId,
  { title: string; subtitle: string }
> = {
  balanced: {
    title: 'Balanced Value & Cover',
    subtitle: 'A sensible mix of fair monthly price, hospital protection, and everyday cover.',
  },
  young_healthy: {
    title: 'Budget & Healthy',
    subtitle: 'Keep monthly costs as low as possible while protecting against hospital emergencies.',
  },
  family_kids: {
    title: 'Family with Kids',
    subtitle: 'Free extra-child caps, regular GP visits, dental care, and child benefits.',
  },
  maternity: {
    title: 'Planning a Baby',
    subtitle: 'Antenatal doctor visits, scans, private delivery wards, and newborn cover.',
  },
  chronic_care: {
    title: 'Chronic Illness & Cancer Cover',
    subtitle: 'Extra chronic conditions, private pharmacy access, and strong oncology limits.',
  },
  senior_comprehensive: {
    title: 'Senior / Full Peace of Mind',
    subtitle: 'Use any private hospital, higher specialist pay rates, and deep everyday & chronic cover.',
  },
};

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

export function GuidedSetupModal({
  isOpen,
  planYear,
  allPlans,
  scoredMap: _scoredMap,
  household,
  personaId,
  currentPlanId,
  onComplete,
  onClose,
}: GuidedSetupModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [draftHousehold, setDraftHousehold] = useState<HouseholdConfig>(household);
  const [draftPersonaId, setDraftPersonaId] = useState<PersonaId>(personaId);
  const [draftCurrentPlanId, setDraftCurrentPlanId] = useState<string | null>(
    currentPlanId,
  );
  const [planFilter, setPlanFilter] = useState('');
  const [startingChoice, setStartingChoice] = useState<string>('top4');

  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setDraftHousehold(household);
    setDraftPersonaId(personaId);
    setDraftCurrentPlanId(currentPlanId);
    setPlanFilter('');
    setStartingChoice('top4');
  }, [isOpen, household, personaId, currentPlanId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const presets = useMemo(() => getComparisonPresets(planYear), [planYear]);

  const draftScoredMap = useMemo(() => {
    const persona = getPersonaById(draftPersonaId);
    return scoreAllPlans(allPlans, draftHousehold, persona.weights);
  }, [allPlans, draftHousehold, draftPersonaId]);

  const top4Plans = useMemo(() => {
    return [...allPlans]
      .sort((a, b) => {
        const diff =
          (draftScoredMap[b.id]?.score.overall ?? 0) -
          (draftScoredMap[a.id]?.score.overall ?? 0);
        if (diff !== 0) return diff;
        return (
          (draftScoredMap[a.id]?.pricing.monthlyTotal ?? 0) -
          (draftScoredMap[b.id]?.pricing.monthlyTotal ?? 0)
        );
      })
      .slice(0, 4);
  }, [allPlans, draftScoredMap]);

  const filteredCurrentPlans = useMemo(() => {
    const q = planFilter.trim().toLowerCase();
    const sorted = [...allPlans].sort((a, b) => {
      const schemeCmp = a.schemeName.localeCompare(b.schemeName);
      if (schemeCmp !== 0) return schemeCmp;
      return a.name.localeCompare(b.name);
    });
    if (!q) return sorted;
    return sorted.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.schemeName.toLowerCase().includes(q) ||
        SCHEMES[p.schemeId].shortName.toLowerCase().includes(q),
    );
  }, [allPlans, planFilter]);

  if (!isOpen) return null;

  const totalAdults = 1 + draftHousehold.adults;

  const updateTotalAdults = (delta: number) => {
    const nextTotal = Math.max(1, Math.min(5, totalAdults + delta));
    setDraftHousehold((prev) => ({ ...prev, adults: nextTotal - 1 }));
  };

  const updateChildren = (delta: number) => {
    const next = Math.max(0, Math.min(6, draftHousehold.children + delta));
    setDraftHousehold((prev) => ({ ...prev, children: next }));
  };

  const updateIncome = (val: number) => {
    const next = Math.max(0, Math.min(500000, Math.round(val)));
    setDraftHousehold((prev) => ({ ...prev, monthlyIncome: next }));
  };

  const handleFinish = () => {
    let selectedPlanIds: string[] | undefined;
    if (startingChoice === 'top4') {
      selectedPlanIds = top4Plans.map((p) => p.id);
    } else if (startingChoice !== 'keep') {
      const preset = presets.find((p) => p.id === startingChoice);
      if (preset) {
        selectedPlanIds = preset.planIds;
      }
    }

    onComplete({
      household: draftHousehold,
      personaId: draftPersonaId,
      currentPlanId: draftCurrentPlanId,
      selectedPlanIds,
    });
  };

  const stepTitles = [
    { num: 1, label: 'Your Household' },
    { num: 2, label: 'What Matters Most' },
    { num: 3, label: 'Starting Plans' },
  ] as const;

  const activeCurrentPlan = draftCurrentPlanId
    ? allPlans.find((p) => p.id === draftCurrentPlanId) ?? null
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:items-center sm:p-4 dark:bg-slate-950/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="3-Step Medical Aid Setup Guide"
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[88vh] sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header & 3-Step Progress */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-4 sm:px-6 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Step {step} of 3
              </span>
              <h2 className="mt-1.5 font-display text-lg font-extrabold text-slate-900 sm:text-xl dark:text-slate-50">
                {step === 1
                  ? 'Who needs medical aid cover?'
                  : step === 2
                    ? 'What is most important to you?'
                    : 'Choose your starting plans'}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close setup guide"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {stepTitles.map((item) => {
              const isCurrent = step === item.num;
              const isDone = step > item.num;
              return (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => setStep(item.num)}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-bold transition sm:text-sm ${
                    isCurrent
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200'
                      : isDone
                        ? 'border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50/50 dark:border-emerald-800/60 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950/40'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                      isCurrent
                        ? 'bg-emerald-600 text-white'
                        : isDone
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : item.num}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {step === 1 && (
            <div className="space-y-5">
              {/* Quick Household Cards */}
              <div>
                <div className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-200">
                  Quick pick
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    {
                      label: 'Just Me',
                      sub: '1 adult',
                      adults: 0,
                      children: 0,
                      icon: <User className="h-5 w-5" />,
                    },
                    {
                      label: 'Couple',
                      sub: '2 adults',
                      adults: 1,
                      children: 0,
                      icon: <Users className="h-5 w-5" />,
                    },
                    {
                      label: 'Family',
                      sub: '2 adults, 2 kids',
                      adults: 1,
                      children: 2,
                      icon: <Users className="h-5 w-5" />,
                    },
                  ].map((preset) => {
                    const active =
                      draftHousehold.adults === preset.adults &&
                      draftHousehold.children === preset.children;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setDraftHousehold((prev) => ({
                            ...prev,
                            adults: preset.adults,
                            children: preset.children,
                          }))
                        }
                        className={`flex min-h-[76px] flex-col items-center justify-center rounded-2xl border p-3 text-center transition ${
                          active
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div
                          className={
                            active
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {preset.icon}
                        </div>
                        <div className="mt-1.5 text-sm font-extrabold">
                          {preset.label}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400">
                          {preset.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Exact Adults & Children Steppers */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-800/50">
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                      Adults
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      {totalAdults === 1
                        ? 'Main member only'
                        : `Main member + ${draftHousehold.adults} adult${
                            draftHousehold.adults > 1 ? 's' : ''
                          }`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateTotalAdults(-1)}
                      disabled={totalAdults <= 1}
                      aria-label="Decrease adults"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-7 text-center text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                      {totalAdults}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateTotalAdults(1)}
                      disabled={totalAdults >= 5}
                      aria-label="Increase adults"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-700 dark:bg-slate-800/50">
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
                      Children
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      {draftHousehold.children === 0
                        ? 'No child dependants'
                        : `${draftHousehold.children} child dependant${
                            draftHousehold.children > 1 ? 's' : ''
                          }`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateChildren(-1)}
                      disabled={draftHousehold.children <= 0}
                      aria-label="Decrease children"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-7 text-center text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                      {draftHousehold.children}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateChildren(1)}
                      disabled={draftHousehold.children >= 6}
                      aria-label="Increase children"
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Monthly Income */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label
                      htmlFor="guided-monthly-income"
                      className="text-sm font-bold text-slate-900 dark:text-slate-50"
                    >
                      Monthly Household Income (before tax)
                    </label>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      Only needed if you want to check lower-cost income-based plans (like KeyCare or BonCap).
                    </p>
                  </div>

                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3 text-sm font-bold text-slate-600 dark:text-slate-400">
                      R
                    </span>
                    <input
                      id="guided-monthly-income"
                      type="number"
                      min={0}
                      max={500000}
                      step={500}
                      value={draftHousehold.monthlyIncome}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) updateIncome(val);
                      }}
                      className="w-32 rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-7 text-base font-extrabold tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                    />
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-5 gap-2">
                  {INCOME_QUICK_BRACKETS.map((bracket) => {
                    const isSelected =
                      bracket.value === 40000
                        ? draftHousehold.monthlyIncome >= 35000
                        : Math.abs(draftHousehold.monthlyIncome - bracket.value) < 1500;
                    return (
                      <button
                        key={bracket.value}
                        type="button"
                        onClick={() => updateIncome(bracket.value)}
                        className={`min-h-[40px] rounded-xl text-xs font-bold transition sm:text-sm ${
                          isSelected
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {bracket.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Choose the option that best matches your stage of life. We&apos;ll rank plans to fit what you need most.
              </p>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PERSONAS.map((persona) => {
                  const active = draftPersonaId === persona.id;
                  const copy = PERSONA_FRIENDLY_COPY[persona.id];
                  return (
                    <button
                      key={persona.id}
                      type="button"
                      onClick={() => setDraftPersonaId(persona.id)}
                      className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/50'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <PersonaIcon icon={persona.icon} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-extrabold text-slate-900 sm:text-base dark:text-slate-50">
                            {copy.title}
                          </span>
                          {active && (
                            <Check className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
                          {copy.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              {/* Optional Current Plan Picker */}
              <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 dark:border-sky-800/70 dark:bg-sky-950/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                      Are you already on a medical aid? (Optional)
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      Pick your current plan so we can show how much you save or lose when switching.
                    </p>
                  </div>
                  {activeCurrentPlan && (
                    <button
                      type="button"
                      onClick={() => setDraftCurrentPlanId(null)}
                      className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-50 dark:border-sky-800 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/50"
                    >
                      Clear selection
                    </button>
                  )}
                </div>

                <div className="mt-3 space-y-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
                    <input
                      type="text"
                      value={planFilter}
                      onChange={(e) => setPlanFilter(e.target.value)}
                      placeholder="Filter plan list (e.g. Discovery, Bonitas, Classic Saver)..."
                      aria-label="Filter current medical aid plan list"
                      className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                    />
                    {planFilter && (
                      <button
                        type="button"
                        onClick={() => setPlanFilter('')}
                        aria-label="Clear filter"
                        className="absolute top-2.5 right-2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <select
                    aria-label="Select your current medical aid plan"
                    value={draftCurrentPlanId ?? ''}
                    onChange={(e) =>
                      setDraftCurrentPlanId(e.target.value || null)
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="">
                      I&apos;m not on a medical aid / Skip this step
                    </option>
                    {filteredCurrentPlans.map((plan) => {
                      const monthly =
                        draftScoredMap[plan.id]?.pricing.monthlyTotal ?? 0;
                      return (
                        <option key={plan.id} value={plan.id}>
                          {plan.schemeName} — {plan.name} ({formatRand(monthly)}
                          /mo)
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Starting Plans Choice */}
              <div>
                <h3 className="mb-2 text-sm font-extrabold text-slate-900 dark:text-slate-50">
                  Which plans should we show first?
                </h3>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setStartingChoice('top4')}
                    className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                      startingChoice === 'top4'
                        ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/50'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-extrabold text-slate-900 sm:text-base dark:text-slate-50">
                          Top 4 Matches for Your Profile
                        </span>
                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
                          Recommended
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
                        {top4Plans
                          .map(
                            (p) =>
                              `${SCHEMES[p.schemeId].shortName} ${p.name} (${formatRand(
                                draftScoredMap[p.id]?.pricing.monthlyTotal ?? 0,
                              )}/mo)`,
                          )
                          .join(' · ')}
                      </p>
                    </div>
                    <span
                      className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                        startingChoice === 'top4'
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                      }`}
                    >
                      {startingChoice === 'top4' && (
                        <Check className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStartingChoice('keep')}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                      startingChoice === 'keep'
                        ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/50'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <div className="font-display text-sm font-extrabold text-slate-900 dark:text-slate-50">
                        Keep my currently selected plans
                      </div>
                      <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        Only update my household size and what matters most.
                      </div>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                        startingChoice === 'keep'
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                      }`}
                    >
                      {startingChoice === 'keep' && (
                        <Check className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </button>

                  <div className="pt-1">
                    <div className="mb-2 text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                      Or choose a popular comparison set
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {presets.slice(0, 4).map((preset) => {
                        const active = startingChoice === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setStartingChoice(preset.id)}
                            className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition ${
                              active
                                ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/50'
                                : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-slate-900 sm:text-sm dark:text-slate-50">
                                {preset.label}
                              </div>
                              <div className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                                {preset.description}
                              </div>
                            </div>
                            {active && (
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6 dark:border-slate-800 dark:bg-slate-800/60">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => (prev === 1 ? 2 : 3))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 dark:hover:bg-emerald-500"
            >
              <span>Next Step</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 dark:hover:bg-emerald-500"
            >
              <Check className="h-4 w-4" />
              <span>Show My Comparison</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
