-- NOT YET APPLIED (Dec 4): the Supabase MCP asked for confirmation because of the DROP and timed out.
-- Apply this, then delete this comment line.
-- Replace the never-shipped feature_votes table (0 rows) with an open idea box.
drop table if exists public.feature_votes;

-- "Got an idea for ClearNight?" free-text submissions from Settings > Feedback.
-- Private feedback to the developer; never shown to other users.
create table public.feature_ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  idea text not null check (char_length(btrim(idea)) between 1 and 1000),
  app_version text check (app_version is null or char_length(app_version) <= 32),
  created_at timestamptz not null default now()
);
comment on table public.feature_ideas is 'In-app idea submissions from Settings > Feedback. Insert-only for the submitting user.';
create index feature_ideas_created_at_idx on public.feature_ideas (created_at desc);
alter table public.feature_ideas enable row level security;
create policy "own idea insert" on public.feature_ideas for insert to authenticated with check (auth.uid() = user_id);
create policy "own idea select" on public.feature_ideas for select to authenticated using (auth.uid() = user_id);
