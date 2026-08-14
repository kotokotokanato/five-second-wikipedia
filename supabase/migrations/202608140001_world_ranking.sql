create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 12),
  total_points integer not null default 0 check (total_points >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  total_answers integer not null default 0 check (total_answers >= 0),
  total_correct integer not null default 0 check (total_correct >= 0),
  total_perfects integer not null default 0 check (total_perfects >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.season_scores (
  user_id uuid not null references auth.users(id) on delete cascade,
  season text not null check (season ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  points integer not null default 0 check (points >= 0),
  answers integer not null default 0 check (answers >= 0),
  correct integer not null default 0 check (correct >= 0),
  perfects integer not null default 0 check (perfects >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, season)
);

create table public.ranked_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  season text not null check (season ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  genre_id text not null,
  article jsonb not null,
  questions jsonb not null,
  status text not null default 'active' check (status in ('active', 'completed', 'expired')),
  question_count smallint not null default 3 check (question_count = 3),
  next_question_index smallint not null default 0 check (next_question_index between 0 and 3),
  correct_count smallint not null default 0 check (correct_count between 0 and 3),
  point_delta integer not null default 0,
  starting_rank integer,
  ending_rank integer,
  read_unlock_at timestamptz not null default (now() + interval '5 seconds'),
  expires_at timestamptz not null default (now() + interval '15 minutes'),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.ranked_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.ranked_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  question_index smallint not null check (question_index between 0 and 2),
  selected_option_id text not null,
  correct_option_id text not null,
  selected_answer text not null,
  correct_answer text not null,
  is_correct boolean not null,
  base_points integer not null,
  streak_bonus integer not null default 0,
  perfect_bonus integer not null default 0,
  total_delta integer not null,
  created_at timestamptz not null default now(),
  unique (session_id, question_index)
);

create index ranked_sessions_user_created_idx
  on public.ranked_sessions (user_id, created_at desc);
create index ranked_answers_user_created_idx
  on public.ranked_answers (user_id, created_at desc);
create index season_scores_ranking_idx
  on public.season_scores (season, points desc, correct desc, perfects desc, best_streak desc, updated_at asc);

alter table public.player_profiles enable row level security;
alter table public.season_scores enable row level security;
alter table public.ranked_sessions enable row level security;
alter table public.ranked_answers enable row level security;

create policy "players can read their own profile"
  on public.player_profiles for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "players can read their own season score"
  on public.season_scores for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.player_profiles from anon, authenticated;
revoke all on public.season_scores from anon, authenticated;
revoke all on public.ranked_sessions from anon, authenticated;
revoke all on public.ranked_answers from anon, authenticated;
grant select on public.player_profiles to authenticated;
grant select on public.season_scores to authenticated;

create or replace function private.current_jst_season()
returns text
language sql
stable
set search_path = ''
as $$
  select to_char(timezone('Asia/Tokyo', now()), 'YYYY-MM');
$$;

create or replace function private.ensure_player(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.player_profiles (user_id, nickname)
  values (p_user_id, 'プレイヤー' || right(replace(p_user_id::text, '-', ''), 4))
  on conflict (user_id) do nothing;

  insert into public.season_scores (user_id, season)
  values (p_user_id, private.current_jst_season())
  on conflict (user_id, season) do nothing;
end;
$$;

create or replace function private.player_rank(p_user_id uuid, p_season text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select ranked.position::integer
  from (
    select
      scores.user_id,
      row_number() over (
        order by
          scores.points desc,
          case when scores.answers = 0 then 0
            else scores.correct::numeric / scores.answers end desc,
          scores.perfects desc,
          scores.best_streak desc,
          scores.updated_at asc,
          scores.user_id asc
      ) as position
    from public.season_scores as scores
    where scores.season = p_season
  ) as ranked
  where ranked.user_id = p_user_id;
$$;

create or replace function private.profile_json(p_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'user_id', profile.user_id,
    'nickname', profile.nickname,
    'total_points', profile.total_points,
    'current_streak', profile.current_streak,
    'best_streak', profile.best_streak,
    'total_answers', profile.total_answers,
    'total_correct', profile.total_correct,
    'total_perfects', profile.total_perfects
  )
  from public.player_profiles as profile
  where profile.user_id = p_user_id;
$$;

create or replace function private.season_json(p_user_id uuid, p_season text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'season', score.season,
    'points', score.points,
    'answers', score.answers,
    'correct', score.correct,
    'perfects', score.perfects,
    'best_streak', score.best_streak,
    'rank', private.player_rank(p_user_id, p_season)
  )
  from public.season_scores as score
  where score.user_id = p_user_id and score.season = p_season;
$$;

create or replace function public.create_ranked_session(
  p_user_id uuid,
  p_genre_id text,
  p_article jsonb,
  p_questions jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_season text := private.current_jst_season();
  v_daily_count integer;
  v_recent_starts integer;
  v_session_id uuid;
  v_rank integer;
begin
  if p_user_id is null or jsonb_typeof(p_questions) <> 'array' or jsonb_array_length(p_questions) <> 3 then
    raise exception using errcode = '22023', message = 'INVALID_SESSION_PAYLOAD';
  end if;

  perform private.ensure_player(p_user_id);

  select count(*) into v_recent_starts
  from public.ranked_sessions
  where user_id = p_user_id and created_at > now() - interval '1 minute';
  if v_recent_starts >= 6 then
    raise exception using errcode = 'P0001', message = 'RATE_LIMIT';
  end if;

  select count(*) into v_daily_count
  from public.ranked_answers
  where user_id = p_user_id
    and timezone('Asia/Tokyo', created_at)::date = timezone('Asia/Tokyo', now())::date;

  if v_daily_count + 3 > 30 then
    return jsonb_build_object(
      'practice_mode', true,
      'reason', 'daily-limit',
      'remaining_questions', 0,
      'profile', private.profile_json(p_user_id),
      'season', private.season_json(p_user_id, v_season)
    );
  end if;

  update public.ranked_sessions
  set status = 'expired'
  where user_id = p_user_id and status = 'active';

  v_rank := private.player_rank(p_user_id, v_season);

  insert into public.ranked_sessions (
    user_id, season, genre_id, article, questions, starting_rank
  ) values (
    p_user_id, v_season, left(p_genre_id, 32), p_article, p_questions, v_rank
  ) returning id into v_session_id;

  return jsonb_build_object(
    'practice_mode', false,
    'session_id', v_session_id,
    'remaining_questions', greatest(0, 30 - v_daily_count),
    'profile', private.profile_json(p_user_id),
    'season', private.season_json(p_user_id, v_season)
  );
end;
$$;

create or replace function public.submit_ranked_answer(
  p_session_id uuid,
  p_question_index integer,
  p_selected_option_id text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_session public.ranked_sessions%rowtype;
  v_profile public.player_profiles%rowtype;
  v_existing public.ranked_answers%rowtype;
  v_question jsonb;
  v_correct_option_id text;
  v_selected_answer text;
  v_correct_answer text;
  v_is_correct boolean;
  v_base_points integer;
  v_streak_bonus integer := 0;
  v_perfect_bonus integer := 0;
  v_total_delta integer;
  v_next_streak integer;
  v_next_correct integer;
  v_completed boolean;
  v_remaining integer;
  v_rank integer;
  v_rank_change integer := 0;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'AUTH_REQUIRED';
  end if;

  select * into v_session
  from public.ranked_sessions
  where id = p_session_id and user_id = v_user_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'SESSION_NOT_FOUND';
  end if;

  select * into v_existing
  from public.ranked_answers
  where session_id = p_session_id and question_index = p_question_index;

  if found then
    v_rank := private.player_rank(v_user_id, v_session.season);
    return jsonb_build_object(
      'question_index', v_existing.question_index,
      'selected_option_id', v_existing.selected_option_id,
      'selected_answer', v_existing.selected_answer,
      'correct_option_id', v_existing.correct_option_id,
      'correct_answer', v_existing.correct_answer,
      'is_correct', v_existing.is_correct,
      'base_points', v_existing.base_points,
      'streak_bonus', v_existing.streak_bonus,
      'perfect_bonus', v_existing.perfect_bonus,
      'total_delta', v_existing.total_delta,
      'session_point_delta', v_session.point_delta,
      'session_completed', v_session.status = 'completed',
      'remaining_questions', greatest(0, 30 - (
        select count(*) from public.ranked_answers
        where user_id = v_user_id
          and timezone('Asia/Tokyo', created_at)::date = timezone('Asia/Tokyo', now())::date
      )),
      'profile', private.profile_json(v_user_id),
      'season', private.season_json(v_user_id, v_session.season),
      'rank_change', case when v_session.ending_rank is null or v_session.starting_rank is null
        then 0 else v_session.starting_rank - v_session.ending_rank end,
      'idempotent', true
    );
  end if;

  if v_session.status <> 'active' or v_session.expires_at <= now() then
    update public.ranked_sessions set status = 'expired'
    where id = p_session_id and status = 'active';
    raise exception using errcode = 'P0001', message = 'SESSION_EXPIRED';
  end if;
  if now() < v_session.read_unlock_at then
    raise exception using errcode = 'P0001', message = 'READING_TIME_NOT_FINISHED';
  end if;
  if p_question_index <> v_session.next_question_index or p_question_index not between 0 and 2 then
    raise exception using errcode = '22023', message = 'INVALID_QUESTION_ORDER';
  end if;

  v_question := v_session.questions -> p_question_index;
  v_correct_option_id := v_question ->> 'correctOptionId';
  select option ->> 'text' into v_selected_answer
  from jsonb_array_elements(v_question -> 'options') as option
  where option ->> 'id' = p_selected_option_id;
  select option ->> 'text' into v_correct_answer
  from jsonb_array_elements(v_question -> 'options') as option
  where option ->> 'id' = v_correct_option_id;

  if v_selected_answer is null or v_correct_answer is null then
    raise exception using errcode = '22023', message = 'INVALID_OPTION';
  end if;

  select * into v_profile
  from public.player_profiles
  where user_id = v_user_id
  for update;

  v_is_correct := p_selected_option_id = v_correct_option_id;
  v_base_points := case when v_is_correct then 100 else -30 end;
  v_next_streak := case when v_is_correct then v_profile.current_streak + 1 else 0 end;
  if v_is_correct and v_next_streak % 5 = 0 then v_streak_bonus := 50; end if;
  v_next_correct := v_session.correct_count + case when v_is_correct then 1 else 0 end;
  v_completed := p_question_index = 2;
  if v_completed and v_next_correct = 3 then v_perfect_bonus := 100; end if;
  v_total_delta := v_base_points + v_streak_bonus + v_perfect_bonus;

  insert into public.ranked_answers (
    session_id, user_id, question_index, selected_option_id, correct_option_id,
    selected_answer, correct_answer, is_correct, base_points, streak_bonus,
    perfect_bonus, total_delta
  ) values (
    p_session_id, v_user_id, p_question_index, p_selected_option_id, v_correct_option_id,
    v_selected_answer, v_correct_answer, v_is_correct, v_base_points, v_streak_bonus,
    v_perfect_bonus, v_total_delta
  );

  update public.player_profiles
  set
    total_points = greatest(0, total_points + v_total_delta),
    current_streak = v_next_streak,
    best_streak = greatest(best_streak, v_next_streak),
    total_answers = total_answers + 1,
    total_correct = total_correct + case when v_is_correct then 1 else 0 end,
    total_perfects = total_perfects + case when v_perfect_bonus > 0 then 1 else 0 end,
    updated_at = now()
  where user_id = v_user_id;

  update public.season_scores
  set
    points = greatest(0, points + v_total_delta),
    answers = answers + 1,
    correct = correct + case when v_is_correct then 1 else 0 end,
    perfects = perfects + case when v_perfect_bonus > 0 then 1 else 0 end,
    best_streak = greatest(best_streak, v_next_streak),
    updated_at = now()
  where user_id = v_user_id and season = v_session.season;

  update public.ranked_sessions
  set
    next_question_index = next_question_index + 1,
    correct_count = v_next_correct,
    point_delta = point_delta + v_total_delta,
    status = case when v_completed then 'completed' else status end,
    completed_at = case when v_completed then now() else completed_at end
  where id = p_session_id;

  v_rank := private.player_rank(v_user_id, v_session.season);
  if v_completed then
    update public.ranked_sessions set ending_rank = v_rank where id = p_session_id;
    if v_session.starting_rank is not null then v_rank_change := v_session.starting_rank - v_rank; end if;
  end if;

  select greatest(0, 30 - count(*)) into v_remaining
  from public.ranked_answers
  where user_id = v_user_id
    and timezone('Asia/Tokyo', created_at)::date = timezone('Asia/Tokyo', now())::date;

  return jsonb_build_object(
    'question_index', p_question_index,
    'selected_option_id', p_selected_option_id,
    'selected_answer', v_selected_answer,
    'correct_option_id', v_correct_option_id,
    'correct_answer', v_correct_answer,
    'is_correct', v_is_correct,
    'base_points', v_base_points,
    'streak_bonus', v_streak_bonus,
    'perfect_bonus', v_perfect_bonus,
    'total_delta', v_total_delta,
    'session_point_delta', v_session.point_delta + v_total_delta,
    'session_completed', v_completed,
    'remaining_questions', v_remaining,
    'profile', private.profile_json(v_user_id),
    'season', private.season_json(v_user_id, v_session.season),
    'rank_change', v_rank_change,
    'idempotent', false
  );
end;
$$;

create or replace function public.get_world_leaderboard(
  p_user_id uuid,
  p_season text default null,
  p_limit integer default 100
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with requested as (
    select coalesce(p_season, private.current_jst_season()) as season
  ), ranked as (
    select
      row_number() over (
        order by
          score.points desc,
          case when score.answers = 0 then 0 else score.correct::numeric / score.answers end desc,
          score.perfects desc,
          score.best_streak desc,
          score.updated_at asc,
          score.user_id asc
      )::integer as rank,
      score.user_id,
      profile.nickname,
      score.points,
      case when score.answers = 0 then 0
        else round(score.correct::numeric * 100 / score.answers, 1) end as accuracy,
      score.perfects,
      score.best_streak
    from public.season_scores as score
    join public.player_profiles as profile on profile.user_id = score.user_id
    join requested on requested.season = score.season
  ), top_entries as (
    select * from ranked order by rank limit least(greatest(p_limit, 1), 100)
  )
  select jsonb_build_object(
    'season', requested.season,
    'entries', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', entry.rank,
        'user_id', entry.user_id,
        'nickname', entry.nickname,
        'points', entry.points,
        'accuracy', entry.accuracy,
        'perfects', entry.perfects,
        'best_streak', entry.best_streak,
        'is_self', entry.user_id = p_user_id
      ) order by entry.rank) from top_entries as entry
    ), '[]'::jsonb),
    'self', (
      select jsonb_build_object(
        'rank', self_entry.rank,
        'user_id', self_entry.user_id,
        'nickname', self_entry.nickname,
        'points', self_entry.points,
        'accuracy', self_entry.accuracy,
        'perfects', self_entry.perfects,
        'best_streak', self_entry.best_streak,
        'is_self', true
      ) from ranked as self_entry where self_entry.user_id = p_user_id
    )
  )
  from requested;
$$;

create or replace function public.get_ranked_result(p_user_id uuid, p_session_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_session public.ranked_sessions%rowtype;
begin
  select * into v_session from public.ranked_sessions
  where id = p_session_id and user_id = p_user_id and status = 'completed';
  if not found then raise exception using errcode = 'P0002', message = 'RESULT_NOT_FOUND'; end if;
  return jsonb_build_object(
    'session_point_delta', v_session.point_delta,
    'correct_count', v_session.correct_count,
    'profile', private.profile_json(p_user_id),
    'season', private.season_json(p_user_id, v_session.season),
    'rank_change', case when v_session.starting_rank is null or v_session.ending_rank is null
      then 0 else v_session.starting_rank - v_session.ending_rank end
  );
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.create_ranked_session(uuid, text, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.get_world_leaderboard(uuid, text, integer) from public, anon, authenticated;
revoke all on function public.get_ranked_result(uuid, uuid) from public, anon, authenticated;
revoke all on function public.submit_ranked_answer(uuid, integer, text) from public, anon;
grant execute on function public.create_ranked_session(uuid, text, jsonb, jsonb) to service_role;
grant execute on function public.get_world_leaderboard(uuid, text, integer) to service_role;
grant execute on function public.get_ranked_result(uuid, uuid) to service_role;
grant execute on function public.submit_ranked_answer(uuid, integer, text) to authenticated;
