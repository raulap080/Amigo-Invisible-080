-- Photos on the board, in private messages and in gift ideas. Stored small, reachable only through invite tokens.
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.participants(id) on delete cascade,
  message_id uuid references public.messages(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade, -- both null: gift-idea photo
  data text not null check (char_length(data) <= 400000 and data ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$'),
  created_at timestamptz not null default clock_timestamp()
);
create index photos_owner on public.photos(owner_id);
create index photos_message on public.photos(message_id);
create index photos_post on public.photos(post_id);
alter table public.photos enable row level security;
revoke all on public.photos from anon, authenticated;

create or replace function public.send_photo(p_token text, p_target text, p_body text, p_anonymous boolean, p_photo text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me public.participants%rowtype;
  thread uuid;
  new_message uuid;
  new_post uuid;
  clean text := coalesce(nullif(btrim(coalesce(p_body, '')), ''), '📷');
begin
  me := public._by_token(p_token);
  if me.id is null or p_photo is null or char_length(clean) > 500 or p_target is null or p_target not in ('recipient', 'santa', 'board', 'wish') then raise exception 'Invalid input'; end if;
  perform 1 from public.participants where id = me.id for update; -- serialises the limits below
  if (select count(*) from public.photos where owner_id = me.id) >= 40 then raise exception 'Photo limit reached'; end if;
  if p_target = 'wish' then
    if (select count(*) from public.photos where owner_id = me.id and message_id is null and post_id is null) >= 3 then raise exception 'Photo limit reached'; end if;
  elsif p_target = 'board' then
    if (select count(*) from public.posts where author_id = me.id and created_at > now() - interval '1 hour') >= 30 then raise exception 'Too many messages'; end if;
    insert into public.posts (game_id, author_id, anonymous, body) values (me.game_id, me.id, coalesce(p_anonymous, false), clean) returning id into new_post;
  else
    if p_target = 'recipient' then
      if me.recipient_id is not null then thread := me.id; end if;
    else
      select id into thread from public.participants where recipient_id = me.id;
    end if;
    if thread is null then raise exception 'Not drawn yet'; end if;
    if (select count(*) from public.messages where giver_id = thread and from_giver = (p_target = 'recipient') and created_at > now() - interval '1 hour') >= 30 then raise exception 'Too many messages'; end if;
    insert into public.messages (giver_id, from_giver, body) values (thread, p_target = 'recipient', clean) returning id into new_message;
  end if;
  insert into public.photos (owner_id, message_id, post_id, data) values (me.id, new_message, new_post, p_photo);
end;
$$;

-- Which photos this person may see. Owner ids are never returned.
create or replace function public.get_photo_index(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  me public.participants%rowtype;
  santa uuid;
begin
  me := public._by_token(p_token);
  if me.id is null then return null; end if;
  select id into santa from public.participants where recipient_id = me.id;
  return jsonb_build_object(
    'messages', coalesce((select jsonb_object_agg(f.message_id, f.id) from public.photos f join public.messages m on m.id = f.message_id where m.giver_id = me.id or m.giver_id = santa), '{}'::jsonb),
    'posts', coalesce((select jsonb_object_agg(f.post_id, f.id) from public.photos f join public.posts b on b.id = f.post_id where b.game_id = me.game_id), '{}'::jsonb),
    'wish', coalesce((select jsonb_agg(id order by created_at) from public.photos where owner_id = me.id and message_id is null and post_id is null), '[]'::jsonb),
    'recipient_wish', coalesce((select jsonb_agg(id order by created_at) from public.photos where owner_id = me.recipient_id and message_id is null and post_id is null), '[]'::jsonb));
end;
$$;

create or replace function public.get_photo(p_token text, p_photo uuid)
returns text language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  me public.participants%rowtype;
  santa uuid;
  result text;
begin
  me := public._by_token(p_token);
  if me.id is null then return null; end if;
  select id into santa from public.participants where recipient_id = me.id;
  select f.data into result from public.photos f
    left join public.messages m on m.id = f.message_id
    left join public.posts b on b.id = f.post_id
    where f.id = p_photo and (
      (f.message_id is null and f.post_id is null and (f.owner_id = me.id or f.owner_id = me.recipient_id))
      or m.giver_id = me.id or m.giver_id = santa
      or b.game_id = me.game_id);
  return result;
end;
$$;

create or replace function public.delete_wish_photo(p_token text, p_photo uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me public.participants%rowtype;
begin
  me := public._by_token(p_token);
  delete from public.photos where id = p_photo and owner_id = me.id and message_id is null and post_id is null;
  if not found then raise exception 'Not authorized'; end if;
end;
$$;

revoke all on function public.send_photo(text, text, text, boolean, text), public.get_photo_index(text), public.get_photo(text, uuid), public.delete_wish_photo(text, uuid) from public;
grant execute on function public.send_photo(text, text, text, boolean, text), public.get_photo_index(text), public.get_photo(text, uuid), public.delete_wish_photo(text, uuid) to anon, authenticated;
