import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import type {
  MedicalAidPlan,
  SchemeId,
  ScoredPlanEntry,
} from '../types/medicalAid';
import { PLAN_TIER_LABELS, SCHEMES, SCHEME_LIST } from '../data/schemes';
import { formatRand } from '../lib/pricing';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import { PlanYearBadge } from './PlanYearBadge';

interface AddPlanModalProps {
  isOpen: boolean;
  allPlans: MedicalAidPlan[];
  comparedPlanIds: string[];
  scoredMap: Record<string, ScoredPlanEntry>;
  onTogglePlan: (planId: string) => void;
  onClose: () => void;
}

export function AddPlanModal({
  isOpen,
  allPlans,
  comparedPlanIds,
  scoredMap,
  onTogglePlan,
  onClose,
}: AddPlanModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedScheme, setSelectedScheme] = useState<SchemeId | 'all'>('all');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: fine)').matches
    ) {
      searchInputRef.current?.focus();
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const comparedSet = useMemo(
    () => new Set(comparedPlanIds),
    [comparedPlanIds],
  );

  const filteredPlans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPlans
      .filter((plan) => {
        if (selectedScheme !== 'all' && plan.schemeId !== selectedScheme) {
          return false;
        }
        if (!q) return true;
        return (
          plan.name.toLowerCase().includes(q) ||
          plan.schemeName.toLowerCase().includes(q) ||
          PLAN_TIER_LABELS[plan.tier].toLowerCase().includes(q) ||
          plan.tagline.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const diff =
          (scoredMap[b.id]?.score.overall ?? 0) -
          (scoredMap[a.id]?.score.overall ?? 0);
        if (diff !== 0) return diff;
        return (
          (scoredMap[a.id]?.pricing.monthlyTotal ?? 0) -
          (scoredMap[b.id]?.pricing.monthlyTotal ?? 0)
        );
      });
  }, [allPlans, searchQuery, selectedScheme, scoredMap]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-xs sm:items-center sm:p-4 dark:bg-slate-950/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add medical aid plans to comparison"
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-slate-50">
              Add Plans to Compare
            </h2>
            <p className="text-xs text-slate-600 sm:text-sm dark:text-slate-400">
              Click any plan to add or remove it right away. Sorted by Match Score.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add plan modal"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Scheme Filter */}
        <div className="space-y-2.5 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 sm:px-5 sm:py-3 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="relative">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400 sm:top-2.5 dark:text-slate-500" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plan name, scheme, or tier (e.g. Classic Saver, Beat 2, KeyCare)..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-9 text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear plan search"
                className="absolute top-2.5 right-2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 sm:top-2 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedScheme('all')}
              className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                selectedScheme === 'all'
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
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
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? `${scheme.badgeBgClass} ${scheme.badgeTextClass} ${scheme.badgeBorderClass}`
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${scheme.dotClass}`} />
                  {scheme.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Plan List */}
        <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto overscroll-contain px-2.5 py-1 sm:max-h-[55vh] sm:px-3 dark:divide-slate-800">
          {filteredPlans.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No plans match your search.
            </div>
          ) : (
            filteredPlans.map((plan) => {
              const entry = scoredMap[plan.id]!;
              const scheme = SCHEMES[plan.schemeId];
              const isAdded = comparedSet.has(plan.id);

              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => onTogglePlan(plan.id)}
                  className={`my-1 flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2.5 text-left transition sm:gap-3 sm:px-3 ${
                    isAdded
                      ? 'bg-emerald-50/80 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:ring-emerald-800'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${scheme.dotClass}`}
                      />
                      <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                        {scheme.shortName} {plan.name}
                      </span>
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {PLAN_TIER_LABELS[plan.tier]}
                      </span>
                      <PlanYearBadge plan={plan} yoy={entry.yoy} compact />
                    </div>
                    <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {entry.score.overall}/100 {entry.score.fitLabel} ·{' '}
                      {plan.specialistRatePercent}% specialists ·{' '}
                      {plan.hospitalAccess === 'any'
                        ? 'Any hospital'
                        : 'Network hospital'}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                    <div className="text-right">
                      <div className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                        {formatRand(entry.pricing.monthlyTotal)}
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          /mo
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {entry.pricing.annualMsa > 0
                          ? `${formatRand(entry.pricing.annualMsa)}/yr MSA`
                          : 'Risk / Hospital'}
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold sm:w-20 sm:px-2.5 ${
                        isAdded
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Added
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </>
                      )}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5 dark:border-slate-800 dark:bg-slate-800/60">
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Comparing{' '}
            <strong className="text-slate-900 dark:text-slate-50">{comparedPlanIds.length}</strong>{' '}
            plan{comparedPlanIds.length === 1 ? '' : 's'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl bg-emerald-600 px-6 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 dark:hover:bg-emerald-500"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
