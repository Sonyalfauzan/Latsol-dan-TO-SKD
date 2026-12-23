-- SKD CPNS 2026 — Skema Database & Row Level Security (Supabase / PostgreSQL)
-- Jalankan skrip ini di SQL Editor proyek Supabase Anda.

-- 1. Helper trigger untuk updated_at otomatis
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Profil peserta
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  target_agency text not null default '',
  category text not null default 'umum',
  weekly_goal integer not null default 5 check (weekly_goal between 1 and 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- 3. Riwayat pengerjaan (tidak pernah menimpa percobaan lama; session_id unik)
create table if not exists public.practice_sessions (
  session_id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  participant_id text,
  package_id text,
  mode text not null,
  practice_mode text,
  category text not null default 'umum',
  title text not null default '',
  file text,
  answer_file text,
  answers jsonb not null default '{}'::jsonb,
  score_summary jsonb not null default '{}'::jsonb,
  analysis jsonb,
  started_at timestamptz,
  completed_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_practice_sessions_user_completed
  on public.practice_sessions (user_id, completed_at desc);

create index if not exists idx_practice_sessions_user_package
  on public.practice_sessions (user_id, package_id);

drop trigger if exists trg_practice_sessions_updated_at on public.practice_sessions;
create trigger trg_practice_sessions_updated_at
  before update on public.practice_sessions
  for each row execute function public.handle_updated_at();

alter table public.practice_sessions enable row level security;

drop policy if exists "sessions_select_own" on public.practice_sessions;
create policy "sessions_select_own" on public.practice_sessions
  for select using (auth.uid() = user_id);

drop policy if exists "sessions_insert_own" on public.practice_sessions;
create policy "sessions_insert_own" on public.practice_sessions
  for insert with check (auth.uid() = user_id);

drop policy if exists "sessions_update_own" on public.practice_sessions;
create policy "sessions_update_own" on public.practice_sessions
  for update using (auth.uid() = user_id);

drop policy if exists "sessions_delete_own" on public.practice_sessions;
create policy "sessions_delete_own" on public.practice_sessions
  for delete using (auth.uid() = user_id);

-- 4. Sesi ujian yang sedang berlangsung (agar bisa dilanjutkan di perangkat lain)
create table if not exists public.active_exams (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_active_exams_updated_at on public.active_exams;
create trigger trg_active_exams_updated_at
  before update on public.active_exams
  for each row execute function public.handle_updated_at();

alter table public.active_exams enable row level security;

drop policy if exists "active_exams_all_own" on public.active_exams;
create policy "active_exams_all_own" on public.active_exams
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 5. Preferensi pengguna (tema, konfigurasi latihan kustom, dll.)
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'light',
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.handle_updated_at();

alter table public.user_preferences enable row level security;

drop policy if exists "prefs_all_own" on public.user_preferences;
create policy "prefs_all_own" on public.user_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
