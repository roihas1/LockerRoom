-- Quarter marks for live games. Additive only: existing game_events rows keep period = null ("no quarter data").

alter table public.game_events
  add column if not exists period smallint null;

alter table public.game_events
  drop constraint if exists game_events_period_check;

alter table public.game_events
  add constraint game_events_period_check check (period is null or period between 1 and 7);

-- One row per period the scorer has ended: 1-4 are quarters, 5-7 are overtimes 1-3.
create table if not exists public.game_periods (
  game_id bigint not null references public.games (id) on delete cascade,
  period smallint not null check (period between 1 and 7),
  team_score integer not null check (team_score >= 0),
  opponent_score integer not null check (opponent_score >= 0),
  ended_at timestamptz not null default now(),
  primary key (game_id, period)
);

alter table public.game_periods enable row level security;

drop policy if exists game_periods_read on public.game_periods;
create policy game_periods_read on public.game_periods for select to anon, authenticated
  using (
    (select public.is_admin())
    or exists (select 1 from public.games g where g.id = game_id and g.is_published)
  );

drop policy if exists game_periods_admin_insert on public.game_periods;
create policy game_periods_admin_insert on public.game_periods for insert to authenticated
  with check ((select public.is_admin()));

drop policy if exists game_periods_admin_update on public.game_periods;
create policy game_periods_admin_update on public.game_periods for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists game_periods_admin_delete on public.game_periods;
create policy game_periods_admin_delete on public.game_periods for delete to authenticated
  using ((select public.is_admin()));

grant select on public.game_periods to anon, authenticated;
grant insert, update, delete on public.game_periods to authenticated;

-- Fans' pages listen for period changes too.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'game_periods'
  ) then
    alter publication supabase_realtime add table public.game_periods;
  end if;
end $$;
