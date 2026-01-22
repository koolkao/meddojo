-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================
-- PROFILES TABLE
-- ============================================
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text,
  role text default 'learner' check (role in ('learner', 'instructor', 'admin')),
  institution text,
  avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS
alter table public.profiles enable row level security;

-- Profiles policies
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Public profiles are viewable"
  on public.profiles for select
  using (true);

-- ============================================
-- SCENARIOS TABLE
-- ============================================
create table public.scenarios (
  id uuid primary key default uuid_generate_v4(),
  author_id uuid references public.profiles(id) on delete set null,
  title text not null,
  description text,
  patient_config jsonb not null,
  system_prompt text not null,
  scoring_criteria jsonb not null default '[]'::jsonb,
  available_actions jsonb not null default '[]'::jsonb,
  timeout_seconds int default 600,
  difficulty int default 3 check (difficulty between 1 and 5),
  tags text[] default '{}',
  learning_objectives text[] default '{}',
  is_published boolean default false,
  is_system boolean default false,
  version int default 1,
  parent_version_id uuid references public.scenarios(id) on delete set null,
  visibility text default 'private' check (visibility in ('public', 'link_only', 'private')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.scenarios enable row level security;

-- Scenarios policies
create policy "Anyone can view published public scenarios"
  on public.scenarios for select
  using (is_published = true and visibility = 'public');

create policy "Anyone can view link-only scenarios"
  on public.scenarios for select
  using (is_published = true and visibility = 'link_only');

create policy "Authors can view own scenarios"
  on public.scenarios for select
  using (auth.uid() = author_id);

create policy "Authors can insert own scenarios"
  on public.scenarios for insert
  with check (auth.uid() = author_id);

create policy "Authors can update own scenarios"
  on public.scenarios for update
  using (auth.uid() = author_id);

create policy "Authors can delete own unpublished scenarios"
  on public.scenarios for delete
  using (auth.uid() = author_id and is_published = false);

-- System scenarios viewable by all authenticated users
create policy "System scenarios viewable by all"
  on public.scenarios for select
  using (is_system = true);

-- ============================================
-- SESSIONS TABLE
-- ============================================
create table public.sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  scenario_id uuid references public.scenarios(id) on delete set null,
  started_at timestamptz default now(),
  ended_at timestamptz,
  outcome text check (outcome in ('completed', 'timeout', 'patient_left', 'user_ended')),
  transcript jsonb default '[]'::jsonb,
  criteria_met text[] default '{}',
  style_scores jsonb,
  total_score int,
  ai_feedback text,
  duration_seconds int
);

alter table public.sessions enable row level security;

-- Sessions policies
create policy "Users can view own sessions"
  on public.sessions for select
  using (auth.uid() = user_id);

create policy "Users can insert own sessions"
  on public.sessions for insert
  with check (auth.uid() = user_id);

create policy "Users can update own sessions"
  on public.sessions for update
  using (auth.uid() = user_id);

-- ============================================
-- LEADERBOARD TABLE
-- ============================================
create table public.leaderboard (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  scenario_id uuid references public.scenarios(id) on delete cascade not null,
  best_score int not null,
  attempts int default 1,
  avg_score numeric(5,2),
  updated_at timestamptz default now(),
  unique(user_id, scenario_id)
);

alter table public.leaderboard enable row level security;

-- Leaderboard policies
create policy "Anyone can view leaderboard"
  on public.leaderboard for select
  using (true);

create policy "Users can insert own leaderboard entries"
  on public.leaderboard for insert
  with check (auth.uid() = user_id);

create policy "Users can update own leaderboard entries"
  on public.leaderboard for update
  using (auth.uid() = user_id);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Function to handle new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', new.email));
  return new;
end;
$$ language plpgsql security definer;

-- Trigger for new user
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Function to update leaderboard after session
create or replace function public.update_leaderboard()
returns trigger as $$
begin
  -- Only update if session has a score
  if new.total_score is not null and new.scenario_id is not null then
    insert into public.leaderboard (user_id, scenario_id, best_score, attempts, avg_score)
    values (new.user_id, new.scenario_id, new.total_score, 1, new.total_score)
    on conflict (user_id, scenario_id) do update
    set
      best_score = greatest(leaderboard.best_score, new.total_score),
      attempts = leaderboard.attempts + 1,
      avg_score = ((leaderboard.avg_score * leaderboard.attempts) + new.total_score) / (leaderboard.attempts + 1),
      updated_at = now();
  end if;
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to update leaderboard when session ends
drop trigger if exists on_session_complete on public.sessions;
create trigger on_session_complete
  after update of total_score on public.sessions
  for each row
  when (old.total_score is null and new.total_score is not null)
  execute procedure public.update_leaderboard();

-- Function to update timestamps
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Triggers for updated_at
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.update_updated_at();

create trigger scenarios_updated_at
  before update on public.scenarios
  for each row execute procedure public.update_updated_at();

-- ============================================
-- INDEXES
-- ============================================
create index sessions_user_id_idx on public.sessions(user_id);
create index sessions_scenario_id_idx on public.sessions(scenario_id);
create index sessions_started_at_idx on public.sessions(started_at desc);
create index scenarios_published_idx on public.scenarios(is_published) where is_published = true;
create index scenarios_author_idx on public.scenarios(author_id);
create index scenarios_visibility_idx on public.scenarios(visibility);
create index leaderboard_scenario_score_idx on public.leaderboard(scenario_id, best_score desc);
