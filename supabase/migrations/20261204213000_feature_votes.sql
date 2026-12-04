-- Applied to project czwwqragxwvjynlhlagh on 2026-12-04 via the Supabase MCP (migration "feature_votes").
-- One "what should we build next?" vote per user (re-voting replaces it).
-- Private feedback to the developer; never shown to other users.
create table public.feature_votes (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  choice text not null check (char_length(choice) between 1 and 64),
  other_text text check (other_text is null or char_length(other_text) <= 500),
  app_version text check (app_version is null or char_length(app_version) <= 32),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.feature_votes is 'In-app "what should we build next?" votes. One row per user; the app upserts.';
alter table public.feature_votes enable row level security;
create policy "own vote select" on public.feature_votes for select to authenticated using (auth.uid() = user_id);
create policy "own vote insert" on public.feature_votes for insert to authenticated with check (auth.uid() = user_id);
create policy "own vote update" on public.feature_votes for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
