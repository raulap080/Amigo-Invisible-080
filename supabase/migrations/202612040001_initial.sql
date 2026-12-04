-- Enable this migration in the Supabase SQL Editor. Never expose a service-role key in the browser.
create extension if not exists pgcrypto with schema extensions;

create table public.games (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  budget numeric(10,2) not null default 30 check (budget > 0),
  reveal_date date,
  status text not null default 'draft' check (status in ('draft','drawn')),
  created_at timestamptz not null default now()
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  phone text,
  token_hash text unique,
  recipient_id uuid,
  wishlist text not null default '' check (char_length(wishlist) <= 500),
  created_at timestamptz not null default now(),
  unique (id, game_id),
  constraint participant_recipient_same_game foreign key (recipient_id, game_id)
    references public.participants(id, game_id) deferrable initially deferred
);

create table public.exclusions (
  game_id uuid not null references public.games(id) on delete cascade,
  giver_id uuid not null,
  recipient_id uuid not null,
  primary key (game_id, giver_id, recipient_id),
  foreign key (giver_id, game_id) references public.participants(id, game_id) on delete cascade,
  foreign key (recipient_id, game_id) references public.participants(id, game_id) on delete cascade,
  check (giver_id <> recipient_id)
);

alter table public.games enable row level security;
alter table public.participants enable row level security;
alter table public.exclusions enable row level security;

create policy "Owners manage their games" on public.games for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Owners manage participants in their games" on public.participants for all to authenticated
  using (exists (select 1 from public.games g where g.id = game_id and g.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.games g where g.id = game_id and g.owner_id = (select auth.uid())));
create policy "Owners manage exclusions in their games" on public.exclusions for all to authenticated
  using (exists (select 1 from public.games g where g.id = game_id and g.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.games g where g.id = game_id and g.owner_id = (select auth.uid())));

grant select, insert, update, delete on public.games, public.participants, public.exclusions to authenticated;
grant usage on schema public to anon, authenticated;

-- Recursive randomized matching runs only inside PostgreSQL. Assignment rows are not returned to the browser.
create or replace function public._find_draw(p_game_id uuid, p_givers uuid[], p_index integer, p_used uuid[], p_pairs jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  giver uuid;
  candidate uuid;
  next_pairs jsonb;
begin
  if p_index > coalesce(array_length(p_givers, 1), 0) then return p_pairs; end if;
  giver := p_givers[p_index];
  for candidate in
    select p.id from public.participants p
    where p.game_id = p_game_id
      and not (p.id = any(p_used))
      and p.id <> giver
      and not exists (select 1 from public.exclusions e where e.game_id = p_game_id and e.giver_id = giver and e.recipient_id = p.id)
    order by random()
  loop
    next_pairs := public._find_draw(p_game_id, p_givers, p_index + 1, array_append(p_used, candidate), p_pairs || jsonb_build_object(giver::text, candidate::text));
    if next_pairs is not null then return next_pairs; end if;
  end loop;
  return null;
end;
$$;
revoke all on function public._find_draw(uuid, uuid[], integer, uuid[], jsonb) from public, anon, authenticated;

create or replace function public.draw_game(p_game_id uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  givers uuid[];
  pairs jsonb;
  owner uuid;
begin
  select owner_id into owner from public.games where id = p_game_id for update;
  if owner is null or owner <> auth.uid() then raise exception 'Not authorized'; end if;
  if exists (select 1 from public.games where id = p_game_id and status = 'drawn') then raise exception 'Already drawn'; end if;
  select array_agg(id order by random()) into givers from public.participants where game_id = p_game_id;
  if coalesce(array_length(givers, 1), 0) < 2 then raise exception 'At least two participants required'; end if;
  pairs := public._find_draw(p_game_id, givers, 1, array[]::uuid[], '{}'::jsonb);
  if pairs is null then raise exception 'No valid assignment satisfies these exclusions'; end if;
  update public.participants set recipient_id = (pairs ->> id::text)::uuid where game_id = p_game_id;
  update public.games set status = 'drawn' where id = p_game_id;
end;
$$;
revoke all on function public.draw_game(uuid) from public, anon;
grant execute on function public.draw_game(uuid) to authenticated;

-- Token lookups return only the current participant's own result. Tokens are SHA-256 hashed in storage.
create or replace function public.open_invite(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  person public.participants%rowtype;
  game public.games%rowtype;
  recipient_name text;
begin
  if p_token is null or length(p_token) < 32 or length(p_token) > 200 then return null; end if;
  select * into person from public.participants where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
  if person.id is null then return null; end if;
  select * into game from public.games where id = person.game_id;
  if person.recipient_id is not null then select name into recipient_name from public.participants where id = person.recipient_id; end if;
  return jsonb_build_object(
    'game', jsonb_build_object('name', game.name, 'budget', game.budget, 'reveal_date', game.reveal_date, 'status', game.status),
    'participant', jsonb_build_object('name', person.name, 'wishlist', person.wishlist, 'recipient', recipient_name)
  );
end;
$$;
revoke all on function public.open_invite(text) from public;
grant execute on function public.open_invite(text) to anon, authenticated;

create or replace function public.save_wishlist(p_token text, p_wishlist text)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  if p_token is null or length(p_token) < 32 or p_wishlist is null or length(p_wishlist) > 500 then raise exception 'Invalid input'; end if;
  update public.participants set wishlist = p_wishlist
  where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
  if not found then raise exception 'Invalid invite'; end if;
end;
$$;
revoke all on function public.save_wishlist(text, text) from public;
grant execute on function public.save_wishlist(text, text) to anon, authenticated;

-- Prevent direct anonymous access; participant data is accessed only through the two narrow RPCs above.
