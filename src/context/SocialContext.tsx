import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  EMPTY_SOCIAL_STATS,
  type PlanSocialStats,
  type VoteValue,
} from '../types/social';
import {
  deletePlanVote,
  fetchAllPlanSocialStats,
  fetchUserVotes,
  upsertPlanVote,
} from '../lib/socialApi';
import { applyOptimisticVote } from '../lib/socialLogic';
import { useAuth } from './AuthContext';

interface SocialContextValue {
  statsByPlan: Record<string, PlanSocialStats>;
  userVotes: Record<string, VoteValue>;
  loadingStats: boolean;
  voteError: string | null;
  getPlanStats: (planId: string) => PlanSocialStats;
  toggleVote: (planId: string, targetVote: VoteValue) => Promise<void>;
  adjustCommentCount: (planId: string, delta: number) => void;
  refreshStats: () => Promise<void>;
  clearVoteError: () => void;
}

const SocialContext = createContext<SocialContextValue | null>(null);

export function SocialProvider({ children }: { children: ReactNode }) {
  const { user, isConfigured, openAuthModal } = useAuth();
  const [statsByPlan, setStatsByPlan] = useState<
    Record<string, PlanSocialStats>
  >({});
  const [userVotes, setUserVotes] = useState<Record<string, VoteValue>>({});
  const [loadingStats, setLoadingStats] = useState<boolean>(isConfigured);
  const [voteError, setVoteError] = useState<string | null>(null);
  const inFlightVotesRef = useRef<Set<string>>(new Set());

  const statsRef = useRef(statsByPlan);
  statsRef.current = statsByPlan;
  const votesRef = useRef(userVotes);
  votesRef.current = userVotes;

  const refreshStats = useCallback(async () => {
    if (!isConfigured) {
      setLoadingStats(false);
      return;
    }
    setLoadingStats(true);
    try {
      const next = await fetchAllPlanSocialStats();
      setStatsByPlan(next);
    } catch {
      // Non-fatal: keep existing counts if fetch fails
    } finally {
      setLoadingStats(false);
    }
  }, [isConfigured]);

  useEffect(() => {
    void refreshStats();
  }, [refreshStats]);

  useEffect(() => {
    if (!isConfigured || !user) {
      setUserVotes({});
      return;
    }

    let active = true;
    void fetchUserVotes(user.id)
      .then((votes) => {
        if (active) setUserVotes(votes);
      })
      .catch(() => {
        // Ignore transient vote fetch errors
      });

    return () => {
      active = false;
    };
  }, [isConfigured, user]);

  const getPlanStats = useCallback(
    (planId: string): PlanSocialStats =>
      statsByPlan[planId] ?? EMPTY_SOCIAL_STATS,
    [statsByPlan],
  );

  const toggleVote = useCallback(
    async (planId: string, targetVote: VoteValue) => {
      if (!user) {
        openAuthModal(
          'Sign in with Google or Facebook to like or dislike medical aid plans.',
          planId,
        );
        return;
      }

      if (inFlightVotesRef.current.has(planId)) return;
      inFlightVotesRef.current.add(planId);
      setVoteError(null);

      const previousStats = statsRef.current[planId] ?? EMPTY_SOCIAL_STATS;
      const previousVote = votesRef.current[planId] ?? null;

      const { nextStats, nextVote } = applyOptimisticVote(
        previousStats,
        previousVote,
        targetVote,
      );

      setStatsByPlan((prev) => ({
        ...prev,
        [planId]: nextStats,
      }));
      setUserVotes((prev) => {
        const copy = { ...prev };
        if (nextVote === null) {
          delete copy[planId];
        } else {
          copy[planId] = nextVote;
        }
        return copy;
      });

      try {
        if (nextVote === null) {
          await deletePlanVote(planId, user.id);
        } else {
          await upsertPlanVote(planId, user.id, nextVote);
        }
      } catch (err: unknown) {
        // Roll back optimistic state on failure
        setStatsByPlan((prev) => ({
          ...prev,
          [planId]: previousStats,
        }));
        setUserVotes((prev) => {
          const copy = { ...prev };
          if (previousVote === null) {
            delete copy[planId];
          } else {
            copy[planId] = previousVote;
          }
          return copy;
        });
        setVoteError(
          err instanceof Error ? err.message : 'Could not save your vote.',
        );
      } finally {
        inFlightVotesRef.current.delete(planId);
      }
    },
    [user, openAuthModal],
  );

  const adjustCommentCount = useCallback((planId: string, delta: number) => {
    setStatsByPlan((prev) => {
      const current = prev[planId] ?? EMPTY_SOCIAL_STATS;
      return {
        ...prev,
        [planId]: {
          ...current,
          commentsCount: Math.max(0, current.commentsCount + delta),
        },
      };
    });
  }, []);

  const clearVoteError = useCallback(() => {
    setVoteError(null);
  }, []);

  const value = useMemo<SocialContextValue>(
    () => ({
      statsByPlan,
      userVotes,
      loadingStats,
      voteError,
      getPlanStats,
      toggleVote,
      adjustCommentCount,
      refreshStats,
      clearVoteError,
    }),
    [
      statsByPlan,
      userVotes,
      loadingStats,
      voteError,
      getPlanStats,
      toggleVote,
      adjustCommentCount,
      refreshStats,
      clearVoteError,
    ],
  );

  return (
    <SocialContext.Provider value={value}>{children}</SocialContext.Provider>
  );
}

export function useSocial(): SocialContextValue {
  const ctx = useContext(SocialContext);
  if (!ctx) {
    throw new Error('useSocial must be used inside a SocialProvider');
  }
  return ctx;
}
