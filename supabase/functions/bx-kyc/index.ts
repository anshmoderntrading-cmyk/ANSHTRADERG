import { check } from "./match.ts";
// bx-kyc: identity documents go straight into a private storage bucket; only staff can open them, through short-lived links.
const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BUCKET = "bx-kyc";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };

async function rpc(fn: string, args: Record<string, unknown>) {
  const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`);
  return r.json();
}
// data:image/jpeg;base64,... -> bytes (checks the real file signature, not just the label)
function img(d: unknown): { bytes: Uint8Array; type: string } | null {
  if (typeof d !== "string") return null;
  const m = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(d); if (!m) return null;
  const bin = atob(m[2]); if (bin.length < 8000 || bin.length > 4 * 1024 * 1024) return null;
  const b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  const jpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff, png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (!jpg && !png) return null;
  return { bytes: b, type: jpg ? "image/jpeg" : "image/png" };
}
async function put(path: string, f: { bytes: Uint8Array; type: string }) {
  const r = await fetch(`${SB}/storage/v1/object/${BUCKET}/${path}`, { method: "POST", headers: { ...H, "Content-Type": f.type, "x-upsert": "false" }, body: f.bytes });
  if (!r.ok) throw new Error(`upload ${r.status} ${await r.text()}`);
}
async function del(paths: string[]) {
  await fetch(`${SB}/storage/v1/object/${BUCKET}`, { method: "DELETE", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: paths }) }).catch(() => {});
}
async function sign(path: string) {
  const r = await fetch(`${SB}/storage/v1/object/sign/${BUCKET}/${path}`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 300 }) });
  if (!r.ok) return null; const j = await r.json(); return j.signedURL ? `${SB}/storage/v1${j.signedURL}` : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let b: any = {}; try { b = await req.json(); } catch (_e) { /* empty */ }
  try {
    if (b.a === "submit") {
      const c = await rpc("bx_kyc_check_srv", { tok: b.tok, full_name: b.full_name, dob: b.dob || null, country: b.country, doc_type: b.doc_type, doc_no: b.doc_no });
      if (!c.ok) return json(c);
      const A = b.address && typeof b.address === "object" ? b.address : {}, cut = (x: unknown, n: number) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
      const address = { line1: cut(A.line1, 120), line2: cut(A.line2, 120), city: cut(A.city, 60), region: cut(A.region, 60), postal: cut(A.postal, 12) };
      if (address.line1.length < 5 || address.city.length < 2 || !/^[A-Za-z0-9 -]{3,12}$/.test(address.postal)) return json({ ok: false, error: "Enter your full home address" });
      const keep = (x: unknown) => String(x ?? "").slice(0, 3000), ocrF = keep(b.ocr?.front).trim(), ocrB = keep(b.ocr?.back).trim();
      const rep = check({ name: c.name, dob: String(b.dob), docNo: String(b.doc_no || ""), docType: b.doc_type, country: c.country, address }, keep(b.ocr?.front), keep(b.ocr?.back));
      if (rep.aadhaar) return json({ ok: false, error: "Aadhaar cards are not accepted. Use a passport, national ID card or driving licence." });
      const front = img(b.front), back = b.back ? img(b.back) : null, selfie = img(b.selfie);
      if (!front) return json({ ok: false, error: "Add a clear photo of the front of the document (JPG or PNG)" });
      if (b.doc_type !== "passport" && !back) return json({ ok: false, error: "Add a photo of the back of the document" });
      if (b.back && !back) return json({ ok: false, error: "The back photo could not be read. Try another photo." });
      if (!selfie) return json({ ok: false, error: "Add a selfie holding the document" });
      const dir = `${c.uid}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}`, ext = (f: { type: string }) => (f.type === "image/png" ? "png" : "jpg");
      const files: Record<string, string> = { front: `${dir}/front.${ext(front)}`, selfie: `${dir}/selfie.${ext(selfie)}` };
      if (back) files.back = `${dir}/back.${ext(back)}`;
      try {
        await put(files.front, front); await put(files.selfie, selfie); if (back) await put(files.back, back);
      } catch (e) { console.error(e); await del(Object.values(files)); return json({ ok: false, error: "Upload failed. Try again." }); }
      const r = await rpc("bx_kyc_create_srv", { uid: c.uid, full_name: c.name, dob: b.dob, country: c.country, doc_type: b.doc_type, doc_hash: c.hash, doc_last4: c.last4, files, address, auto: { ...rep, read: !!(ocrF || ocrB), at: new Date().toISOString() }, ocr: ocrF + (ocrB ? "\n---\n" + ocrB : ""), approve: rep.ok });
      if (!r.ok) await del(Object.values(files));
      return json(r);
    }
    if (b.a === "admin_files") {
      const r = await rpc("bx_admin_kyc_files", { u: b.u, p: b.p, kid: b.kid });
      if (!r.ok) return json(r);
      const out: Record<string, string | null> = {};
      for (const [k, v] of Object.entries(r.files as Record<string, string>)) out[k] = await sign(v);
      return json({ ok: true, urls: out, expires: 300 });
    }
    if (b.a === "admin_purge") {
      const r = await rpc("bx_admin_kyc_purge", { u: b.u, p: b.p, kid: b.kid });
      if (r.ok) await del(Object.values(r.files as Record<string, string>));
      return json({ ok: r.ok, error: r.error });
    }
    return json({ ok: false, error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Server busy. Try again." }, 500);
  }
});
