import {
  EMPTY_SOCIAL_STATS,
  type PlanSocialStats,
  type VoteValue,
} from '../types/social';

export const MIN_COMMENT_LENGTH = 2;
export const MAX_COMMENT_LENGTH = 2000;

export interface OptimisticVoteResult {
  nextStats: PlanSocialStats;
  nextVote: VoteValue | null;
}

/**
 * Computes optimistic like/dislike totals and the user's resulting vote state
 * when clicking Like (1) or Dislike (-1). Clicking the active vote toggles it off.
 */
export function applyOptimisticVote(
  currentStats: PlanSocialStats | undefined,
  currentVote: VoteValue | null | undefined,
  targetVote: VoteValue,
): OptimisticVoteResult {
  const base = currentStats ?? EMPTY_SOCIAL_STATS;
  let likes = Math.max(0, base.likes);
  let dislikes = Math.max(0, base.dislikes);
  let nextVote: VoteValue | null = targetVote;

  if (currentVote === targetVote) {
    // Toggle off existing vote
    if (targetVote === 1) {
      likes = Math.max(0, likes - 1);
    } else {
      dislikes = Math.max(0, dislikes - 1);
    }
    nextVote = null;
  } else {
    // Remove previous opposite vote if switching
    if (currentVote === 1) {
      likes = Math.max(0, likes - 1);
    } else if (currentVote === -1) {
      dislikes = Math.max(0, dislikes - 1);
    }

    // Add new vote
    if (targetVote === 1) {
      likes += 1;
    } else {
      dislikes += 1;
    }
  }

  return {
    nextStats: {
      likes,
      dislikes,
      commentsCount: Math.max(0, base.commentsCount),
    },
    nextVote,
  };
}

export interface CommentValidationResult {
  valid: boolean;
  trimmed: string;
  error?: string;
}

export function validateCommentBody(raw: string): CommentValidationResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { valid: false, trimmed, error: 'Please write a comment before posting.' };
  }
  if (trimmed.length < MIN_COMMENT_LENGTH) {
    return {
      valid: false,
      trimmed,
      error: `Comment must be at least ${MIN_COMMENT_LENGTH} characters.`,
    };
  }
  if (trimmed.length > MAX_COMMENT_LENGTH) {
    return {
      valid: false,
      trimmed,
      error: `Comment cannot exceed ${MAX_COMMENT_LENGTH} characters.`,
    };
  }
  return { valid: true, trimmed };
}

export function formatRelativeTime(
  isoDate: string,
  now: Date = new Date(),
): string {
  const date = new Date(isoDate);
  const timestamp = date.getTime();
  if (!Number.isFinite(timestamp)) return '';

  const diffMs = now.getTime() - timestamp;
  const diffSeconds = Math.floor(diffMs / 1000);

  if (diffSeconds < 60) return 'Just now';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase();
}

export function computeNetScore(stats: PlanSocialStats | undefined): number {
  if (!stats) return 0;
  return stats.likes - stats.dislikes;
}
