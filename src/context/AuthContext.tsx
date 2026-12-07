import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import type { OAuthProvider, UserProfile } from '../types/social';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { ensureUserProfile, extractUserProfile } from '../lib/socialApi';
import { hasAuthCallbackParams } from '../lib/urlState';

const OAUTH_RETURN_PLAN_KEY = 'medcompare_oauth_return_plan';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  authError: string | null;
  isAuthModalOpen: boolean;
  authPromptReason: string | null;
  signingInProvider: OAuthProvider | null;
  openAuthModal: (reason?: string, returnPlanId?: string) => void;
  closeAuthModal: () => void;
  clearAuthError: () => void;
  signInWithProvider: (provider: OAuthProvider) => Promise<void>;
  signOut: () => Promise<void>;
  consumeReturnPlanId: () => string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function extractUrlAuthError(): string | null {
  if (typeof window === 'undefined') return null;

  const searchParams = new URLSearchParams(window.location.search);
  const hashStr = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(hashStr);

  const errorDesc =
    searchParams.get('error_description') ??
    hashParams.get('error_description');
  const errorCode =
    searchParams.get('error') ?? hashParams.get('error');

  if (!errorDesc && !errorCode) return null;

  const rawMessage = errorDesc || errorCode || 'Sign-in was cancelled or failed.';
  return decodeURIComponent(rawMessage.replace(/\+/g, ' '));
}

function cleanOAuthCallbackUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    let changed = false;

    for (const key of ['code', 'error', 'error_code', 'error_description']) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    }

    if (
      url.hash &&
      (url.hash.includes('access_token=') ||
        url.hash.includes('refresh_token=') ||
        url.hash.includes('error='))
    ) {
      url.hash = '';
      changed = true;
    }

    if (changed) {
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }
  } catch {
    // Ignore URL cleanup errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authPromptReason, setAuthPromptReason] = useState<string | null>(null);
  const [pendingReturnPlanId, setPendingReturnPlanId] = useState<string | null>(null);
  const [signingInProvider, setSigningInProvider] =
    useState<OAuthProvider | null>(null);

  const syncUserState = useCallback((nextUser: User | null) => {
    setUser(nextUser);
    if (!nextUser) {
      setProfile(null);
      return;
    }
    setProfile(extractUserProfile(nextUser));
    void ensureUserProfile(nextUser)
      .then((synced) => {
        setProfile(synced);
      })
      .catch(() => {
        // Keep extracted profile fallback if upsert fails temporarily
      });
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    const urlError = extractUrlAuthError();
    if (urlError) {
      setAuthError(urlError);
      setIsAuthModalOpen(true);
    }

    const hadCallbackParams = hasAuthCallbackParams();

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(error.message);
        } else {
          syncUserState(data.session?.user ?? null);
        }
        if (hadCallbackParams) {
          cleanOAuthCallbackUrl();
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setAuthError(
          err instanceof Error ? err.message : 'Failed to verify session.',
        );
        if (hadCallbackParams) {
          cleanOAuthCallbackUrl();
        }
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      syncUserState(session?.user ?? null);
      if (session?.user) {
        setAuthError(null);
        setIsAuthModalOpen(false);
        setAuthPromptReason(null);
        setSigningInProvider(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [syncUserState]);

  const openAuthModal = useCallback((reason?: string, returnPlanId?: string) => {
    setAuthError(null);
    setAuthPromptReason(reason ?? null);
    setPendingReturnPlanId(returnPlanId ?? null);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setSigningInProvider(null);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signInWithProvider = useCallback(
    async (provider: OAuthProvider) => {
      if (!supabase) {
        setAuthError(
          'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.',
        );
        return;
      }

      setAuthError(null);
      setSigningInProvider(provider);

      try {
        if (pendingReturnPlanId) {
          window.sessionStorage.setItem(
            OAUTH_RETURN_PLAN_KEY,
            pendingReturnPlanId,
          );
        } else {
          window.sessionStorage.removeItem(OAUTH_RETURN_PLAN_KEY);
        }
      } catch {
        // Ignore sessionStorage errors
      }

      const redirectTo = `${window.location.origin}${window.location.pathname}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
          ...(provider === 'google'
            ? { queryParams: { prompt: 'select_account' } }
            : { scopes: 'public_profile email' }),
        },
      });

      if (error) {
        setSigningInProvider(null);
        setAuthError(error.message);
      }
    },
    [pendingReturnPlanId],
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      setAuthError(error.message);
      return;
    }
    setUser(null);
    setProfile(null);
  }, []);

  const consumeReturnPlanId = useCallback((): string | null => {
    try {
      const value = window.sessionStorage.getItem(OAUTH_RETURN_PLAN_KEY);
      if (value) {
        window.sessionStorage.removeItem(OAUTH_RETURN_PLAN_KEY);
        return value;
      }
    } catch {
      // Ignore sessionStorage errors
    }
    return null;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      isConfigured: isSupabaseConfigured,
      authError,
      isAuthModalOpen,
      authPromptReason,
      signingInProvider,
      openAuthModal,
      closeAuthModal,
      clearAuthError,
      signInWithProvider,
      signOut,
      consumeReturnPlanId,
    }),
    [
      user,
      profile,
      loading,
      authError,
      isAuthModalOpen,
      authPromptReason,
      signingInProvider,
      openAuthModal,
      closeAuthModal,
      clearAuthError,
      signInWithProvider,
      signOut,
      consumeReturnPlanId,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
