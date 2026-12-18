-- Bintex Partners v2: saved wallets + monthly levels (current level / next month level)

create table if not exists bx_aff_wallets (
  id bigserial primary key,
  aff_id bigint not null references bx_aff(id) on delete cascade,
  net text not null check (net in ('usdt_trc20', 'usdt_bep20')),
  address text not null check (length(address) between 20 and 80),
  label text check (length(label) <= 30),
  created_at timestamptz not null default now(),
  unique (aff_id, net, address)
);
alter table bx_aff_wallets enable row level security;

create or replace function bx_aff_addr_err(net text, a text) returns text language sql immutable as $$
  select case
    when net = 'usdt_trc20' and a !~ '^T[1-9A-HJ-NP-Za-km-z]{33}$' then 'Enter a valid TRON (TRC-20) address starting with T'
    when net = 'usdt_bep20' and a !~ '^0x[0-9a-fA-F]{40}$' then 'Enter a valid BNB Chain (BEP-20) address starting with 0x'
    when net not in ('usdt_trc20', 'usdt_bep20') then 'Choose a network' end $$;

-- level for a number of deposits
create or replace function bx_aff_lv_for(n int) returns jsonb language sql immutable as $$
  select x.value from jsonb_array_elements(bx_aff_cfg()->'levels') x where n >= (x.value->>'from')::int order by (x.value->>'from')::int desc limit 1 $$;

-- current level = the better of: level earned last month, level reached so far this month.
-- next month level = level from this month's deposits.
create or replace function bx_aff_level(aid bigint) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare n int; pn int; cur jsonb; nxt jsonb; prv jsonb; o numeric; m0 timestamptz := date_trunc('month', now());
begin
  select count(*) into n from bx_aff_deps where aff_id = aid and at >= m0;
  select count(*) into pn from bx_aff_deps where aff_id = aid and at >= m0 - interval '1 month' and at < m0;
  prv := bx_aff_lv_for(pn); nxt := bx_aff_lv_for(n);
  cur := case when (prv->>'l')::int >= (nxt->>'l')::int then prv else nxt end;
  select rate_override into o from bx_aff where id = aid;
  return cur || jsonb_build_object('deps', n, 'prev_deps', pn, 'next', nxt, 'base_rate', (cur->>'rate')::numeric, 'rate', coalesce(o, (cur->>'rate')::numeric), 'custom', o is not null);
end $$;
revoke execute on function bx_aff_level(bigint), bx_aff_lv_for(int), bx_aff_addr_err(text, text) from public, anon, authenticated;

create or replace function bx_aff_wallets(tok text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok);
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  return jsonb_build_object('ok', true, 'list', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'net', net, 'address', address, 'label', label, 'created', created_at) order by id) from bx_aff_wallets where aff_id = aid), '[]'));
end $$;
create or replace function bx_aff_wallet_save(tok text, wid bigint, net text, address text, label text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok); a text := trim(coalesce(address, '')); er text := bx_aff_addr_err(net, trim(coalesce(address, ''))); lb text := nullif(left(trim(coalesce(label, '')), 30), '');
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  if er is not null then return jsonb_build_object('ok', false, 'error', er); end if;
  if exists (select 1 from bx_aff_payouts where aff_id = aid and status = 'pending') and wid is not null then return jsonb_build_object('ok', false, 'error', 'You cannot change a wallet while a payout is waiting.'); end if;
  if exists (select 1 from bx_aff_wallets w where w.aff_id = aid and w.net = bx_aff_wallet_save.net and w.address = a and w.id is distinct from wid) then return jsonb_build_object('ok', false, 'error', 'This wallet is already saved'); end if;
  if wid is null then
    if (select count(*) from bx_aff_wallets where aff_id = aid) >= 5 then return jsonb_build_object('ok', false, 'error', 'You can save up to 5 wallets'); end if;
    insert into bx_aff_wallets(aff_id, net, address, label) values (aid, net, a, lb);
  else
    update bx_aff_wallets w set net = bx_aff_wallet_save.net, address = a, label = lb where w.id = wid and w.aff_id = aid;
    if not found then return jsonb_build_object('ok', false, 'error', 'Wallet not found'); end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;
create or replace function bx_aff_wallet_del(tok text, wid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok);
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  delete from bx_aff_wallets where id = wid and aff_id = aid;
  return jsonb_build_object('ok', true);
end $$;
-- payout to a saved wallet
create or replace function bx_aff_payout_wallet(tok text, amount numeric, wid bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok); w bx_aff_wallets;
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  select * into w from bx_aff_wallets where id = wid and aff_id = aid;
  if w.id is null then return jsonb_build_object('ok', false, 'error', 'Choose a wallet'); end if;
  return bx_aff_payout_new(tok, amount, w.net, w.address);
end $$;
grant execute on function bx_aff_wallets(text), bx_aff_wallet_save(text, bigint, text, text, text), bx_aff_wallet_del(text, bigint), bx_aff_payout_wallet(text, numeric, bigint) to anon, authenticated;
