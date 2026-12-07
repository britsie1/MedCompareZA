import type { User } from '@supabase/supabase-js';
import type { PlanYear } from '../types/medicalAid';
import type {
  PlanComment,
  PlanSocialStats,
  UserProfile,
  VoteValue,
} from '../types/social';
import { supabase } from './supabase';

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.',
    );
  }
  return supabase;
}

export function extractUserProfile(user: User): UserProfile {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const appMeta = (user.app_metadata ?? {}) as Record<string, unknown>;

  const rawFullName =
    typeof meta.full_name === 'string'
      ? meta.full_name
      : typeof meta.name === 'string'
        ? meta.name
        : null;
  const emailPrefix = user.email ? user.email.split('@')[0] : null;
  const displayName =
    rawFullName?.trim() || emailPrefix?.trim() || 'Community Member';

  const rawAvatar =
    typeof meta.avatar_url === 'string'
      ? meta.avatar_url
      : typeof meta.picture === 'string'
        ? meta.picture
        : null;
  const avatarUrl = rawAvatar?.trim() || null;

  const provider =
    typeof appMeta.provider === 'string' ? appMeta.provider : null;

  return {
    id: user.id,
    displayName,
    avatarUrl,
    provider,
  };
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const client = requireSupabase();
  const profile = extractUserProfile(user);

  const { error } = await client.from('profiles').upsert(
    {
      id: profile.id,
      display_name: profile.displayName,
      avatar_url: profile.avatarUrl,
      provider: profile.provider,
    },
    { onConflict: 'id' },
  );

  if (error) {
    throw new Error(error.message);
  }

  return profile;
}

interface PlanSocialStatsRow {
  plan_id: string;
  likes_count: number | string | null;
  dislikes_count: number | string | null;
  comments_count: number | string | null;
}

export async function fetchAllPlanSocialStats(): Promise<
  Record<string, PlanSocialStats>
> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('get_plan_social_stats');
  if (error) {
    throw new Error(error.message);
  }

  const map: Record<string, PlanSocialStats> = {};
  for (const row of (data ?? []) as PlanSocialStatsRow[]) {
    if (!row.plan_id) continue;
    map[row.plan_id] = {
      likes: Number(row.likes_count ?? 0),
      dislikes: Number(row.dislikes_count ?? 0),
      commentsCount: Number(row.comments_count ?? 0),
    };
  }
  return map;
}

interface PlanVoteRow {
  plan_id: string;
  vote: number;
}

export async function fetchUserVotes(
  userId: string,
): Promise<Record<string, VoteValue>> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('plan_votes')
    .select('plan_id, vote')
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }

  const map: Record<string, VoteValue> = {};
  for (const row of (data ?? []) as PlanVoteRow[]) {
    if (row.vote === 1 || row.vote === -1) {
      map[row.plan_id] = row.vote;
    }
  }
  return map;
}

export async function upsertPlanVote(
  planId: string,
  userId: string,
  vote: VoteValue,
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('plan_votes').upsert(
    {
      plan_id: planId,
      user_id: userId,
      vote,
    },
    { onConflict: 'plan_id,user_id' },
  );

  if (error) {
    throw new Error(error.message);
  }
}

export async function deletePlanVote(
  planId: string,
  userId: string,
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('plan_votes')
    .delete()
    .eq('plan_id', planId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }
}

interface RawProfileJoin {
  display_name: string | null;
  avatar_url: string | null;
}

interface RawCommentRow {
  id: string;
  plan_id: string;
  user_id: string;
  body: string;
  plan_year: number | null;
  created_at: string;
  updated_at: string;
  profiles: RawProfileJoin | RawProfileJoin[] | null;
}

function mapCommentRow(row: RawCommentRow): PlanComment {
  const profileObj = Array.isArray(row.profiles)
    ? (row.profiles[0] ?? null)
    : row.profiles;

  const parsedYear: PlanYear | null =
    row.plan_year === 2026 || row.plan_year === 2027 ? row.plan_year : null;

  return {
    id: row.id,
    planId: row.plan_id,
    userId: row.user_id,
    body: row.body,
    planYear: parsedYear,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    authorName: profileObj?.display_name?.trim() || 'Community Member',
    authorAvatarUrl: profileObj?.avatar_url?.trim() || null,
  };
}

export async function fetchPlanComments(
  planId: string,
): Promise<PlanComment[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('plan_comments')
    .select(
      'id, plan_id, user_id, body, plan_year, created_at, updated_at, profiles(display_name, avatar_url)',
    )
    .eq('plan_id', planId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as unknown as RawCommentRow[]).map(mapCommentRow);
}

export async function createPlanComment(
  planId: string,
  userId: string,
  body: string,
  planYear: PlanYear | null,
): Promise<PlanComment> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('plan_comments')
    .insert({
      plan_id: planId,
      user_id: userId,
      body,
      plan_year: planYear,
    })
    .select(
      'id, plan_id, user_id, body, plan_year, created_at, updated_at, profiles(display_name, avatar_url)',
    )
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapCommentRow(data as unknown as RawCommentRow);
}

export async function updatePlanComment(
  commentId: string,
  userId: string,
  body: string,
): Promise<PlanComment> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('plan_comments')
    .update({ body })
    .eq('id', commentId)
    .eq('user_id', userId)
    .select(
      'id, plan_id, user_id, body, plan_year, created_at, updated_at, profiles(display_name, avatar_url)',
    )
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapCommentRow(data as unknown as RawCommentRow);
}

export async function deletePlanComment(
  commentId: string,
  userId: string,
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('plan_comments')
    .delete()
    .eq('id', commentId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message);
  }
}
