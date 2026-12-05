-- Launch alerts (app 1.1.0): state for the launch-alerts edge function.
-- Both tables are written and read only by that function (service role).
-- Row level security is on with no policies, so the app's keys cannot read
-- or write them.

-- The latest launch schedule from Launch Library 2 (one row).
create table if not exists public.launch_cache (
  id integer primary key check (id = 1),
  fetched_at timestamptz not null,
  launches jsonb not null
);

-- Which launch alerts were already sent, and for which T-0, so a launch is
-- alerted once per kind unless its time moves.
create table if not exists public.launch_alert_sends (
  user_id uuid not null references auth.users (id) on delete cascade,
  alert_key text not null,
  launch_id text not null,
  kind text not null check (kind in ('heads_up', 'final')),
  net_ms bigint not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, alert_key, launch_id, kind)
);

create index if not exists launch_alert_sends_sent_at_idx on public.launch_alert_sends (sent_at);

alter table public.launch_cache enable row level security;
alter table public.launch_alert_sends enable row level security;

revoke all on public.launch_cache from anon, authenticated;
revoke all on public.launch_alert_sends from anon, authenticated;
