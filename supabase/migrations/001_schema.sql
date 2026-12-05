-- Sreevalli's Placement HQ — schema
create extension if not exists "pgcrypto";

create table if not exists public.phases (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  sort_order integer not null,
  created_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.phases(id) on delete cascade,
  slug text not null,
  name text not null,
  description text,
  sort_order integer not null,
  created_at timestamptz not null default now(),
  unique (phase_id, slug)
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references public.tracks(id) on delete cascade,
  title text not null,
  group_label text,
  default_difficulty text not null default 'normal'
    check (default_difficulty in ('normal', 'medium', 'hard')),
  sort_order integer not null,
  group_key text generated always as (coalesce(group_label, '')) stored,
  created_at timestamptz not null default now(),
  constraint topics_unique_in_group unique (track_id, group_key, title)
);

create table if not exists public.specializations (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null unique references public.tracks(id) on delete cascade,
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Sreevalli',
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_specializations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  specialization_id uuid not null references public.specializations(id) on delete cascade,
  role text not null check (role in ('primary', 'secondary')),
  created_at timestamptz not null default now(),
  unique (user_id, specialization_id),
  unique (user_id, role)
);

create table if not exists public.user_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  phase_id uuid references public.phases(id) on delete set null,
  track_id uuid references public.tracks(id) on delete set null,
  title text not null,
  description text,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'completed')),
  priority text not null default 'medium'
    check (priority in ('high', 'medium', 'low')),
  difficulty text not null default 'normal'
    check (difficulty in ('normal', 'medium', 'hard')),
  start_date date,
  deadline date,
  completion_date timestamptz,
  first_completed_at timestamptz,
  notes text,
  estimated_hours numeric(6, 2) default 0,
  actual_hours numeric(6, 2) default 0,
  is_custom boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, topic_id)
);

create table if not exists public.daily_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_date date not null,
  user_task_id uuid references public.user_tasks(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  title text not null,
  estimated_minutes integer not null default 60,
  actual_minutes integer not null default 0,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'completed')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_date date not null,
  minutes integer not null check (minutes >= 0),
  notes text,
  source text not null default 'manual' check (source in ('manual', 'daily', 'task')),
  related_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  reason text not null,
  source_type text not null check (source_type in ('topic', 'track', 'phase', 'achievement', 'custom')),
  source_id uuid,
  created_at timestamptz not null default now()
);

create unique index if not exists xp_transactions_unique_award
  on public.xp_transactions (user_id, source_type, source_id, reason)
  where source_id is not null;

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null,
  icon text not null default 'award'
);

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  earned_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

create index if not exists tracks_phase_id_idx on public.tracks (phase_id);
create index if not exists topics_track_id_idx on public.topics (track_id);
create index if not exists user_tasks_user_status_idx on public.user_tasks (user_id, status);
create index if not exists user_tasks_deadline_idx on public.user_tasks (user_id, deadline);
create index if not exists daily_tasks_user_date_idx on public.daily_tasks (user_id, task_date);
create index if not exists study_sessions_user_date_idx on public.study_sessions (user_id, session_date);
create unique index if not exists study_sessions_daily_related_idx
  on public.study_sessions (user_id, related_id)
  where source = 'daily' and related_id is not null;
create index if not exists xp_transactions_user_idx on public.xp_transactions (user_id, created_at desc);
create index if not exists user_achievements_user_idx on public.user_achievements (user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists user_tasks_updated_at on public.user_tasks;
create trigger user_tasks_updated_at
  before update on public.user_tasks
  for each row execute function public.set_updated_at();

drop trigger if exists daily_tasks_updated_at on public.daily_tasks;
create trigger daily_tasks_updated_at
  before update on public.daily_tasks
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', 'Sreevalli')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Blocks every account after the first. Create the owner in the Supabase dashboard, then leave public sign-up disabled.
create or replace function public.enforce_single_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from auth.users) >= 1 then
    raise exception 'Registration is closed. Placement HQ allows one owner account.';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_single_owner on auth.users;
create trigger enforce_single_owner
  before insert on auth.users
  for each row execute function public.enforce_single_owner();
