import { useEffect } from 'react';
import { AlertCircle, AlertTriangle, Loader2, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';

function GoogleLogo() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.72-2.45 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.05v3.14C3.05 21.14 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.02A7.2 7.2 0 0 1 4.65 12c0-.7.13-1.38.38-2.02V6.84H1.05A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.05 5.16l3.98-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.86 1.05 6.84l3.98 3.14c.98-2.94 3.73-5.23 6.97-5.23Z"
      />
    </svg>
  );
}

function FacebookLogo() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.264h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z"
      />
    </svg>
  );
}

export function AuthModal() {
  const {
    isAuthModalOpen,
    authPromptReason,
    authError,
    isConfigured,
    signingInProvider,
    closeAuthModal,
    signInWithProvider,
  } = useAuth();

  useBodyScrollLock(isAuthModalOpen);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const isBusy = signingInProvider !== null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-xs sm:items-center sm:p-4 dark:bg-slate-950/75"
      onClick={closeAuthModal}
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to MedCompare ZA"
    >
      <div
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-slate-50">
                Sign in to MedCompare ZA
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Like plans and join the community discussion
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign-in modal"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 sm:p-1.5 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-5">
          {authPromptReason && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
              {authPromptReason}
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{authError}</span>
            </div>
          )}

          {!isConfigured && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="space-y-1">
                <p className="font-bold">Supabase is not configured yet</p>
                <p className="leading-relaxed text-amber-900 dark:text-amber-200/90">
                  Add <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/60 dark:text-amber-100">VITE_SUPABASE_URL</code> and{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/60 dark:text-amber-100">VITE_SUPABASE_ANON_KEY</code> to{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/60 dark:text-amber-100">.env.local</code> (see{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/60 dark:text-amber-100">SUPABASE_SETUP.md</code>) and restart the dev server.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={!isConfigured || isBusy}
              onClick={() => void signInWithProvider('google')}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              {signingInProvider === 'google' ? (
                <Loader2 className="h-4 w-4 animate-spin text-slate-600 dark:text-slate-300" />
              ) : (
                <GoogleLogo />
              )}
              <span>
                {signingInProvider === 'google'
                  ? 'Redirecting to Google...'
                  : 'Continue with Google'}
              </span>
            </button>

            <button
              type="button"
              disabled={!isConfigured || isBusy}
              onClick={() => void signInWithProvider('facebook')}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#1877F2] px-4 py-2.5 text-sm font-bold text-white shadow-2xs transition hover:bg-[#166FE5] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {signingInProvider === 'facebook' ? (
                <Loader2 className="h-4 w-4 animate-spin text-white" />
              ) : (
                <FacebookLogo />
              )}
              <span>
                {signingInProvider === 'facebook'
                  ? 'Redirecting to Facebook...'
                  : 'Continue with Facebook'}
              </span>
            </button>
          </div>

          <p className="text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            We only use your public name and avatar for comments and plan votes. Your household configuration stays private in your browser.
          </p>
        </div>
      </div>
    </div>
  );
}
