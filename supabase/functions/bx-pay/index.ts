// bx-pay: connects licensed payment gateways that the owner sets up in the admin panel (no code change per gateway).
// Each gateway is described by a config: where to create a payment, how to sign the request, where the pay link is in the answer,
// and how to read and verify the gateway's callback (webhook). Keys live only in the database table bx_pay_secrets, never in the browser.
import { createHmac, createHash } from "node:crypto";

const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SITE = Deno.env.get("SITE_URL") || "https://bintex.onrender.com";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

async function rpc(fn: string, args: Record<string, unknown> = {}, key = KEY) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
}

type Any = Record<string, any>;
const get = (o: any, path: string) => !path ? undefined : path.split(".").reduce((a, k) => a == null ? undefined : a[k], o);
const fill = (s: string, v: Any) => s.replace(/\{\{\s*([a-z0-9_:]+)\s*\}\}/gi, (_, k) => {
  if (k.startsWith("secret:")) return v.__secrets[k.slice(7)] ?? "";
  return v[k] ?? "";
});
// fill every string in a JSON template; "{{amount_num}}" alone becomes a number
function render(t: any, v: Any): any {
  if (typeof t === "string") { if (/^\{\{\s*amount_num\s*\}\}$/.test(t)) return Number(v.amount); if (/^\{\{\s*amount_minor_num\s*\}\}$/.test(t)) return Number(v.amount_minor); return fill(t, v); }
  if (Array.isArray(t)) return t.map(x => render(x, v));
  if (t && typeof t === "object") { const o: Any = {}; for (const k of Object.keys(t)) o[k] = render(t[k], v); return o; }
  return t;
}
const hash = (algo: string, s: string) => createHash(algo).update(s, "utf8").digest("hex");
const hmac = (algo: string, key: string, s: string) => createHmac(algo, key).update(s, "utf8").digest("hex");
const sortedStr = (p: Any, skip: string) => Object.keys(p).filter(k => k !== skip && p[k] !== "" && p[k] != null && typeof p[k] !== "object").sort().map(k => `${k}=${p[k]}`).join("&");
// signature over a params object (sorted) or the raw body
function sign(cfg: Any, v: Any, params: Any, raw: string): string {
  const m = cfg?.mode || "none", secret = v.__secrets[cfg?.secret || "key"] ?? "";
  let s = "";
  if (m === "md5_sorted" || m === "sha256_sorted") s = hash(m === "md5_sorted" ? "md5" : "sha256", sortedStr(params, cfg.field || "sign") + fill(cfg.suffix ?? "&key={{secret:key}}", v));
  else if (m === "hmac_sha256_sorted") s = hmac("sha256", secret, sortedStr(params, cfg.field || "sign"));
  else if (m === "hmac_sha256_body") s = hmac("sha256", secret, raw);
  else if (m === "hmac_sha512_body") s = hmac("sha512", secret, raw);
  else return "";
  return cfg.upper ? s.toUpperCase() : s;
}
const eqSafe = (a: string, b: string) => { a = String(a || "").toLowerCase(); b = String(b || "").toLowerCase(); if (!a || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };

function vars(p: Any, o: Any, extra: Any = {}) {
  const amt = Number(o.amount);
  return { order_id: String(o.id), amount: amt.toFixed(2), amount_minor: String(Math.round(amt * 100)), amount_int: String(Math.round(amt)), currency: o.cur, user_id: String(o.user_id), email: extra.email || "",
    notify_url: `${SB}/functions/v1/bx-pay?a=hook&p=${p.code}`, return_url: `${SITE}/app.html?pay=G${o.id}`, ts: String(Math.floor(Date.now() / 1000)), ts_ms: String(Date.now()),
    nonce: crypto.randomUUID().replace(/-/g, ""), __secrets: p.secrets || {} };
}
function buildRequest(p: Any, v: Any) {
  const c = p.cfg || {}, body = render(c.body || {}, v), headers: Any = render(c.headers || {}, v);
  const sc = c.sign || {};
  if (sc.mode && sc.mode !== "none" && !sc.mode.endsWith("_body")) body[sc.field || "sign"] = sign(sc, v, body, "");
  const form = c.body_format === "form", raw = form ? new URLSearchParams(body).toString() : JSON.stringify(body);
  if (sc.mode && sc.mode.endsWith("_body")) headers[sc.header || "X-Signature"] = sign(sc, v, body, raw);
  headers["Content-Type"] = form ? "application/x-www-form-urlencoded" : "application/json";
  return { url: fill(c.create_url, v), method: c.http_method || "POST", headers, raw };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const u = new URL(req.url);
  try {
    // ---- gateway callback ----
    if (u.searchParams.get("a") === "hook") {
      const p = await rpc("bx_pay_srv", { code: u.searchParams.get("p") || "" });
      if (!p) return new Response("unknown gateway", { status: 404 });
      const raw = await req.text(), w = p.cfg?.webhook || {};
      let body: Any = {};
      try { body = (req.headers.get("content-type") || "").includes("json") || raw.trim().startsWith("{") ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw)); } catch { return new Response("bad body", { status: 400 }); }
      const v = { __secrets: p.secrets || {} } as Any, sc = w.sign || { mode: "none" };
      if (sc.mode && sc.mode !== "none") {
        const got = sc.mode.endsWith("_body") ? req.headers.get(sc.header || "X-Signature") : get(body, sc.field || "sign");
        const want = sign(sc, v, w.params_path ? get(body, w.params_path) : body, raw);
        if (!eqSafe(String(got || ""), want)) return new Response("bad signature", { status: 401 });
      } else if (!w.allow_unsigned) return new Response("signature required", { status: 401 });
      const oid = Number(String(get(body, w.order_path || "order_id") ?? "").replace(/\D/g, ""));
      const o = oid ? await rpc("bx_pay_order_srv", { oid }) : null;
      if (!o || o.provider !== p.code) return new Response("order not found", { status: 404 });
      const st = String(get(body, w.status_path || "status") ?? "").toLowerCase();
      const okV = String(w.status_ok || "success,paid,completed").toLowerCase().split(",").map((s: string) => s.trim());
      const failV = String(w.status_fail || "failed,cancelled,canceled,expired").toLowerCase().split(",").map((s: string) => s.trim());
      if (!okV.includes(st) && !failV.includes(st)) return new Response(w.reply || "success"); // still pending
      const paid = Number(get(body, w.amount_path || "amount")) / (Number(w.amount_div) || 1);
      const r = await rpc("bx_pay_settle_srv", { oid, ok: okV.includes(st), paid: isFinite(paid) ? Math.round(paid * 100) / 100 : null, ext: String(get(body, w.ext_path || "") ?? "") || null, raw: body });
      if (!r.ok) return new Response(r.error || "error", { status: 409 });
      return new Response(w.reply || "success");
    }
    const b = await req.json();
    // ---- member: start a payment ----
    if (b.a === "create") {
      const n = await rpc("bx_pay_order_new", { tok: b.tok, provider: b.provider, amount: b.amount });
      if (!n.ok) return json(n);
      const p = await rpc("bx_pay_srv", { code: b.provider }), o = await rpc("bx_pay_order_srv", { oid: n.id });
      const rq = buildRequest(p, vars(p, o, { email: n.email }));
      let res: any, txt = "";
      try {
        const r = await fetch(rq.url, { method: rq.method, headers: rq.headers, body: rq.method === "GET" ? undefined : rq.raw, signal: AbortSignal.timeout(15000) });
        txt = await r.text(); try { res = JSON.parse(txt); } catch { res = {}; }
        const c = p.cfg?.resp || {};
        const okRes = r.ok && (!c.ok_path || String(get(res, c.ok_path)) === String(c.ok_value ?? ""));
        const payUrl = get(res, c.pay_url || "pay_url"), ext = get(res, c.ext_id || "") ?? null;
        if (!okRes || !payUrl || !/^(https:\/\/|upi:\/\/)/.test(String(payUrl))) throw new Error(String(get(res, c.err_path || "message") || `Gateway answered ${r.status}`).slice(0, 140));
        await rpc("bx_pay_started_srv", { oid: n.id, ext: ext == null ? null : String(ext), url: String(payUrl), err: null });
        return json({ ok: true, id: "G" + n.id, pay_url: String(payUrl) });
      } catch (e) {
        await rpc("bx_pay_started_srv", { oid: n.id, ext: null, url: null, err: "Could not start: " + String((e as Error).message || e).slice(0, 160) });
        return json({ ok: false, error: "The payment provider did not answer. Please try again or use another method." });
      }
    }
    // ---- admin: see the request that would be sent (keys hidden) ----
    if (b.a === "preview") {
      const g = await rpc("bx_admin_pay", { u: b.u, p: b.p }); if (!g.ok) return json(g);
      const p = await rpc("bx_pay_srv", { code: b.code }); if (!p) return json({ ok: false, error: "Save the gateway first" });
      const masked = Object.fromEntries(Object.keys(p.secrets || {}).map(k => [k, p.secrets[k]]));
      const rq = buildRequest(p, vars(p, { id: 500000, amount: p.min_amt, cur: p.cur, user_id: 1 }, { email: "member@example.com" }));
      let show = JSON.stringify({ url: rq.url, method: rq.method, headers: rq.headers, body: rq.raw }, null, 2);
      for (const s of Object.values(masked)) if (String(s).length >= 4) show = show.split(String(s)).join("••••");
      return json({ ok: true, request: show, webhook_url: `${SB}/functions/v1/bx-pay?a=hook&p=${p.code}` });
    }
    return json({ ok: false, error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Server error, please try again" }, 500);
  }
});
