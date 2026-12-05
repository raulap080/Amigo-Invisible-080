-- Run after 202612040001_initial.sql. Keeps existing data.
begin;

-- Supabase grants broad table privileges by default: start from zero.
revoke all on public.games, public.participants, public.exclusions from anon, authenticated;
grant select, delete on public.games to authenticated;
-- token_hash and recipient_id are deliberately not readable or writable from the browser.
grant select (id, game_id, name, phone, wishlist, created_at) on public.participants to authenticated;
grant select, insert, delete on public.exclusions to authenticated;

-- Exclusions can only change while the draw is pending.
drop policy "Owners manage exclusions in their games" on public.exclusions;
create policy "Owners read exclusions" on public.exclusions for select to authenticated
  using (exists (select 1 from public.games g where g.id = game_id and g.owner_id = (select auth.uid())));
create policy "Owners add exclusions to drafts" on public.exclusions for insert to authenticated
  with check (exists (select 1 from public.games g where g.id = game_id and g.owner_id = (select auth.uid()) and g.status = 'draft'));
create policy "Owners remove exclusions from drafts" on public.exclusions for delete to authenticated
  using (exists (select 1 from public.games g where g.id = game_id and g.owner_id = (select auth.uid()) and g.status = 'draft'));

-- Creates the draw, its participants and their links in a single transaction.
create or replace function public.create_game(p_name text, p_budget numeric, p_reveal_date date, p_names text[])
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  clean text[];
  new_game uuid;
  person_name text;
  person_id uuid;
  token text;
  links jsonb := '[]'::jsonb;
begin
  if auth.uid() is null then raise exception 'Not authorized'; end if;
  select array_agg(btrim(n) order by i) into clean
    from unnest(p_names) with ordinality as u(n, i) where btrim(n) <> '';
  if coalesce(array_length(clean, 1), 0) < 2 or array_length(clean, 1) > 100 then raise exception 'Between 2 and 100 participants required'; end if;
  if (select count(distinct lower(n)) from unnest(clean) n) <> array_length(clean, 1) then raise exception 'Duplicate names'; end if;
  insert into public.games (owner_id, name, budget, reveal_date)
    values (auth.uid(), btrim(p_name), p_budget, p_reveal_date) returning id into new_game;
  foreach person_name in array clean loop
    token := encode(extensions.gen_random_bytes(32), 'hex');
    insert into public.participants (game_id, name, token_hash)
      values (new_game, person_name, encode(extensions.digest(token, 'sha256'), 'hex')) returning id into person_id;
    links := links || jsonb_build_object('id', person_id, 'name', person_name, 'token', token);
  end loop;
  return jsonb_build_object('game_id', new_game, 'links', links);
end;
$$;
revoke all on function public.create_game(text, numeric, date, text[]) from public, anon;
grant execute on function public.create_game(text, numeric, date, text[]) to authenticated;

-- A new link replaces the old one. Only before the draw, so it cannot be used to open someone's result.
create or replace function public.regenerate_invite(p_participant_id uuid)
returns text language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  game public.games%rowtype;
  token text;
begin
  select g.* into game from public.games g join public.participants p on p.game_id = g.id
    where p.id = p_participant_id for update of g;
  if game.id is null or auth.uid() is null or game.owner_id <> auth.uid() then raise exception 'Not authorized'; end if;
  if game.status <> 'draft' then raise exception 'Already drawn'; end if;
  token := encode(extensions.gen_random_bytes(32), 'hex');
  update public.participants set token_hash = encode(extensions.digest(token, 'sha256'), 'hex') where id = p_participant_id;
  return token;
end;
$$;
revoke all on function public.regenerate_invite(uuid) from public, anon;
grant execute on function public.regenerate_invite(uuid) to authenticated;

-- The giver now also sees the gift ideas of the person they drew.
create or replace function public.open_invite(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  person public.participants%rowtype;
  game public.games%rowtype;
  target public.participants%rowtype;
begin
  if p_token is null or length(p_token) < 32 or length(p_token) > 200 then return null; end if;
  select * into person from public.participants where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
  if person.id is null then return null; end if;
  select * into game from public.games where id = person.game_id;
  if person.recipient_id is not null then select * into target from public.participants where id = person.recipient_id; end if;
  return jsonb_build_object(
    'game', jsonb_build_object('name', game.name, 'budget', game.budget, 'reveal_date', game.reveal_date, 'status', game.status),
    'participant', jsonb_build_object('name', person.name, 'wishlist', person.wishlist, 'recipient', target.name, 'recipient_wishlist', target.wishlist)
  );
end;
$$;

commit;
