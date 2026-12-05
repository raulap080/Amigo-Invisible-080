-- Lets the organizer see who has opened their envelope, never what was inside.
alter table public.participants add column opened_at timestamptz;
grant select (opened_at) on public.participants to authenticated;

create or replace function public.mark_opened(p_token text)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  if p_token is null or length(p_token) < 32 or length(p_token) > 200 then return; end if;
  update public.participants set opened_at = now()
  where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex') and recipient_id is not null and opened_at is null;
end;
$$;
revoke all on function public.mark_opened(text) from public;
grant execute on function public.mark_opened(text) to anon, authenticated;
