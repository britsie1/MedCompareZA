import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns3,
  ExternalLink,
  FileText,
  HelpCircle,
  LayoutGrid,
  MinusCircle,
  Plus,
  PlusCircle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  HouseholdConfig,
  MedicalAidPlan,
  PersonaDefinition,
  PlanYear,
  ScoredPlanEntry,
} from '../types/medicalAid';
import type {
  CoverHistoryStatus,
  PlanSwitchAnalysis,
  SwitchVerdictTag,
} from '../types/switchAnalysis';
import {
  NEW_2027_PLAN_META,
  RETIRED_PLAN_META,
  getComparisonPresets,
} from '../data/plans';
import { PLAN_TIER_LABELS, SCHEMES } from '../data/schemes';
import {
  COMPARISON_CATEGORIES,
  evaluateRow,
  getComparisonRows,
  getEssentialRowIds,
  type ComparisonCategory,
} from '../lib/comparisonRows';
import { calculateHouseholdPricing, formatRand } from '../lib/pricing';
import {
  analyzePlanSwitch,
  assessWaitingPeriods,
  suggestSwitchAlternatives,
} from '../lib/switchAnalysis';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import { AddPlanModal } from './AddPlanModal';
import { PlanYearBadge } from './PlanYearBadge';
import { PlanVoteButtons } from './PlanVoteButtons';

const SWITCH_VERDICT_BADGE_CLASSES: Record<SwitchVerdictTag, string> = {
  save_and_upgrade:
    'border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300',
  save_with_tradeoffs:
    'border-sky-200 bg-sky-100 text-sky-800 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300',
  upgrade_more_cost:
    'border-violet-200 bg-violet-100 text-violet-800 dark:border-violet-800/70 dark:bg-violet-950/60 dark:text-violet-300',
  costly_downgrade:
    'border-rose-200 bg-rose-100 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300',
  similar:
    'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

interface ComparisonMatrixProps {
  allPlans: MedicalAidPlan[];
  comparedPlans: MedicalAidPlan[];
  unavailableSelectedIds: string[];
  planYear: PlanYear;
  scoredMap: Record<string, ScoredPlanEntry>;
  topPlanId: string | null;
  currentPlan?: MedicalAidPlan | null;
  ljpPenaltyPercent?: 0 | 5 | 25 | 50 | 75;
  coverStatus?: CoverHistoryStatus;
  persona: PersonaDefinition;
  household: HouseholdConfig;
  onTogglePlan: (planId: string) => void;
  onAddPlanToCompare?: (planId: string) => void;
  onRemovePlan: (planId: string) => void;
  onSwapPlan: (oldId: string, newId: string) => void;
  onChangePlanYear: (year: PlanYear) => void;
  onMovePlan: (planId: string, direction: 'left' | 'right') => void;
  onApplyPreset: (planIds: string[]) => void;
  onClearAll: () => void;
  onSwitchToBrowse: () => void;
  onInspectPlan: (planId: string) => void;
  onInspectPlanComments: (planId: string) => void;
  onOpenLateJoiner?: () => void;
}

interface FloatingTooltipState {
  rowId: string;
  label: string;
  text: string;
  top: number;
  left: number;
}

export function ComparisonMatrix({
  allPlans,
  comparedPlans,
  unavailableSelectedIds,
  planYear,
  scoredMap,
  topPlanId,
  currentPlan = null,
  ljpPenaltyPercent = 0,
  coverStatus = 'continuous_24m_plus',
  persona,
  household,
  onTogglePlan,
  onAddPlanToCompare,
  onRemovePlan,
  onSwapPlan,
  onChangePlanYear,
  onMovePlan,
  onApplyPreset,
  onClearAll,
  onSwitchToBrowse,
  onInspectPlan,
  onInspectPlanComments,
  onOpenLateJoiner,
}: ComparisonMatrixProps) {
  const currentPlanId = currentPlan?.id ?? null;
  const currentPricing = useMemo(() => {
    if (!currentPlan) return null;
    return (
      scoredMap[currentPlan.id]?.pricing ??
      calculateHouseholdPricing(currentPlan, household)
    );
  }, [currentPlan, scoredMap, household]);
  const currentPlanMonthlyTotal = currentPricing?.monthlyTotal;
  const [detailMode, setDetailMode] = useState<'essentials' | 'all'>('essentials');
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [highlightWinners, setHighlightWinners] = useState(true);
  const [activeCategory, setActiveCategory] = useState<ComparisonCategory | 'All'>('All');
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [expandedSwitchDiffs, setExpandedSwitchDiffs] = useState<Record<string, boolean>>({});
  const [showPresetsMenu, setShowPresetsMenu] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeTooltip, setActiveTooltip] = useState<FloatingTooltipState | null>(null);
  const [mobileTooltipRowId, setMobileTooltipRowId] = useState<string | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const switchAnalysesByPlanId = useMemo(() => {
    const map: Record<string, PlanSwitchAnalysis> = {};
    if (!currentPlan) return map;
    for (const plan of comparedPlans) {
      if (plan.id !== currentPlan.id) {
        map[plan.id] = analyzePlanSwitch(
          currentPlan,
          plan,
          household,
          ljpPenaltyPercent,
        );
      }
    }
    return map;
  }, [currentPlan, comparedPlans, household, ljpPenaltyPercent]);

  const isCurrentInMatrix = Boolean(
    currentPlan && comparedPlans.some((p) => p.id === currentPlan.id),
  );

  const suggestedSwitchAlternatives = useMemo(() => {
    if (!currentPlan) return [];
    const otherCount = comparedPlans.filter((p) => p.id !== currentPlan.id).length;
    if (otherCount > 0) return [];
    return suggestSwitchAlternatives(currentPlan, allPlans, scoredMap, 3);
  }, [currentPlan, comparedPlans, allPlans, scoredMap]);

  const toggleSwitchDiffExpanded = (planId: string) => {
    setExpandedSwitchDiffs((prev) => ({
      ...prev,
      [planId]: !prev[planId],
    }));
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useBodyScrollLock(showPresetsMenu && isMobileViewport);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const headerScrollRef = useRef<HTMLDivElement>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);
  const presetsMenuRef = useRef<HTMLDivElement>(null);
  const tooltipCardRef = useRef<HTMLDivElement>(null);

  const comparisonRows = useMemo(() => getComparisonRows(planYear), [planYear]);
  const presets = useMemo(() => getComparisonPresets(planYear), [planYear]);

  const essentialRowIds = useMemo(
    () => getEssentialRowIds(persona.id, household, comparedPlans, planYear),
    [persona.id, household, comparedPlans, planYear],
  );
  const essentialIdSet = useMemo(() => new Set(essentialRowIds), [essentialRowIds]);

  const evaluatedRows = useMemo(
    () => comparisonRows.map((row) => evaluateRow(row, comparedPlans, scoredMap)),
    [comparisonRows, comparedPlans, scoredMap],
  );

  const essentialEvaluatedRows = useMemo(
    () =>
      evaluatedRows.filter(
        (er) =>
          essentialIdSet.has(er.row.id) &&
          (!differencesOnly || er.isDifferent),
      ),
    [evaluatedRows, essentialIdSet, differencesOnly],
  );

  const visibleCategories = useMemo(() => {
    if (activeCategory === 'All') return COMPARISON_CATEGORIES;
    return COMPARISON_CATEGORIES.filter((cat) => cat === activeCategory);
  }, [activeCategory]);

  const mobileVisibleRows = useMemo(
    () =>
      detailMode === 'essentials'
        ? essentialEvaluatedRows
        : evaluatedRows.filter(
            (er) =>
              (activeCategory === 'All' || er.row.category === activeCategory) &&
              (!differencesOnly || er.isDifferent),
          ),
    [detailMode, essentialEvaluatedRows, evaluatedRows, activeCategory, differencesOnly],
  );

  const hiddenDifferencesCount = useMemo(() => {
    if (!differencesOnly || comparedPlans.length < 2) return 0;
    const pool =
      detailMode === 'essentials'
        ? evaluatedRows.filter((er) => essentialIdSet.has(er.row.id))
        : evaluatedRows;
    return pool.filter((er) => !er.isDifferent).length;
  }, [differencesOnly, comparedPlans.length, detailMode, evaluatedRows, essentialIdSet]);

  const syncScrollAndButtons = useCallback(() => {
    const bodyEl = bodyScrollRef.current;
    const headerEl = headerScrollRef.current;
    if (!bodyEl) return;

    if (headerEl && headerEl.scrollLeft !== bodyEl.scrollLeft) {
      headerEl.scrollLeft = bodyEl.scrollLeft;
    }

    const maxScroll = Math.max(0, bodyEl.scrollWidth - bodyEl.clientWidth);
    setCanScrollLeft(bodyEl.scrollLeft > 2);
    setCanScrollRight(bodyEl.scrollLeft < maxScroll - 2);
  }, []);

  useEffect(() => {
    syncScrollAndButtons();
    const bodyEl = bodyScrollRef.current;
    if (!bodyEl || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      syncScrollAndButtons();
    });
    observer.observe(bodyEl);
    return () => observer.disconnect();
  }, [syncScrollAndButtons, comparedPlans.length, detailMode, differencesOnly]);

  // Dismiss presets dropdown on outside click or Escape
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

  // Dismiss floating tooltip on scroll, Escape, outside click, or plan changes
  useEffect(() => {
    setActiveTooltip(null);
  }, [comparedPlans.length, detailMode]);

  useEffect(() => {
    if (!activeTooltip) return;
    const close = () => setActiveTooltip(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (tooltipCardRef.current?.contains(target)) return;
      if (target.closest('[data-tooltip-trigger="true"]')) return;
      close();
    };
    window.addEventListener('scroll', close, { passive: true });
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('scroll', close);
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [activeTooltip]);

  const handleOpenTooltip = (
    e: ReactMouseEvent<HTMLButtonElement>,
    rowId: string,
    label: string,
    text: string,
  ) => {
    if (activeTooltip?.rowId === rowId) {
      setActiveTooltip(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const tooltipWidth = 320;
    const left = Math.min(
      window.innerWidth - tooltipWidth - 16,
      Math.max(12, rect.left - 180),
    );
    const top = Math.min(
      window.innerHeight - 180,
      Math.max(76, rect.bottom + 8),
    );
    setActiveTooltip({ rowId, label, text, top, left });
  };

  const scrollMatrixHorizontally = (delta: number) => {
    bodyScrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const toggleCategoryCollapse = (category: ComparisonCategory) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  const labelColWidth = 224;
  const planColMinWidth = 260;
  const gridStyle: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: `${labelColWidth}px repeat(${comparedPlans.length}, minmax(${planColMinWidth}px, 1fr))`,
    minWidth: `${labelColWidth + comparedPlans.length * planColMinWidth}px`,
  };

  const comparedPlanIds = useMemo(
    () => comparedPlans.map((p) => p.id),
    [comparedPlans],
  );

  const renderDesktopRow = (
    evaluated: (typeof evaluatedRows)[number],
    rowIndex: number,
  ) => {
    const { row, cells, winnerIds } = evaluated;
    const isTooltipOpen = activeTooltip?.rowId === row.id;
    const isOddRow = rowIndex % 2 === 1;

    return (
      <Fragment key={row.id}>
        {/* Sticky Left Feature Label */}
        <div
          className={`sticky left-0 z-10 flex items-start justify-between gap-2 border-r border-b border-slate-200/80 px-4 py-3.5 sticky-col-shadow dark:border-slate-800 ${
            isOddRow
              ? 'bg-slate-50 dark:bg-slate-800'
              : 'bg-white dark:bg-slate-900'
          }`}
        >
          <span className="text-sm font-bold leading-snug text-slate-900 dark:text-slate-100">
            {row.label}
          </span>
          <button
            type="button"
            data-tooltip-trigger="true"
            onClick={(e) => handleOpenTooltip(e, row.id, row.label, row.tooltip)}
            aria-label={`Explain ${row.label}`}
            title={`Explain ${row.label}`}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
              isTooltipOpen
                ? 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-500 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300'
            }`}
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>

        {/* Value Cells */}
        {comparedPlans.map((plan) => {
          const cell = cells[plan.id]!;
          const isWinner = highlightWinners && winnerIds.includes(plan.id);

          return (
            <div
              key={`${row.id}-${plan.id}`}
              className={`border-r border-b border-slate-200/80 px-4 py-3.5 text-sm last:border-r-0 dark:border-slate-800 ${
                isWinner
                  ? 'bg-emerald-50/75 text-emerald-950 dark:bg-emerald-950/45 dark:text-emerald-100'
                  : isOddRow
                    ? 'bg-slate-50/60 text-slate-900 dark:bg-slate-800/40 dark:text-slate-100'
                    : 'bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100'
              }`}
            >
              <div className="flex items-start gap-2">
                {isWinner && (
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                )}
                <span className="font-bold leading-snug">{cell.primary}</span>
              </div>

              {cell.secondary && (
                <div
                  className={`mt-1 text-xs leading-relaxed sm:text-[13px] ${
                    isWinner
                      ? 'text-emerald-900 dark:text-emerald-200/90'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {cell.secondary}
                </div>
              )}

              {cell.cautionBadge && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-200">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{cell.cautionBadge}</span>
                </div>
              )}
            </div>
          );
        })}
      </Fragment>
    );
  };

  return (
    <section className="space-y-4">
      {/* Reassuring Matrix Header & Calm Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-col gap-1 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-50">
              Side-by-Side Plan Comparison
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm dark:text-slate-400">
              Green cells show the strongest option in each row. Click{' '}
              <span className="font-bold text-emerald-800 dark:text-emerald-300">&ldquo;?&rdquo;</span>{' '}
              beside any row for a plain-English explanation.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left Controls: Detail Segmented Toggle + Add/Remove Plans + Popular Sets */}
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div
              role="group"
              aria-label="Detail depth"
              className="grid w-full grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-1 sm:inline-flex sm:w-auto dark:border-slate-700 dark:bg-slate-800"
            >
              <button
                type="button"
                onClick={() => setDetailMode('essentials')}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                  detailMode === 'essentials'
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-slate-50'
                    : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
                }`}
              >
                Important Benefits ({essentialRowIds.length})
              </button>
              <button
                type="button"
                onClick={() => setDetailMode('all')}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                  detailMode === 'all'
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-slate-50'
                    : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
                }`}
              >
                All {comparisonRows.length} Benefits
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 dark:hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
              <span>Add / Remove Plans</span>
            </button>

            <div className="relative" ref={presetsMenuRef}>
              <button
                type="button"
                onClick={() => setShowPresetsMenu((prev) => !prev)}
                aria-expanded={showPresetsMenu}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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
                <>
                  <div
                    className="fixed inset-0 z-40 bg-slate-900/30 sm:hidden dark:bg-slate-950/60"
                    onClick={() => setShowPresetsMenu(false)}
                    aria-hidden="true"
                  />
                  <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 max-h-[70dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:bottom-auto sm:left-0 sm:z-40 sm:mt-2 sm:max-h-none sm:w-80 dark:border-slate-700 dark:bg-slate-900">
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

          {/* Right Controls: Differences Only + Highlight Best + Clear All */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDifferencesOnly((prev) => !prev)}
              aria-pressed={differencesOnly}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                differencesOnly
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <span>Differences only</span>
              {differencesOnly && hiddenDifferencesCount > 0 && (
                <span className="rounded-full bg-emerald-200/80 px-2 py-0.5 text-xs font-bold text-emerald-950 dark:bg-emerald-900 dark:text-emerald-200">
                  -{hiddenDifferencesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setHighlightWinners((prev) => !prev)}
              aria-pressed={highlightWinners}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                highlightWinners
                  ? 'border-emerald-400 bg-emerald-50/90 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {highlightWinners && <Check className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />}
              <span>Highlight best</span>
            </button>

            {comparedPlans.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                title="Clear all compared plans"
                aria-label="Clear all compared plans"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-rose-800 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
                <span>Clear all</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Pills — only shown in 'all' mode */}
        {detailMode === 'all' && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar border-t border-slate-100 pt-3 dark:border-slate-800">
            {(['All', ...COMPARISON_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`min-h-[36px] shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition sm:text-sm ${
                  activeCategory === cat
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {cat === 'Hospital & Specialist Cover'
                  ? 'Hospital'
                  : cat === 'Day-to-Day & Out-of-Hospital'
                    ? 'Day-to-Day'
                    : cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Year-Transition Notice for Retired or 2027-Only Plans */}
      {unavailableSelectedIds.length > 0 && (
        <div className="space-y-2">
          {unavailableSelectedIds.map((id) => {
            const retiredMeta = RETIRED_PLAN_META[id];
            const newMeta = NEW_2027_PLAN_META[id];

            if (retiredMeta && planYear === 2027) {
              return (
                <div
                  key={`unavailable-${id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200"
                >
                  <span>
                    <strong>
                      {retiredMeta.schemeName} {retiredMeta.name}
                    </strong>{' '}
                    is not offered separately in 2027 ({retiredMeta.note}).
                  </span>
                  <div className="flex items-center gap-2">
                    {retiredMeta.replacementId && (
                      <button
                        type="button"
                        onClick={() => onSwapPlan(id, retiredMeta.replacementId!)}
                        className="min-h-[36px] rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
                      >
                        Compare Bonitas Standard instead
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onChangePlanYear(2026)}
                      className="min-h-[36px] rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-950/70"
                    >
                      View 2026
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePlan(id)}
                      aria-label={`Dismiss ${retiredMeta.name}`}
                      className="rounded-lg p-1.5 text-amber-800 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/50"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            }

            if (newMeta && planYear === 2026) {
              return (
                <div
                  key={`unavailable-${id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/45 dark:text-sky-200"
                >
                  <span>
                    <strong>
                      {newMeta.schemeName} {newMeta.name}
                    </strong>{' '}
                    launched for 2027 and has no 2026 rates.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onChangePlanYear(2027)}
                      className="min-h-[36px] rounded-lg bg-sky-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700 dark:bg-sky-600 dark:hover:bg-sky-500"
                    >
                      Switch to 2027
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePlan(id)}
                      aria-label={`Remove ${newMeta.name}`}
                      className="rounded-lg p-1.5 text-sky-800 hover:bg-sky-100 dark:text-sky-300 dark:hover:bg-sky-900/50"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            }

            return null;
          })}
        </div>
      )}

      {/* Empty State or 1-Plan Prompt */}
      {comparedPlans.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Columns3 className="h-6 w-6" />
          </div>
          <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-50">
            No plans selected for comparison yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Add plans with <strong>Add / Remove Plans</strong>, pick a popular set, or browse all {allPlans.length} South African plans.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 dark:hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
              Add Plans
            </button>
            <button
              type="button"
              onClick={() => onApplyPreset(presets[0]!.planIds)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Sparkles className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              Load Popular Savings (4)
            </button>
            <button
              type="button"
              onClick={onSwitchToBrowse}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <LayoutGrid className="h-4 w-4 text-slate-600 dark:text-slate-400" />
              Browse All Plans
            </button>
          </div>
        </div>
      ) : (
        <>
          {comparedPlans.length === 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200">
              <span>
                You have <strong>1 plan</strong> selected. Add one more plan to compare side by side and see which wins.
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {currentPlan &&
                  comparedPlans[0]?.id === currentPlan.id &&
                  onAddPlanToCompare &&
                  suggestedSwitchAlternatives.map((alt) => {
                    const altScheme = SCHEMES[alt.schemeId];
                    return (
                      <button
                        key={alt.id}
                        type="button"
                        onClick={() => onAddPlanToCompare(alt.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 shadow-2xs transition hover:border-emerald-400 hover:bg-emerald-50 dark:border-amber-700/70 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-emerald-600 dark:hover:bg-emerald-950/60"
                      >
                        <span className={`h-2 w-2 rounded-full ${altScheme.dotClass}`} />
                        <span>Compare {alt.name}</span>
                        <Plus className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      </button>
                    );
                  })}
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="min-h-[38px] rounded-xl bg-amber-900 px-3.5 py-1.5 text-sm font-bold text-white hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
                >
                  + Add Another Plan
                </button>
              </div>
            </div>
          )}

          {/* DESKTOP MATRIX: Single page scroll + Sticky Plan Header flush below 64px navbar */}
          <div className="hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block dark:border-slate-800 dark:bg-slate-900">
            {/* Sticky Plan Header Wrapper (no ancestor overflow-hidden) */}
            <div className="sticky top-[7.5rem] z-30 rounded-t-2xl border-b border-slate-200 bg-white/95 backdrop-blur-sm sticky-header-shadow lg:top-16 dark:border-slate-800 dark:bg-slate-900/95">
              <div ref={headerScrollRef} className="overflow-x-hidden rounded-t-2xl">
                <div style={gridStyle}>
                  {/* Top-left sticky corner */}
                  <div className="sticky left-0 z-20 flex flex-col justify-between border-r border-slate-200 bg-slate-50 p-3.5 sticky-col-shadow dark:border-slate-800 dark:bg-slate-800">
                    <div>
                      <div className="font-display text-sm font-extrabold text-slate-900 dark:text-slate-50">
                        Comparing {comparedPlans.length} plan
                        {comparedPlans.length === 1 ? '' : 's'}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {detailMode === 'essentials'
                          ? 'Key decision benefits'
                          : `Full ${comparisonRows.length}-point list`}
                      </div>
                    </div>

                    {(canScrollLeft || canScrollRight) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => scrollMatrixHorizontally(-240)}
                          disabled={!canScrollLeft}
                          aria-label="Scroll comparison columns left"
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100 disabled:opacity-35 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                          <span>Left</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollMatrixHorizontally(240)}
                          disabled={!canScrollRight}
                          aria-label="Scroll comparison columns right"
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100 disabled:opacity-35 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <span>Right</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Clean Plan Column Headers */}
                  {comparedPlans.map((plan, idx) => {
                    const entry = scoredMap[plan.id]!;
                    const scheme = SCHEMES[plan.schemeId];
                    const isTop = topPlanId === plan.id && comparedPlans.length >= 2;
                    const isCurrent = plan.id === currentPlanId;

                    return (
                      <div
                        key={`head-${plan.id}`}
                        className={`flex flex-col border-r border-slate-200 last:border-r-0 dark:border-slate-800 ${
                          isTop
                            ? 'bg-emerald-50/75 dark:bg-emerald-950'
                            : isCurrent
                              ? 'bg-sky-50/60 dark:bg-sky-950/35'
                              : 'bg-white dark:bg-slate-900'
                        }`}
                      >
                        <div className={`h-1.5 w-full ${scheme.accentBarClass}`} />
                        <div className="flex flex-1 flex-col justify-between p-3.5">
                          {/* Row 1: #1 Best Match / Scheme + Reorder/Remove */}
                          <div className="flex items-center justify-between gap-1">
                            {isTop ? (
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${scheme.dotClass}`}
                                />
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                                  <Award className="h-3.5 w-3.5" />
                                  #1 Best Match
                                </span>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400">
                                <span
                                  className={`h-2.5 w-2.5 rounded-full ${scheme.dotClass}`}
                                />
                                {scheme.shortName}
                              </span>
                            )}

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => onMovePlan(plan.id, 'left')}
                                aria-label={`Move ${plan.name} left`}
                                title="Move left"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                              >
                                <ArrowLeft className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === comparedPlans.length - 1}
                                onClick={() => onMovePlan(plan.id, 'right')}
                                aria-label={`Move ${plan.name} right`}
                                title="Move right"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                              >
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemovePlan(plan.id)}
                                aria-label={`Remove ${plan.name} from comparison`}
                                title="Remove plan"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          {/* Row 2: Plan Name + Tier */}
                          <div className="mt-2">
                            <button
                              type="button"
                              onClick={() => onInspectPlan(plan.id)}
                              className="text-left font-display text-base font-extrabold leading-tight text-slate-900 transition hover:text-emerald-700 dark:text-slate-50 dark:hover:text-emerald-400"
                            >
                              {isTop ? `${scheme.shortName} ${plan.name}` : plan.name}
                            </button>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                              <span>{PLAN_TIER_LABELS[plan.tier]}</span>
                              {plan.id === currentPlanId && (
                                <span className="rounded-md bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-900 dark:bg-sky-950/60 dark:text-sky-300">
                                  My Current Plan
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Row 3: Price + Year Badge + Score Pill */}
                          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex flex-wrap items-baseline gap-1.5">
                              <div className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                                {formatRand(entry.pricing.monthlyTotal)}
                                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                                  /mo
                                </span>
                              </div>
                              <PlanYearBadge plan={plan} yoy={entry.yoy} compact />
                            </div>

                            <button
                              type="button"
                              onClick={() => onInspectPlan(plan.id)}
                              title="View full score & plan details"
                              className={`inline-flex items-baseline gap-0.5 rounded-lg px-2.5 py-1 text-xs font-extrabold tabular-nums transition hover:ring-2 hover:ring-emerald-400/50 ${
                                entry.score.overall >= 80
                                  ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300'
                                  : entry.score.overall >= 65
                                    ? 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-300'
                                    : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {entry.score.overall}
                              <span className="text-[11px] font-semibold opacity-75">
                                /100
                              </span>
                            </button>
                          </div>

                          {/* Conditional 1-line note */}
                          {currentPlanMonthlyTotal !== undefined &&
                            plan.id !== currentPlanId && (() => {
                              const diff =
                                entry.pricing.monthlyTotal - currentPlanMonthlyTotal;
                              if (diff === 0) return null;
                              return (
                                <div
                                  className={`mt-1.5 text-xs font-bold tabular-nums ${
                                    diff < 0
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-rose-700 dark:text-rose-400'
                                  }`}
                                >
                                  {diff < 0
                                    ? `Save ${formatRand(Math.abs(diff))}/mo vs current`
                                    : `+${formatRand(diff)}/mo vs current`}
                                </div>
                              );
                            })()}
                          {entry.pricing.freeChildrenCount > 0 ? (
                            <div className="mt-1 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                              {entry.pricing.freeChildrenCount}{' '}
                              {entry.pricing.freeChildrenCount > 1 ? 'children' : 'child'} free
                            </div>
                          ) : entry.pricing.activeIncomeBandLabel ? (
                            <div className="mt-1 truncate text-xs font-semibold text-violet-800 dark:text-violet-300">
                              Band: {entry.pricing.activeIncomeBandLabel}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Horizontally Scrollable Body */}
            <div
              ref={bodyScrollRef}
              onScroll={syncScrollAndButtons}
              className={`compare-scroll overflow-x-auto ${
                detailMode === 'all' ? 'rounded-b-2xl' : ''
              }`}
            >
              <div style={gridStyle}>
                {currentPlan && currentPricing && (
                  <Fragment key="switch-gains-losses-row">
                    {/* Sticky Left Label Cell */}
                    <div className="sticky left-0 z-10 flex flex-col justify-between gap-3 border-r border-b border-slate-200 bg-sky-50/75 px-4 py-3.5 sticky-col-shadow dark:border-slate-800 dark:bg-sky-950/35">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-extrabold leading-snug text-slate-900 dark:text-slate-50">
                            What You Gain &amp; Lose
                          </span>
                          <button
                            type="button"
                            data-tooltip-trigger="true"
                            onClick={(e) =>
                              handleOpenTooltip(
                                e,
                                'switch-gains-losses',
                                'What You Gain & Lose',
                                'Compares each column directly against your current plan so you can immediately see monthly cost changes, benefit upgrades, and trade-offs.',
                              )
                            }
                            aria-label="Explain What You Gain and Lose"
                            title="Explain What You Gain and Lose"
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
                              activeTooltip?.rowId === 'switch-gains-losses'
                                ? 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                                : 'border-slate-200 bg-white text-slate-500 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300'
                            }`}
                          >
                            <HelpCircle className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                          vs{' '}
                          <strong className="font-bold text-slate-900 dark:text-slate-100">
                            {SCHEMES[currentPlan.schemeId].shortName} {currentPlan.name}
                          </strong>{' '}
                          ·{' '}
                          <span className="tabular-nums font-semibold">
                            {formatRand(currentPricing.monthlyTotal)}/mo
                          </span>
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        {!isCurrentInMatrix && onAddPlanToCompare && (
                          <button
                            type="button"
                            onClick={() => onAddPlanToCompare(currentPlan.id)}
                            className="inline-flex min-h-[34px] w-full items-center justify-center gap-1 rounded-lg border border-sky-300 bg-white px-2.5 py-1 text-xs font-bold text-sky-900 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-200 dark:hover:bg-sky-950/70"
                          >
                            <Plus className="h-3.5 w-3.5 shrink-0" />
                            <span>Add current plan</span>
                          </button>
                        )}
                        {onOpenLateJoiner && (
                          <button
                            type="button"
                            onClick={onOpenLateJoiner}
                            className="inline-flex items-center gap-1 text-left text-xs font-bold text-sky-800 hover:underline dark:text-sky-300"
                          >
                            <span>Late-joiner fees &amp; waits ↓</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Plan Columns: Baseline or Gains & Losses */}
                    {comparedPlans.map((plan) => {
                      if (plan.id === currentPlan.id) {
                        return (
                          <div
                            key={`switch-cell-${plan.id}`}
                            className="flex flex-col justify-between border-r border-b border-slate-200 bg-sky-50/45 p-3.5 text-sm last:border-r-0 dark:border-slate-800 dark:bg-sky-950/25"
                          >
                            <div className="space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-2.5 py-0.5 text-xs font-bold text-white">
                                  <BookmarkCheck className="h-3.5 w-3.5" />
                                  My Current Plan
                                </span>
                                <span className="text-xs font-semibold text-sky-900 dark:text-sky-300">
                                  Comparison baseline
                                </span>
                              </div>

                              <div className="rounded-xl border border-sky-200 bg-white p-3 dark:border-sky-800/70 dark:bg-slate-900">
                                <div className="text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                                  {formatRand(currentPricing.monthlyTotal)}/mo
                                </div>
                                <div className="mt-0.5 text-xs tabular-nums text-slate-600 dark:text-slate-400">
                                  {formatRand(currentPricing.monthlyTotal * 12)}/yr ·{' '}
                                  {currentPricing.annualMsa > 0
                                    ? `${formatRand(currentPricing.annualMsa)}/yr savings`
                                    : 'No personal savings'}
                                </div>
                                <div className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                                  {currentPlan.specialistRatePercent}% in-hospital specialist rate
                                </div>
                              </div>
                            </div>

                            <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                              Other columns show what you gain or lose when switching from this plan.
                            </p>
                          </div>
                        );
                      }

                      const analysis = switchAnalysesByPlanId[plan.id];
                      if (!analysis) return null;
                      const waiting = assessWaitingPeriods(
                        analysis.sameScheme,
                        coverStatus,
                      );
                      const isExpanded = Boolean(expandedSwitchDiffs[plan.id]);
                      const visibleGains = isExpanded
                        ? analysis.gains
                        : analysis.gains.slice(0, 4);
                      const visibleLosses = isExpanded
                        ? analysis.losses
                        : analysis.losses.slice(0, 4);
                      const hasMoreItems =
                        analysis.gains.length > 4 || analysis.losses.length > 4;

                      return (
                        <div
                          key={`switch-cell-${plan.id}`}
                          className="flex flex-col justify-between gap-2.5 border-r border-b border-slate-200 bg-slate-50/40 p-3.5 text-sm last:border-r-0 dark:border-slate-800 dark:bg-slate-900/40"
                        >
                          <div className="space-y-2.5">
                            {/* Verdict Tag + Cost Delta */}
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${SWITCH_VERDICT_BADGE_CLASSES[analysis.verdictTag]}`}
                              >
                                {analysis.verdictLabel}
                              </span>

                              <div className="text-right">
                                {analysis.monthlyDiff < 0 ? (
                                  <>
                                    <div className="text-sm font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                                      Save {formatRand(Math.abs(analysis.monthlyDiff))}/mo
                                    </div>
                                    <div className="text-[11px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400/90">
                                      Save {formatRand(Math.abs(analysis.annualDiff))}/yr
                                    </div>
                                  </>
                                ) : analysis.monthlyDiff > 0 ? (
                                  <>
                                    <div className="text-sm font-extrabold tabular-nums text-rose-700 dark:text-rose-400">
                                      +{formatRand(analysis.monthlyDiff)}/mo
                                    </div>
                                    <div className="text-[11px] font-semibold tabular-nums text-rose-600 dark:text-rose-400/90">
                                      +{formatRand(analysis.annualDiff)}/yr
                                    </div>
                                  </>
                                ) : (
                                  <div className="text-sm font-extrabold text-slate-700 dark:text-slate-300">
                                    Same monthly cost
                                  </div>
                                )}
                                {ljpPenaltyPercent > 0 && (
                                  <div className="mt-0.5 text-[10px] font-semibold tabular-nums text-amber-800 dark:text-amber-300">
                                    +{formatRand(analysis.estimatedMonthlyLjpRand)}/mo est. LJP ({ljpPenaltyPercent}% on risk)
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* What You Gain */}
                            <div className="rounded-xl border border-emerald-200 bg-white p-2.5 dark:border-emerald-800/60 dark:bg-slate-900">
                              <div className="mb-1.5 text-[11px] font-extrabold tracking-wide text-emerald-800 uppercase dark:text-emerald-300">
                                What You Gain
                              </div>
                              {visibleGains.length === 0 ? (
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                  No major benefit upgrades
                                </div>
                              ) : (
                                <ul className="space-y-1.5">
                                  {visibleGains.map((item) => (
                                    <li
                                      key={`${item.category}-${item.label}`}
                                      className="flex items-start gap-1.5 text-xs leading-snug text-slate-800 dark:text-slate-200"
                                    >
                                      <PlusCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                      <span>
                                        <strong className="font-bold text-slate-900 dark:text-slate-50">
                                          {item.label}
                                        </strong>{' '}
                                        <span className="text-slate-600 dark:text-slate-400">
                                          ({item.detail})
                                        </span>
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>

                            {/* What You Lose */}
                            <div className="rounded-xl border border-amber-200 bg-white p-2.5 dark:border-amber-800/60 dark:bg-slate-900">
                              <div className="mb-1.5 text-[11px] font-extrabold tracking-wide text-amber-900 uppercase dark:text-amber-300">
                                What You Lose
                              </div>
                              {visibleLosses.length === 0 ? (
                                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                  No major benefit downgrades
                                </div>
                              ) : (
                                <ul className="space-y-1.5">
                                  {visibleLosses.map((item) => (
                                    <li
                                      key={`${item.category}-${item.label}`}
                                      className="flex items-start gap-1.5 text-xs leading-snug text-slate-800 dark:text-slate-200"
                                    >
                                      <MinusCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                                      <span>
                                        <strong className="font-bold text-slate-900 dark:text-slate-50">
                                          {item.label}
                                        </strong>{' '}
                                        <span className="text-slate-600 dark:text-slate-400">
                                          ({item.detail})
                                        </span>
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>

                            {hasMoreItems && (
                              <button
                                type="button"
                                onClick={() => toggleSwitchDiffExpanded(plan.id)}
                                className="text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                              >
                                {isExpanded ? 'Show fewer changes' : 'Show all changes'}
                              </button>
                            )}
                          </div>

                          {/* Waiting Period Footer Chip */}
                          <div>
                            {onOpenLateJoiner ? (
                              <button
                                type="button"
                                onClick={onOpenLateJoiner}
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-left text-[11px] font-semibold transition hover:opacity-85 ${
                                  waiting.severity === 'none'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : waiting.severity === 'high'
                                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                      : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                                }`}
                              >
                                {waiting.severity === 'high' ? (
                                  <AlertTriangle className="h-3 w-3 shrink-0" />
                                ) : (
                                  <Clock className="h-3 w-3 shrink-0" />
                                )}
                                <span>{waiting.headline}</span>
                              </button>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold ${
                                  waiting.severity === 'none'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : waiting.severity === 'high'
                                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                      : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                                }`}
                              >
                                {waiting.severity === 'high' ? (
                                  <AlertTriangle className="h-3 w-3 shrink-0" />
                                ) : (
                                  <Clock className="h-3 w-3 shrink-0" />
                                )}
                                <span>{waiting.headline}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </Fragment>
                )}

                {detailMode === 'essentials'
                  ? essentialEvaluatedRows.map((er, rowIndex) =>
                      renderDesktopRow(er, rowIndex),
                    )
                  : visibleCategories.map((category) => {
                      const rowsInCategory = evaluatedRows.filter(
                        (er) =>
                          er.row.category === category &&
                          (!differencesOnly || er.isDifferent),
                      );
                      if (rowsInCategory.length === 0) return null;

                      const isCollapsed = Boolean(collapsedCategories[category]);

                      return (
                        <Fragment key={category}>
                          {/* Category Divider Bar */}
                          <div className="sticky left-0 z-10 border-r border-b border-slate-200 bg-slate-100 px-4 py-2.5 sticky-col-shadow dark:border-slate-700 dark:bg-slate-800">
                            <button
                              type="button"
                              onClick={() => toggleCategoryCollapse(category)}
                              className="flex w-full items-center gap-2 text-left text-xs font-extrabold tracking-wide text-slate-900 uppercase dark:text-slate-100"
                            >
                              {isCollapsed ? (
                                <ChevronRight className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                              )}
                              <span>{category}</span>
                              <span className="ml-auto rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                                {rowsInCategory.length}
                              </span>
                            </button>
                          </div>
                          <div
                            style={{ gridColumn: '2 / -1' }}
                            className="border-b border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                          >
                            {isCollapsed ? 'Collapsed — click section title to expand' : ''}
                          </div>

                          {!isCollapsed &&
                            rowsInCategory.map((er, rowIndex) =>
                              renderDesktopRow(er, rowIndex),
                            )}
                        </Fragment>
                      );
                    })}

                {/* Plain-English Strengths, Watch-Outs & Community Feedback Row */}
                <div className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50 px-4 py-4 sticky-col-shadow dark:border-slate-800 dark:bg-slate-800">
                  <div className="text-sm font-extrabold tracking-wide text-slate-900 uppercase dark:text-slate-50">
                    Key Takeaways
                  </div>
                  <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Top strengths, watch-outs &amp; member votes
                  </div>
                </div>
                {comparedPlans.map((plan) => (
                  <div
                    key={`summary-${plan.id}`}
                    className="flex flex-col justify-between border-r border-slate-200 bg-slate-50/50 px-4 py-4 text-sm last:border-r-0 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="space-y-2.5">
                      <div className="space-y-1.5">
                        {plan.highlights.slice(0, 2).map((h) => (
                          <div
                            key={h}
                            className="flex items-start gap-2 text-xs leading-relaxed text-slate-800 sm:text-[13px] dark:text-slate-200"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>

                      {plan.watchOuts[0] && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-2.5 py-2 text-xs leading-relaxed text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          <span>{plan.watchOuts[0]}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 space-y-2.5 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                      <PlanVoteButtons
                        planId={plan.id}
                        planName={plan.name}
                        size="sm"
                        showCommentButton
                        onOpenComments={() => onInspectPlanComments(plan.id)}
                      />

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectPlan(plan.id)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline sm:text-sm dark:text-emerald-400"
                        >
                          <span>Full details</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        {plan.brochureUrl && (
                          <a
                            href={plan.brochureUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Open official ${planYear} brochure (PDF)`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 transition hover:text-emerald-700 hover:underline dark:text-slate-300 dark:hover:text-emerald-400"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Brochure</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Prompt in Essentials Mode */}
            {detailMode === 'essentials' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-2xl border-t border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-800 dark:bg-slate-800/60">
                <span className="text-slate-700 dark:text-slate-300">
                  Showing{' '}
                  <strong className="font-bold text-slate-900 dark:text-slate-50">
                    {essentialEvaluatedRows.length} important benefits
                  </strong>{' '}
                  for {persona.title}
                </span>
                <button
                  type="button"
                  onClick={() => setDetailMode('all')}
                  className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:text-emerald-800 hover:underline dark:text-emerald-400 dark:hover:text-emerald-300"
                >
                  <span>Show all {comparisonRows.length} benefits</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* MOBILE COMPARISON LAYOUT (< 768px): Stacked Feature Cards with Zero Horizontal Clipping */}
          <div className="space-y-3.5 md:hidden">
            <div className="flex items-center justify-between px-0.5 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Comparing {comparedPlans.length} plan
                {comparedPlans.length === 1 ? '' : 's'}
              </span>
              {comparedPlans.length >= 2 && <span>Swipe plans →</span>}
            </div>

            {/* Horizontal Scrollable Plan Summary Pills */}
            <div className="flex snap-x snap-mandatory items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {comparedPlans.map((plan) => {
                const entry = scoredMap[plan.id]!;
                const scheme = SCHEMES[plan.schemeId];
                const isTop = topPlanId === plan.id && comparedPlans.length >= 2;
                return (
                  <div
                    key={`mobile-plan-${plan.id}`}
                    className={`flex w-[245px] min-w-[245px] shrink-0 snap-start flex-col justify-between rounded-2xl border p-3 ${
                      isTop
                        ? 'border-emerald-400 bg-emerald-50/75 dark:border-emerald-700 dark:bg-emerald-950/50'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => onInspectPlan(plan.id)}
                        className="min-w-0 text-left"
                      >
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${scheme.dotClass}`}
                          />
                          <span>{scheme.shortName}</span>
                          {isTop && (
                            <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
                              #1 Best
                            </span>
                          )}
                          {plan.id === currentPlanId && (
                            <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-bold text-sky-900 dark:bg-sky-950/60 dark:text-sky-300">
                              Current
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 truncate font-display text-sm font-extrabold text-slate-900 dark:text-slate-50">
                          {plan.name}
                        </div>
                        {currentPlanMonthlyTotal !== undefined &&
                          plan.id !== currentPlanId &&
                          entry.pricing.monthlyTotal !== currentPlanMonthlyTotal && (
                            <div
                              className={`text-xs font-bold tabular-nums ${
                                entry.pricing.monthlyTotal < currentPlanMonthlyTotal
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-rose-700 dark:text-rose-400'
                              }`}
                            >
                              {entry.pricing.monthlyTotal < currentPlanMonthlyTotal
                                ? `Save ${formatRand(
                                    currentPlanMonthlyTotal - entry.pricing.monthlyTotal,
                                  )}/mo`
                                : `+${formatRand(
                                    entry.pricing.monthlyTotal - currentPlanMonthlyTotal,
                                  )}/mo`}
                            </div>
                          )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemovePlan(plan.id)}
                        aria-label={`Remove ${plan.name}`}
                        className="-mt-1 -mr-1 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-1.5">
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <span className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                          {formatRand(entry.pricing.monthlyTotal)}/mo
                        </span>
                        <PlanYearBadge plan={plan} yoy={entry.yoy} compact />
                      </div>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                        {entry.score.overall}/100
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      <PlanVoteButtons
                        planId={plan.id}
                        planName={plan.name}
                        size="sm"
                        showCommentButton
                        onOpenComments={() => onInspectPlanComments(plan.id)}
                      />
                      {plan.brochureUrl && (
                        <a
                          href={plan.brochureUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Open official ${planYear} brochure (PDF)`}
                          aria-label={`${plan.name} brochure PDF`}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-emerald-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>PDF</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile What You Gain & Lose Card */}
            {currentPlan && currentPricing && comparedPlans.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-2xs dark:border-sky-800/70 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 bg-sky-50/75 px-4 py-3 dark:border-sky-900/50 dark:bg-sky-950/35">
                  <div>
                    <div className="text-xs font-bold tracking-wide text-sky-800 uppercase dark:text-sky-300">
                      vs {SCHEMES[currentPlan.schemeId].shortName} {currentPlan.name}
                    </div>
                    <div className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                      What You Gain &amp; Lose
                    </div>
                  </div>
                  {onOpenLateJoiner && (
                    <button
                      type="button"
                      onClick={onOpenLateJoiner}
                      className="text-xs font-bold text-sky-800 hover:underline dark:text-sky-300"
                    >
                      Late-joiner fees ↓
                    </button>
                  )}
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {comparedPlans.map((plan) => {
                    const scheme = SCHEMES[plan.schemeId];
                    if (plan.id === currentPlan.id) {
                      return (
                        <div
                          key={`mob-switch-${plan.id}`}
                          className="bg-sky-50/40 px-4 py-3 text-xs dark:bg-sky-950/20"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-slate-50">
                              {scheme.shortName} {plan.name}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-2 py-0.5 text-[11px] font-bold text-white">
                              <BookmarkCheck className="h-3 w-3" />
                              My Current Plan
                            </span>
                          </div>
                          <p className="mt-1 text-slate-600 dark:text-slate-400">
                            Baseline ({formatRand(currentPricing.monthlyTotal)}/mo) — other plans show upgrades and trade-offs against this plan.
                          </p>
                        </div>
                      );
                    }

                    const analysis = switchAnalysesByPlanId[plan.id];
                    if (!analysis) return null;
                    const waiting = assessWaitingPeriods(
                      analysis.sameScheme,
                      coverStatus,
                    );
                    const isExpanded = Boolean(expandedSwitchDiffs[plan.id]);
                    const visibleGains = isExpanded
                      ? analysis.gains
                      : analysis.gains.slice(0, 4);
                    const visibleLosses = isExpanded
                      ? analysis.losses
                      : analysis.losses.slice(0, 4);
                    const hasMoreItems =
                      analysis.gains.length > 4 || analysis.losses.length > 4;

                    return (
                      <div key={`mob-switch-${plan.id}`} className="space-y-2.5 px-4 py-3.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`h-2.5 w-2.5 rounded-full ${scheme.dotClass}`} />
                              <span className="font-display text-sm font-extrabold text-slate-900 dark:text-slate-50">
                                {scheme.shortName} {plan.name}
                              </span>
                            </div>
                            <span
                              className={`mt-1 inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold ${SWITCH_VERDICT_BADGE_CLASSES[analysis.verdictTag]}`}
                            >
                              {analysis.verdictLabel}
                            </span>
                          </div>

                          <div className="text-right">
                            {analysis.monthlyDiff < 0 ? (
                              <>
                                <div className="text-sm font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                                  Save {formatRand(Math.abs(analysis.monthlyDiff))}/mo
                                </div>
                                <div className="text-[11px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                                  Save {formatRand(Math.abs(analysis.annualDiff))}/yr
                                </div>
                              </>
                            ) : analysis.monthlyDiff > 0 ? (
                              <>
                                <div className="text-sm font-extrabold tabular-nums text-rose-700 dark:text-rose-400">
                                  +{formatRand(analysis.monthlyDiff)}/mo
                                </div>
                                <div className="text-[11px] font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                                  +{formatRand(analysis.annualDiff)}/yr
                                </div>
                              </>
                            ) : (
                              <div className="text-sm font-extrabold text-slate-700 dark:text-slate-300">
                                Same monthly cost
                              </div>
                            )}
                            {ljpPenaltyPercent > 0 && (
                              <div className="mt-0.5 text-[10px] font-semibold tabular-nums text-amber-800 dark:text-amber-300">
                                +{formatRand(analysis.estimatedMonthlyLjpRand)}/mo est. LJP
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50/35 p-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/20">
                            <div className="mb-1 text-[11px] font-extrabold tracking-wide text-emerald-800 uppercase dark:text-emerald-300">
                              What You Gain
                            </div>
                            {visibleGains.length === 0 ? (
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                No major benefit upgrades
                              </div>
                            ) : (
                              <ul className="space-y-1">
                                {visibleGains.map((item) => (
                                  <li
                                    key={`${item.category}-${item.label}`}
                                    className="flex items-start gap-1.5 text-xs leading-snug text-slate-800 dark:text-slate-200"
                                  >
                                    <PlusCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                    <span>
                                      <strong className="font-bold text-slate-900 dark:text-slate-50">
                                        {item.label}
                                      </strong>{' '}
                                      <span className="text-slate-600 dark:text-slate-400">
                                        ({item.detail})
                                      </span>
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div className="rounded-xl border border-amber-200 bg-amber-50/35 p-2.5 dark:border-amber-800/60 dark:bg-amber-950/20">
                            <div className="mb-1 text-[11px] font-extrabold tracking-wide text-amber-900 uppercase dark:text-amber-300">
                              What You Lose
                            </div>
                            {visibleLosses.length === 0 ? (
                              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                No major benefit downgrades
                              </div>
                            ) : (
                              <ul className="space-y-1">
                                {visibleLosses.map((item) => (
                                  <li
                                    key={`${item.category}-${item.label}`}
                                    className="flex items-start gap-1.5 text-xs leading-snug text-slate-800 dark:text-slate-200"
                                  >
                                    <MinusCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                                    <span>
                                      <strong className="font-bold text-slate-900 dark:text-slate-50">
                                        {item.label}
                                      </strong>{' '}
                                      <span className="text-slate-600 dark:text-slate-400">
                                        ({item.detail})
                                      </span>
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              waiting.severity === 'none'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : waiting.severity === 'high'
                                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                  : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {waiting.severity === 'high' ? (
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                            ) : (
                              <Clock className="h-3 w-3 shrink-0" />
                            )}
                            <span>{waiting.headline}</span>
                          </span>
                          {hasMoreItems && (
                            <button
                              type="button"
                              onClick={() => toggleSwitchDiffExpanded(plan.id)}
                              className="text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                            >
                              {isExpanded ? 'Show fewer' : 'Show all'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stacked Benefit Cards */}
            {mobileVisibleRows.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  All visible benefits are identical across the selected plans.
                </p>
                {differencesOnly && (
                  <button
                    type="button"
                    onClick={() => setDifferencesOnly(false)}
                    className="mt-3 min-h-[40px] rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-bold text-emerald-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-300 dark:hover:bg-slate-700"
                  >
                    Show identical benefits
                  </button>
                )}
              </div>
            ) : (
              mobileVisibleRows.map(({ row, cells, winnerIds }) => {
                const isHelpOpen = mobileTooltipRowId === row.id;

                return (
                  <div
                    key={`mob-card-${row.id}`}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/70">
                      <div>
                        <div className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                          {row.category}
                        </div>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                          {row.label}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setMobileTooltipRowId(isHelpOpen ? null : row.id)
                        }
                        aria-label={`Explain ${row.label}`}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                          isHelpOpen
                            ? 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                            : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                        }`}
                      >
                        <HelpCircle className="h-4 w-4" />
                      </button>
                    </div>

                    {isHelpOpen && (
                      <div className="border-b border-emerald-100 bg-emerald-50/80 px-4 py-3 text-xs leading-relaxed text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/45 dark:text-emerald-200">
                        {row.tooltip}
                      </div>
                    )}

                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {comparedPlans.map((plan) => {
                        const cell = cells[plan.id]!;
                        const scheme = SCHEMES[plan.schemeId];
                        const isWinner =
                          highlightWinners && winnerIds.includes(plan.id);

                        return (
                          <div
                            key={`mob-${row.id}-${plan.id}`}
                            className={`px-4 py-3 text-sm ${
                              isWinner
                                ? 'bg-emerald-50/60 dark:bg-emerald-950/40'
                                : 'bg-white dark:bg-slate-900'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onInspectPlan(plan.id)}
                                className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300"
                              >
                                <span
                                  className={`h-2.5 w-2.5 rounded-full ${scheme.dotClass}`}
                                />
                                <span>
                                  {scheme.shortName} {plan.name}
                                </span>
                              </button>
                              {isWinner && (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 dark:text-emerald-400">
                                  <Check className="h-3.5 w-3.5" />
                                  Best
                                </span>
                              )}
                            </div>
                            <div className="mt-1 font-bold text-slate-900 dark:text-slate-100">
                              {cell.primary}
                            </div>
                            {cell.secondary && (
                              <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                                {cell.secondary}
                              </div>
                            )}
                            {cell.cautionBadge && (
                              <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-200">
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                                {cell.cautionBadge}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}

            {/* Mobile Key Takeaways Card */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/70">
                <div className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Summary
                </div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                  Key Takeaways
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {comparedPlans.map((plan) => {
                  const scheme = SCHEMES[plan.schemeId];
                  return (
                    <div
                      key={`mob-summary-${plan.id}`}
                      className="space-y-2.5 px-4 py-3.5 text-sm"
                    >
                      <button
                        type="button"
                        onClick={() => onInspectPlan(plan.id)}
                        className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-50"
                      >
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${scheme.dotClass}`}
                        />
                        <span>
                          {scheme.shortName} {plan.name}
                        </span>
                      </button>

                      <div className="space-y-1.5">
                        {plan.highlights.slice(0, 2).map((h) => (
                          <div
                            key={h}
                            className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>

                      {plan.watchOuts[0] && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-2.5 py-2 text-xs leading-relaxed text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          <span>{plan.watchOuts[0]}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onInspectPlan(plan.id)}
                          className="inline-flex min-h-[36px] items-center gap-1 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          <span>Full details</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        {plan.brochureUrl && (
                          <a
                            href={plan.brochureUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Open official ${planYear} brochure (PDF)`}
                            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-slate-700 transition hover:text-emerald-700 hover:underline dark:text-slate-300 dark:hover:text-emerald-400"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Brochure</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {detailMode === 'essentials' && (
              <button
                type="button"
                onClick={() => setDetailMode('all')}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 shadow-2xs dark:border-slate-700 dark:bg-slate-900 dark:text-emerald-400"
              >
                <span>Show all {comparisonRows.length} benefits</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </>
      )}

      {/* Fixed-Position Floating Tooltip (Desktop) — Never Inflates Row Height */}
      {activeTooltip && (
        <div
          ref={tooltipCardRef}
          style={{ top: activeTooltip.top, left: activeTooltip.left }}
          role="tooltip"
          className="fixed z-50 w-80 rounded-2xl border border-emerald-200 bg-white p-4 shadow-xl dark:border-emerald-800/70 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
              {activeTooltip.label}
            </span>
            <button
              type="button"
              onClick={() => setActiveTooltip(null)}
              aria-label="Close explanation"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {activeTooltip.text}
          </p>
        </div>
      )}

      {/* Add Plan Modal */}
      <AddPlanModal
        isOpen={showAddModal}
        allPlans={allPlans}
        comparedPlanIds={comparedPlanIds}
        scoredMap={scoredMap}
        onTogglePlan={onTogglePlan}
        onClose={() => setShowAddModal(false)}
      />
    </section>
  );
}
