import { describe, expect, it } from 'vitest';
import {
  MAX_COMMENT_LENGTH,
  applyOptimisticVote,
  computeNetScore,
  formatRelativeTime,
  getInitials,
  validateCommentBody,
} from '../socialLogic';
import { hasAuthCallbackParams } from '../urlState';

describe('Social vote optimistic logic', () => {
  it('handles adding, toggling off, switching, and clamping votes', () => {
    // Add a like from empty
    const addedLike = applyOptimisticVote(undefined, null, 1);
    expect(addedLike.nextVote).toBe(1);
    expect(addedLike.nextStats).toEqual({
      likes: 1,
      dislikes: 0,
      commentsCount: 0,
    });

    // Toggle off active like
    const toggledOffLike = applyOptimisticVote(addedLike.nextStats, 1, 1);
    expect(toggledOffLike.nextVote).toBeNull();
    expect(toggledOffLike.nextStats).toEqual({
      likes: 0,
      dislikes: 0,
      commentsCount: 0,
    });

    // Add a dislike from empty
    const addedDislike = applyOptimisticVote(
      { likes: 4, dislikes: 1, commentsCount: 3 },
      null,
      -1,
    );
    expect(addedDislike.nextVote).toBe(-1);
    expect(addedDislike.nextStats).toEqual({
      likes: 4,
      dislikes: 2,
      commentsCount: 3,
    });

    // Toggle off active dislike
    const toggledOffDislike = applyOptimisticVote(
      addedDislike.nextStats,
      -1,
      -1,
    );
    expect(toggledOffDislike.nextVote).toBeNull();
    expect(toggledOffDislike.nextStats).toEqual({
      likes: 4,
      dislikes: 1,
      commentsCount: 3,
    });

    // Switch like -> dislike
    const switchedToDislike = applyOptimisticVote(
      { likes: 5, dislikes: 2, commentsCount: 1 },
      1,
      -1,
    );
    expect(switchedToDislike.nextVote).toBe(-1);
    expect(switchedToDislike.nextStats).toEqual({
      likes: 4,
      dislikes: 3,
      commentsCount: 1,
    });

    // Switch dislike -> like
    const switchedToLike = applyOptimisticVote(
      { likes: 4, dislikes: 3, commentsCount: 1 },
      -1,
      1,
    );
    expect(switchedToLike.nextVote).toBe(1);
    expect(switchedToLike.nextStats).toEqual({
      likes: 5,
      dislikes: 2,
      commentsCount: 1,
    });

    // Clamps counts >= 0 even if starting count is 0
    const clamped = applyOptimisticVote(
      { likes: 0, dislikes: 0, commentsCount: 0 },
      1,
      1,
    );
    expect(clamped.nextStats.likes).toBe(0);
    expect(clamped.nextStats.dislikes).toBe(0);
  });

  it('computes net score cleanly', () => {
    expect(computeNetScore(undefined)).toBe(0);
    expect(computeNetScore({ likes: 12, dislikes: 3, commentsCount: 4 })).toBe(
      9,
    );
    expect(computeNetScore({ likes: 1, dislikes: 5, commentsCount: 0 })).toBe(
      -4,
    );
  });
});

describe('Comment validation & formatting helpers', () => {
  it('validates comment length and trims whitespace', () => {
    expect(validateCommentBody('   ').valid).toBe(false);
    expect(validateCommentBody('a').valid).toBe(false);

    const valid = validateCommentBody('  Great hospital cover on Discovery!  ');
    expect(valid.valid).toBe(true);
    expect(valid.trimmed).toBe('Great hospital cover on Discovery!');

    const tooLong = validateCommentBody('x'.repeat(MAX_COMMENT_LENGTH + 1));
    expect(tooLong.valid).toBe(false);
  });

  it('formats relative timestamps cleanly', () => {
    const now = new Date('2026-12-07T12:00:00Z');
    expect(formatRelativeTime('2026-12-07T11:59:30Z', now)).toBe('Just now');
    expect(formatRelativeTime('2026-12-07T11:45:00Z', now)).toBe('15m ago');
    expect(formatRelativeTime('2026-12-07T09:00:00Z', now)).toBe('3h ago');
    expect(formatRelativeTime('2026-12-05T12:00:00Z', now)).toBe('2d ago');
    expect(formatRelativeTime('2026-11-01T12:00:00Z', now)).toContain('2026');
  });

  it('extracts user initials safely', () => {
    expect(getInitials('Johan Brits')).toBe('JB');
    expect(getInitials('Thabo')).toBe('TH');
    expect(getInitials('  ')).toBe('U');
    expect(getInitials('Anna Maria van Wyk')).toBe('AW');
  });
});

describe('OAuth callback URL protection', () => {
  it('detects Supabase PKCE and implicit OAuth callback parameters', () => {
    expect(hasAuthCallbackParams('?code=abc-123', '')).toBe(true);
    expect(
      hasAuthCallbackParams('?error=access_denied&error_description=Cancelled', ''),
    ).toBe(true);
    expect(hasAuthCallbackParams('', '#access_token=jwt&refresh_token=rt')).toBe(
      true,
    );
    expect(
      hasAuthCallbackParams('?plans=discovery-classic-saver&year=2027', ''),
    ).toBe(false);
    expect(hasAuthCallbackParams('', '')).toBe(false);
  });
});
