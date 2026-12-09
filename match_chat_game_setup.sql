-- X's & O's: private messages and multiplayer Tic Tac Toe for mutual matches.
-- Run AFTER enable_multi_student.sql in the same Supabase project.
-- All message/game access is checked on the DATABASE (not just in JavaScript).
-- Safe to run again; existing messages and games are preserved.

create or replace function public.xos_are_matched(p_a uuid, p_b uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select p_a is not null and p_b is not null and p_a <> p_b
    and (select auth.uid()) in (p_a, p_b)
    and exists (
      select 1 from auth.users u
      join public.student_profiles p on p.id = u.id
      where u.id = p_a
        and u.email_confirmed_at is not null
        and lower(u.email) ~ '^g[0-9]{8}@atu[.]ie$'
        and p.is_visible is true and p.age >= 18
    )
    and exists (
      select 1 from auth.users u
      join public.student_profiles p on p.id = u.id
      where u.id = p_b
        and u.email_confirmed_at is not null
        and lower(u.email) ~ '^g[0-9]{8}@atu[.]ie$'
        and p.is_visible is true and p.age >= 18
    )
    and exists (
      select 1 from public.profile_actions a
      where a.actor_id = p_a and a.target_id = p_b and a.decision = 'like'
    )
    and exists (
      select 1 from public.profile_actions a
      where a.actor_id = p_b and a.target_id = p_a and a.decision = 'like'
    );
$$;
revoke all on function public.xos_are_matched(uuid, uuid) from public, anon;
grant execute on function public.xos_are_matched(uuid, uuid) to authenticated;

create table if not exists public.match_messages (
  id bigint generated always as identity primary key,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  constraint xos_messages_no_self check (sender_id <> recipient_id)
);
create index if not exists match_messages_sender_recipient_idx
  on public.match_messages(sender_id, recipient_id, created_at desc);
create index if not exists match_messages_recipient_sender_idx
  on public.match_messages(recipient_id, sender_id, created_at desc);
alter table public.match_messages enable row level security;
revoke all on public.match_messages from anon, authenticated;
grant select, insert on public.match_messages to authenticated;
drop policy if exists "XOS matched users read own messages" on public.match_messages;
create policy "XOS matched users read own messages"
  on public.match_messages for select to authenticated
  using (
    (select auth.uid()) in (sender_id, recipient_id)
    and public.xos_are_matched(sender_id, recipient_id)
  );
drop policy if exists "XOS matched users send messages" on public.match_messages;
create policy "XOS matched users send messages"
  on public.match_messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.xos_are_matched(sender_id, recipient_id)
  );

-- Player assignments are deterministic for every pair: smaller UUID = Player 1 (X).
-- Only approved RPCs can create/move/reset games, preventing out-of-turn moves.
create table if not exists public.match_games (
  player_one uuid not null references auth.users(id) on delete cascade,
  player_two uuid not null references auth.users(id) on delete cascade,
  board text not null default '.........' check (board ~ '^[XO.]{9}$'),
  next_turn uuid not null references auth.users(id),
  winner uuid references auth.users(id),
  is_draw boolean not null default false,
  game_number integer not null default 1 check (game_number >= 1),
  updated_at timestamptz not null default now(),
  primary key (player_one, player_two),
  constraint xos_game_order check (player_one < player_two)
);
alter table public.match_games enable row level security;
revoke all on public.match_games from anon, authenticated;
grant select on public.match_games to authenticated;
drop policy if exists "XOS matched users view their game" on public.match_games;
create policy "XOS matched users view their game"
  on public.match_games for select to authenticated
  using (public.xos_are_matched(player_one, player_two));

create or replace function public.get_or_create_match_game(p_other_id uuid)
returns table (
  player_one uuid, player_two uuid, board text,
  next_turn uuid, winner uuid, is_draw boolean,
  game_number integer, updated_at timestamptz
)
language plpgsql security definer set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_first uuid;
  v_second uuid;
begin
  if v_me is null or not public.xos_are_matched(v_me, p_other_id) then
    raise exception 'You can only play with an active mutual match';
  end if;
  v_first := least(v_me, p_other_id);
  v_second := greatest(v_me, p_other_id);

  insert into public.match_games (player_one, player_two, next_turn)
  values (v_first, v_second, v_first)
  on conflict (player_one, player_two) do nothing;

  return query
    select g.player_one, g.player_two, g.board, g.next_turn,
           g.winner, g.is_draw, g.game_number, g.updated_at
    from public.match_games g
    where g.player_one = v_first and g.player_two = v_second;
end;
$$;
revoke all on function public.get_or_create_match_game(uuid) from public, anon;
grant execute on function public.get_or_create_match_game(uuid) to authenticated;

create or replace function public.play_match_tic_tac_toe(p_other_id uuid, p_cell integer)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_first uuid;
  v_second uuid;
  v_game public.match_games%rowtype;
  v_symbol text;
  v_new_board text;
  v_won boolean := false;
  v_draw boolean := false;
  v_lines integer[][] := array[
    [1,2,3], [4,5,6], [7,8,9],
    [1,4,7], [2,5,8], [3,6,9],
    [1,5,9], [3,5,7]
  ];
  v_i integer;
begin
  if v_me is null or not public.xos_are_matched(v_me, p_other_id) then
    raise exception 'You can only play with an active mutual match';
  end if;
  if p_cell is null or p_cell < 0 or p_cell > 8 then
    raise exception 'Invalid square';
  end if;
  v_first := least(v_me, p_other_id);
  v_second := greatest(v_me, p_other_id);

  insert into public.match_games (player_one, player_two, next_turn)
  values (v_first, v_second, v_first)
  on conflict (player_one, player_two) do nothing;

  select * into v_game from public.match_games
  where player_one = v_first and player_two = v_second
  for update;

  if v_game.winner is not null or v_game.is_draw then
    raise exception 'This game has finished. Start a rematch.';
  end if;
  if v_game.next_turn <> v_me then
    raise exception 'Wait for your turn';
  end if;
  if substring(v_game.board from p_cell + 1 for 1) <> '.' then
    raise exception 'That square is already taken';
  end if;

  v_symbol := case when v_me = v_first then 'X' else 'O' end;
  v_new_board := overlay(v_game.board placing v_symbol from p_cell + 1 for 1);
  for v_i in 1..8 loop
    if substring(v_new_board from v_lines[v_i][1] for 1) = v_symbol
       and substring(v_new_board from v_lines[v_i][2] for 1) = v_symbol
       and substring(v_new_board from v_lines[v_i][3] for 1) = v_symbol then
      v_won := true;
      exit;
    end if;
  end loop;
  v_draw := not v_won and position('.' in v_new_board) = 0;

  update public.match_games
  set board = v_new_board,
      next_turn = case when v_me = v_first then v_second else v_first end,
      winner = case when v_won then v_me else null end,
      is_draw = v_draw,
      updated_at = now()
  where player_one = v_first and player_two = v_second;
end;
$$;
revoke all on function public.play_match_tic_tac_toe(uuid, integer) from public, anon;
grant execute on function public.play_match_tic_tac_toe(uuid, integer) to authenticated;

create or replace function public.reset_match_tic_tac_toe(p_other_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_updated integer;
begin
  if v_me is null or not public.xos_are_matched(v_me, p_other_id) then
    raise exception 'You can only restart a game with an active mutual match';
  end if;

  update public.match_games
  set board = '.........', next_turn = player_one,
      winner = null, is_draw = false,
      game_number = game_number + 1, updated_at = now()
  where player_one = least(v_me, p_other_id)
    and player_two = greatest(v_me, p_other_id)
    and (winner is not null or is_draw);
  get diagnostics v_updated = row_count;
  if v_updated = 0 then
    raise exception 'Finish the current game before starting a rematch';
  end if;
end;
$$;
revoke all on function public.reset_match_tic_tac_toe(uuid) from public, anon;
grant execute on function public.reset_match_tic_tac_toe(uuid) to authenticated;

-- Admin-only check in SQL Editor:
select count(*) as stored_messages from public.match_messages;
