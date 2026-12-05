-- Gift hint card. Only reachable through the invite token functions.
alter table public.participants add column profile jsonb not null default '{}'::jsonb
  check (jsonb_typeof(profile) = 'object' and char_length(profile::text) <= 2000);

create or replace function public.save_profile(p_token text, p_profile jsonb)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  clean jsonb;
begin
  if p_token is null or length(p_token) < 32 or p_profile is null or jsonb_typeof(p_profile) <> 'object' then raise exception 'Invalid input'; end if;
  select coalesce(jsonb_object_agg(key, left(btrim(value), 120)), '{}'::jsonb) into clean
    from jsonb_each_text(p_profile)
    where key in ('size', 'color', 'snack', 'hobby', 'never') and btrim(value) <> '';
  update public.participants set profile = clean where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
  if not found then raise exception 'Invalid invite'; end if;
end;
$$;
revoke all on function public.save_profile(text, jsonb) from public;
grant execute on function public.save_profile(text, jsonb) to anon, authenticated;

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
    'participant', jsonb_build_object('name', person.name, 'wishlist', person.wishlist, 'profile', person.profile,
      'recipient', target.name, 'recipient_wishlist', target.wishlist, 'recipient_profile', target.profile)
  );
end;
$$;
