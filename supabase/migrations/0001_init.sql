-- 日記アプリ：3 機能のテーブル。本人の行しか読み書きできない（RLS）

create table public.memos (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  body text not null,
  useful boolean not null default false,
  todo boolean not null default false,
  done boolean not null default false,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create table public.morning_pages (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  body text not null,
  updated_at timestamptz not null,
  primary key (user_id, date)
);

create table public.journal_entries (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  morning jsonb not null,
  evening jsonb not null,
  updated_at timestamptz not null,
  primary key (user_id, date)
);

alter table public.memos enable row level security;
alter table public.morning_pages enable row level security;
alter table public.journal_entries enable row level security;

create policy "own memos" on public.memos for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own morning pages" on public.morning_pages for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own journal entries" on public.journal_entries for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
