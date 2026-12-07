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
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  ExternalLink,
  FileText,
  HelpCircle,
  LayoutGrid,
  Plus,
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
import { formatRand } from '../lib/pricing';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import { AddPlanModal } from './AddPlanModal';
import { PlanYearBadge } from './PlanYearBadge';
import { PlanVoteButtons } from './PlanVoteButtons';

interface ComparisonMatrixProps {
  allPlans: MedicalAidPlan[];
  comparedPlans: MedicalAidPlan[];
  unavailableSelectedIds: string[];
  planYear: PlanYear;
  scoredMap: Record<string, ScoredPlanEntry>;
  topPlanId: string | null;
  currentPlanId?: string | null;
  persona: PersonaDefinition;
  household: HouseholdConfig;
  onTogglePlan: (planId: string) => void;
  onRemovePlan: (planId: string) => void;
  onSwapPlan: (oldId: string, newId: string) => void;
  onChangePlanYear: (year: PlanYear) => void;
  onMovePlan: (planId: string, direction: 'left' | 'right') => void;
  onApplyPreset: (planIds: string[]) => void;
  onClearAll: () => void;
  onSwitchToBrowse: () => void;
  onInspectPlan: (planId: string) => void;
  onInspectPlanComments: (planId: string) => void;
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
  currentPlanId = null,
  persona,
  household,
  onTogglePlan,
  onRemovePlan,
  onSwapPlan,
  onChangePlanYear,
  onMovePlan,
  onApplyPreset,
  onClearAll,
  onSwitchToBrowse,
  onInspectPlan,
  onInspectPlanComments,
}: ComparisonMatrixProps) {
  const currentPlanMonthlyTotal = currentPlanId
    ? scoredMap[currentPlanId]?.pricing.monthlyTotal
    : undefined;
  const [detailMode, setDetailMode] = useState<'essentials' | 'all'>('essentials');
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [highlightWinners, setHighlightWinners] = useState(true);
  const [activeCategory, setActiveCategory] = useState<ComparisonCategory | 'All'>('All');
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [showPresetsMenu, setShowPresetsMenu] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeTooltip, setActiveTooltip] = useState<FloatingTooltipState | null>(null);
  const [mobileTooltipRowId, setMobileTooltipRowId] = useState<string | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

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
    const tooltipWidth = 288;
    const left = Math.min(
      window.innerWidth - tooltipWidth - 12,
      Math.max(12, rect.right + 10),
    );
    const top = Math.min(
      window.innerHeight - 170,
      Math.max(68, rect.top - 10),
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

  const labelColWidth = 220;
  const planColMinWidth = 220;
  const gridStyle: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: `${labelColWidth}px repeat(${comparedPlans.length}, minmax(${planColMinWidth}px, 1fr))`,
    minWidth: `${labelColWidth + comparedPlans.length * planColMinWidth}px`,
  };

  const comparedPlanIds = useMemo(
    () => comparedPlans.map((p) => p.id),
    [comparedPlans],
  );

  const renderDesktopRow = (evaluated: (typeof evaluatedRows)[number]) => {
    const { row, cells, winnerIds } = evaluated;
    const isTooltipOpen = activeTooltip?.rowId === row.id;

    return (
      <Fragment key={row.id}>
        {/* Sticky Left Feature Label */}
        <div className="sticky left-0 z-10 flex items-start justify-between gap-2 border-r border-b border-slate-100 bg-white px-3.5 py-2.5 sticky-col-shadow">
          <span className="text-xs font-semibold leading-snug text-slate-800">
            {row.label}
          </span>
          <button
            type="button"
            data-tooltip-trigger="true"
            onClick={(e) => handleOpenTooltip(e, row.id, row.label, row.tooltip)}
            aria-label={`Explain ${row.label}`}
            className={`shrink-0 rounded-full p-0.5 transition ${
              isTooltipOpen
                ? 'bg-emerald-100 text-emerald-700'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Value Cells */}
        {comparedPlans.map((plan) => {
          const cell = cells[plan.id]!;
          const isWinner = highlightWinners && winnerIds.includes(plan.id);

          return (
            <div
              key={`${row.id}-${plan.id}`}
              className={`border-r border-b border-slate-100 px-3.5 py-2.5 text-xs last:border-r-0 ${
                isWinner
                  ? 'bg-emerald-50/60 text-emerald-950'
                  : 'bg-white text-slate-800'
              }`}
            >
              <div className="flex items-start gap-1.5">
                {isWinner && (
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                )}
                <span className="font-semibold leading-snug">{cell.primary}</span>
              </div>

              {cell.secondary && (
                <div
                  className={`mt-0.5 text-[11px] leading-snug ${
                    isWinner ? 'text-emerald-800/90' : 'text-slate-500'
                  }`}
                >
                  {cell.secondary}
                </div>
              )}

              {cell.cautionBadge && (
                <div className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                  <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600" />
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
    <section className="space-y-3.5">
      {/* Calm Single-Row Matrix Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left Controls: Detail Segmented Toggle + Add Plan + Presets Dropdown */}
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div
              role="group"
              aria-label="Detail depth"
              className="grid w-full grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-0.5 sm:inline-flex sm:w-auto"
            >
              <button
                type="button"
                onClick={() => setDetailMode('essentials')}
                className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold transition sm:min-h-0 ${
                  detailMode === 'essentials'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Key Essentials ({essentialRowIds.length})
              </button>
              <button
                type="button"
                onClick={() => setDetailMode('all')}
                className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold transition sm:min-h-0 ${
                  detailMode === 'all'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All {comparisonRows.length} Details
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 sm:min-h-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Plan</span>
            </button>

            <div className="relative" ref={presetsMenuRef}>
              <button
                type="button"
                onClick={() => setShowPresetsMenu((prev) => !prev)}
                aria-expanded={showPresetsMenu}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:min-h-0"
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
                <>
                  <div
                    className="fixed inset-0 z-40 bg-slate-900/30 sm:hidden"
                    onClick={() => setShowPresetsMenu(false)}
                    aria-hidden="true"
                  />
                  <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 max-h-[70dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:bottom-auto sm:left-0 sm:z-40 sm:mt-2 sm:max-h-none sm:w-72">
                    <div className="mb-1 flex items-center justify-between border-b border-slate-100 px-3 py-2 sm:hidden">
                      <span className="font-display text-xs font-bold text-slate-900">
                        Comparison Presets
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPresetsMenu(false)}
                        aria-label="Close presets"
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X className="h-4 w-4" />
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
                        className="flex w-full flex-col rounded-xl px-3 py-2 text-left transition hover:bg-emerald-50"
                      >
                        <span className="text-xs font-bold text-slate-900">
                          {preset.label}
                        </span>
                        <span className="mt-0.5 text-[11px] leading-snug text-slate-500">
                          {preset.description}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Controls: Differences Only + Winners + Clear */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDifferencesOnly((prev) => !prev)}
              aria-pressed={differencesOnly}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition sm:min-h-0 ${
                differencesOnly
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>Differences only</span>
              {differencesOnly && hiddenDifferencesCount > 0 && (
                <span className="rounded-full bg-emerald-200/70 px-1.5 py-0.2 text-[10px] font-bold text-emerald-900">
                  -{hiddenDifferencesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setHighlightWinners((prev) => !prev)}
              aria-pressed={highlightWinners}
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition sm:min-h-0 ${
                highlightWinners
                  ? 'border-emerald-300 bg-emerald-50/80 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {highlightWinners && <Check className="h-3 w-3" />}
              <span>Winners</span>
            </button>

            {comparedPlans.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                title="Clear all compared plans"
                aria-label="Clear all compared plans"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:min-h-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Pills — only shown in 'all' mode */}
        {detailMode === 'all' && (
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-slate-100 pt-2.5">
            {(['All', ...COMPARISON_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:px-2.5 sm:py-1 sm:text-[11px] ${
                  activeCategory === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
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
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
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
                        className="rounded-lg bg-amber-900 px-2.5 py-1 font-semibold text-white hover:bg-amber-800"
                      >
                        Compare Bonitas Standard instead
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onChangePlanYear(2026)}
                      className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      View 2026
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePlan(id)}
                      aria-label={`Dismiss ${retiredMeta.name}`}
                      className="rounded p-1 text-amber-700 hover:bg-amber-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            }

            if (newMeta && planYear === 2026) {
              return (
                <div
                  key={`unavailable-${id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-950"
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
                      className="rounded-lg bg-sky-800 px-2.5 py-1 font-semibold text-white hover:bg-sky-700"
                    >
                      Switch to 2027
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePlan(id)}
                      aria-label={`Remove ${newMeta.name}`}
                      className="rounded p-1 text-sky-700 hover:bg-sky-100"
                    >
                      <X className="h-3.5 w-3.5" />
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
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Columns3 className="h-6 w-6" />
          </div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            No plans selected for comparison yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Add plans with <strong>+ Add Plan</strong>, pick a preset, or explore all {allPlans.length} South African plans.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Add Plans
            </button>
            <button
              type="button"
              onClick={() => onApplyPreset(presets[0]!.planIds)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Sparkles className="h-4 w-4 text-emerald-600" />
              Load Popular Savings (4)
            </button>
            <button
              type="button"
              onClick={onSwitchToBrowse}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LayoutGrid className="h-4 w-4 text-slate-500" />
              Explore All Plans
            </button>
          </div>
        </div>
      ) : (
        <>
          {comparedPlans.length === 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
              <span>
                You have <strong>1 plan</strong> selected. Add one more plan to unlock side-by-side winners and verdicts.
              </span>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="rounded-lg bg-amber-900 px-3 py-1.5 font-semibold text-white hover:bg-amber-800"
              >
                + Add Another Plan
              </button>
            </div>
          )}

          {/* DESKTOP MATRIX: Single page scroll + Sticky Plan Header flush below 56px navbar */}
          <div className="hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            {/* Sticky Plan Header Wrapper (no ancestor overflow-hidden) */}
            <div className="sticky top-14 z-30 rounded-t-2xl border-b border-slate-200 bg-white/95 backdrop-blur-sm sticky-header-shadow">
              <div ref={headerScrollRef} className="overflow-x-hidden rounded-t-2xl">
                <div style={gridStyle}>
                  {/* Top-left sticky corner */}
                  <div className="sticky left-0 z-20 flex flex-col justify-between border-r border-slate-200 bg-slate-50 p-3 sticky-col-shadow">
                    <div>
                      <div className="font-display text-xs font-extrabold text-slate-900">
                        Comparing {comparedPlans.length} plan
                        {comparedPlans.length === 1 ? '' : 's'}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {detailMode === 'essentials'
                          ? 'Key decision essentials'
                          : `Full ${comparisonRows.length}-point schedule`}
                      </div>
                    </div>

                    {(canScrollLeft || canScrollRight) && (
                      <div className="mt-2 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => scrollMatrixHorizontally(-240)}
                          disabled={!canScrollLeft}
                          aria-label="Scroll comparison columns left"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 disabled:opacity-35"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollMatrixHorizontally(240)}
                          disabled={!canScrollRight}
                          aria-label="Scroll comparison columns right"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 disabled:opacity-35"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                        <span className="ml-1 text-[10px] font-medium text-slate-400">
                          Scroll plans
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Compact Plan Column Headers (~125px tall) */}
                  {comparedPlans.map((plan, idx) => {
                    const entry = scoredMap[plan.id]!;
                    const scheme = SCHEMES[plan.schemeId];
                    const isTop = topPlanId === plan.id && comparedPlans.length >= 2;

                    return (
                      <div
                        key={`head-${plan.id}`}
                        className={`flex flex-col border-r border-slate-200 last:border-r-0 ${
                          isTop ? 'bg-emerald-50/70' : 'bg-white'
                        }`}
                      >
                        <div className={`h-1 w-full ${scheme.accentBarClass}`} />
                        <div className="flex flex-1 flex-col justify-between p-3">
                          {/* Row 1: #1 Pick / Scheme + Reorder/Remove */}
                          <div className="flex items-center justify-between gap-1">
                            {isTop ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                                <Award className="h-3 w-3" />
                                #1 Pick
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                                <span
                                  className={`h-2 w-2 rounded-full ${scheme.dotClass}`}
                                />
                                {scheme.shortName}
                              </span>
                            )}

                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => onMovePlan(plan.id, 'left')}
                                aria-label={`Move ${plan.name} left`}
                                className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-30"
                              >
                                <ArrowLeft className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === comparedPlans.length - 1}
                                onClick={() => onMovePlan(plan.id, 'right')}
                                aria-label={`Move ${plan.name} right`}
                                className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 disabled:opacity-30"
                              >
                                <ArrowRight className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemovePlan(plan.id)}
                                aria-label={`Remove ${plan.name} from comparison`}
                                className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-700"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          {/* Row 2: Plan Name + Tier */}
                          <div className="mt-1.5">
                            <button
                              type="button"
                              onClick={() => onInspectPlan(plan.id)}
                              className="text-left font-display text-sm font-extrabold leading-tight text-slate-900 transition hover:text-emerald-700"
                            >
                              {isTop ? `${scheme.shortName} ${plan.name}` : plan.name}
                            </button>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
                              <span>{PLAN_TIER_LABELS[plan.tier]}</span>
                              {plan.id === currentPlanId && (
                                <span className="rounded bg-sky-100 px-1.5 py-0.2 text-[10px] font-bold text-sky-800">
                                  My Current Plan
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Row 3: Price + YoY Badge + Score Pill */}
                          <div className="mt-2.5 flex items-baseline justify-between gap-2">
                            <div className="flex flex-wrap items-baseline gap-1.5">
                              <div className="text-base font-extrabold tabular-nums text-slate-900">
                                {formatRand(entry.pricing.monthlyTotal)}
                                <span className="text-[11px] font-medium text-slate-500">
                                  /mo
                                </span>
                              </div>
                              <PlanYearBadge plan={plan} yoy={entry.yoy} compact />
                            </div>

                            <button
                              type="button"
                              onClick={() => onInspectPlan(plan.id)}
                              title="Inspect full score & breakdown"
                              className={`inline-flex items-baseline gap-0.5 rounded-lg px-2 py-0.5 text-xs font-extrabold tabular-nums transition hover:ring-2 hover:ring-emerald-400/50 ${
                                entry.score.overall >= 80
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : entry.score.overall >= 65
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {entry.score.overall}
                              <span className="text-[10px] font-semibold opacity-70">
                                /100
                              </span>
                            </button>
                          </div>

                          {/* Conditional 1-line micro-note */}
                          {currentPlanMonthlyTotal !== undefined &&
                            plan.id !== currentPlanId && (() => {
                              const diff =
                                entry.pricing.monthlyTotal - currentPlanMonthlyTotal;
                              if (diff === 0) return null;
                              return (
                                <div
                                  className={`mt-1 text-[10px] font-bold tabular-nums ${
                                    diff < 0 ? 'text-emerald-700' : 'text-rose-700'
                                  }`}
                                >
                                  {diff < 0
                                    ? `Save ${formatRand(Math.abs(diff))}/mo vs current`
                                    : `+${formatRand(diff)}/mo vs current`}
                                </div>
                              );
                            })()}
                          {entry.pricing.freeChildrenCount > 0 ? (
                            <div className="mt-1 text-[10px] font-semibold text-emerald-700">
                              {entry.pricing.freeChildrenCount} kid
                              {entry.pricing.freeChildrenCount > 1 ? 's' : ''} free
                            </div>
                          ) : entry.pricing.activeIncomeBandLabel ? (
                            <div className="mt-1 truncate text-[10px] font-medium text-violet-700">
                              Band: {entry.pricing.activeIncomeBandLabel}
                            </div>
                          ) : null}

                          <div className="mt-2 border-t border-slate-100 pt-2">
                            <PlanVoteButtons
                              planId={plan.id}
                              planName={plan.name}
                              size="sm"
                              showCommentButton
                              onOpenComments={() => onInspectPlanComments(plan.id)}
                            />
                          </div>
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
                {detailMode === 'essentials'
                  ? essentialEvaluatedRows.map((er) => renderDesktopRow(er))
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
                          <div className="sticky left-0 z-10 border-r border-b border-slate-200 bg-slate-100 px-3.5 py-2 sticky-col-shadow">
                            <button
                              type="button"
                              onClick={() => toggleCategoryCollapse(category)}
                              className="flex w-full items-center gap-1.5 text-left text-[11px] font-extrabold tracking-wide text-slate-800 uppercase"
                            >
                              {isCollapsed ? (
                                <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                              )}
                              <span>{category}</span>
                              <span className="ml-auto rounded-full bg-slate-200 px-1.5 py-0.2 text-[10px] font-bold text-slate-600">
                                {rowsInCategory.length}
                              </span>
                            </button>
                          </div>
                          <div
                            style={{ gridColumn: '2 / -1' }}
                            className="border-b border-slate-200 bg-slate-100 px-3.5 py-2 text-[11px] text-slate-500"
                          >
                            {isCollapsed ? 'Collapsed — click section title to expand' : ''}
                          </div>

                          {!isCollapsed &&
                            rowsInCategory.map((er) => renderDesktopRow(er))}
                        </Fragment>
                      );
                    })}

                {/* Compact Plain-English Strengths & Watch-Outs Row */}
                <div className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50 px-3.5 py-3.5 sticky-col-shadow">
                  <div className="text-xs font-extrabold tracking-wide text-slate-800 uppercase">
                    Key Takeaways
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Top pros &amp; caveats
                  </div>
                </div>
                {comparedPlans.map((plan) => (
                  <div
                    key={`summary-${plan.id}`}
                    className="flex flex-col justify-between border-r border-slate-200 bg-slate-50/50 px-3.5 py-3.5 text-xs last:border-r-0"
                  >
                    <div className="space-y-2">
                      <div className="space-y-1">
                        {plan.highlights.slice(0, 2).map((h) => (
                          <div
                            key={h}
                            className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-700"
                          >
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>

                      {plan.watchOuts[0] && (
                        <div className="flex items-start gap-1.5 rounded-lg border border-amber-200/70 bg-amber-50/70 px-2 py-1.5 text-[11px] leading-snug text-amber-950">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                          <span>{plan.watchOuts[0]}</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectPlan(plan.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                      >
                        <span>Full details</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      {plan.brochureUrl && (
                        <a
                          href={plan.brochureUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Open official ${planYear} brochure (PDF)`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 transition hover:text-emerald-700 hover:underline"
                        >
                          <FileText className="h-3 w-3" />
                          <span>Brochure</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Prompt in Essentials Mode */}
            {detailMode === 'essentials' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-2xl border-t border-slate-200 bg-slate-50/80 px-4 py-2.5 text-xs">
                <span className="text-slate-600">
                  Showing{' '}
                  <strong className="font-semibold text-slate-900">
                    {essentialEvaluatedRows.length} essential benefits
                  </strong>{' '}
                  tailored for {persona.title}
                </span>
                <button
                  type="button"
                  onClick={() => setDetailMode('all')}
                  className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  <span>Show all {comparisonRows.length} benefits</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* MOBILE COMPARISON LAYOUT (< 768px): Stacked Feature Cards with Zero Horizontal Clipping */}
          <div className="space-y-3 md:hidden">
            <div className="flex items-center justify-between px-0.5 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-700">
                Comparing {comparedPlans.length} plan
                {comparedPlans.length === 1 ? '' : 's'}
              </span>
              {comparedPlans.length >= 2 && <span>Swipe plans →</span>}
            </div>

            {/* Horizontal Scrollable Plan Summary Pills */}
            <div className="flex snap-x snap-mandatory items-stretch gap-2 overflow-x-auto no-scrollbar pb-1">
              {comparedPlans.map((plan) => {
                const entry = scoredMap[plan.id]!;
                const scheme = SCHEMES[plan.schemeId];
                const isTop = topPlanId === plan.id && comparedPlans.length >= 2;
                return (
                  <div
                    key={`mobile-plan-${plan.id}`}
                    className={`flex w-[220px] min-w-[220px] shrink-0 snap-start flex-col justify-between rounded-xl border p-2.5 ${
                      isTop
                        ? 'border-emerald-400 bg-emerald-50/70'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => onInspectPlan(plan.id)}
                        className="min-w-0 text-left"
                      >
                        <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                          <span
                            className={`h-2 w-2 rounded-full ${scheme.dotClass}`}
                          />
                          <span>{scheme.shortName}</span>
                          {isTop && (
                            <span className="rounded bg-emerald-600 px-1 text-[9px] font-bold text-white">
                              #1
                            </span>
                          )}
                          {plan.id === currentPlanId && (
                            <span className="rounded bg-sky-100 px-1 text-[9px] font-bold text-sky-800">
                              Current
                            </span>
                          )}
                        </div>
                        <div className="truncate font-display text-xs font-extrabold text-slate-900">
                          {plan.name}
                        </div>
                        {currentPlanMonthlyTotal !== undefined &&
                          plan.id !== currentPlanId &&
                          entry.pricing.monthlyTotal !== currentPlanMonthlyTotal && (
                            <div
                              className={`text-[10px] font-bold tabular-nums ${
                                entry.pricing.monthlyTotal < currentPlanMonthlyTotal
                                  ? 'text-emerald-700'
                                  : 'text-rose-700'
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
                        className="-mt-1 -mr-1 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-baseline justify-between gap-1.5">
                      <div className="flex items-baseline gap-1">
                        <span className="text-xs font-extrabold tabular-nums text-slate-900">
                          {formatRand(entry.pricing.monthlyTotal)}/mo
                        </span>
                        <PlanYearBadge plan={plan} yoy={entry.yoy} compact />
                      </div>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-700">
                        {entry.score.overall}/100
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2">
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
                          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-emerald-700"
                        >
                          <FileText className="h-3 w-3" />
                          <span>PDF</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Stacked Benefit Cards */}
            {mobileVisibleRows.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-2xs">
                <p className="text-xs font-semibold text-slate-800">
                  All visible benefits are identical across the selected plans.
                </p>
                {differencesOnly && (
                  <button
                    type="button"
                    onClick={() => setDifferencesOnly(false)}
                    className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-slate-100"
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
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                      <div>
                        <div className="text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                          {row.category}
                        </div>
                        <div className="text-xs font-bold text-slate-900">
                          {row.label}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setMobileTooltipRowId(isHelpOpen ? null : row.id)
                        }
                        aria-label={`Explain ${row.label}`}
                        className={`shrink-0 rounded-full p-1.5 ${
                          isHelpOpen
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'text-slate-400 hover:bg-slate-200'
                        }`}
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {isHelpOpen && (
                      <div className="border-b border-emerald-100 bg-emerald-50/70 px-3.5 py-2 text-[11px] leading-relaxed text-emerald-950">
                        {row.tooltip}
                      </div>
                    )}

                    <div className="divide-y divide-slate-100">
                      {comparedPlans.map((plan) => {
                        const cell = cells[plan.id]!;
                        const scheme = SCHEMES[plan.schemeId];
                        const isWinner =
                          highlightWinners && winnerIds.includes(plan.id);

                        return (
                          <div
                            key={`mob-${row.id}-${plan.id}`}
                            className={`px-3.5 py-2.5 text-xs ${
                              isWinner ? 'bg-emerald-50/50' : 'bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onInspectPlan(plan.id)}
                                className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700"
                              >
                                <span
                                  className={`h-2 w-2 rounded-full ${scheme.dotClass}`}
                                />
                                <span>
                                  {scheme.shortName} {plan.name}
                                </span>
                              </button>
                              {isWinner && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700">
                                  <Check className="h-3 w-3" />
                                  Best
                                </span>
                              )}
                            </div>
                            <div className="mt-1 font-semibold text-slate-900">
                              {cell.primary}
                            </div>
                            {cell.secondary && (
                              <div className="mt-0.5 text-[11px] text-slate-500">
                                {cell.secondary}
                              </div>
                            )}
                            {cell.cautionBadge && (
                              <div className="mt-1 inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                                <AlertTriangle className="h-3 w-3 text-amber-600" />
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
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
              <div className="border-b border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                <div className="text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                  Summary
                </div>
                <div className="text-xs font-bold text-slate-900">
                  Key Takeaways
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {comparedPlans.map((plan) => {
                  const scheme = SCHEMES[plan.schemeId];
                  return (
                    <div
                      key={`mob-summary-${plan.id}`}
                      className="space-y-2 px-3.5 py-3 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onInspectPlan(plan.id)}
                        className="flex items-center gap-1.5 text-xs font-bold text-slate-900"
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${scheme.dotClass}`}
                        />
                        <span>
                          {scheme.shortName} {plan.name}
                        </span>
                      </button>

                      <div className="space-y-1">
                        {plan.highlights.slice(0, 2).map((h) => (
                          <div
                            key={h}
                            className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-700"
                          >
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>

                      {plan.watchOuts[0] && (
                        <div className="flex items-start gap-1.5 rounded-lg border border-amber-200/70 bg-amber-50/70 px-2 py-1.5 text-[11px] leading-snug text-amber-950">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                          <span>{plan.watchOuts[0]}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onInspectPlan(plan.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                        >
                          <span>Full details</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        {plan.brochureUrl && (
                          <a
                            href={plan.brochureUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Open official ${planYear} brochure (PDF)`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 transition hover:text-emerald-700 hover:underline"
                          >
                            <FileText className="h-3 w-3" />
                            <span>Brochure</span>
                            <ExternalLink className="h-2.5 w-2.5" />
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
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-emerald-700 shadow-2xs"
              >
                <span>Show all {comparisonRows.length} benefits</span>
                <ArrowRight className="h-3.5 w-3.5" />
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
          className="fixed z-50 w-72 rounded-xl border border-emerald-200 bg-white p-3.5 shadow-xl"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-bold text-slate-900">
              {activeTooltip.label}
            </span>
            <button
              type="button"
              onClick={() => setActiveTooltip(null)}
              aria-label="Close explanation"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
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
