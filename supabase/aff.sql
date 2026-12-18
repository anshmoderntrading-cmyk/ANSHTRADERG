-- Bintex Partners (affiliate program): tables, commission triggers and functions.

create table if not exists bx_aff (
  id bigint primary key,
  email text not null unique check (length(email) <= 120),
  pass_hash text not null,
  name text check (length(name) <= 60),
  telegram text check (length(telegram) <= 40),
  program text not null default 'rev' check (program in ('rev', 'cpa')),
  ref_by bigint references bx_aff(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'suspended')),
  rate_override numeric check (rate_override is null or (rate_override >= 0 and rate_override <= 90)),
  cpa_amount numeric check (cpa_amount is null or (cpa_amount >= 0 and cpa_amount <= 1000)),
  fails int not null default 0,
  locked_until timestamptz,
  cc text, signup_ip text,
  created_at timestamptz not null default now(),
  last_login timestamptz
);
create table if not exists bx_aff_sess (
  token_hash text primary key,
  aff_id bigint not null references bx_aff(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create table if not exists bx_aff_links (
  id bigint primary key,
  aff_id bigint not null references bx_aff(id) on delete cascade,
  kind text not null default 'main' check (kind in ('main', 'register')),
  comment text check (length(comment) <= 60),
  created_at timestamptz not null default now()
);
create index if not exists bx_aff_links_aff on bx_aff_links(aff_id);
create table if not exists bx_aff_clicks (
  link_id bigint not null references bx_aff_links(id) on delete cascade,
  day date not null, cc text not null default '', n int not null default 0,
  primary key (link_id, day, cc)
);
create table if not exists bx_aff_earn (
  id bigserial primary key,
  aff_id bigint not null references bx_aff(id) on delete cascade,
  user_id bigint,
  kind text not null check (kind in ('rev', 'cpa', 'sub', 'adj')),
  ref text not null unique,
  base numeric not null default 0,
  rate numeric not null default 0,
  amount numeric(20,4) not null,
  created_at timestamptz not null default now()
);
create index if not exists bx_aff_earn_aff on bx_aff_earn(aff_id, created_at desc);
create table if not exists bx_aff_ftd (
  user_id bigint primary key,
  aff_id bigint not null,
  dep_id bigint, amount_usd numeric not null,
  at timestamptz not null default now()
);
create index if not exists bx_aff_ftd_aff on bx_aff_ftd(aff_id, at);
create table if not exists bx_aff_deps (
  dep_id bigint primary key, aff_id bigint not null, user_id bigint not null, amount_usd numeric not null,
  at timestamptz not null default now()
);
create index if not exists bx_aff_deps_aff on bx_aff_deps(aff_id, at);
create table if not exists bx_aff_payouts (
  id bigserial primary key,
  aff_id bigint not null references bx_aff(id) on delete cascade,
  amount numeric(20,2) not null check (amount > 0),
  net text not null check (net in ('usdt_trc20', 'usdt_bep20')),
  address text not null check (length(address) between 20 and 80),
  status text not null default 'pending' check (status in ('pending', 'paid', 'rejected')),
  txid text, reason text, decided_by text,
  created_at timestamptz not null default now(), decided_at timestamptz
);
create index if not exists bx_aff_payouts_st on bx_aff_payouts(status, id desc);
alter table bx_users add column if not exists aff_id bigint, add column if not exists aff_link bigint;
create index if not exists bx_users_aff on bx_users(aff_id, created_at) where aff_id is not null;
alter table bx_promos add column if not exists aff_id bigint;
alter table bx_aff enable row level security; alter table bx_aff_sess enable row level security; alter table bx_aff_links enable row level security;
alter table bx_aff_clicks enable row level security; alter table bx_aff_earn enable row level security; alter table bx_aff_ftd enable row level security;
alter table bx_aff_deps enable row level security; alter table bx_aff_payouts enable row level security;

-- programme settings (one place)
create or replace function bx_aff_cfg() returns jsonb language sql immutable as $$
  select jsonb_build_object(
    'levels', jsonb_build_array(
      jsonb_build_object('l', 1, 'from', 0, 'to', 14, 'rate', 50),
      jsonb_build_object('l', 2, 'from', 15, 'to', 49, 'rate', 55),
      jsonb_build_object('l', 3, 'from', 50, 'to', 99, 'rate', 60),
      jsonb_build_object('l', 4, 'from', 100, 'to', 199, 'rate', 65),
      jsonb_build_object('l', 5, 'from', 200, 'to', 399, 'rate', 70),
      jsonb_build_object('l', 6, 'from', 400, 'to', 699, 'rate', 75),
      jsonb_build_object('l', 7, 'from', 700, 'to', null, 'rate', 80)),
    'cpa', 25, 'cpa_min_dep', 20, 'sub_pct', 5, 'min_payout', 50)
$$;
-- deposits by this partner's traders in the current calendar month (UTC) and the level they give
create or replace function bx_aff_level(aid bigint) returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare n int; lv jsonb; o numeric;
begin
  select count(*) into n from bx_aff_deps where aff_id = aid and at >= date_trunc('month', now());
  select x.value into lv from jsonb_array_elements(bx_aff_cfg()->'levels') x where n >= (x.value->>'from')::int order by (x.value->>'from')::int desc limit 1;
  select rate_override into o from bx_aff where id = aid;
  return lv || jsonb_build_object('deps', n, 'rate', coalesce(o, (lv->>'rate')::numeric), 'custom', o is not null);
end $$;

-- commission on every settled live trade of a referred trader (RevShare)
create or replace function bx_aff_trade_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare a bx_aff; aid bigint; pl numeric; r numeric;
begin
  if new.acct <> 'live' or old.status <> 'open' or new.status not in ('win', 'loss') then return new; end if;
  select aff_id into aid from bx_users where id = new.user_id; if aid is null then return new; end if;
  select * into a from bx_aff where id = aid; if a.id is null or a.program <> 'rev' then return new; end if;
  pl := -coalesce(new.profit, 0) / bx_fx(new.cur);
  r := (bx_aff_level(aid)->>'rate')::numeric;
  insert into bx_aff_earn(aff_id, user_id, kind, ref, base, rate, amount) values (aid, new.user_id, 'rev', 'trade:' || new.id, round(pl, 4), r, round(pl * r / 100, 4)) on conflict (ref) do nothing;
  return new;
end $$;
drop trigger if exists bx_aff_trade on bx_trades;
create trigger bx_aff_trade after update of status on bx_trades for each row execute function bx_aff_trade_trg();

-- deposits: count for levels, first deposit (FTD), CPA
create or replace function bx_aff_dep_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare aid bigint; a bx_aff; usd numeric; c jsonb := bx_aff_cfg(); isfirst boolean;
begin
  if new.status <> 'approved' or (tg_op = 'UPDATE' and old.status = 'approved') or new.acct <> 'live' or new.method = 'bonus' then return new; end if;
  select aff_id into aid from bx_users where id = new.user_id; if aid is null then return new; end if;
  usd := round(new.amount / bx_fx(new.cur), 2);
  insert into bx_aff_deps(dep_id, aff_id, user_id, amount_usd) values (new.id, aid, new.user_id, usd) on conflict do nothing;
  isfirst := not exists (select 1 from bx_aff_ftd where user_id = new.user_id);
  if isfirst then
    insert into bx_aff_ftd(user_id, aff_id, dep_id, amount_usd) values (new.user_id, aid, new.id, usd);
    select * into a from bx_aff where id = aid;
    if a.program = 'cpa' and usd >= (c->>'cpa_min_dep')::numeric then
      insert into bx_aff_earn(aff_id, user_id, kind, ref, base, rate, amount) values (aid, new.user_id, 'cpa', 'ftd:' || new.user_id, usd, 0, coalesce(a.cpa_amount, (c->>'cpa')::numeric)) on conflict (ref) do nothing;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists bx_aff_dep on bx_deposits;
create trigger bx_aff_dep after insert or update of status on bx_deposits for each row execute function bx_aff_dep_trg();

-- sub-affiliate: the partner who invited another partner gets a share of everything that partner earns
create or replace function bx_aff_sub_trg() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare p bigint;
begin
  if new.kind in ('sub', 'adj') then return new; end if;
  select ref_by into p from bx_aff where id = new.aff_id; if p is null then return new; end if;
  insert into bx_aff_earn(aff_id, user_id, kind, ref, base, rate, amount) values (p, null, 'sub', 'sub:' || new.id, new.amount, (bx_aff_cfg()->>'sub_pct')::numeric, round(new.amount * (bx_aff_cfg()->>'sub_pct')::numeric / 100, 4)) on conflict (ref) do nothing;
  return new;
end $$;
drop trigger if exists bx_aff_sub on bx_aff_earn;
create trigger bx_aff_sub after insert on bx_aff_earn for each row execute function bx_aff_sub_trg();

-- sessions
create or replace function bx_aff_tok(tok text) returns bigint language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare aid bigint; h text := encode(digest(coalesce(tok, ''), 'sha256'), 'hex');
begin
  select s.aff_id into aid from bx_aff_sess s join bx_aff a on a.id = s.aff_id where s.token_hash = h and s.last_seen > now() - interval '30 days' and a.status = 'active';
  if aid is not null then update bx_aff_sess set last_seen = now() where token_hash = h and last_seen < now() - interval '1 minute'; end if;
  return aid;
end $$;
create or replace function bx_aff_new_sess(aid bigint) returns text language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare t text := encode(gen_random_bytes(32), 'hex');
begin
  insert into bx_aff_sess(token_hash, aff_id) values (encode(digest(t, 'sha256'), 'hex'), aid);
  delete from bx_aff_sess where aff_id = aid and token_hash not in (select token_hash from bx_aff_sess where aff_id = aid order by last_seen desc limit 10);
  update bx_aff set last_login = now() where id = aid;
  return t;
end $$;
create or replace function bx_aff_rid(lo bigint, span bigint, tbl text) returns bigint language plpgsql as $$
declare n bigint; hit boolean;
begin
  loop
    n := lo + floor(random() * span)::bigint;
    execute format('select exists(select 1 from %I where id = $1)', tbl) into hit using n;
    exit when not hit;
  end loop; return n;
end $$;

create or replace function bx_aff_signup(email text, pass text, name text, telegram text, program text, ref text) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare em text := lower(trim(coalesce(email, ''))); cc text := bx_geo_cc(); d text := bx_geo_denied(null, cc); ip text := bx_ip(); nid bigint; p bigint; t text;
begin
  if d is not null then insert into bx_geo_log(cc, action, ip) values (cc, 'aff_signup', ip); return bx_geo_err(d); end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' or length(em) > 120 then return jsonb_build_object('ok', false, 'error', 'Enter a valid email'); end if;
  if length(coalesce(pass, '')) < 8 then return jsonb_build_object('ok', false, 'error', 'Password must be at least 8 characters'); end if;
  if length(trim(coalesce(name, ''))) < 2 then return jsonb_build_object('ok', false, 'error', 'Enter your name'); end if;
  if program not in ('rev', 'cpa') then return jsonb_build_object('ok', false, 'error', 'Choose a programme'); end if;
  if exists (select 1 from bx_aff a where a.email = em) then return jsonb_build_object('ok', false, 'code', 'exists', 'error', 'A partner account with this email already exists. Log in instead.'); end if;
  if coalesce(ip, '') <> '' and (select count(*) from bx_aff where signup_ip = ip and created_at > now() - interval '1 day') >= 5 then
    return jsonb_build_object('ok', false, 'error', 'Too many new partner accounts from this network today.'); end if;
  if ref ~ '^\d{5,9}$' then select id into p from bx_aff where id = ref::bigint and status = 'active'; end if;
  nid := bx_aff_rid(100000, 899999, 'bx_aff');
  insert into bx_aff(id, email, pass_hash, name, telegram, program, ref_by, cc, signup_ip)
    values (nid, em, crypt(pass, gen_salt('bf', 8)), left(trim(name), 60), nullif(left(regexp_replace(coalesce(telegram, ''), '[^A-Za-z0-9_@]', '', 'g'), 40), ''), program, p, nullif(cc, ''), ip);
  insert into bx_aff_links(id, aff_id, kind, comment) values (bx_aff_rid(1000000, 8999999, 'bx_aff_links'), nid, 'main', 'Main link');
  t := bx_aff_new_sess(nid);
  return jsonb_build_object('ok', true, 'token', t);
end $$;

create or replace function bx_aff_login(email text, pass text) returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare a bx_aff; em text := lower(trim(coalesce(email, '')));
begin
  select * into a from bx_aff x where x.email = em;
  if a.id is null then perform pg_sleep(0.3); return jsonb_build_object('ok', false, 'error', 'Wrong email or password'); end if;
  if a.locked_until > now() then return jsonb_build_object('ok', false, 'error', 'Too many wrong tries. Try again in 15 minutes.'); end if;
  if a.pass_hash <> crypt(coalesce(pass, ''), a.pass_hash) then
    update bx_aff set fails = fails + 1, locked_until = case when fails + 1 >= 6 then now() + interval '15 minutes' end where id = a.id;
    return jsonb_build_object('ok', false, 'error', 'Wrong email or password'); end if;
  if a.status <> 'active' then return jsonb_build_object('ok', false, 'error', 'This partner account is suspended. Contact support.'); end if;
  update bx_aff set fails = 0, locked_until = null where id = a.id;
  return jsonb_build_object('ok', true, 'token', bx_aff_new_sess(a.id));
end $$;
create or replace function bx_aff_logout(tok text) returns jsonb language sql security definer set search_path to 'public', 'extensions' as $$
  delete from bx_aff_sess where token_hash = encode(digest(coalesce(tok, ''), 'sha256'), 'hex'); select jsonb_build_object('ok', true) $$;
create or replace function bx_aff_passwd(tok text, oldp text, newp text) returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare aid bigint := bx_aff_tok(tok); a bx_aff;
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  select * into a from bx_aff where id = aid;
  if a.pass_hash <> crypt(coalesce(oldp, ''), a.pass_hash) then return jsonb_build_object('ok', false, 'error', 'Current password is wrong'); end if;
  if length(coalesce(newp, '')) < 8 then return jsonb_build_object('ok', false, 'error', 'New password: 8+ characters'); end if;
  update bx_aff set pass_hash = crypt(newp, gen_salt('bf', 8)) where id = aid;
  delete from bx_aff_sess where aff_id = aid and token_hash <> encode(digest(tok, 'sha256'), 'hex');
  return jsonb_build_object('ok', true);
end $$;

-- balance = earned − requested payouts (pending or paid)
create or replace function bx_aff_balance(aid bigint) returns numeric language sql stable security definer set search_path to 'public' as $$
  select round(coalesce((select sum(amount) from bx_aff_earn where aff_id = aid), 0) - coalesce((select sum(amount) from bx_aff_payouts where aff_id = aid and status <> 'rejected'), 0), 2) $$;

create or replace function bx_aff_me(tok text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok); a bx_aff; m0 timestamptz := date_trunc('month', now());
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  select * into a from bx_aff where id = aid;
  return jsonb_build_object('ok', true, 'id', a.id, 'email', a.email, 'name', a.name, 'telegram', a.telegram, 'program', a.program, 'created', a.created_at,
    'balance', bx_aff_balance(aid), 'level', bx_aff_level(aid), 'cfg', bx_aff_cfg(), 'cpa', coalesce(a.cpa_amount, (bx_aff_cfg()->>'cpa')::numeric),
    'month', jsonb_build_object(
      'earned', coalesce((select round(sum(amount), 2) from bx_aff_earn where aff_id = aid and created_at >= m0), 0),
      'regs', (select count(*) from bx_users where aff_id = aid and created_at >= m0),
      'ftd', (select count(*) from bx_aff_ftd where aff_id = aid and at >= m0),
      'deps', (select count(*) from bx_aff_deps where aff_id = aid and at >= m0),
      'dep_sum', coalesce((select round(sum(amount_usd), 2) from bx_aff_deps where aff_id = aid and at >= m0), 0),
      'clicks', coalesce((select sum(c.n) from bx_aff_clicks c join bx_aff_links l on l.id = c.link_id where l.aff_id = aid and c.day >= m0::date), 0)),
    'total', jsonb_build_object('earned', coalesce((select round(sum(amount), 2) from bx_aff_earn where aff_id = aid), 0), 'paid', coalesce((select sum(amount) from bx_aff_payouts where aff_id = aid and status = 'paid'), 0),
      'regs', (select count(*) from bx_users where aff_id = aid), 'ftd', (select count(*) from bx_aff_ftd where aff_id = aid)));
end $$;

-- statistics: by = dates | traders | links | countries, for a date range (inclusive, UTC)
create or replace function bx_aff_stats(tok text, kind text, d0 date, d1 date) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok); t0 timestamptz; t1 timestamptz; res jsonb;
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  d0 := coalesce(d0, current_date - 29); d1 := coalesce(d1, current_date);
  if d1 < d0 or d1 - d0 > 400 then return jsonb_build_object('ok', false, 'error', 'Choose a range of up to 400 days'); end if;
  t0 := d0::timestamptz; t1 := (d1 + 1)::timestamptz;
  if kind = 'dates' then
    select coalesce(jsonb_agg(r order by r.k desc), '[]') into res from (
      select g::date k,
        coalesce((select sum(c.n) from bx_aff_clicks c join bx_aff_links l on l.id = c.link_id where l.aff_id = aid and c.day = g::date), 0) clicks,
        (select count(*) from bx_users u where u.aff_id = aid and u.created_at >= g and u.created_at < g + interval '1 day') regs,
        (select count(*) from bx_aff_ftd f where f.aff_id = aid and f.at >= g and f.at < g + interval '1 day') ftd,
        (select count(*) from bx_aff_deps x where x.aff_id = aid and x.at >= g and x.at < g + interval '1 day') deps,
        coalesce((select round(sum(amount_usd), 2) from bx_aff_deps x where x.aff_id = aid and x.at >= g and x.at < g + interval '1 day'), 0) dep_sum,
        coalesce((select round(sum(amount), 2) from bx_aff_earn e where e.aff_id = aid and e.created_at >= g and e.created_at < g + interval '1 day'), 0) earned
      from generate_series(t0, t1 - interval '1 day', interval '1 day') g) r;
  elsif kind = 'traders' then
    select coalesce(jsonb_agg(r order by r.reg desc), '[]') into res from (
      select u.id, u.created_at reg, upper(coalesce(u.country, u.last_cc)) cc, u.aff_link link,
        coalesce((select round(sum(amount_usd), 2) from bx_aff_deps x where x.user_id = u.id and x.aff_id = aid and x.at >= t0 and x.at < t1), 0) dep_sum,
        (select f.at from bx_aff_ftd f where f.user_id = u.id) ftd_at,
        coalesce((select round(sum(-coalesce(t.profit, 0) / bx_fx(t.cur)), 2) from bx_trades t where t.user_id = u.id and t.acct = 'live' and t.status in ('win', 'loss') and t.settled_at >= t0 and t.settled_at < t1), 0) pl,
        coalesce((select round(sum(e.amount), 2) from bx_aff_earn e where e.user_id = u.id and e.aff_id = aid and e.created_at >= t0 and e.created_at < t1), 0) earned
      from bx_users u where u.aff_id = aid order by u.created_at desc limit 500) r;
  elsif kind = 'links' then
    select coalesce(jsonb_agg(r order by r.id), '[]') into res from (
      select l.id, l.comment, l.kind,
        coalesce((select sum(c.n) from bx_aff_clicks c where c.link_id = l.id and c.day between d0 and d1), 0) clicks,
        (select count(*) from bx_users u where u.aff_link = l.id and u.created_at >= t0 and u.created_at < t1) regs,
        (select count(*) from bx_aff_ftd f join bx_users u on u.id = f.user_id where u.aff_link = l.id and f.at >= t0 and f.at < t1) ftd,
        coalesce((select round(sum(e.amount), 2) from bx_aff_earn e join bx_users u on u.id = e.user_id where u.aff_link = l.id and e.aff_id = aid and e.created_at >= t0 and e.created_at < t1), 0) earned
      from bx_aff_links l where l.aff_id = aid) r;
  elsif kind = 'countries' then
    select coalesce(jsonb_agg(r order by r.regs desc, r.clicks desc), '[]') into res from (
      select k.cc,
        coalesce((select sum(c.n) from bx_aff_clicks c join bx_aff_links l on l.id = c.link_id where l.aff_id = aid and c.cc = k.cc and c.day between d0 and d1), 0) clicks,
        (select count(*) from bx_users u where u.aff_id = aid and upper(coalesce(u.country, u.last_cc, '')) = k.cc and u.created_at >= t0 and u.created_at < t1) regs,
        (select count(*) from bx_aff_ftd f join bx_users u on u.id = f.user_id where f.aff_id = aid and upper(coalesce(u.country, u.last_cc, '')) = k.cc and f.at >= t0 and f.at < t1) ftd,
        coalesce((select round(sum(e.amount), 2) from bx_aff_earn e join bx_users u on u.id = e.user_id where e.aff_id = aid and upper(coalesce(u.country, u.last_cc, '')) = k.cc and e.created_at >= t0 and e.created_at < t1), 0) earned
      from (select distinct c.cc from bx_aff_clicks c join bx_aff_links l on l.id = c.link_id where l.aff_id = aid and c.day between d0 and d1
            union select distinct upper(coalesce(u.country, u.last_cc, '')) from bx_users u where u.aff_id = aid and u.created_at >= t0 and u.created_at < t1) k) r;
  else return jsonb_build_object('ok', false, 'error', 'Unknown view'); end if;
  return jsonb_build_object('ok', true, 'by', kind, 'from', d0, 'to', d1, 'rows', res);
end $$;

create or replace function bx_aff_links_list(tok text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok);
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  return jsonb_build_object('ok', true, 'links', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'kind', l.kind, 'comment', l.comment, 'created', l.created_at,
    'clicks', coalesce((select sum(n) from bx_aff_clicks c where c.link_id = l.id), 0), 'regs', (select count(*) from bx_users u where u.aff_link = l.id)) order by l.created_at desc) from bx_aff_links l where l.aff_id = aid), '[]'),
    'promos', coalesce((select jsonb_agg(jsonb_build_object('code', p.code, 'kind', p.kind, 'pct', p.pct, 'amount', p.amount, 'min_dep', p.min_dep, 'active', p.active, 'expires', p.expires_at,
      'uses', (select count(*) from bx_promo_uses x where x.code = p.code))) from bx_promos p where p.aff_id = aid), '[]'));
end $$;
create or replace function bx_aff_link_save(tok text, lid bigint, kind text, comment text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok); nid bigint;
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  if kind not in ('main', 'register') then return jsonb_build_object('ok', false, 'error', 'Choose a link type'); end if;
  comment := nullif(left(trim(coalesce(comment, '')), 60), '');
  if lid is not null then
    update bx_aff_links set kind = bx_aff_link_save.kind, comment = bx_aff_link_save.comment where id = lid and aff_id = aid;
    if not found then return jsonb_build_object('ok', false, 'error', 'Link not found'); end if;
    return jsonb_build_object('ok', true, 'id', lid);
  end if;
  if (select count(*) from bx_aff_links where aff_id = aid) >= 100 then return jsonb_build_object('ok', false, 'error', 'You can have up to 100 links'); end if;
  nid := bx_aff_rid(1000000, 8999999, 'bx_aff_links');
  insert into bx_aff_links(id, aff_id, kind, comment) values (nid, aid, kind, comment);
  return jsonb_build_object('ok', true, 'id', nid);
end $$;

create or replace function bx_aff_subs(tok text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok);
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  return jsonb_build_object('ok', true, 'pct', bx_aff_cfg()->'sub_pct', 'list', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'created', s.created_at,
      'email', regexp_replace(s.email, '^(.{2})[^@]*', '\1***'),
      'earned', coalesce((select round(sum(e.amount), 2) from bx_aff_earn e where e.aff_id = aid and e.kind = 'sub' and e.ref in (select 'sub:' || x.id from bx_aff_earn x where x.aff_id = s.id)), 0)) order by s.created_at desc)
    from bx_aff s where s.ref_by = aid), '[]'));
end $$;

create or replace function bx_aff_payouts(tok text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok);
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  return jsonb_build_object('ok', true, 'balance', bx_aff_balance(aid), 'min', bx_aff_cfg()->'min_payout', 'list', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'amount', amount, 'net', net, 'address', address, 'status', status, 'txid', txid, 'reason', reason, 'created', created_at, 'decided', decided_at) order by id desc) from bx_aff_payouts where aff_id = aid), '[]'));
end $$;
create or replace function bx_aff_payout_new(tok text, amount numeric, net text, address text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok); b numeric; a text := trim(coalesce(address, ''));
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  perform 1 from bx_aff where id = aid for update;
  if exists (select 1 from bx_aff_payouts where aff_id = aid and status = 'pending') then return jsonb_build_object('ok', false, 'error', 'You already have a payout waiting. Wait until it is paid.'); end if;
  if net not in ('usdt_trc20', 'usdt_bep20') then return jsonb_build_object('ok', false, 'error', 'Choose a network'); end if;
  if net = 'usdt_trc20' and a !~ '^T[1-9A-HJ-NP-Za-km-z]{33}$' then return jsonb_build_object('ok', false, 'error', 'Enter a valid TRON (TRC-20) address starting with T'); end if;
  if net = 'usdt_bep20' and a !~ '^0x[0-9a-fA-F]{40}$' then return jsonb_build_object('ok', false, 'error', 'Enter a valid BNB Chain (BEP-20) address starting with 0x'); end if;
  amount := round(coalesce(amount, 0), 2); b := bx_aff_balance(aid);
  if amount < (bx_aff_cfg()->>'min_payout')::numeric then return jsonb_build_object('ok', false, 'error', 'Minimum payout is $' || (bx_aff_cfg()->>'min_payout')); end if;
  if amount > b then return jsonb_build_object('ok', false, 'error', 'Not enough balance'); end if;
  insert into bx_aff_payouts(aff_id, amount, net, address) values (aid, amount, net, a);
  return jsonb_build_object('ok', true, 'balance', bx_aff_balance(aid));
end $$;

-- click on a partner link (called by the Bintex site, once per visitor session)
create or replace function bx_aff_click(link bigint) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare gcc text := coalesce(nullif(bx_geo_cc(), ''), '');
begin
  if not exists (select 1 from bx_aff_links l join bx_aff a on a.id = l.aff_id where l.id = link and a.status = 'active') then return jsonb_build_object('ok', false); end if;
  insert into bx_aff_clicks as k (link_id, day, cc, n) values (link, current_date, left(gcc, 2), 1) on conflict (link_id, day, cc) do update set n = k.n + 1;
  return jsonb_build_object('ok', true);
end $$;

-- admin
create or replace function bx_admin_aff_list(u text, p text, q text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare e jsonb := bx_admin_need(u, p, 'members'); qq text := lower(trim(coalesce(q, '')));
begin
  if e is not null then return e; end if;
  return jsonb_build_object('ok', true, 'pending', (select count(*) from bx_aff_payouts where status = 'pending'), 'list', coalesce((select jsonb_agg(x order by x.created desc) from (
    select a.id, a.email, a.name, a.telegram, a.program, a.status, a.ref_by, a.rate_override, a.cpa_amount, a.created_at created, a.cc,
      bx_aff_balance(a.id) balance, bx_aff_level(a.id) level,
      (select count(*) from bx_users x where x.aff_id = a.id) regs, (select count(*) from bx_aff_ftd f where f.aff_id = a.id) ftd,
      coalesce((select round(sum(amount), 2) from bx_aff_earn where aff_id = a.id), 0) earned,
      (select string_agg(code, ', ') from bx_promos where aff_id = a.id) promos
    from bx_aff a where qq = '' or a.email ilike '%' || qq || '%' or a.id::text = qq or coalesce(a.name, '') ilike '%' || qq || '%' order by a.created_at desc limit 200) x), '[]'));
end $$;
create or replace function bx_admin_aff_set(u text, p text, aid bigint, status text, rate numeric, cpa numeric, promo text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare e jsonb := bx_admin_need(u, p, 'members'); pc text := upper(trim(coalesce(promo, '')));
begin
  if e is not null then return e; end if;
  if status not in ('active', 'suspended') then return jsonb_build_object('ok', false, 'error', 'Bad status'); end if;
  if rate is not null and (rate < 0 or rate > 90) then return jsonb_build_object('ok', false, 'error', 'Rate must be 0–90%'); end if;
  update bx_aff set status = bx_admin_aff_set.status, rate_override = rate, cpa_amount = cpa where id = aid;
  if not found then return jsonb_build_object('ok', false, 'error', 'Partner not found'); end if;
  if status = 'suspended' then delete from bx_aff_sess where aff_id = aid; end if;
  if pc <> '' then
    update bx_promos set aff_id = aid where code = pc; if not found then return jsonb_build_object('ok', false, 'error', 'Promo code ' || pc || ' does not exist. Create it in Promo codes first.'); end if;
  end if;
  perform bx_admin_logit('partner settings', jsonb_build_object('aff', aid, 'status', status, 'rate', rate, 'cpa', cpa, 'promo', nullif(pc, '')), true);
  return jsonb_build_object('ok', true);
end $$;
create or replace function bx_admin_aff_payouts(u text, p text, filt text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare e jsonb := bx_admin_need(u, p, 'withdrawals');
begin
  if e is not null then return e; end if;
  return jsonb_build_object('ok', true, 'list', coalesce((select jsonb_agg(x order by x.id desc) from (
    select o.*, a.email, a.name, bx_aff_balance(a.id) balance from bx_aff_payouts o join bx_aff a on a.id = o.aff_id where filt = 'all' or o.status = filt order by o.id desc limit 200) x), '[]'));
end $$;
create or replace function bx_admin_aff_payout_decide(u text, p text, pid bigint, paid boolean, txid text, why text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare e jsonb := bx_admin_need(u, p, 'withdrawals'); o bx_aff_payouts; nm text;
begin
  if e is not null then return e; end if;
  select * into o from bx_aff_payouts where id = pid for update;
  if o.id is null or o.status <> 'pending' then return jsonb_build_object('ok', false, 'error', 'Already decided'); end if;
  if paid and length(trim(coalesce(txid, ''))) < 10 then return jsonb_build_object('ok', false, 'error', 'Paste the transaction ID (txid)'); end if;
  if not paid and length(trim(coalesce(why, ''))) < 3 then return jsonb_build_object('ok', false, 'error', 'Write the reason (the partner sees it)'); end if;
  select username into nm from bx_admin where id = current_setting('bx.aid')::int;
  update bx_aff_payouts set status = case when paid then 'paid' else 'rejected' end, txid = nullif(trim(coalesce(bx_admin_aff_payout_decide.txid, '')), ''), reason = nullif(trim(coalesce(why, '')), ''), decided_by = nm, decided_at = now() where id = pid;
  perform bx_admin_logit(case when paid then 'partner payout paid' else 'partner payout rejected' end, jsonb_build_object('payout', pid, 'aff', o.aff_id, 'amount', o.amount, 'txid', txid, 'why', why), true);
  return jsonb_build_object('ok', true);
end $$;

-- sign-up: also accept the partner link
drop function if exists public.bx_signup(text, text, text, text, text, text);
create or replace function public.bx_signup(email text, pass text, device text, promo text, pass_sha text default null, country text default null, aff text default null)
 returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare cc text := bx_geo_cc(); d text := bx_geo_denied(null, cc); r jsonb; ch text := upper(nullif(trim(coalesce(country, '')), '')); uid bigint; lk bx_aff_links; pa bigint;
begin
  if d is not null then insert into bx_geo_log(cc, action, ip) values (cc, 'signup', bx_ip()); return bx_geo_err(d); end if;
  if ch is not null and ch !~ '^[A-Z]{2}$' then return jsonb_build_object('ok', false, 'error', 'Choose your country'); end if;
  if ch is not null and exists (select 1 from bx_geo_block b where b.code = ch) then
    insert into bx_geo_log(cc, action, ip) values (ch, 'signup', bx_ip());
    return jsonb_build_object('ok', false, 'error', 'Bintex is not available in this country.'); end if;
  r := bx_signup_core(email, pass, device, promo, pass_sha);
  if coalesce((r->>'ok')::boolean, false) then
    uid := (r->'user'->>'id')::bigint;
    update bx_users set last_cc = cc, country = coalesce(ch, nullif(cc, '')) where id = uid;
    if aff ~ '^\d{7}$' then select l.* into lk from bx_aff_links l join bx_aff a on a.id = l.aff_id where l.id = aff::bigint and a.status = 'active' and a.email <> lower(trim(bx_signup.email)); end if;
    if lk.id is not null then update bx_users set aff_id = lk.aff_id, aff_link = lk.id where id = uid;
    elsif coalesce(promo, '') <> '' then
      select p.aff_id into pa from bx_promos p join bx_aff a on a.id = p.aff_id where p.code = upper(trim(promo)) and a.status = 'active' and a.email <> lower(trim(bx_signup.email));
      if pa is not null then update bx_users set aff_id = pa where id = uid; end if;
    end if;
  end if;
  return r;
end $f$;

-- who may call what
revoke execute on function bx_aff_cfg(), bx_aff_level(bigint), bx_aff_trade_trg(), bx_aff_dep_trg(), bx_aff_sub_trg(), bx_aff_tok(text), bx_aff_new_sess(bigint), bx_aff_rid(bigint, bigint, text), bx_aff_balance(bigint) from public, anon, authenticated;
grant execute on function bx_aff_signup(text, text, text, text, text, text), bx_aff_login(text, text), bx_aff_logout(text), bx_aff_passwd(text, text, text), bx_aff_me(text), bx_aff_stats(text, text, date, date),
  bx_aff_links_list(text), bx_aff_link_save(text, bigint, text, text), bx_aff_subs(text), bx_aff_payouts(text), bx_aff_payout_new(text, numeric, text, text), bx_aff_click(bigint),
  bx_admin_aff_list(text, text, text), bx_admin_aff_set(text, text, bigint, text, numeric, numeric, text), bx_admin_aff_payouts(text, text, text), bx_admin_aff_payout_decide(text, text, bigint, boolean, text, text),
  bx_signup(text, text, text, text, text, text, text) to anon, authenticated;

-- partner support tickets
create table if not exists bx_aff_tickets (
  id bigserial primary key, aff_id bigint not null references bx_aff(id) on delete cascade,
  subject text not null check (length(subject) between 3 and 80), msg text not null check (length(msg) between 5 and 2000),
  reply text, status text not null default 'open' check (status in ('open','answered','closed')),
  created_at timestamptz not null default now(), replied_at timestamptz);
alter table bx_aff_tickets enable row level security;
create or replace function bx_aff_ticket_new(tok text, subject text, msg text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok);
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  if length(trim(coalesce(subject,''))) < 3 or length(trim(coalesce(msg,''))) < 5 then return jsonb_build_object('ok', false, 'error', 'Write a subject and your message'); end if;
  if (select count(*) from bx_aff_tickets where aff_id = aid and status = 'open') >= 3 then return jsonb_build_object('ok', false, 'error', 'You have 3 open tickets. Wait for an answer first.'); end if;
  insert into bx_aff_tickets(aff_id, subject, msg) values (aid, left(trim(subject), 80), left(trim(msg), 2000));
  return jsonb_build_object('ok', true);
end $$;
create or replace function bx_aff_tickets(tok text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare aid bigint := bx_aff_tok(tok);
begin
  if aid is null then return jsonb_build_object('ok', false, 'code', 'gone', 'error', 'Session ended. Please log in again.'); end if;
  return jsonb_build_object('ok', true, 'list', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'subject', subject, 'msg', msg, 'reply', reply, 'status', status, 'created', created_at, 'replied', replied_at) order by id desc) from bx_aff_tickets where aff_id = aid), '[]'));
end $$;
create or replace function bx_admin_aff_tickets(u text, p text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare e jsonb := bx_admin_need(u, p, 'members');
begin
  if e is not null then return e; end if;
  return jsonb_build_object('ok', true, 'list', coalesce((select jsonb_agg(x order by x.status = 'open' desc, x.id desc) from (select t.*, a.email, a.name from bx_aff_tickets t join bx_aff a on a.id = t.aff_id order by t.id desc limit 200) x), '[]'));
end $$;
create or replace function bx_admin_aff_ticket_reply(u text, p text, tid bigint, reply text) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare e jsonb := bx_admin_need(u, p, 'members');
begin
  if e is not null then return e; end if;
  if length(trim(coalesce(reply,''))) < 2 then return jsonb_build_object('ok', false, 'error', 'Write the answer'); end if;
  update bx_aff_tickets set reply = left(trim(bx_admin_aff_ticket_reply.reply), 2000), status = 'answered', replied_at = now() where id = tid;
  if not found then return jsonb_build_object('ok', false, 'error', 'Ticket not found'); end if;
  perform bx_admin_logit('partner ticket answered', jsonb_build_object('ticket', tid), true);
  return jsonb_build_object('ok', true);
end $$;
grant execute on function bx_aff_ticket_new(text,text,text), bx_aff_tickets(text), bx_admin_aff_tickets(text,text), bx_admin_aff_ticket_reply(text,text,bigint,text) to anon, authenticated;

-- admin: reset a partner's password to a temporary one
create or replace function bx_admin_aff_reset(u text, p text, aid bigint) returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare e jsonb := bx_admin_need(u, p, 'members'); np text := 'P' || substr(encode(gen_random_bytes(9), 'hex'), 1, 11);
begin
  if e is not null then return e; end if;
  update bx_aff set pass_hash = crypt(np, gen_salt('bf', 8)), fails = 0, locked_until = null where id = aid;
  if not found then return jsonb_build_object('ok', false, 'error', 'Partner not found'); end if;
  delete from bx_aff_sess where aff_id = aid;
  perform bx_admin_logit('partner password reset', jsonb_build_object('aff', aid), true);
  return jsonb_build_object('ok', true, 'temp', np);
end $$;
grant execute on function bx_admin_aff_reset(text,text,bigint) to anon, authenticated;
