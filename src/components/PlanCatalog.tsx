import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  MedicalAidPlan,
  PlanTier,
  PlanYear,
  SchemeId,
  ScoredPlanEntry,
} from '../types/medicalAid';
import { getComparisonPresets } from '../data/plans';
import {
  PLAN_TIER_LABELS,
  SCHEMES,
  SCHEME_LIST,
} from '../data/schemes';
import { formatRand } from '../lib/pricing';
import { computeNetScore } from '../lib/socialLogic';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import { useSocial } from '../context/SocialContext';
import { PlanYearBadge } from './PlanYearBadge';
import { PlanVoteButtons } from './PlanVoteButtons';

interface PlanCatalogProps {
  plans: MedicalAidPlan[];
  planYear: PlanYear;
  scoredMap: Record<string, ScoredPlanEntry>;
  selectedPlanIds: string[];
  currentPlanId?: string | null;
  onTogglePlan: (planId: string) => void;
  onClearSelected: () => void;
  onApplyPreset: (planIds: string[]) => void;
  onGoToCompare: () => void;
  onInspectPlan: (planId: string) => void;
  onInspectPlanComments: (planId: string) => void;
}

type SortOption =
  | 'best_match'
  | 'lowest_cost'
  | 'lowest_increase'
  | 'most_liked'
  | 'highest_hospital'
  | 'highest_msa'
  | 'most_chronic';

const TIER_FILTERS: Array<{ id: PlanTier | 'all'; label: string }> = [
  { id: 'all', label: 'All Types' },
  { id: 'income_banded', label: 'Income-Based' },
  { id: 'hospital', label: 'Hospital Only' },
  { id: 'smart_digital', label: 'Smart / App-Based' },
  { id: 'savings', label: 'Savings Plans' },
  { id: 'comprehensive', label: 'Full Comprehensive' },
];

export function PlanCatalog({
  plans,
  planYear,
  scoredMap,
  selectedPlanIds,
  currentPlanId = null,
  onTogglePlan,
  onClearSelected,
  onApplyPreset,
  onGoToCompare,
  onInspectPlan,
  onInspectPlanComments,
}: PlanCatalogProps) {
  const { statsByPlan } = useSocial();
  const currentPlanMonthlyTotal = currentPlanId
    ? scoredMap[currentPlanId]?.pricing.monthlyTotal
    : undefined;
  const presets = useMemo(() => getComparisonPresets(planYear), [planYear]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedScheme, setSelectedScheme] = useState<SchemeId | 'all'>('all');
  const [selectedTier, setSelectedTier] = useState<PlanTier | 'all'>('all');
  const [onlyAnyHospital, setOnlyAnyHospital] = useState(false);
  const [onlyHighSpecialist, setOnlyHighSpecialist] = useState(false);
  const [onlyWithMsa, setOnlyWithMsa] = useState(false);
  const [onlyExtendedChronic, setOnlyExtendedChronic] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('best_match');
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [showPresetsMenu, setShowPresetsMenu] = useState(false);
  const [mobileDockExpanded, setMobileDockExpanded] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const presetsMenuRef = useRef<HTMLDivElement>(null);
  const mobileDockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useBodyScrollLock(showPresetsMenu && isMobileViewport);

  useEffect(() => {
    if (!showPresetsMenu) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPresetsMenu(false);
    };
    const handleOutside = (e: MouseEvent) => {
      if (
        presetsMenuRef.current &&
        !presetsMenuRef.current.contains(e.target as Node)
      ) {
        setShowPresetsMenu(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [showPresetsMenu]);

  useEffect(() => {
    if (!mobileDockExpanded) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDockExpanded(false);
    };
    const handleOutside = (e: MouseEvent) => {
      if (
        mobileDockRef.current &&
        !mobileDockRef.current.contains(e.target as Node)
      ) {
        setMobileDockExpanded(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [mobileDockExpanded]);

  useEffect(() => {
    if (selectedPlanIds.length === 0) {
      setMobileDockExpanded(false);
    }
  }, [selectedPlanIds.length]);

  const maxHouseholdBudgetCeiling = useMemo(() => {
    let maxVal = 0;
    for (const plan of plans) {
      const price = scoredMap[plan.id]?.pricing.monthlyTotal ?? 0;
      if (price > maxVal) maxVal = price;
    }
    return Math.ceil(maxVal / 500) * 500;
  }, [plans, scoredMap]);

  const [maxBudget, setMaxBudget] = useState<number | null>(null);
  const effectiveMaxBudget =
    maxBudget === null || maxBudget > maxHouseholdBudgetCeiling
      ? maxHouseholdBudgetCeiling
      : maxBudget;

  const selectedSet = useMemo(() => new Set(selectedPlanIds), [selectedPlanIds]);

  const advancedFilterCount =
    (selectedScheme !== 'all' ? 1 : 0) +
    (onlyAnyHospital ? 1 : 0) +
    (onlyHighSpecialist ? 1 : 0) +
    (onlyWithMsa ? 1 : 0) +
    (onlyExtendedChronic ? 1 : 0);

  const effectiveSortBy: SortOption =
    planYear !== 2027 && sortBy === 'lowest_increase' ? 'best_match' : sortBy;

  const filteredPlans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return plans
      .filter((plan) => {
        if (selectedScheme !== 'all' && plan.schemeId !== selectedScheme) {
          return false;
        }
        if (selectedTier !== 'all' && plan.tier !== selectedTier) {
          return false;
        }
        const entry = scoredMap[plan.id]!;
        if (entry.pricing.monthlyTotal > effectiveMaxBudget) {
          return false;
        }
        if (onlyAnyHospital && plan.hospitalAccess !== 'any') {
          return false;
        }
        if (onlyHighSpecialist && plan.specialistRatePercent < 200) {
          return false;
        }
        if (onlyWithMsa && plan.msaPercentage === 0) {
          return false;
        }
        if (onlyExtendedChronic && plan.chronicConditionsCount <= 27) {
          return false;
        }
        if (q) {
          const haystack = [
            plan.name,
            plan.schemeName,
            PLAN_TIER_LABELS[plan.tier],
            plan.tagline,
            plan.hospitalNetworkLabel,
            plan.dayToDaySummary,
            plan.chronicSummary,
            plan.maternitySummary,
            ...plan.highlights,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const entryA = scoredMap[a.id]!;
        const entryB = scoredMap[b.id]!;

        switch (effectiveSortBy) {
          case 'lowest_cost':
            return entryA.pricing.monthlyTotal - entryB.pricing.monthlyTotal;
          case 'lowest_increase': {
            const pctA = entryA.yoy?.percentChange ?? Number.POSITIVE_INFINITY;
            const pctB = entryB.yoy?.percentChange ?? Number.POSITIVE_INFINITY;
            if (pctA !== pctB) return pctA - pctB;
            return entryA.pricing.monthlyTotal - entryB.pricing.monthlyTotal;
          }
          case 'most_liked': {
            const netDiff =
              computeNetScore(statsByPlan[b.id]) -
              computeNetScore(statsByPlan[a.id]);
            if (netDiff !== 0) return netDiff;
            const likesDiff =
              (statsByPlan[b.id]?.likes ?? 0) - (statsByPlan[a.id]?.likes ?? 0);
            if (likesDiff !== 0) return likesDiff;
            return entryB.score.overall - entryA.score.overall;
          }
          case 'highest_hospital': {
            const diff = entryB.score.subScores.hospital - entryA.score.subScores.hospital;
            return diff !== 0 ? diff : entryA.pricing.monthlyTotal - entryB.pricing.monthlyTotal;
          }
          case 'highest_msa': {
            const diff = entryB.pricing.annualMsa - entryA.pricing.annualMsa;
            return diff !== 0 ? diff : entryB.score.overall - entryA.score.overall;
          }
          case 'most_chronic': {
            const diff = b.chronicConditionsCount - a.chronicConditionsCount;
            return diff !== 0 ? diff : entryB.score.overall - entryA.score.overall;
          }
          case 'best_match':
          default: {
            const diff = entryB.score.overall - entryA.score.overall;
            return diff !== 0 ? diff : entryA.pricing.monthlyTotal - entryB.pricing.monthlyTotal;
          }
        }
      });
  }, [
    plans,
    scoredMap,
    statsByPlan,
    selectedScheme,
    selectedTier,
    effectiveMaxBudget,
    onlyAnyHospital,
    onlyHighSpecialist,
    onlyWithMsa,
    onlyExtendedChronic,
    searchQuery,
    effectiveSortBy,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedScheme('all');
    setSelectedTier('all');
    setOnlyAnyHospital(false);
    setOnlyHighSpecialist(false);
    setOnlyWithMsa(false);
    setOnlyExtendedChronic(false);
    setMaxBudget(null);
    setSortBy('best_match');
  };

  const activeFilterTags = useMemo(() => {
    const tags: Array<{ key: string; label: string; onClear: () => void }> = [];
    if (searchQuery.trim() !== '') {
      tags.push({
        key: 'search',
        label: `"${searchQuery.trim()}"`,
        onClear: () => setSearchQuery(''),
      });
    }
    if (selectedScheme !== 'all') {
      tags.push({
        key: 'scheme',
        label: SCHEMES[selectedScheme].shortName,
        onClear: () => setSelectedScheme('all'),
      });
    }
    if (selectedTier !== 'all') {
      tags.push({
        key: 'tier',
        label: PLAN_TIER_LABELS[selectedTier],
        onClear: () => setSelectedTier('all'),
      });
    }
    if (effectiveMaxBudget < maxHouseholdBudgetCeiling) {
      tags.push({
        key: 'budget',
        label: `≤ ${formatRand(effectiveMaxBudget)}/mo`,
        onClear: () => setMaxBudget(null),
      });
    }
    if (onlyAnyHospital) {
      tags.push({
        key: 'any_hosp',
        label: 'Any Private Hospital',
        onClear: () => setOnlyAnyHospital(false),
      });
    }
    if (onlyHighSpecialist) {
      tags.push({
        key: 'spec_200',
        label: '200%+ Specialist',
        onClear: () => setOnlyHighSpecialist(false),
      });
    }
    if (onlyWithMsa) {
      tags.push({
        key: 'msa',
        label: 'Has MSA',
        onClear: () => setOnlyWithMsa(false),
      });
    }
    if (onlyExtendedChronic) {
      tags.push({
        key: 'chronic',
        label: '>27 Chronic',
        onClear: () => setOnlyExtendedChronic(false),
      });
    }
    return tags;
  }, [
    searchQuery,
    selectedScheme,
    selectedTier,
    effectiveMaxBudget,
    maxHouseholdBudgetCeiling,
    onlyAnyHospital,
    onlyHighSpecialist,
    onlyWithMsa,
    onlyExtendedChronic,
  ]);

  const selectedPlanObjects = useMemo(() => {
    const map = new Map(plans.map((p) => [p.id, p]));
    return selectedPlanIds
      .map((id) => map.get(id))
      .filter((p): p is MedicalAidPlan => Boolean(p));
  }, [plans, selectedPlanIds]);

  const desktopVisibleDockPlans =
    selectedPlanObjects.length > 3
      ? selectedPlanObjects.slice(0, 2)
      : selectedPlanObjects;
  const desktopOverflowCount =
    selectedPlanObjects.length - desktopVisibleDockPlans.length;

  return (
    <section className="space-y-4 pb-24 sm:pb-20">
      {/* Streamlined Search & Filter Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-50">
            Browse All {plans.length} Plans ({planYear})
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Search by plan name or scheme, filter by plan type or monthly budget, and tap <strong>Compare</strong> on any plans you want to see side by side.
          </p>
        </div>

        {/* Row 1: Search, Sort, More Filters, Popular Sets Dropdown */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-auto sm:min-w-[240px] sm:flex-1">
            <Search className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plans, schemes, or features (e.g. Classic Saver, 200%, KeyCare)..."
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none sm:text-base dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-slate-800"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-2.5 right-2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            id="sort-plans"
            aria-label="Sort plans by"
            value={effectiveSortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="best_match">Sort: Best Match</option>
            <option value="lowest_cost">Sort: Lowest Monthly Price</option>
            {planYear === 2027 && (
              <option value="lowest_increase">Sort: Smallest 2027 Increase</option>
            )}
            <option value="most_liked">Sort: Most Liked</option>
            <option value="highest_hospital">Sort: Best Hospital Cover</option>
            <option value="highest_msa">Sort: Highest Medical Savings</option>
            <option value="most_chronic">Sort: Most Chronic Conditions</option>
          </select>

          <button
            type="button"
            onClick={() => setShowMoreFilters((prev) => !prev)}
            className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-sm font-semibold transition sm:flex-none ${
              showMoreFilters || advancedFilterCount > 0
                ? 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span>More Filters</span>
            {advancedFilterCount > 0 && (
              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
                {advancedFilterCount}
              </span>
            )}
          </button>

          <div className="relative flex-1 sm:flex-none" ref={presetsMenuRef}>
            <button
              type="button"
              onClick={() => setShowPresetsMenu((prev) => !prev)}
              aria-expanded={showPresetsMenu}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 sm:w-auto dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span>Popular Sets</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform dark:text-slate-400 ${
                  showPresetsMenu ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showPresetsMenu && (
              <>
                <div
                  className="fixed inset-0 z-40 bg-slate-900/30 sm:hidden dark:bg-slate-950/60"
                  onClick={() => setShowPresetsMenu(false)}
                  aria-hidden="true"
                />
                <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 max-h-[70dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:bottom-auto sm:z-40 sm:mt-2 sm:max-h-none sm:w-80 dark:border-slate-700 dark:bg-slate-900">
                  <div className="mb-1 flex items-center justify-between border-b border-slate-100 px-3 py-2 sm:hidden dark:border-slate-800">
                    <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                      Popular Plan Sets
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPresetsMenu(false)}
                      aria-label="Close popular sets"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  {presets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onApplyPreset(preset.planIds);
                        setShowPresetsMenu(false);
                      }}
                      className="flex w-full flex-col rounded-xl px-3 py-2.5 text-left transition hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                    >
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        {preset.label}
                      </span>
                      <span className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400">
                        {preset.description}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Row 2: Tier Pills + Compact Budget Slider */}
        <div className="mt-3 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-1.5 py-0.5">
            {TIER_FILTERS.map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => setSelectedTier(tier.id)}
                className={`min-h-[38px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition sm:text-sm ${
                  selectedTier === tier.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>

          <div className="flex min-h-[42px] shrink-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800">
            <span className="shrink-0 text-xs font-bold text-slate-700 sm:text-sm dark:text-slate-300">
              Max Budget:
            </span>
            <input
              type="range"
              min={1000}
              max={maxHouseholdBudgetCeiling}
              step={500}
              aria-label="Maximum monthly household budget"
              value={effectiveMaxBudget}
              onChange={(e) => setMaxBudget(Number(e.target.value))}
              className="min-w-0 flex-1 cursor-pointer accent-emerald-600 sm:w-36 sm:flex-none dark:accent-emerald-500"
            />
            <span className="w-20 shrink-0 text-right text-xs font-extrabold tabular-nums text-emerald-800 sm:text-sm dark:text-emerald-400">
              {effectiveMaxBudget >= maxHouseholdBudgetCeiling
                ? 'Any'
                : `≤ ${formatRand(effectiveMaxBudget)}`}
            </span>
          </div>
        </div>

        {/* Collapsible More Filters (Scheme + Must-Have Chips) */}
        {showMoreFilters && (
          <div className="mt-3.5 space-y-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                Medical Aid:
              </span>
              <button
                type="button"
                onClick={() => setSelectedScheme('all')}
                className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                  selectedScheme === 'all'
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                All Schemes
              </button>
              {SCHEME_LIST.map((scheme) => {
                const active = selectedScheme === scheme.id;
                return (
                  <button
                    key={scheme.id}
                    type="button"
                    onClick={() => setSelectedScheme(scheme.id)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                      active
                        ? `${scheme.badgeBgClass} ${scheme.badgeTextClass} ${scheme.badgeBorderClass} ring-1 ring-current`
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${scheme.dotClass}`} />
                    {scheme.shortName}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                Must Have:
              </span>
              {[
                {
                  label: 'Any Private Hospital',
                  checked: onlyAnyHospital,
                  toggle: () => setOnlyAnyHospital((v) => !v),
                },
                {
                  label: '200%+ Specialist Rate',
                  checked: onlyHighSpecialist,
                  toggle: () => setOnlyHighSpecialist((v) => !v),
                },
                {
                  label: 'Includes Medical Savings',
                  checked: onlyWithMsa,
                  toggle: () => setOnlyWithMsa((v) => !v),
                },
                {
                  label: 'Extra Chronic (>27)',
                  checked: onlyExtendedChronic,
                  toggle: () => setOnlyExtendedChronic((v) => !v),
                },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.toggle}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                    chip.checked
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {chip.checked && <Check className="h-3.5 w-3.5" />}
                  <span>{chip.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Result Count Bar + Removable Active Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            Showing <strong className="font-extrabold text-slate-900 dark:text-slate-50">{filteredPlans.length}</strong>{' '}
            of {plans.length} plans
          </span>

          {activeFilterTags.map((tag) => (
            <button
              key={tag.key}
              type="button"
              onClick={tag.onClear}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
            >
              <span>{tag.label}</span>
              <X className="h-3.5 w-3.5" />
            </button>
          ))}

          {activeFilterTags.length > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-1 text-xs font-bold text-rose-700 hover:underline sm:text-sm dark:text-rose-400"
            >
              Reset all filters
            </button>
          )}
        </div>

        {selectedPlanIds.length > 0 && (
          <button
            type="button"
            onClick={onGoToCompare}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Compare selected ({selectedPlanIds.length})
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Plans Grid */}
      {filteredPlans.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            No medical aid plans match these exact filters
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try raising your monthly budget slider or clearing one of the active filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredPlans.map((plan) => {
            const entry = scoredMap[plan.id]!;
            const scheme = SCHEMES[plan.schemeId];
            const isSelected = selectedSet.has(plan.id);
            const isStateChronic = plan.chronicChannel === 'state_only';

            return (
              <article
                key={plan.id}
                className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-white transition-all dark:bg-slate-900 ${
                  isSelected
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm dark:border-emerald-500'
                    : 'border-slate-200 shadow-xs hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                }`}
              >
                {/* Zone 1: Subtle Top Accent Bar */}
                <div className={`h-1 w-full ${scheme.accentBarClass}`} />

                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  {/* Zone 2: Quiet Metadata + Plan Name + Match Score */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${scheme.dotClass}`}
                        />
                        <span className="truncate">
                          {scheme.shortName} · {PLAN_TIER_LABELS[plan.tier]}
                        </span>
                        {plan.id === currentPlanId && (
                          <span className="rounded-md bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-900 dark:bg-sky-950/60 dark:text-sky-300">
                            My Current Plan
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onInspectPlan(plan.id)}
                        className="mt-1 text-left font-display text-lg font-extrabold leading-snug text-slate-900 transition hover:text-emerald-700 dark:text-slate-50 dark:hover:text-emerald-400"
                      >
                        {plan.name}
                      </button>
                    </div>

                    <div
                      className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-center ${
                        entry.score.overall >= 80
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : entry.score.overall >= 65
                            ? 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300'
                            : 'border-slate-200 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <div className="text-base font-extrabold leading-none tabular-nums">
                        {entry.score.overall}
                        <span className="text-xs font-semibold opacity-75">
                          /100
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] font-bold uppercase">
                        {entry.score.fitLabel}
                      </div>
                    </div>
                  </div>

                  {/* Zone 3: Clean Price Strip */}
                  <div className="mt-3 flex items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/60">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <div className="text-xl font-extrabold leading-tight tabular-nums text-slate-900 dark:text-slate-50">
                          {formatRand(entry.pricing.monthlyTotal)}
                          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                            /mo
                          </span>
                        </div>
                        <PlanYearBadge plan={plan} yoy={entry.yoy} compact />
                      </div>
                      {currentPlanMonthlyTotal !== undefined &&
                        plan.id !== currentPlanId &&
                        entry.pricing.monthlyTotal !== currentPlanMonthlyTotal && (
                          <div
                            className={`mt-0.5 text-xs font-bold tabular-nums ${
                              entry.pricing.monthlyTotal < currentPlanMonthlyTotal
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {entry.pricing.monthlyTotal < currentPlanMonthlyTotal
                              ? `Save ${formatRand(
                                  currentPlanMonthlyTotal - entry.pricing.monthlyTotal,
                                )}/mo vs current`
                              : `+${formatRand(
                                  entry.pricing.monthlyTotal - currentPlanMonthlyTotal,
                                )}/mo vs current`}
                          </div>
                        )}
                      {entry.pricing.freeChildrenCount > 0 ? (
                        <div className="mt-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                          {entry.pricing.freeChildrenCount}{' '}
                          {entry.pricing.freeChildrenCount > 1 ? 'children' : 'child'} free
                        </div>
                      ) : entry.pricing.activeIncomeBandLabel ? (
                        <div className="mt-0.5 text-xs font-semibold text-violet-800 dark:text-violet-300">
                          Band: {entry.pricing.activeIncomeBandLabel}
                        </div>
                      ) : null}
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="text-xs font-extrabold tabular-nums text-slate-900 sm:text-sm dark:text-slate-50">
                        {entry.pricing.annualMsa > 0
                          ? `${formatRand(entry.pricing.annualMsa)}/yr savings`
                          : 'No Medical Savings'}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        {plan.msaPercentage > 0
                          ? `${plan.msaPercentage}% savings`
                          : plan.hasAtb
                            ? 'Insured thresholds'
                            : 'Paid by scheme'}
                      </div>
                    </div>
                  </div>

                  {/* Zone 4: 3 Concise Inline Spec Items */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                      {plan.specialistRatePercent}% specialists
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                      {plan.hospitalAccess === 'any'
                        ? 'Any hospital'
                        : plan.hospitalAccess === 'configurable'
                          ? 'Flexible hospital'
                          : 'Network hospital'}
                    </span>
                    <span
                      className={`rounded-lg px-2.5 py-1 ${
                        isStateChronic
                          ? 'bg-amber-100 text-amber-950 dark:bg-amber-950/60 dark:text-amber-200'
                          : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {plan.chronicConditionsCount} chronic
                      {isStateChronic ? ' (State clinic)' : ''}
                    </span>
                  </div>

                  {/* Zone 5: 1 Crisp Key Takeaway (or critical State-only warning) */}
                  <div className="mt-3 text-sm">
                    {isStateChronic && plan.watchOuts[0] ? (
                      <div className="flex items-start gap-2 text-amber-950 dark:text-amber-200">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span className="line-clamp-2 text-xs leading-relaxed sm:text-sm">
                          {plan.watchOuts[0]}
                        </span>
                      </div>
                    ) : plan.highlights[0] ? (
                      <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span className="line-clamp-2 text-xs leading-relaxed sm:text-sm">
                          {plan.highlights[0]}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Zone 5.5: Social Likes/Dislikes & Comments */}
                <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 sm:px-5 dark:border-slate-800">
                  <PlanVoteButtons
                    planId={plan.id}
                    planName={plan.name}
                    size="sm"
                    showCommentButton
                    onOpenComments={() => onInspectPlanComments(plan.id)}
                  />
                  <button
                    type="button"
                    onClick={() => onInspectPlanComments(plan.id)}
                    className="text-xs font-bold text-slate-600 transition hover:text-emerald-700 dark:text-slate-400 dark:hover:text-emerald-400"
                  >
                    Comments
                  </button>
                </div>

                {/* Zone 6: Clean Footer (Details + Brochure + Compare Toggle) */}
                <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-5 dark:border-slate-800 dark:bg-slate-800/50">
                  <button
                    type="button"
                    onClick={() => onInspectPlan(plan.id)}
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Details
                  </button>
                  {plan.brochureUrl && (
                    <a
                      href={plan.brochureUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Open official ${planYear} brochure (PDF)`}
                      aria-label={`${plan.name} official ${planYear} brochure PDF`}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <FileText className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                      <span>Brochure</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onTogglePlan(plan.id)}
                    className={`flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                      isSelected
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700 dark:hover:bg-emerald-500'
                        : 'border border-slate-300 bg-white text-slate-900 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-emerald-600 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-200'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Comparing</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        <span>Compare</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Fixed Floating Compare Dock (~54px single row on Desktop & Mobile) */}
      {selectedPlanIds.length > 0 && (
        <div
          ref={mobileDockRef}
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-4xl rounded-2xl border border-slate-700/80 bg-slate-900/95 px-3.5 py-2.5 text-white shadow-xl backdrop-blur-md dark:border-slate-600/80 dark:bg-slate-800/95"
        >
          {/* Mobile Expanded Selected Plans Popover */}
          {mobileDockExpanded && (
            <div className="mb-2.5 max-h-48 space-y-1 overflow-y-auto border-b border-slate-700/80 pb-2.5 sm:hidden">
              {selectedPlanObjects.map((plan) => {
                const scheme = SCHEMES[plan.schemeId];
                return (
                  <div
                    key={`dock-mob-${plan.id}`}
                    className="flex items-center justify-between rounded-xl bg-slate-800/80 px-2.5 py-1.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${scheme.dotClass}`}
                      />
                      <span className="truncate font-semibold text-white">
                        {scheme.shortName} {plan.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTogglePlan(plan.id)}
                      aria-label={`Remove ${plan.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Single-Row Dock Bar */}
          <div className="flex items-center justify-between gap-2">
            {/* Desktop Pills */}
            <div className="hidden min-w-0 flex-1 items-center gap-1.5 overflow-hidden sm:flex">
              {desktopVisibleDockPlans.map((plan) => {
                const scheme = SCHEMES[plan.schemeId];
                return (
                  <span
                    key={`dock-desk-${plan.id}`}
                    className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-100"
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${scheme.dotClass}`}
                    />
                    <span className="max-w-[130px] truncate">
                      {scheme.shortName} {plan.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => onTogglePlan(plan.id)}
                      aria-label={`Remove ${plan.name}`}
                      className="rounded-full p-0.5 text-slate-400 hover:bg-slate-700 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
              {desktopOverflowCount > 0 && (
                <span className="shrink-0 rounded-full bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300">
                  +{desktopOverflowCount} more
                </span>
              )}
            </div>

            {/* Mobile Summary Trigger */}
            <button
              type="button"
              onClick={() => setMobileDockExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 py-1.5 text-xs font-bold text-slate-100 sm:hidden"
            >
              <span>
                {selectedPlanIds.length} plan
                {selectedPlanIds.length === 1 ? '' : 's'} selected
              </span>
              {mobileDockExpanded ? (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              )}
            </button>

            {/* Shared Right Actions */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onClearSelected}
                className="rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={onGoToCompare}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                <span className="sm:hidden">Compare ({selectedPlanIds.length})</span>
                <span className="hidden sm:inline">
                  Compare {selectedPlanIds.length} Plans
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
