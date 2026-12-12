-- ATG Agent: Gemini API key kept in Supabase Vault, set from the journal admin panel.
-- (Applied to the live project on 2026-12-12.)
create or replace function public.admin_set_gemini_key(p_key text)
returns void language plpgsql security definer set search_path to '' as $$
declare sid uuid;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  p_key := btrim(coalesce(p_key, ''));
  if p_key !~ '^[A-Za-z0-9_.-]{20,200}$' then raise exception 'This does not look like a Gemini API key'; end if;
  select id into sid from vault.secrets where name = 'gemini_api_key';
  if sid is null then perform vault.create_secret(p_key, 'gemini_api_key', 'Google Gemini API key for the ATG voice agent');
  else perform vault.update_secret(sid, p_key); end if;
end $$;

create or replace function public.agent_gemini_key()
returns text language sql stable security definer set search_path to '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'gemini_api_key' limit 1;
$$;

create or replace function public.admin_gemini_status()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare k text; u timestamptz;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select decrypted_secret, updated_at into k, u from vault.decrypted_secrets where name = 'gemini_api_key' limit 1;
  return jsonb_build_object('key_set', k is not null, 'hint', case when k is null then null else '…' || right(k, 4) end, 'updated_at', u);
end $$;

revoke all on function public.admin_set_gemini_key(text) from public, anon;
revoke all on function public.admin_gemini_status() from public, anon;
revoke all on function public.agent_gemini_key() from public, anon, authenticated;
grant execute on function public.admin_set_gemini_key(text) to authenticated;
grant execute on function public.admin_gemini_status() to authenticated;
grant execute on function public.agent_gemini_key() to service_role;
