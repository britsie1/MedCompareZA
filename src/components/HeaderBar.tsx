import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  Columns3,
  HeartHandshake,
  LayoutGrid,
  LogIn,
  LogOut,
  Minus,
  Plus,
  Share2,
  Users,
} from 'lucide-react';
import {
  AVAILABLE_YEARS,
  type HouseholdConfig,
  type PlanYear,
} from '../types/medicalAid';
import type { ActiveView } from '../lib/urlState';
import { useAuth } from '../context/AuthContext';
import { UserAvatar } from './UserAvatar';

interface HeaderBarProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  planYear: PlanYear;
  onChangePlanYear: (year: PlanYear) => void;
  selectedCount: number;
  totalPlansCount: number;
  household: HouseholdConfig;
  onChangeHousehold: (next: HouseholdConfig) => void;
  onOpenGlossary: () => void;
}

const INCOME_QUICK_BRACKETS = [
  { label: 'R8k', value: 8000 },
  { label: 'R12k', value: 12000 },
  { label: 'R18k', value: 18000 },
  { label: 'R25k', value: 25000 },
  { label: 'R40k+', value: 40000 },
];

function formatCompactIncome(income: number): string {
  if (income >= 1000) {
    const k = Math.round(income / 100) / 10;
    return `R${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `R${income}`;
}

export function HeaderBar({
  activeView,
  onChangeView,
  planYear,
  onChangePlanYear,
  selectedCount,
  totalPlansCount,
  household,
  onChangeHousehold,
  onOpenGlossary,
}: HeaderBarProps) {
  const [copied, setCopied] = useState(false);
  const [householdOpen, setHouseholdOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const { user, profile, loading: authLoading, openAuthModal, signOut } = useAuth();

  useEffect(() => {
    if (!householdOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHouseholdOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setHouseholdOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [householdOpen]);

  useEffect(() => {
    if (!userMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userMenuOpen]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = window.location.href;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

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

  const desktopHouseholdLabel = `${totalAdults} ${totalAdults === 1 ? 'Adult' : 'Adults'}${
    household.children > 0
      ? `, ${household.children} ${household.children === 1 ? 'Kid' : 'Kids'}`
      : ''
  } · ${formatCompactIncome(household.monthlyIncome)}`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md md:h-14">
      <div className="mx-auto flex h-12 max-w-[1440px] flex-nowrap items-center justify-between gap-1.5 px-2.5 sm:gap-2 sm:px-6 md:h-14">
        {/* Left: Compact Brand */}
        <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs sm:h-8 sm:w-8">
            <HeartHandshake className="h-4 w-4" />
          </div>
          <div className="flex items-center gap-1.5">
            <h1 className="whitespace-nowrap font-display text-[13px] font-extrabold tracking-tight text-slate-900 sm:text-base">
              MedCompare<span className="hidden text-emerald-600 min-[400px]:inline"> ZA</span>
            </h1>
            <div
              role="group"
              aria-label="Benefit year"
              className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-slate-100 p-0.5"
            >
              {AVAILABLE_YEARS.map((yr) => {
                const isActive = planYear === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onChangePlanYear(yr)}
                    className={`rounded-md px-1.5 py-1 text-[10px] font-bold tabular-nums transition sm:px-2 sm:text-[11px] md:py-0.5 ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center: Desktop 3-Tab View Switcher */}
        <nav
          aria-label="Primary view"
          className="hidden shrink-0 rounded-xl border border-slate-200 bg-slate-100 p-1 md:inline-flex"
        >
          <button
            type="button"
            onClick={() => onChangeView('compare')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all lg:px-3 ${
              activeView === 'compare'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5 text-emerald-600" />
            <span>Compare</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                activeView === 'compare'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {selectedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('simulate')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all lg:px-3 ${
              activeView === 'simulate'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calculator className="h-3.5 w-3.5 text-emerald-600" />
            <span>Simulate</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('browse')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all lg:px-3 ${
              activeView === 'browse'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5 text-slate-500" />
            <span className="lg:hidden">Explore</span>
            <span className="hidden lg:inline">Explore {totalPlansCount} Plans</span>
          </button>
        </nav>

        {/* Right: Household Pill Popover, Guide, Share, Account */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <div className="relative hidden sm:block" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setHouseholdOpen((prev) => !prev)}
              aria-expanded={householdOpen}
              aria-label="Edit household size and monthly income"
              title={desktopHouseholdLabel}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                householdOpen
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <Users className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden tabular-nums xl:inline">{desktopHouseholdLabel}</span>
              <ChevronDown
                className={`hidden h-3.5 w-3.5 text-slate-400 transition-transform xl:block ${
                  householdOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {householdOpen && (
              <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-slate-900">
                    Household &amp; Income
                  </span>
                  <button
                    type="button"
                    onClick={() => setHouseholdOpen(false)}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    Done
                  </button>
                </div>

                <div className="space-y-3">
                  {/* Adults Stepper */}
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
                    <div>
                      <div className="text-xs font-bold text-slate-800">Adults</div>
                      <div className="text-[11px] text-slate-500">
                        {totalAdults === 1
                          ? 'Main member only'
                          : `Main member + ${household.adults} adult dependant${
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
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 sm:h-7 sm:w-7"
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
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 sm:h-7 sm:w-7"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Children Stepper */}
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
                    <div>
                      <div className="text-xs font-bold text-slate-800">Children</div>
                      <div className="text-[11px] text-slate-500">
                        {household.children === 0
                          ? 'No child dependants'
                          : `${household.children} child dependant${
                              household.children > 1 ? 's' : ''
                            }`}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateChildren(-1)}
                        disabled={household.children <= 0}
                        aria-label="Decrease child dependants"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 sm:h-7 sm:w-7"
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
                        aria-label="Increase child dependants"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 sm:h-7 sm:w-7"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Monthly Household Income */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        Gross Monthly Income
                      </span>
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
                          className="w-28 rounded-lg border border-slate-200 bg-white py-1 pr-2 pl-5 text-base font-bold tabular-nums text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none sm:w-24 sm:text-xs"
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
                            className={`rounded-lg py-1.5 text-[11px] font-semibold transition sm:py-1 ${
                              isSelected
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {bracket.label}
                          </button>
                        );
                      })}
                    </div>

                    <p className="mt-2 text-[11px] leading-snug text-slate-500">
                      Used only for income-banded plans (KeyCare, BonCap, Ingwe, Rhythm 1 &amp; 2, MedMove!, myFED).
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenGlossary}
            title="Plain-English Medical Aid Jargon Guide"
            aria-label="Open medical aid jargon guide"
            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:min-h-[36px] sm:min-w-[36px] lg:px-2.5"
          >
            <BookOpen className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden lg:inline">Guide</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            title="Copy shareable comparison link"
            aria-label="Copy shareable comparison link"
            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:min-h-[36px] sm:min-w-[36px] xl:px-2.5"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="hidden text-emerald-700 xl:inline">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5 text-slate-500" />
                <span className="hidden xl:inline">Share</span>
              </>
            )}
          </button>

          {!authLoading &&
            (user && profile ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-expanded={userMenuOpen}
                  aria-label="Account menu"
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:min-h-[36px] sm:pr-2"
                >
                  <UserAvatar
                    name={profile.displayName}
                    avatarUrl={profile.avatarUrl}
                    size="xs"
                  />
                  <span className="hidden max-w-[96px] truncate sm:inline">
                    {profile.displayName.split(' ')[0]}
                  </span>
                  <ChevronDown
                    className={`hidden h-3 w-3 text-slate-400 transition-transform sm:block ${
                      userMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-56 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                    <div className="border-b border-slate-100 px-2.5 py-2">
                      <div className="truncate text-xs font-bold text-slate-900">
                        {profile.displayName}
                      </div>
                      <div className="text-[11px] capitalize text-slate-500">
                        {profile.provider
                          ? `Signed in with ${profile.provider}`
                          : 'Signed in'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        void signOut();
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal()}
                aria-label="Sign in"
                title="Sign in with Google or Facebook"
                className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 p-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 sm:min-h-[36px] sm:min-w-[36px] sm:px-2.5"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign in</span>
              </button>
            ))}
        </div>
      </div>

      {/* Mobile Second Row: Full-Width Primary View Switcher */}
      <div className="border-t border-slate-100 px-3 py-1.5 md:hidden">
        <nav
          aria-label="Primary view"
          className="grid w-full grid-cols-3 rounded-xl border border-slate-200 bg-slate-100 p-0.5"
        >
          <button
            type="button"
            onClick={() => onChangeView('compare')}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-xs font-semibold transition-all ${
              activeView === 'compare'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>Compare</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                activeView === 'compare'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {selectedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('simulate')}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-xs font-semibold transition-all ${
              activeView === 'simulate'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calculator className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>Simulate</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('browse')}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-xs font-semibold transition-all ${
              activeView === 'browse'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate">Explore</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
