alter table public.phases enable row level security;
alter table public.tracks enable row level security;
alter table public.topics enable row level security;
alter table public.specializations enable row level security;
alter table public.achievements enable row level security;
alter table public.profiles enable row level security;
alter table public.user_specializations enable row level security;
alter table public.user_tasks enable row level security;
alter table public.daily_tasks enable row level security;
alter table public.study_sessions enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.user_achievements enable row level security;

-- Catalog is readable by the signed-in owner only (no public/anon access).
drop policy if exists "authenticated read phases" on public.phases;
drop policy if exists "authenticated read tracks" on public.tracks;
drop policy if exists "authenticated read topics" on public.topics;
drop policy if exists "authenticated read specializations" on public.specializations;
drop policy if exists "authenticated read achievements" on public.achievements;
drop policy if exists "owner read profile" on public.profiles;
drop policy if exists "owner update profile" on public.profiles;
drop policy if exists "owner insert profile" on public.profiles;
drop policy if exists "owner all user_specializations" on public.user_specializations;
drop policy if exists "owner all user_tasks" on public.user_tasks;
drop policy if exists "owner all daily_tasks" on public.daily_tasks;
drop policy if exists "owner all study_sessions" on public.study_sessions;
drop policy if exists "owner all xp_transactions" on public.xp_transactions;
drop policy if exists "owner all user_achievements" on public.user_achievements;

create policy "authenticated read phases" on public.phases
  for select to authenticated using (true);
create policy "authenticated read tracks" on public.tracks
  for select to authenticated using (true);
create policy "authenticated read topics" on public.topics
  for select to authenticated using (true);
create policy "authenticated read specializations" on public.specializations
  for select to authenticated using (true);
create policy "authenticated read achievements" on public.achievements
  for select to authenticated using (true);

create policy "owner read profile" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "owner update profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "owner insert profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

create policy "owner all user_specializations" on public.user_specializations
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "owner all user_tasks" on public.user_tasks
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "owner all daily_tasks" on public.daily_tasks
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "owner all study_sessions" on public.study_sessions
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "owner all xp_transactions" on public.xp_transactions
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "owner all user_achievements" on public.user_achievements
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
