import { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  MessageSquare,
  Plus,
  X,
} from 'lucide-react';
import type {
  HouseholdConfig,
  MedicalAidPlan,
  PersonaDefinition,
  PlanYear,
  ScoredPlanEntry,
} from '../types/medicalAid';
import { PLAN_TIER_CLASSES, PLAN_TIER_LABELS, SCHEMES } from '../data/schemes';
import { formatRand, formatYoYPercent } from '../lib/pricing';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import { PlanYearBadge } from './PlanYearBadge';
import { PlanVoteButtons } from './PlanVoteButtons';
import { PlanCommentsSection } from './PlanCommentsSection';

interface PlanDetailDrawerProps {
  plan: MedicalAidPlan | null;
  entry: ScoredPlanEntry | null;
  planYear: PlanYear;
  initialSection?: 'overview' | 'comments';
  household: HouseholdConfig;
  persona: PersonaDefinition;
  isSelected: boolean;
  isCurrentPlan?: boolean;
  onClose: () => void;
  onTogglePlan: (planId: string) => void;
  onToggleCurrentPlan?: (planId: string) => void;
}

export function PlanDetailDrawer({
  plan,
  entry,
  planYear,
  initialSection = 'overview',
  household,
  persona,
  isSelected,
  isCurrentPlan = false,
  onClose,
  onTogglePlan,
  onToggleCurrentPlan,
}: PlanDetailDrawerProps) {
  const commentsSectionRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(Boolean(plan));

  useEffect(() => {
    if (!plan) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [plan, onClose]);

  useEffect(() => {
    if (!plan || initialSection !== 'comments') return;
    const timer = window.setTimeout(() => {
      commentsSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [plan, initialSection]);

  if (!plan || !entry) return null;

  const scheme = SCHEMES[plan.schemeId];
  const { pricing, score } = entry;

  const subScoreBars = [
    { label: 'Affordability', value: score.subScores.affordability },
    { label: 'Hospital & Specialists', value: score.subScores.hospital },
    { label: 'Day-to-Day & MSA', value: score.subScores.dayToDay },
    { label: 'Chronic & Oncology', value: score.subScores.chronicOncology },
    { label: 'Maternity & Family', value: score.subScores.maternityFamily },
    { label: 'Hospital Freedom', value: score.subScores.networkFreedom },
  ];

  const benefitSections = [
    {
      title: 'Hospital & Specialists',
      rows: [
        { label: 'Annual Limit', value: plan.hospitalLimit },
        { label: 'Hospital Network', value: plan.hospitalNetworkLabel },
        {
          label: 'In-Hospital Specialists',
          value: `${plan.specialistRatePercent}% of Scheme Tariff`,
        },
        { label: 'Planned Admission Co-pay', value: plan.plannedAdmissionCopay },
      ],
    },
    {
      title: 'Day-to-Day & Wellness',
      rows: [
        { label: 'Day-to-Day Model', value: plan.dayToDaySummary },
        { label: 'GP Consultations', value: plan.gpConsultations },
        { label: 'Above Threshold / Safety Net', value: plan.atbSummary },
        { label: 'Dentistry & Optometry', value: plan.dentistryOptometry },
        { label: 'Wellness Programme', value: plan.wellnessProgram },
      ],
    },
    {
      title: 'Chronic & Oncology',
      rows: [
        {
          label: 'Chronic Conditions',
          value: `${plan.chronicConditionsCount} conditions (${plan.chronicSummary})`,
        },
        {
          label: 'Medicine Channel',
          value:
            plan.chronicChannel === 'state_only'
              ? 'State facilities only'
              : plan.chronicChannel === 'any'
                ? 'Any / Preferred pharmacy'
                : 'Designated DSP / Courier pharmacy',
        },
        { label: 'Oncology (12-mo cycle)', value: plan.oncologySummary },
      ],
    },
    {
      title: 'Maternity & Family',
      rows: [
        { label: 'Maternity Care', value: plan.maternitySummary },
        {
          label: 'Private Maternity Ward',
          value: plan.maternityPrivateWard
            ? 'Included'
            : 'General / Semi-private ward',
        },
        { label: 'Early Childhood & Dependants', value: plan.pediatricBenefit },
        {
          label: 'Child Billing Cap & Max Age',
          value: `${
            plan.maxBilledChildren === null
              ? 'All children billed'
              : `Max ${plan.maxBilledChildren} children billed`
          } · Child rates up to age ${plan.maxChildAge}`,
        },
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs dark:bg-slate-950/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${plan.schemeName} ${plan.name} details`}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl dark:bg-slate-900 dark:border-l dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`h-1.5 w-full shrink-0 ${scheme.accentBarClass}`} />

        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${scheme.badgeBgClass} ${scheme.badgeTextClass} ${scheme.badgeBorderClass}`}
              >
                {scheme.shortName}
              </span>
              <span
                className={`inline-block rounded-md border px-2 py-0.5 text-xs font-bold ${PLAN_TIER_CLASSES[plan.tier]}`}
              >
                {PLAN_TIER_LABELS[plan.tier]}
              </span>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Eff. {plan.effectiveDate}
              </span>
              <PlanYearBadge plan={plan} yoy={entry.yoy} compact />
            </div>
            <h2 className="mt-1.5 font-display text-xl font-extrabold text-slate-900 dark:text-slate-50">
              {plan.schemeName} {plan.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close plan details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-3.5 sm:px-5 sm:py-4">
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{plan.tagline}</p>

          {/* Community Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/60">
            <PlanVoteButtons planId={plan.id} planName={plan.name} size="sm" />
            <button
              type="button"
              onClick={() =>
                commentsSectionRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                })
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Jump to comments</span>
            </button>
          </div>

          {/* Household Cost Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                  Your Monthly Contribution
                </div>
                <div className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatRand(pricing.monthlyTotal)}
                  <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">/mo</span>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <div className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-400">
                  Hospital &amp; Cover Cost (excl. Savings)
                </div>
                <div className="text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatRand(pricing.monthlyNetRiskCost)}/mo
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  {pricing.annualMsa > 0
                    ? `${formatRand(pricing.annualMsa)}/yr savings (${formatRand(
                        pricing.monthlyMsa,
                      )}/mo)`
                    : 'No personal medical savings'}
                </div>
              </div>
            </div>

            <div className="mt-3 space-y-1.5 border-t border-slate-200/80 pt-3 text-sm text-slate-700 dark:border-slate-700/80 dark:text-slate-300">
              <div className="flex justify-between">
                <span>1 Main Member</span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatRand(pricing.principalRate)}/mo
                </span>
              </div>
              {household.adults > 0 && (
                <div className="flex justify-between">
                  <span>
                    {household.adults} Adult Dependant{household.adults > 1 ? 's' : ''}
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                    {household.adults} × {formatRand(pricing.adultRate)} ={' '}
                    {formatRand(household.adults * pricing.adultRate)}/mo
                  </span>
                </div>
              )}
              {household.children > 0 && (
                <div className="flex justify-between">
                  <span>
                    {pricing.billableChildren} Billable Child
                    {pricing.billableChildren === 1 ? '' : 'ren'}
                    {pricing.freeChildrenCount > 0
                      ? ` (${pricing.freeChildrenCount} free)`
                      : ''}
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                    {pricing.billableChildren} × {formatRand(pricing.childRate)} ={' '}
                    {formatRand(pricing.billableChildren * pricing.childRate)}/mo
                  </span>
                </div>
              )}
            </div>

            {pricing.freeChildrenCount > 0 && (
              <div className="mt-2 rounded-lg bg-emerald-100/80 px-2.5 py-1.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
                Child billing cap saves you {pricing.freeChildrenCount} child rate
                {pricing.freeChildrenCount > 1 ? 's' : ''} every month.
              </div>
            )}

            {pricing.activeIncomeBandLabel && (
              <div className="mt-2 rounded-lg bg-violet-100/70 px-2.5 py-1.5 text-xs font-medium text-violet-900 dark:bg-violet-950/60 dark:text-violet-300">
                Active income band: <strong>{pricing.activeIncomeBandLabel}</strong> (verified
                proof of income required).
              </div>
            )}

            {entry.yoy && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                <span>
                  {entry.yoy.previousYear}:{' '}
                  <strong className="tabular-nums">
                    {formatRand(entry.yoy.previousMonthlyTotal)}/mo
                  </strong>{' '}
                  → {plan.year ?? 2027}:{' '}
                  <strong className="tabular-nums">
                    {formatRand(pricing.monthlyTotal)}/mo
                  </strong>
                </span>
                <span
                  className={`font-bold tabular-nums ${
                    entry.yoy.percentChange <= 8
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : entry.yoy.percentChange <= 10
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {entry.yoy.monthlyDiff >= 0 ? '+' : '-'}
                  {formatRand(Math.abs(entry.yoy.monthlyDiff))}/mo (
                  {formatYoYPercent(entry.yoy.percentChange)})
                </span>
              </div>
            )}

            {plan.discontinuedNote && (
              <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-200">
                {plan.discontinuedNote}
              </div>
            )}
          </div>

          {/* Match Score Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-slate-50">
                  Match Score for {persona.title}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  Weighted across all 6 benefit areas
                </div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-right dark:border-emerald-800/70 dark:bg-emerald-950/60">
                <div className="text-lg font-extrabold leading-none tabular-nums text-emerald-900 dark:text-emerald-300">
                  {score.overall}
                  <span className="text-xs font-semibold opacity-75">/100</span>
                </div>
                <div className="mt-0.5 text-xs font-bold text-emerald-800 uppercase dark:text-emerald-300">
                  {score.fitLabel}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {subScoreBars.map((bar) => (
                <div key={bar.label} className="flex items-center gap-2.5 text-xs sm:text-sm">
                  <span className="w-32 shrink-0 font-semibold text-slate-700 sm:w-40 dark:text-slate-300">
                    {bar.label}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        bar.value >= 75
                          ? 'bg-emerald-500'
                          : bar.value >= 50
                            ? 'bg-sky-500'
                            : 'bg-amber-400'
                      }`}
                      style={{ width: `${bar.value}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-extrabold tabular-nums text-slate-900 dark:text-slate-50">
                    {bar.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Highlights & Watch-outs */}
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/40">
              <div className="mb-2 text-xs font-extrabold tracking-wide text-emerald-900 uppercase dark:text-emerald-300">
                Key Strengths
              </div>
              <ul className="space-y-2">
                {plan.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {plan.watchOuts.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-800/60 dark:bg-amber-950/40">
                <div className="mb-2 text-xs font-extrabold tracking-wide text-amber-900 uppercase dark:text-amber-300">
                  Watch Out For
                </div>
                <ul className="space-y-2">
                  {plan.watchOuts.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-sm leading-relaxed text-amber-950 dark:text-amber-200"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Full Benefit Schedule */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-slate-50">
                Full Benefits Schedule
              </h3>
              {plan.brochureUrl && (
                <a
                  href={plan.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800 hover:underline dark:text-emerald-400 dark:hover:text-emerald-300"
                >
                  <FileText className="h-4 w-4" />
                  <span>Official {planYear} Brochure (PDF)</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            {benefitSections.map((section) => (
              <div
                key={section.title}
                className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
              >
                <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold tracking-wide text-slate-800 uppercase dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
                  {section.title}
                </div>
                <dl className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
                  {section.rows.map((row) => (
                    <div key={row.label} className="px-4 py-3 text-sm">
                      <dt className="font-bold text-slate-600 dark:text-slate-400">{row.label}</dt>
                      <dd className="mt-0.5 font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>

          {/* Community Feedback & Comments */}
          <div
            ref={commentsSectionRef}
            className="border-t border-slate-200 pt-5 dark:border-slate-800"
          >
            <PlanCommentsSection plan={plan} planYear={planYear} />
          </div>
        </div>

        {/* Sticky Footer CTA */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-slate-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900">
          {plan.brochureUrl && (
            <a
              href={plan.brochureUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={`Open official ${planYear} brochure (PDF)`}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 sm:px-3.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-slate-50"
            >
              <FileText className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              <span className="hidden sm:inline">Brochure</span>
              <ExternalLink className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            </a>
          )}
          {onToggleCurrentPlan && (
            <button
              type="button"
              onClick={() => onToggleCurrentPlan(plan.id)}
              title={
                isCurrentPlan
                  ? 'Clear as your current plan'
                  : 'Set as your current medical aid plan'
              }
              className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
                isCurrentPlan
                  ? 'border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-200 dark:hover:bg-sky-900/60'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-700 dark:hover:bg-sky-950/50'
              }`}
            >
              {isCurrentPlan ? (
                <>
                  <BookmarkCheck className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  <span>Current</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  <span className="sm:hidden">Current?</span>
                  <span className="hidden sm:inline">Set as Current</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => onTogglePlan(plan.id)}
            className={`flex min-w-[140px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
              isSelected
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 dark:hover:bg-emerald-500'
                : 'border border-slate-300 bg-slate-900 text-white hover:bg-slate-800 dark:border-slate-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white'
            }`}
          >
            {isSelected ? (
              <>
                <Check className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">In Comparison</span>
                <span className="hidden sm:inline">In Comparison (Click to Remove)</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">Add to Compare</span>
                <span className="hidden sm:inline">Add to Side-by-Side Compare</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
