-- Real-time "something new" pings. They carry no text and no sender, so they cannot reveal anyone.
-- Channel names are unguessable; the app reloads through the token functions when pinged.
create or replace function public.get_channels(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public, extensions, pg_temp as $$
declare
  me public.participants%rowtype;
begin
  me := public._by_token(p_token);
  if me.id is null then return null; end if;
  return jsonb_build_object(
    'personal', 'p-' || encode(extensions.digest('rt:' || me.token_hash, 'sha256'), 'hex'),
    'group', 'g-' || encode(extensions.digest('rt:' || me.game_id::text, 'sha256'), 'hex'));
end;
$$;
revoke all on function public.get_channels(text) from public;
grant execute on function public.get_channels(text) to anon, authenticated;

create or replace function public._ping_message()
returns trigger language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  hash text;
begin
  select token_hash into hash from public.participants
    where id = case when new.from_giver then (select recipient_id from public.participants where id = new.giver_id) else new.giver_id end;
  if hash is not null then
    perform realtime.send('{}'::jsonb, 'ping', 'p-' || encode(extensions.digest('rt:' || hash, 'sha256'), 'hex'), false);
  end if;
  return null;
exception when others then
  raise warning 'realtime ping failed: %', sqlerrm; -- never block the message itself
  return null;
end;
$$;

create or replace function public._ping_post()
returns trigger language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  perform realtime.send('{}'::jsonb, 'ping', 'g-' || encode(extensions.digest('rt:' || coalesce(new.game_id, old.game_id)::text, 'sha256'), 'hex'), false);
  return null;
exception when others then
  raise warning 'realtime ping failed: %', sqlerrm;
  return null;
end;
$$;
revoke all on function public._ping_message(), public._ping_post() from public, anon, authenticated;

create trigger messages_ping after insert on public.messages for each row execute function public._ping_message();
create trigger posts_ping after insert or delete on public.posts for each row execute function public._ping_post();
