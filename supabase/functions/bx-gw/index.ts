// bx-gw: Bintex's own USDT (TRC20) gateway. Holds only the public key (xpub): it can make deposit addresses and read the
// blockchain, but it can never move money. Payouts are sent by an admin from their own wallet and checked here on-chain.
import { HDKey } from "npm:@scure/bip32@1.4.0";
import { keccak_256 } from "npm:@noble/hashes@1.4.0/sha3";
import { sha256 } from "npm:@noble/hashes@1.4.0/sha256";
import { secp256k1 } from "npm:@noble/curves@1.4.0/secp256k1";
import { base58 } from "npm:@scure/base@1.1.6";

const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const TG_KEY = Deno.env.get("TRONGRID_KEY") || "";
const NET: Record<string, { host: string; usdt: string; scan: string }> = {
  nile: { host: "https://nile.trongrid.io", usdt: "TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf", scan: "https://nile.tronscan.org/#/transaction/" },
  mainnet: { host: "https://api.trongrid.io", usdt: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", scan: "https://tronscan.org/#/transaction/" },
};
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

async function rpc(fn: string, args: Record<string, unknown> = {}) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${t}`);
  return t ? JSON.parse(t) : null;
}
async function tg(net: string, path: string) {
  const r = await fetch(NET[net].host + path, { headers: TG_KEY ? { "TRON-PRO-API-KEY": TG_KEY } : {}, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`trongrid ${r.status}`);
  return r.json();
}

// ---- TRON addresses ----
function b58check(payload: Uint8Array) { const c = sha256(sha256(payload)).slice(0, 4), o = new Uint8Array(payload.length + 4); o.set(payload); o.set(c, payload.length); return base58.encode(o); }
function addrFromPub(pubCompressed: Uint8Array) { const pub = secp256k1.ProjectivePoint.fromHex(pubCompressed).toRawBytes(false); const a = new Uint8Array(21); a[0] = 0x41; a.set(keccak_256(pub.slice(1)).slice(-20), 1); return b58check(a); }
function derive(xpub: string, i: number) { return addrFromPub(HDKey.fromExtendedKey(xpub).deriveChild(0).deriveChild(i).publicKey!); }
function validAddr(a: string) {
  try { if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(a)) return false; const b = base58.decode(a); if (b.length !== 25 || b[0] !== 0x41) return false; const c = sha256(sha256(b.slice(0, 21))).slice(0, 4); return c.every((x, i) => x === b[21 + i]); } catch (_e) { return false; }
}
function normAddr(x: string) { // event results come as 0x-hex (20 bytes), 41-hex or base58
  if (!x) return ""; if (x.startsWith("T")) return x;
  let h = x.replace(/^0x/, ""); if (h.length === 40) h = "41" + h; if (h.length !== 42) return "";
  const b = new Uint8Array(21); for (let i = 0; i < 21; i++) b[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16); return b58check(b);
}

// ---- scan confirmed USDT transfers into our addresses ----
async function scan() {
  const c = await rpc("bx_gw_cfg_srv"); if (!c || !c.enabled || !c.xpub) return { ok: true, skipped: "off" };
  if (c.last_scan && Date.now() - Date.parse(c.last_scan) < 8000) return { ok: true, skipped: "recent" };
  const net = c.network, ours: Record<string, number> = await rpc("bx_gw_addrs_srv", { network: net });
  let from = c.last_ts ? Number(c.last_ts) - 120000 : Date.now() - 10 * 60000, maxTs = c.last_ts ? Number(c.last_ts) : from, fp = "", pages = 0, credited = 0, seen = 0;
  try {
    if (!Object.keys(ours).length) { await rpc("bx_gw_scan_mark_srv", { last_ts: Date.now() - 60000, err: null }); return { ok: true, n: 0 }; }
    while (pages++ < 25) {
      const j = await tg(net, `/v1/contracts/${NET[net].usdt}/events?event_name=Transfer&only_confirmed=true&order_by=block_timestamp,asc&min_block_timestamp=${from}&limit=200${fp ? "&fingerprint=" + encodeURIComponent(fp) : ""}`);
      for (const e of j.data || []) {
        seen++; maxTs = Math.max(maxTs, e.block_timestamp || 0);
        const to = normAddr(e.result?.to || e.result?._to || ""), val = Number(e.result?.value ?? e.result?._value ?? 0) / 1e6;
        if (ours[to] && val > 0) { const r = await rpc("bx_gw_credit_srv", { network: net, txid: e.transaction_id, address: to, amount: val, block_ts: e.block_timestamp }); if (r.ok && !r.dup) credited++; }
      }
      fp = j.meta?.fingerprint || ""; if (!fp || !(j.data || []).length) break;
    }
    await rpc("bx_gw_scan_mark_srv", { last_ts: maxTs, err: null });
    return { ok: true, seen, credited };
  } catch (e) {
    await rpc("bx_gw_scan_mark_srv", { last_ts: null, err: String(e).slice(0, 200) }).catch(() => {});
    return { ok: false, error: String(e) };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let b: any = {}; try { b = await req.json(); } catch (_e) { /* empty */ }
  try {
    if (b.a === "scan") return json(await scan());
    if (b.a === "address") {
      const r = await rpc("bx_gw_addr_srv", { tok: b.tok }); if (!r.ok || !r.need) return json(r);
      const s = await rpc("bx_gw_addr_save_srv", { uid: r.uid, network: r.network, idx: r.idx, address: derive(r.xpub, r.idx) });
      return json({ ok: true, address: s.address, network: r.network, min: r.min });
    }
    if (b.a === "withdraw") {
      const ad = String(b.address || "").trim();
      if (!validAddr(ad)) return json({ ok: false, error: "This is not a valid TRON (TRC20) address. It starts with T and has 34 characters." });
      return json(await rpc("bx_gw_wd_srv", { tok: b.tok, address: ad, amount: Number(b.amount) }));
    }
    if (b.a === "admin_paid") {
      const g = await rpc("bx_admin_wd_get_srv", { u: b.u, p: b.p, wid: b.wid }); if (!g.ok) return json(g);
      const w = g.w; if (!w || w.status !== "pending") return json({ ok: false, error: "Not waiting" });
      const txid = String(b.txid || "").trim().toLowerCase(); if (!/^[0-9a-f]{64}$/.test(txid)) return json({ ok: false, error: "Paste the 64-character transaction hash" });
      const j = await tg(w.network, `/v1/transactions/${txid}/events?only_confirmed=true`);
      const want = Math.round(Number(w.amount) * 1e6);
      const hit = (j.data || []).find((e: any) => e.event_name === "Transfer" && normAddr(e.contract_address) === NET[w.network].usdt && normAddr(e.result?.to || "") === w.address && Number(e.result?.value) === want);
      if (!hit) return json({ ok: false, error: `No confirmed transfer of exactly ${Number(w.amount)} USDT to ${w.address} in this transaction (check the network, amount and address, or wait for confirmation).` });
      return json(await rpc("bx_admin_wd_paid_srv", { u: b.u, p: b.p, wid: b.wid, txid }));
    }
    if (b.a === "explorer") return json({ ok: true, nets: Object.fromEntries(Object.entries(NET).map(([k, v]) => [k, v.scan])) });
    return json({ ok: false, error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Server busy. Try again." }, 500);
  }
});
