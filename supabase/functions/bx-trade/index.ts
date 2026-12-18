// bx-trade: opens and settles Bintex trades on the server. The price always comes from here, never from the browser.
const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

async function rpc(fn: string, args: Record<string, unknown>) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`);
  return r.json();
}
async function rest(path: string) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
}

// ---- OTC engine (same formula as assets/otc.js) ----
function seedOf(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; }
function h01(a: number, b: number) {
  let x = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b + 0x632be5ab) | 0, 0xc2b2ae35);
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15; x = Math.imul(x, 0x846ca68b); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
const OCT = [1, 3, 9, 30, 90, 300, 900, 3600, 14400, 57600];
const AMP = OCT.map((s) => Math.sqrt(s) * (s < 2 ? 0.35 : s < 10 ? 2.2 : s < 60 ? 2.0 : s <= 300 ? 1.7 : 0.62));
function noise(seed: number, t: number) {
  let v = 0;
  for (let k = 0; k < OCT.length; k++) {
    const sc = OCT[k], u = t / sc, i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f), sd = seed + k * 7919;
    const a = h01(sd, i) * 2 - 1, b = h01(sd, i + 1) * 2 - 1;
    v += (a + (b - a) * s) * AMP[k];
  }
  return v;
}
type Seg = { t0: number; drift: number; vol: number; L0?: number; N0?: number };
function prep(pair: any, segs: any[]) {
  const seed = seedOf(pair.id);
  const ss: Seg[] = segs.slice().sort((a, b) => a.t0 - b.t0).map((s) => ({ t0: +s.t0, drift: +s.drift, vol: +s.vol }));
  if (!ss.length) ss.push({ t0: 0, drift: 0, vol: +pair.vol || 0.00004 });
  ss[0].L0 = Math.log(+pair.base);
  for (let i = 1; i < ss.length; i++) { const p = ss[i - 1]; ss[i].L0 = p.L0! + p.drift * (ss[i].t0 - p.t0) + p.vol * (noise(seed, ss[i].t0) - noise(seed, p.t0)); }
  ss.forEach((s) => (s.N0 = noise(seed, s.t0)));
  return { seed, ss };
}
function priceAt(m: { seed: number; ss: Seg[] }, t: number) {
  const ss = m.ss; let lo = 0, hi = ss.length - 1;
  if (t >= ss[0].t0) { while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (ss[mid].t0 <= t) lo = mid; else hi = mid - 1; } }
  const s = ss[lo];
  return Math.exp(s.L0! + s.drift * (t - s.t0) + s.vol * (noise(m.seed, t) - s.N0!));
}
function isOpen(pair: any, d: Date) {
  if (!pair.enabled) return false;
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
  const g = (k: string) => (parts.find((p) => p.type === k) || { value: "" }).value;
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")), hm = g("hour").replace("24", "00") + ":" + g("minute");
  const days: number[] = pair.days || [0, 1, 2, 3, 4, 5, 6], a = pair.t_from || "00:00", b = pair.t_to || "23:59";
  if (a <= b) return days.includes(wd) && hm >= a && hm <= b;
  if (hm >= a) return days.includes(wd);
  if (hm <= b) return days.includes((wd + 6) % 7);
  return false;
}
const otcCache = new Map<string, { at: number; pair: any; m: any }>();
async function otcModel(id: string) {
  const c = otcCache.get(id); if (c && Date.now() - c.at < 5000) return c;
  const [pairs, segs] = await Promise.all([rest(`bx_otc_pairs?id=eq.${encodeURIComponent(id)}&select=*`), rest(`bx_otc_segs?pair=eq.${encodeURIComponent(id)}&select=t0,drift,vol&order=t0.asc&limit=5000`)]);
  if (!pairs.length) return null;
  const v = { at: Date.now(), pair: pairs[0], m: prep(pairs[0], segs) }; otcCache.set(id, v); return v;
}

// ---- live prices ----
async function getJ(u: string) { const r = await fetch(u, { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(`${u} ${r.status}`); return r.json(); }
// short caches so many traders on the same market share one call to the price source (keeps us far under Binance/Kraken limits)
const liveCache = new Map<string, { at: number; p: Promise<number> }>();
function livePriceCached(src: string, sym: string): Promise<number> {
  const k = src + ":" + sym, c = liveCache.get(k);
  if (c && Date.now() - c.at < 1000) return c.p;
  const p = livePrice(src, sym); liveCache.set(k, { at: Date.now(), p }); p.catch(() => liveCache.delete(k));
  if (liveCache.size > 500) liveCache.clear();
  return p;
}
const histCache = new Map<string, Promise<number | null>>();
function priceAtMsCached(src: string, sym: string, ms: number): Promise<number | null> {
  const k = src + ":" + sym + ":" + Math.floor(ms / 1000);
  let p = histCache.get(k);
  if (!p) { p = priceAtMs(src, sym, ms); histCache.set(k, p); p.then((v) => { if (v == null) histCache.delete(k); }, () => histCache.delete(k)); if (histCache.size > 5000) histCache.clear(); }
  return p;
}
async function livePrice(src: string, sym: string): Promise<number> {
  if (src === "binance") { const j = await getJ(`https://data-api.binance.vision/api/v3/ticker/price?symbol=${sym}`); return +j.price; }
  const j = await getJ(`https://api.kraken.com/0/public/Ticker?pair=${sym}`);
  const k = Object.keys(j.result || {})[0]; if (!k) throw new Error("kraken: " + JSON.stringify(j.error)); return +j.result[k].c[0];
}
// last traded price at or before ms (null = not known yet)
async function priceAtMs(src: string, sym: string, ms: number): Promise<number | null> {
  if (src === "binance") {
    const s = Math.floor((ms - 1) / 1000) * 1000;
    const k = await getJ(`https://data-api.binance.vision/api/v3/klines?symbol=${sym}&interval=1s&startTime=${s - 59000}&endTime=${s}&limit=60`);
    if (Array.isArray(k) && k.length) return +k[k.length - 1][4];
    const m = await getJ(`https://data-api.binance.vision/api/v3/klines?symbol=${sym}&interval=1m&endTime=${ms}&limit=1`);
    return Array.isArray(m) && m.length ? +m[0][4] : null;
  }
  const j = await getJ(`https://api.kraken.com/0/public/Trades?pair=${sym}&since=${Math.floor((ms - 30 * 60000) / 1000)}`);
  const k = Object.keys(j.result || {}).find((x) => x !== "last"); if (!k) return null;
  let p: number | null = null; for (const t of j.result[k]) { if (+t[2] * 1000 <= ms) p = +t[0]; else break; }
  return p;
}
const pairCache = new Map<string, any>();
async function pairInfo(id: string) {
  if (pairCache.has(id)) return pairCache.get(id);
  const r = await rest(`bx_pairs?id=eq.${encodeURIComponent(id)}&select=*`); const v = r[0] || null; if (v) pairCache.set(id, v); return v;
}

async function settle(uid: number | null) {
  const due: any[] = await rpc("bx_trades_due", { uid, lim: uid == null ? 400 : 50 });
  const now = Date.now(), out: any[] = [];
  // a few at a time in parallel; trades on the same market and second share one price lookup
  let i = 0;
  const worker = async () => { while (i < due.length) { const t = due[i++]; await one(t).catch((e) => console.error(e)); } };
  const one = async (t: any) => {
    let price: number | null = null, refund = false;
    try {
      if (t.src === "otc") { const o = await otcModel(t.pair); if (!o) refund = true; else price = +priceAt(o.m, t.close_ms / 1000).toFixed(o.pair.dp); }
      else if (t.src === "binance" || t.src === "kraken") { if (now - t.close_ms < 1500) return; price = await priceAtMsCached(t.src, t.sym, t.close_ms); }
      else refund = true;
    } catch (_e) { price = null; }
    if (price == null && !refund) { if (now - t.close_ms > 10 * 60000) refund = true; else return; }
    const r = await rpc("bx_trade_settle_srv", { tid: t.id, close_price: refund ? null : price, refund });
    if (r.ok && (uid == null || t.user_id === uid)) out.push(r.trade);
  };
  await Promise.all(Array.from({ length: Math.min(8, due.length) }, worker));
  return out;
}
let lastGlobal = 0;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let b: any = {}; try { b = await req.json(); } catch (_e) { /* empty body */ }
  try {
    if (b.a === "settle") {
      let uid: number | null = null;
      if (b.tok) { uid = await rpc("bx_sess", { tok: b.tok }); if (uid == null) return json({ ok: false, code: "gone", error: "Session ended. Please log in again." }); }
      else { if (Date.now() - lastGlobal < 3000) return json({ ok: true, n: 0, skipped: true }); lastGlobal = Date.now(); }
      const done = await settle(uid);
      if (uid == null) return json({ ok: true, n: done.length });
      const w = await rpc("bx_wallet_get", { tok: b.tok });
      return json({ ok: true, settled: done, wallets: w.wallets, now: w.now });
    }
    if (b.a === "open") {
      const pair = String(b.pair || ""), now = Date.now();
      const [uid, o] = await Promise.all([rpc("bx_sess", { tok: b.tok }), /_OTC$/.test(pair) ? otcModel(pair) : Promise.resolve(null)]);
      if (uid == null) return json({ ok: false, code: "gone", error: "Session ended. Please log in again." });
      // country block (Cloudflare sets cf-ipcountry; the browser cannot change it)
      const cc = (req.headers.get("cf-ipcountry") || "").toUpperCase();
      if (cc) { const d = await rpc("bx_geo_denied", { uid, cc }); if (d) return json({ ok: false, code: "geo", error: d === "T1" ? "Bintex cannot be used over Tor." : `Bintex is not available in your country (${d}).` }); }
      let price: number;
      if (o) {
        if (!isOpen(o.pair, new Date(now))) return json({ ok: false, error: "This market is closed right now" });
        price = +priceAt(o.m, now / 1000).toFixed(o.pair.dp);
      } else {
        const p = await pairInfo(pair); if (!p) return json({ ok: false, error: "Unknown market" });
        try { price = await livePriceCached(p.src, p.sym); } catch (_e) { return json({ ok: false, error: "No live price right now. Try again in a moment." }); }
      }
      if (!(price > 0)) return json({ ok: false, error: "No price right now" });
      // a fixed clock time is kept as is; a short timer counts from when the server opens the trade (so network delay never cuts it short)
      const close = b.closeAt && +b.closeAt - now >= 20000 ? Math.round(+b.closeAt) : now + Math.round(+b.dur * 1000);
      const r = await rpc("bx_trade_open_srv", { uid, acct: b.acct === "live" ? "live" : "demo", pair, dir: b.dir === "down" ? "down" : "up", amount: +b.amount, open_price: price, open_ms: now, close_ms: close });
      return json(r);
    }
    return json({ ok: false, error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Server busy. Try again." }, 500);
  }
});
