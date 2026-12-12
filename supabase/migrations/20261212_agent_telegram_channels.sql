-- ATG Agent: Telegram channels the agent may post to (after the owner taps "Send").
-- (Applied to the live project on 2026-12-12.)
create table if not exists public.agent_tg_channels (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  chat text not null check (chat ~ '^(@[A-Za-z0-9_]{4,64}|-?[0-9]{5,20})$'),
  created_at timestamptz not null default now()
);
alter table public.agent_tg_channels enable row level security;
drop policy if exists "admins manage agent channels" on public.agent_tg_channels;
create policy "admins manage agent channels" on public.agent_tg_channels
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, insert, update, delete on public.agent_tg_channels to authenticated;

create or replace function public.admin_set_agent_tg_token(p_token text)
returns void language plpgsql security definer set search_path to '' as $$
declare sid uuid;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  p_token := btrim(coalesce(p_token, ''));
  if p_token !~ '^[0-9]{5,15}:[A-Za-z0-9_-]{30,60}$' then raise exception 'This does not look like a Telegram bot token'; end if;
  select id into sid from vault.secrets where name = 'agent_tg_token';
  if sid is null then perform vault.create_secret(p_token, 'agent_tg_token', 'Telegram bot token the ATG voice agent posts with');
  else perform vault.update_secret(sid, p_token); end if;
end $$;

create or replace function public.agent_tg_token()
returns text language sql stable security definer set search_path to '' as $$
  select coalesce(
    (select decrypted_secret from vault.decrypted_secrets where name = 'agent_tg_token' limit 1),
    (select decrypted_secret from vault.decrypted_secrets where name = 'tg_alert_token' limit 1));
$$;

create or replace function public.admin_agent_tg_status()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return jsonb_build_object(
    'own_token', exists (select 1 from vault.secrets where name = 'agent_tg_token'),
    'alert_token', exists (select 1 from vault.secrets where name = 'tg_alert_token'));
end $$;

revoke all on function public.admin_set_agent_tg_token(text) from public, anon;
revoke all on function public.admin_agent_tg_status() from public, anon;
revoke all on function public.agent_tg_token() from public, anon, authenticated;
grant execute on function public.admin_set_agent_tg_token(text) to authenticated;
grant execute on function public.admin_agent_tg_status() to authenticated;
grant execute on function public.agent_tg_token() to service_role;
