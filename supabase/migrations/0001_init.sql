-- SawmTrack cloud schema (Phase 7, not yet wired into the app).
-- Dates are stored as DATE (calendar dates, no timezone). Every table is protected by RLS.

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  created_at timestamptz not null default now()
);

create table public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'system' check (theme in ('light','dark','system')),
  language text not null default 'en',
  calendar_display text not null default 'gregorian',
  updated_at timestamptz not null default now()
);

create table public.fasting_categories (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  built_in boolean not null default false,
  primary key (user_id, id)
);

create table public.fasting_schedules (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  start_date date not null,
  start_day_type text not null check (start_day_type in ('fasting','rest')),
  schedule_type text not null default 'alternating' check (schedule_type = 'alternating'),
  is_active boolean not null default false,
  ended_on date,
  created_at timestamptz not null default now(),
  check (ended_on is null or ended_on >= start_date - 1)
);
-- At most one open schedule per user.
create unique index one_open_schedule on public.fasting_schedules(user_id) where ended_on is null;

create table public.fasting_records (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  category_id text not null,
  status text not null check (status in ('completed','missed')),
  notes text not null default '' check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date, category_id)
);

create table public.journal_entries (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  title text not null check (char_length(title) <= 120),
  content text not null check (char_length(content) between 1 and 5000),
  mood text not null default '',
  energy text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Row Level Security: each user can only touch their own rows.
do $$
declare t text;
begin
  foreach t in array array['profiles','user_settings','fasting_categories','fasting_schedules','fasting_records','journal_entries']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows select" on public.%I for select using (user_id = auth.uid())', t);
    execute format('create policy "own rows insert" on public.%I for insert with check (user_id = auth.uid())', t);
    execute format('create policy "own rows update" on public.%I for update using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('create policy "own rows delete" on public.%I for delete using (user_id = auth.uid())', t);
  end loop;
end $$;
