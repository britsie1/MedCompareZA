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
  Moon,
  Share2,
  Sun,
} from 'lucide-react';
import { AVAILABLE_YEARS, type PlanYear } from '../types/medicalAid';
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
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenGlossary: () => void;
}

export function HeaderBar({
  activeView,
  onChangeView,
  planYear,
  onChangePlanYear,
  selectedCount,
  totalPlansCount,
  darkMode,
  onToggleDarkMode,
  onOpenGlossary,
}: HeaderBarProps) {
  const [copied, setCopied] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const { user, profile, loading: authLoading, openAuthModal, signOut } = useAuth();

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

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md lg:h-16 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex h-14 max-w-[1440px] flex-nowrap items-center justify-between gap-1 px-2 sm:gap-2 sm:px-6 lg:h-16">
        {/* Left: Brand + Benefit Year */}
        <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs min-[440px]:flex sm:h-9 sm:w-9 sm:rounded-xl">
            <HeartHandshake className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <h1 className="whitespace-nowrap font-display text-[13px] font-extrabold tracking-tight text-slate-900 min-[400px]:text-sm sm:text-base dark:text-slate-50">
              MedCompare<span className="hidden text-emerald-600 sm:inline dark:text-emerald-400"> ZA</span>
            </h1>
            <div
              role="group"
              aria-label="Benefit year"
              className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-slate-100 p-0.5 sm:rounded-xl dark:border-slate-700 dark:bg-slate-800"
            >
              {AVAILABLE_YEARS.map((yr) => {
                const isActive = planYear === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onChangePlanYear(yr)}
                    className={`rounded-md px-1.5 py-1 text-[11px] font-bold tabular-nums transition sm:rounded-lg sm:px-2.5 sm:text-xs ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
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
          className="hidden shrink-0 rounded-xl border border-slate-200 bg-slate-100 p-1 lg:inline-flex dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            onClick={() => onChangeView('compare')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-all xl:px-3 ${
              activeView === 'compare'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
            }`}
          >
            <Columns3 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>Compare</span>
            <span className="hidden 2xl:inline">Plans</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                activeView === 'compare'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                  : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
              }`}
            >
              {selectedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('simulate')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-all xl:px-3 ${
              activeView === 'simulate'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
            }`}
          >
            <Calculator className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>Yearly Cost</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('browse')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-all xl:px-3 ${
              activeView === 'browse'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0 text-slate-600 dark:text-slate-400" />
            <span>Browse All</span>
            <span className="hidden 2xl:inline">{totalPlansCount}</span>
          </button>
        </nav>

        {/* Right: Dark Mode Toggle, Help & Terms, Share, Account */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-pressed={darkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50 sm:h-auto sm:min-h-[40px] sm:w-auto sm:min-w-[40px] sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700"
          >
            {darkMode ? (
              <Sun className="h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 shrink-0 text-slate-600" />
            )}
            <span className="hidden 2xl:inline">
              {darkMode ? 'Light' : 'Dark'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenGlossary}
            title="Plain-English Medical Aid Help & Terms"
            aria-label="Open Help and Terms guide"
            className="inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50 sm:h-auto sm:min-h-[40px] sm:w-auto sm:min-w-[40px] sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700"
          >
            <BookOpen className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span className="hidden sm:inline xl:hidden">Help</span>
            <span className="hidden xl:inline">Help &amp; Terms</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            title="Copy shareable comparison link"
            aria-label="Copy shareable comparison link"
            className="inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50 sm:h-auto sm:min-h-[40px] sm:w-auto sm:min-w-[40px] sm:px-2.5 sm:py-1.5 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden text-emerald-700 xl:inline dark:text-emerald-300">Link Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 shrink-0 text-slate-600 dark:text-slate-400" />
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
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-1.5 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50 sm:h-auto sm:min-h-[40px] sm:px-2 sm:py-1 sm:pr-2.5 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700"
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
                    className={`hidden h-3.5 w-3.5 text-slate-500 transition-transform sm:block dark:text-slate-400 ${
                      userMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
                      <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-50">
                        {profile.displayName}
                      </div>
                      <div className="text-xs capitalize text-slate-600 dark:text-slate-400">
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
                      className="mt-1 flex min-h-[40px] w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-rose-700 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                    >
                      <LogOut className="h-4 w-4" />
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
                className="inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-xs font-semibold text-white transition hover:bg-slate-800 sm:h-auto sm:min-h-[40px] sm:w-auto sm:px-3 sm:py-1.5 sm:text-sm dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                <LogIn className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Sign in</span>
              </button>
            ))}
        </div>
      </div>

      {/* Mobile & Tablet Second Row: Full-Width Primary View Switcher */}
      <div className="border-t border-slate-100 px-3 py-2 lg:hidden dark:border-slate-800">
        <nav
          aria-label="Primary view"
          className="grid w-full grid-cols-3 rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
        >
          <button
            type="button"
            onClick={() => onChangeView('compare')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-xs font-semibold transition-all ${
              activeView === 'compare'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>Compare</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                activeView === 'compare'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                  : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
              }`}
            >
              {selectedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('simulate')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-xs font-semibold transition-all ${
              activeView === 'simulate'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
            }`}
          >
            <Calculator className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>Yearly Cost</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('browse')}
            className={`inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-xs font-semibold transition-all ${
              activeView === 'browse'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-slate-400" />
            <span className="truncate">Browse All</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
