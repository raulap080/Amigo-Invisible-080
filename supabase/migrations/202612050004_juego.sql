-- Anonymous messages, group board and secret challenges. Reachable only through invite-token functions.
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  giver_id uuid not null references public.participants(id) on delete cascade, -- identifies the giver/recipient thread
  from_giver boolean not null,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default clock_timestamp()
);
create index messages_giver on public.messages(giver_id, created_at);
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  author_id uuid not null references public.participants(id) on delete cascade,
  anonymous boolean not null default false,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default clock_timestamp()
);
create index posts_game on public.posts(game_id, created_at);
alter table public.messages enable row level security;
alter table public.posts enable row level security;
revoke all on public.messages, public.posts from anon, authenticated;

alter table public.participants
  add column challenge smallint,
  add column challenge_done boolean not null default false,
  add column challenge_swapped boolean not null default false;

create or replace function public._by_token(p_token text)
returns public.participants language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select * from public.participants
  where length(p_token) between 32 and 200 and token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
$$;
revoke all on function public._by_token(text) from public, anon, authenticated;

-- Picks one of 16 challenges, preferring those least used in the game.
create or replace function public._pick_challenge(p_game uuid, p_not smallint)
returns smallint language sql volatile security definer set search_path = public, pg_temp as $$
  select n::smallint from generate_series(0, 15) n
  where n is distinct from p_not
  order by (select count(*) from public.participants p where p.game_id = p_game and p.challenge = n), random()
  limit 1;
$$;
revoke all on function public._pick_challenge(uuid, smallint) from public, anon, authenticated;

create or replace function public.get_extras(p_token text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me public.participants%rowtype;
  santa uuid;
begin
  me := public._by_token(p_token);
  if me.id is null then return null; end if;
  if me.recipient_id is not null and me.challenge is null then
    perform 1 from public.games where id = me.game_id for update;
    update public.participants set challenge = public._pick_challenge(me.game_id, null) where id = me.id and challenge is null;
    me := public._by_token(p_token);
  end if;
  select id into santa from public.participants where recipient_id = me.id;
  -- Never return participant ids: they would reveal who the secret giver is.
  return jsonb_build_object(
    'drawn', me.recipient_id is not null,
    'to_recipient', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'mine', m.from_giver, 'body', m.body, 'at', m.created_at) order by m.created_at)
      from public.messages m where m.giver_id = me.id), '[]'::jsonb),
    'from_santa', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'mine', not m.from_giver, 'body', m.body, 'at', m.created_at) order by m.created_at)
      from public.messages m where m.giver_id = santa), '[]'::jsonb),
    'board', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'author', case when b.anonymous then null else a.name end, 'mine', b.author_id = me.id, 'body', b.body, 'at', b.created_at) order by b.created_at desc)
      from (select * from public.posts where game_id = me.game_id order by created_at desc limit 100) b join public.participants a on a.id = b.author_id), '[]'::jsonb),
    'challenge', case when me.challenge is null then null else jsonb_build_object('n', me.challenge, 'done', me.challenge_done, 'swapped', me.challenge_swapped) end,
    'challenges_done', (select count(*) from public.participants where game_id = me.game_id and challenge_done),
    'players', (select count(*) from public.participants where game_id = me.game_id)
  );
end;
$$;

create or replace function public.send_message(p_token text, p_thread text, p_body text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me public.participants%rowtype;
  thread uuid;
  clean text := btrim(coalesce(p_body, ''));
begin
  me := public._by_token(p_token);
  if me.id is null or char_length(clean) not between 1 and 500 or p_thread not in ('recipient', 'santa') then raise exception 'Invalid input'; end if;
  if p_thread = 'recipient' then
    if me.recipient_id is not null then thread := me.id; end if;
  else
    select id into thread from public.participants where recipient_id = me.id;
  end if;
  if thread is null then raise exception 'Not drawn yet'; end if;
  if (select count(*) from public.messages where giver_id = thread and from_giver = (p_thread = 'recipient') and created_at > now() - interval '1 hour') >= 30 then raise exception 'Too many messages'; end if;
  insert into public.messages (giver_id, from_giver, body) values (thread, p_thread = 'recipient', clean);
end;
$$;

create or replace function public.add_post(p_token text, p_body text, p_anonymous boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me public.participants%rowtype;
  clean text := btrim(coalesce(p_body, ''));
begin
  me := public._by_token(p_token);
  if me.id is null or char_length(clean) not between 1 and 500 then raise exception 'Invalid input'; end if;
  if (select count(*) from public.posts where author_id = me.id and created_at > now() - interval '1 hour') >= 30 then raise exception 'Too many messages'; end if;
  insert into public.posts (game_id, author_id, anonymous, body) values (me.game_id, me.id, coalesce(p_anonymous, false), clean);
end;
$$;

create or replace function public.delete_post(p_token text, p_post uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me public.participants%rowtype;
begin
  me := public._by_token(p_token);
  delete from public.posts where id = p_post and author_id = me.id;
  if not found then raise exception 'Not authorized'; end if;
end;
$$;

create or replace function public.update_challenge(p_token text, p_action text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me public.participants%rowtype;
begin
  me := public._by_token(p_token);
  if me.id is null or me.challenge is null then raise exception 'Invalid input'; end if;
  if p_action in ('done', 'undo') then
    update public.participants set challenge_done = (p_action = 'done') where id = me.id;
  elsif p_action = 'swap' then
    perform 1 from public.games where id = me.game_id for update;
    update public.participants set challenge = public._pick_challenge(me.game_id, challenge), challenge_swapped = true
      where id = me.id and not challenge_swapped and not challenge_done;
    if not found then raise exception 'Already swapped'; end if;
  else
    raise exception 'Invalid input';
  end if;
end;
$$;

revoke all on function public.get_extras(text), public.send_message(text, text, text), public.add_post(text, text, boolean), public.delete_post(text, uuid), public.update_challenge(text, text) from public;
grant execute on function public.get_extras(text), public.send_message(text, text, text), public.add_post(text, text, boolean), public.delete_post(text, uuid), public.update_challenge(text, text) to anon, authenticated;
