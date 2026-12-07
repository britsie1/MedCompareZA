-- MedCompare ZA — Social Features Schema (Supabase PostgreSQL)
-- Run this script in your Supabase Dashboard -> SQL Editor.
-- It is idempotent and safe to re-run.

-- 1. Public user profiles synced from Supabase Auth (Google / Facebook OAuth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Community Member',
  avatar_url text,
  provider text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
create policy "Public profiles are viewable by everyone"
  on public.profiles
  for select
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Per-plan likes / dislikes (1 = like, -1 = dislike)
create table if not exists public.plan_votes (
  plan_id text not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  vote smallint not null check (vote in (-1, 1)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);

create index if not exists idx_plan_votes_plan_id on public.plan_votes (plan_id);
create index if not exists idx_plan_votes_user_id on public.plan_votes (user_id);

alter table public.plan_votes enable row level security;

drop policy if exists "Users can view their own votes" on public.plan_votes;
create policy "Users can view their own votes"
  on public.plan_votes
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own votes" on public.plan_votes;
create policy "Users can insert their own votes"
  on public.plan_votes
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own votes" on public.plan_votes;
create policy "Users can update their own votes"
  on public.plan_votes
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own votes" on public.plan_votes;
create policy "Users can delete their own votes"
  on public.plan_votes
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. Per-plan comments
create table if not exists public.plan_comments (
  id uuid primary key default gen_random_uuid(),
  plan_id text not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) >= 2 and char_length(body) <= 2000),
  plan_year smallint check (plan_year in (2026, 2027)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_plan_comments_plan_created
  on public.plan_comments (plan_id, created_at desc);
create index if not exists idx_plan_comments_user_id
  on public.plan_comments (user_id);

alter table public.plan_comments enable row level security;

drop policy if exists "Comments are viewable by everyone" on public.plan_comments;
create policy "Comments are viewable by everyone"
  on public.plan_comments
  for select
  using (true);

drop policy if exists "Authenticated users can create comments" on public.plan_comments;
create policy "Authenticated users can create comments"
  on public.plan_comments
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own comments" on public.plan_comments;
create policy "Users can update their own comments"
  on public.plan_comments
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own comments" on public.plan_comments;
create policy "Users can delete their own comments"
  on public.plan_comments
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 4. Shared updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_plan_votes_updated_at on public.plan_votes;
create trigger trg_plan_votes_updated_at
  before update on public.plan_votes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_plan_comments_updated_at on public.plan_comments;
create trigger trg_plan_comments_updated_at
  before update on public.plan_comments
  for each row execute function public.set_updated_at();

-- 5. Automatic profile sync on OAuth sign-up / login
create or replace function public.handle_auth_user_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  resolved_name text;
  resolved_avatar text;
  resolved_provider text;
begin
  resolved_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Community Member'
  );
  resolved_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), '')
  );
  resolved_provider := nullif(trim(new.raw_app_meta_data ->> 'provider'), '');

  insert into public.profiles (id, display_name, avatar_url, provider)
  values (new.id, resolved_name, resolved_avatar, resolved_provider)
  on conflict (id) do update
    set display_name = excluded.display_name,
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        provider = coalesce(excluded.provider, public.profiles.provider),
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_or_updated on auth.users;
create trigger on_auth_user_created_or_updated
  after insert or update on auth.users
  for each row execute function public.handle_auth_user_sync();

-- Backfill any existing auth users created before this trigger existed
insert into public.profiles (id, display_name, avatar_url, provider)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'Community Member'
  ),
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'picture'), '')
  ),
  nullif(trim(u.raw_app_meta_data ->> 'provider'), '')
from auth.users u
on conflict (id) do nothing;

-- 6. Public aggregate social stats RPC (keeps individual voter IDs private)
create or replace function public.get_plan_social_stats(target_plan_id text default null)
returns table (
  plan_id text,
  likes_count bigint,
  dislikes_count bigint,
  comments_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with vote_agg as (
    select
      v.plan_id,
      count(*) filter (where v.vote = 1)::bigint as likes_count,
      count(*) filter (where v.vote = -1)::bigint as dislikes_count
    from public.plan_votes v
    where target_plan_id is null or v.plan_id = target_plan_id
    group by v.plan_id
  ),
  comment_agg as (
    select
      c.plan_id,
      count(*)::bigint as comments_count
    from public.plan_comments c
    where target_plan_id is null or c.plan_id = target_plan_id
    group by c.plan_id
  )
  select
    coalesce(v.plan_id, c.plan_id) as plan_id,
    coalesce(v.likes_count, 0)::bigint as likes_count,
    coalesce(v.dislikes_count, 0)::bigint as dislikes_count,
    coalesce(c.comments_count, 0)::bigint as comments_count
  from vote_agg v
  full outer join comment_agg c on v.plan_id = c.plan_id;
$$;

-- 7. Role privileges (required alongside RLS policies in PostgreSQL)
grant usage on schema public to anon, authenticated, service_role;

grant select on table public.profiles to anon;
grant select, insert, update on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

grant select, insert, update, delete on table public.plan_votes to authenticated;
grant all on table public.plan_votes to service_role;

grant select on table public.plan_comments to anon;
grant select, insert, update, delete on table public.plan_comments to authenticated;
grant all on table public.plan_comments to service_role;

grant execute on function public.get_plan_social_stats(text) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
