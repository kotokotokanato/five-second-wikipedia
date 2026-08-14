create table private.ranked_start_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index ranked_start_attempts_user_created_idx
  on private.ranked_start_attempts (user_id, created_at desc);

revoke all on private.ranked_start_attempts from public, anon, authenticated;

create or replace function public.reserve_ranked_start(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recent_attempts integer;
  v_daily_attempts integer;
begin
  if p_user_id is null then
    raise exception using errcode = '22023', message = 'INVALID_REQUEST';
  end if;

  -- Serialize reservations for the same player so concurrent requests cannot
  -- pass the limit before an attempt is recorded.
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  delete from private.ranked_start_attempts
  where user_id = p_user_id and created_at < now() - interval '2 days';

  select count(*) into v_recent_attempts
  from private.ranked_start_attempts
  where user_id = p_user_id and created_at > now() - interval '1 minute';

  select count(*) into v_daily_attempts
  from private.ranked_start_attempts
  where user_id = p_user_id
    and timezone('Asia/Tokyo', created_at)::date = timezone('Asia/Tokyo', now())::date;

  if v_recent_attempts >= 4 or v_daily_attempts >= 12 then
    raise exception using errcode = 'P0001', message = 'RATE_LIMIT';
  end if;

  insert into private.ranked_start_attempts (user_id) values (p_user_id);
end;
$$;

revoke all on function public.reserve_ranked_start(uuid) from public, anon, authenticated;
grant execute on function public.reserve_ranked_start(uuid) to service_role;

-- Browser clients do not need direct table reads; all ranking access goes
-- through JWT-verified Edge Functions. Removing these policies reduces the
-- exposed Data API surface for anonymous players.
drop policy if exists "players can read their own profile" on public.player_profiles;
drop policy if exists "players can read their own season score" on public.season_scores;
revoke all on public.player_profiles from anon, authenticated;
revoke all on public.season_scores from anon, authenticated;
