// bx-gw: Bintex's own crypto gateway (USDT on TRON, USDT/USDC on BNB Smart Chain and Ethereum). Holds only the public key (xpub): it can make deposit addresses and read the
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
// EVM chains. "test" is used while the gateway network is nile, "main" when it is mainnet. RPCs can be replaced with secrets.
const EVM: Record<string, { conf: number; test: { rpc: string; scan: string }; main: { rpc: string; scan: string } }> = {
  bsc: { conf: 15, test: { rpc: Deno.env.get("BSC_TEST_RPC") || "https://bsc-testnet-rpc.publicnode.com", scan: "https://testnet.bscscan.com/tx/" }, main: { rpc: Deno.env.get("BSC_RPC") || "https://bsc-rpc.publicnode.com", scan: "https://bscscan.com/tx/" } },
  eth: { conf: 12, test: { rpc: Deno.env.get("ETH_TEST_RPC") || "https://ethereum-sepolia-rpc.publicnode.com", scan: "https://sepolia.etherscan.io/tx/" }, main: { rpc: Deno.env.get("ETH_RPC") || "https://ethereum-rpc.publicnode.com", scan: "https://etherscan.io/tx/" } },
};
const TRANSFER = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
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

// ---- EVM addresses (one 0x address works on BNB Smart Chain and Ethereum) ----
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
function checksum(a: string) { const l = a.toLowerCase().replace(/^0x/, ""), h = hex(keccak_256(new TextEncoder().encode(l))); return "0x" + [...l].map((ch, i) => (parseInt(h[i], 16) >= 8 ? ch.toUpperCase() : ch)).join(""); }
function deriveEvm(xpub: string, i: number) { const pub = secp256k1.ProjectivePoint.fromHex(HDKey.fromExtendedKey(xpub).deriveChild(0).deriveChild(i).publicKey!).toRawBytes(false); return checksum(hex(keccak_256(pub.slice(1)).slice(-20))); }
function validEvm(a: string) { if (!/^0x[0-9a-fA-F]{40}$/.test(a)) return false; const b = a.slice(2); if (b === b.toLowerCase() || b === b.toUpperCase()) return true; return checksum(a) === a; }
async function erpc(chain: string, mode: "test" | "main", method: string, params: unknown[]) {
  const r = await fetch(EVM[chain][mode].rpc, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`${chain} rpc ${r.status}`);
  const j = await r.json(); if (j.error) throw new Error(`${chain} rpc: ${j.error.message || "error"}`); return j.result;
}
const units = (raw: bigint, dec: number) => Number(raw) / 10 ** dec; // amounts are small enough for doubles at 2-decimal precision
function exactUnits(amount: number, dec: number) { const c = BigInt(Math.round(amount * 100)); return dec >= 2 ? c * 10n ** BigInt(dec - 2) : c / 10n ** BigInt(2 - dec); }

async function scanEvm(c: any, chain: string) {
  const mode = c.network === "mainnet" ? "main" : "test", tag = mode === "main" ? "evm-main" : "evm-test";
  const assets = (c.assets || []).filter((a: any) => a.chain === chain && a.contract); if (!assets.length || !c.evm_xpub) return { chain, skipped: "off" };
  const byC: Record<string, any> = {}; for (const a of assets) byC[a.contract.toLowerCase()] = a;
  let last = Number((c.evm_last || {})[chain] || 0);
  try {
    const head = parseInt(await erpc(chain, mode, "eth_blockNumber", []), 16) - EVM[chain].conf;
    if (last > head + 50) last = 0; // cursor from the other network (testnet <-> mainnet): start again near the head
    const ours: Record<string, string> = await rpc("bx_gw_evm_addrs_srv", { network: tag }); const keys = Object.keys(ours);
    if (!keys.length || !last) { await rpc("bx_gw_evm_mark_srv", { chain, blk: keys.length ? head - 100 : head, err: null }); if (!keys.length) return { chain, n: 0 }; }
    let from = (last || head - 100) + 1, credited = 0, seen = 0; const stop = Math.min(head, from + 2999);
    while (from <= stop) {
      const to = Math.min(stop, from + 499);
      for (let k = 0; k < keys.length; k += 100) {
        const topics = [TRANSFER, null, keys.slice(k, k + 100).map((a) => "0x" + a.slice(2).padStart(64, "0"))];
        const logs = await erpc(chain, mode, "eth_getLogs", [{ fromBlock: "0x" + from.toString(16), toBlock: "0x" + to.toString(16), address: Object.keys(byC), topics }]);
        for (const l of logs || []) {
          seen++; const a = byC[String(l.address).toLowerCase()], dst = "0x" + String(l.topics?.[2] || "").slice(26); if (!a || l.removed) continue;
          const val = units(BigInt(l.data === "0x" ? 0 : l.data), a.dec); const addr = ours[dst.toLowerCase()];
          if (addr && val > 0) { const r = await rpc("bx_gw_credit2_srv", { network: chain + "-" + mode, asset: a.code, txid: l.transactionHash, address: addr, amount: Math.floor(val * 1e6) / 1e6, block_ts: Date.now() }); if (r.ok && !r.dup) credited++; }
        }
      }
      await rpc("bx_gw_evm_mark_srv", { chain, blk: to, err: null }); from = to + 1;
    }
    return { chain, seen, credited, at: stop };
  } catch (e) {
    await rpc("bx_gw_evm_mark_srv", { chain, blk: null, err: String(e).slice(0, 200) }).catch(() => {});
    return { chain, error: String(e) };
  }
}

// ---- scan confirmed USDT transfers into our addresses ----
async function scan() {
  const c = await rpc("bx_gw_cfg_srv"); if (!c || !c.enabled) return { ok: true, skipped: "off" };
  const at = c.last_scan || (c.evm_last || {}).bsc_at || (c.evm_last || {}).eth_at;
  if (at && Date.now() - Date.parse(at) < 8000) return { ok: true, skipped: "recent" };
  const r = await Promise.all([c.xpub && (c.assets || []).some((a: any) => a.chain === "tron") ? scanTron(c) : { chain: "tron", skipped: "off" }, scanEvm(c, "bsc"), scanEvm(c, "eth")]);
  return { ok: true, r };
}
async function scanTron(c: any) {
  const net = c.network, ours: Record<string, number> = await rpc("bx_gw_addrs_srv", { network: net });
  let from = c.last_ts ? Number(c.last_ts) - 120000 : Date.now() - 10 * 60000, maxTs = c.last_ts ? Number(c.last_ts) : from, fp = "", pages = 0, credited = 0, seen = 0;
  try {
    if (!Object.keys(ours).length) { await rpc("bx_gw_scan_mark_srv", { last_ts: Date.now() - 60000, err: null }); return { ok: true, n: 0 }; }
    while (pages++ < 25) {
      const j = await tg(net, `/v1/contracts/${NET[net].usdt}/events?event_name=Transfer&only_confirmed=true&order_by=block_timestamp,asc&min_block_timestamp=${from}&limit=200${fp ? "&fingerprint=" + encodeURIComponent(fp) : ""}`);
      for (const e of j.data || []) {
        seen++; maxTs = Math.max(maxTs, e.block_timestamp || 0);
        const to = normAddr(e.result?.to || e.result?._to || ""), val = Number(e.result?.value ?? e.result?._value ?? 0) / 1e6;
        if (ours[to] && val > 0) { const r = await rpc("bx_gw_credit2_srv", { network: net, asset: "usdt_trc20", txid: e.transaction_id, address: to, amount: val, block_ts: e.block_timestamp }); if (r.ok && !r.dup) credited++; }
      }
      fp = j.meta?.fingerprint || ""; if (!fp || !(j.data || []).length) break;
    }
    await rpc("bx_gw_scan_mark_srv", { last_ts: maxTs, err: null });
    return { chain: "tron", seen, credited };
  } catch (e) {
    await rpc("bx_gw_scan_mark_srv", { last_ts: null, err: String(e).slice(0, 200) }).catch(() => {});
    return { chain: "tron", error: String(e) };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let b: any = {}; try { b = await req.json(); } catch (_e) { /* empty */ }
  try {
    if (b.a === "scan") return json(await scan());
    if (b.a === "address") {
      const fam = b.fam === "evm" ? "evm" : "tron";
      const r = await rpc("bx_gw_addr2_srv", { tok: b.tok, fam }); if (!r.ok || !r.need) return json(r);
      const s = await rpc("bx_gw_addr_save_srv", { uid: r.uid, network: r.network, idx: r.idx, address: fam === "evm" ? deriveEvm(r.xpub, r.idx) : derive(r.xpub, r.idx) });
      return json({ ok: true, address: s.address, network: r.network, min: r.min });
    }
    if (b.a === "withdraw") {
      let ad = String(b.address || "").trim(); const asset = String(b.asset || "usdt_trc20");
      if (asset === "usdt_trc20") { if (!validAddr(ad)) return json({ ok: false, error: "This is not a valid TRON (TRC-20) address. It starts with T and has 34 characters." }); }
      else { if (!validEvm(ad)) return json({ ok: false, error: "This is not a valid address. It starts with 0x and has 42 characters." }); ad = checksum(ad); }
      return json(await rpc("bx_gw_wd2_srv", { tok: b.tok, asset, address: ad, amount: Number(b.amount) }));
    }
    if (b.a === "admin_paid") {
      const g = await rpc("bx_admin_wd_get_srv", { u: b.u, p: b.p, wid: b.wid }); if (!g.ok) return json(g);
      const w = g.w; if (!w || w.status !== "pending") return json({ ok: false, error: "Not waiting" });
      const asset = w.asset || "usdt_trc20";
      if (asset !== "usdt_trc20") {
        const meta = await rpc("bx_gw_asset_net_srv", { code: asset, network: w.network }); if (!meta || !meta.contract) return json({ ok: false, error: "This network is not set up" });
        const mode = w.network === "mainnet" ? "main" : "test", txh = String(b.txid || "").trim().toLowerCase();
        if (!/^0x[0-9a-f]{64}$/.test(txh)) return json({ ok: false, error: "Paste the transaction hash (0x followed by 64 characters)" });
        const rc = await erpc(meta.chain, mode, "eth_getTransactionReceipt", [txh]);
        if (!rc) return json({ ok: false, error: "Transaction not found yet. Check the network or wait a minute." });
        if (rc.status !== "0x1") return json({ ok: false, error: "This transaction failed on the blockchain" });
        const head = parseInt(await erpc(meta.chain, mode, "eth_blockNumber", []), 16);
        if (head - parseInt(rc.blockNumber, 16) < EVM[meta.chain].conf) return json({ ok: false, error: "Not confirmed yet. Try again in a minute." });
        const want = exactUnits(Number(w.amount), meta.dec);
        const hit = (rc.logs || []).find((l: any) => String(l.address).toLowerCase() === meta.contract.toLowerCase() && l.topics?.[0] === TRANSFER && ("0x" + String(l.topics?.[2]).slice(26)).toLowerCase() === String(w.address).toLowerCase() && BigInt(l.data) === want);
        if (!hit) return json({ ok: false, error: `No transfer of exactly ${Number(w.amount)} ${meta.label} to ${w.address} in this transaction (check the network, token, amount and address).` });
        return json(await rpc("bx_admin_wd_paid_srv", { u: b.u, p: b.p, wid: b.wid, txid: txh }));
      }
      const txid = String(b.txid || "").trim().toLowerCase(); if (!/^[0-9a-f]{64}$/.test(txid)) return json({ ok: false, error: "Paste the 64-character transaction hash" });
      const j = await tg(w.network, `/v1/transactions/${txid}/events?only_confirmed=true`);
      const want = Math.round(Number(w.amount) * 1e6);
      const hit = (j.data || []).find((e: any) => e.event_name === "Transfer" && normAddr(e.contract_address) === NET[w.network].usdt && normAddr(e.result?.to || "") === w.address && Number(e.result?.value) === want);
      if (!hit) return json({ ok: false, error: `No confirmed transfer of exactly ${Number(w.amount)} USDT to ${w.address} in this transaction (check the network, amount and address, or wait for confirmation).` });
      return json(await rpc("bx_admin_wd_paid_srv", { u: b.u, p: b.p, wid: b.wid, txid }));
    }
    if (b.a === "explorer") return json({ ok: true, nets: Object.fromEntries(Object.entries(NET).map(([k, v]) => [k, v.scan])), evm: Object.fromEntries(Object.entries(EVM).map(([k, v]) => [k, { nile: v.test.scan, mainnet: v.main.scan }])) });
    if (b.a === "admin_check") { // admin: are the token contracts and RPCs answering?
      const g = await rpc("bx_admin_gw", { u: b.u, p: b.p }); if (!g.ok) return json(g);
      const c = await rpc("bx_gw_cfg_srv"), mode = c.network === "mainnet" ? "main" : "test", out: any[] = [];
      for (const a of await rpc("bx_gw_assets_all_srv", { network: c.network })) {
        if (a.chain === "tron" || !a.contract) { out.push({ code: a.code, skip: true }); continue; }
        try {
          const dec = parseInt(await erpc(a.chain, mode, "eth_call", [{ to: a.contract, data: "0x313ce567" }, "latest"]), 16);
          const head = parseInt(await erpc(a.chain, mode, "eth_blockNumber", []), 16);
          out.push({ code: a.code, ok: dec === a.dec, dec, want: a.dec, head });
        } catch (e) { out.push({ code: a.code, ok: false, error: String(e).slice(0, 160) }); }
      }
      return json({ ok: true, mode, out });
    }
    return json({ ok: false, error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Server busy. Try again." }, 500);
  }
});
