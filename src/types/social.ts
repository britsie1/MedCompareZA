import type { PlanYear } from './medicalAid';

export type VoteValue = 1 | -1;

export type OAuthProvider = 'google' | 'facebook';

export interface PlanSocialStats {
  likes: number;
  dislikes: number;
  commentsCount: number;
}

export const EMPTY_SOCIAL_STATS: PlanSocialStats = {
  likes: 0,
  dislikes: 0,
  commentsCount: 0,
};

export interface UserProfile {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  provider: string | null;
}

export interface PlanComment {
  id: string;
  planId: string;
  userId: string;
  body: string;
  planYear: PlanYear | null;
  createdAt: string;
  updatedAt: string;
  authorName: string;
  authorAvatarUrl: string | null;
}
