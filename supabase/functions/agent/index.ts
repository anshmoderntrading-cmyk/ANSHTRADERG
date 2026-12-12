// Ansh Trader G voice agent - server side (Google Gemini).
// The phone app (/agent/) sends the conversation here; this function calls Gemini
// and returns the reply. The Gemini API key is saved from the journal admin panel
// (kept in Supabase Vault; a GEMINI_API_KEY secret also works) and never reaches the browser.
// Only logged-in admins may use it.
//
// Optional secret GEMINI_MODEL pins a model (e.g. "gemini-2.5-flash"). Without it the
// function lists the models the key can use and picks the newest stable Flash model.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = ["https://anshtraderg.online", "https://www.anshtraderg.online"];
const API = "https://generativelanguage.googleapis.com/v1beta";

const SYSTEM = `You are "ATG Agent", the personal voice assistant of the owner of Ansh Trader G (a trading education brand: Telegram channel, YouTube, Instagram, trading journal at anshtraderg.online/journal).
The owner talks to you by voice on an Android phone, in Hindi, Hinglish or English.

How to reply:
- Your reply is read aloud. Keep it short: 1-3 sentences unless asked for detail. No markdown, no asterisks, no tables, no emojis, no URLs read out.
- Reply in the same language mix the owner used (Hinglish in Latin script if they spoke Hinglish; Hindi in Devanagari only if they spoke pure Hindi).
- For news, prices, market moves or anything current, call web_search, then answer briefly.
- To do something on the phone (call, WhatsApp, SMS, email, alarm, reminder, open a site, maps, YouTube), call phone_action. The phone shows a button the owner taps, so say in one short line what you prepared.
- For phone numbers: if the owner gives a name but no number, ask for the number. Indian numbers: add 91 in front of a 10-digit number.
- To remember something, call save_note; to recall, call list_notes.
- To post on the owner's Telegram channel, write the full, ready-to-publish post and call telegram_post right away (don't ask first). The phone then reads the draft aloud and asks the owner to say "haan" or tap Send; nothing is posted before that. After it, say only one short line like "Draft taiyaar hai"; don't ask for confirmation yourself.
- The owner may start with the wake words "ATG agent"; that is just your name, not part of the task.
- Never promise guaranteed profit or tell the owner to take a specific trade; you may explain, summarise and research.`;

const FUNCTIONS = [
  {
    name: "web_search",
    description: "Search Google for current information (news, prices, market moves, facts). Returns a short summary with sources.",
    parameters: { type: "object", properties: { query: { type: "string", description: "What to search for." } }, required: ["query"] },
  },
  {
    name: "phone_action",
    description: "Prepare an action on the owner's Android phone. It appears as a button the owner taps. Use for calls, WhatsApp, SMS, email, alarms, calendar reminders, opening websites, Google Maps search and YouTube search.",
    parameters: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["call", "whatsapp", "sms", "email", "alarm", "reminder", "open_url", "maps", "youtube"] },
        label: { type: "string", description: "Short button text in the owner's language, e.g. 'Rahul ko WhatsApp karo'." },
        phone: { type: "string", description: "Phone number with country code, digits only (call, whatsapp, sms)." },
        email: { type: "string", description: "Email address (email)." },
        subject: { type: "string", description: "Email subject (email)." },
        text: { type: "string", description: "Message text (whatsapp, sms, email body) or reminder title." },
        url: { type: "string", description: "Full https URL (open_url)." },
        query: { type: "string", description: "Search words (maps, youtube)." },
        time: { type: "string", description: "Local time HH:MM in 24h (alarm, reminder)." },
        date: { type: "string", description: "YYYY-MM-DD (reminder). Defaults to today." },
      },
      required: ["action", "label"],
    },
  },
  {
    name: "save_note",
    description: "Save a short note on the owner's phone so it can be recalled later.",
    parameters: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
  },
  {
    name: "list_notes",
    description: "Read back the owner's saved notes (newest first).",
  },
  {
    name: "telegram_post",
    description: "Prepare a post for one of the owner's Telegram channels. The phone shows the draft with a Send button; it is posted only when the owner taps Send.",
    parameters: {
      type: "object",
      properties: {
        channel: { type: "string", description: "Channel name exactly as listed in 'Telegram channels' (system prompt)." },
        text: { type: "string", description: "The full post text, ready to publish (plain text, emojis allowed, max 3500 characters)." },
      },
      required: ["channel", "text"],
    },
  },
];

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

class HttpErr extends Error {
  constructor(public code: string, public status: number, msg: string) { super(msg); }
}

function cors(origin: string | null): Record<string, string> {
  const allow = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
function json(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });
}

/* ---------- Gemini calls ---------- */
async function gemini(path: string, key: string, body?: unknown) {
  const t0 = Date.now();
  let r: Response;
  try {
    r = await fetch(`${API}/${path}`, {
      method: body ? "POST" : "GET",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(body && (body as { tools?: { google_search?: unknown }[] }).tools?.[0]?.google_search ? 30000 : 20000),
    });
  } catch (e) {
    console.error("gemini fetch failed", path.split("?")[0], Date.now() - t0, "ms", String(e));
    throw new HttpErr("timeout", 504, `Gemini did not answer (${String(e).slice(0, 120)})`);
  }
  console.log("gemini", path.split("?")[0], r.status, Date.now() - t0, "ms");
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = String(j?.error?.message || `HTTP ${r.status}`).slice(0, 300);
    if (r.status === 429) throw new HttpErr("rate_limit", 429, msg);
    if (r.status === 401 || r.status === 403 || (r.status === 400 && /api key/i.test(msg))) throw new HttpErr("bad_key", 500, msg);
    console.error("gemini error", r.status, msg);
    if (r.status === 404) throw new HttpErr("model", 502, msg);
    // 500/503/504 or "high demand"/"overloaded": Google is busy, another model usually answers.
    if (r.status >= 500 || /high demand|overloaded|unavailable|try again/i.test(msg)) throw new HttpErr("busy", 503, msg);
    throw new HttpErr("api", 502, msg);
  }
  return j;
}

// The newest stable Flash models this key can use, best first (cached per worker).
let MODELS: string[] | null = null;
async function models(key: string): Promise<string[]> {
  const pinned = Deno.env.get("GEMINI_MODEL");
  if (pinned) return [pinned.replace(/^models\//, "")];
  if (MODELS) return MODELS;
  const j = await gemini("models?pageSize=200", key);
  const names: string[] = (j.models || [])
    .filter((m: { supportedGenerationMethods?: string[] }) => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map((m: { name: string }) => m.name.replace(/^models\//, ""))
    .filter((n: string) => /^gemini-\d+(\.\d+)?-flash(-lite)?$/.test(n));
  const ver = (n: string) => parseFloat(n.split("-")[1]);
  const lite = (n: string) => (n.endsWith("-lite") ? 1 : 0);
  names.sort((a, b) => lite(a) - lite(b) || ver(b) - ver(a));
  // Models seen answering fast on the free key come first; 3.1-flash-lite answered in about 1-2 s every time,
  // while 3.6/3.5-flash sometimes hung or were "high demand".
  const PREFER = ["gemini-3.1-flash-lite", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"];
  const pref = PREFER.filter((n) => names.includes(n));
  const rest = names.filter((n) => !pref.includes(n));
  MODELS = pref.length || rest.length ? [...pref, ...rest].slice(0, 4) : ["gemini-flash-latest", "gemini-flash-lite-latest"];
  console.log("models", MODELS.join(","));
  return MODELS;
}

// Run a request on the first model that works (moves on when a model is out of free quota or unknown).
// A model that timed out or ran out of quota is skipped for 15 minutes, a busy one for 2 minutes (per worker).
const BENCH: Record<string, number> = {};
async function generate(key: string, body: unknown) {
  let last: unknown = new HttpErr("model", 502, "No Gemini model available");
  const all = await models(key);
  const ready = all.filter((m) => !(BENCH[m] > Date.now()));
  for (const m of ready.length ? ready : all) {
    try { return await gemini(`models/${m}:generateContent`, key, body); }
    catch (e) {
      last = e;
      if (!(e instanceof HttpErr) || !["rate_limit", "model", "timeout", "busy"].includes(e.code)) throw e;
      BENCH[m] = Date.now() + (e.code === "busy" ? 2 : 15) * 60 * 1000;
    }
  }
  throw last;
}

/* ---------- Telegram ---------- */
type Channel = { id: string; name: string; chat: string };
async function channels(): Promise<Channel[]> {
  const { data } = await admin.from("agent_tg_channels").select("id,name,chat").order("created_at");
  return (data || []) as Channel[];
}
function pickChannel(list: Channel[], name: string): Channel | null {
  const n = String(name || "").trim().toLowerCase();
  return list.find((c) => c.name.toLowerCase() === n) || list.find((c) => c.chat.toLowerCase() === n)
    || list.find((c) => n && c.name.toLowerCase().includes(n)) || (list.length === 1 ? list[0] : null);
}
async function telegramSend(chat: string, text: string): Promise<{ ok: boolean; error?: string }> {
  const { data: token } = await admin.rpc("agent_tg_token");
  if (!token) return { ok: false, error: "no_tg_token" };
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: false }),
      signal: AbortSignal.timeout(20000),
    });
    const j = await r.json().catch(() => ({}));
    console.log("telegram send", r.status, j.ok);
    return j.ok ? { ok: true } : { ok: false, error: String(j.description || `HTTP ${r.status}`) };
  } catch (e) {
    return { ok: false, error: String(e).slice(0, 200) };
  }
}

async function webSearch(key: string, query: string): Promise<string> {
  try {
    const j = await generate(key, {
      contents: [{ role: "user", parts: [{ text: `Search the web and give a short factual summary (max 8 lines), with numbers and dates where relevant: ${query}` }] }],
      tools: [{ google_search: {} }],
    });
    const c = j.candidates?.[0];
    const text = (c?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("").trim();
    const src = (c?.groundingMetadata?.groundingChunks || []).slice(0, 4)
      .map((g: { web?: { title?: string } }) => g.web?.title).filter(Boolean);
    return (text || "No results found.") + (src.length ? `\nSources: ${src.join(", ")}` : "");
  } catch (e) {
    return `Search failed: ${e instanceof Error ? e.message : e}`;
  }
}

/* ---------- history conversion ----------
   The phone keeps messages as {role, content:[blocks], raw?}. Messages that came from
   Gemini carry `raw` (Gemini's own parts, incl. thought signatures) and go back unchanged.
   Tool results written by the phone (no `raw`) are converted here. If a model turn asked for
   both a web search and a phone tool, the search result rides on its server_tool_use block
   and is sent together with the phone's results, because Gemini wants all answers in one turn. */
type Block = { type: string; text?: string; id?: string; name?: string; input?: unknown; tool_use_id?: string; content?: unknown; result?: string };
type Msg = { role: string; content: Block[] | string; raw?: unknown[] };

function toContents(history: Msg[]) {
  const names: Record<string, string> = {};
  const out: { role: string; parts: unknown[] }[] = [];
  let pendingServer: unknown[] = [];
  for (const m of history) {
    const blocks: Block[] = typeof m.content === "string" ? [{ type: "text", text: m.content }] : (m.content || []);
    for (const b of blocks) if (b.type === "tool_use" && b.id && b.name) names[b.id] = b.name;
    const role = m.role === "assistant" ? "model" : "user";
    let parts: unknown[];
    if (Array.isArray(m.raw) && m.raw.length) {
      parts = m.raw;
    } else {
      parts = blocks.flatMap((b): unknown[] => {
        if (b.type === "text" && b.text) return [{ text: b.text }];
        if (b.type === "tool_use") return [{ functionCall: { name: b.name, args: b.input || {} } }];
        if (b.type === "tool_result") {
          return [{ functionResponse: { name: names[b.tool_use_id || ""] || "tool", response: { result: String(b.content ?? "") } } }];
        }
        return [];
      });
      if (role === "user" && pendingServer.length && blocks.some((b) => b.type === "tool_result")) parts = [...pendingServer, ...parts];
    }
    pendingServer = role === "model"
      ? blocks.filter((b) => b.type === "server_tool_use" && typeof b.result === "string")
        .map((b) => ({ functionResponse: { name: b.name, response: { result: b.result } } }))
      : [];
    if (parts.length) out.push({ role, parts });
  }
  return out;
}

let idSeq = 0;
const newId = () => `g${Date.now().toString(36)}${(idSeq++).toString(36)}`;

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "method" }, 405, origin);

  // 1. Who is calling? Must be a logged-in admin of the journal.
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u, error: ue } = await admin.auth.getUser(jwt);
  if (ue || !u?.user) return json({ error: "login" }, 401, origin);
  const { data: prof } = await admin.from("profiles").select("is_admin").eq("id", u.user.id).single();
  if (!prof?.is_admin) return json({ error: "not_admin" }, 403, origin);
  console.log("agent request from admin", u.user.id);

  // Key: saved from the journal admin panel (Supabase Vault), or a GEMINI_API_KEY secret.
  const { data: vaultKey } = await admin.rpc("agent_gemini_key");
  const key = (typeof vaultKey === "string" && vaultKey) || Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "no_key" }, 500, origin);

  // 2. Conversation from the phone.
  let body: { messages?: unknown; action?: string; channel?: string; text?: string };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400, origin); }

  // The owner tapped "Send" on a Telegram draft.
  if (body.action === "tg_send") {
    const ch = pickChannel(await channels(), String(body.channel || ""));
    const text = String(body.text || "").trim().slice(0, 4000);
    if (!ch) return json({ error: "no_channel" }, 400, origin);
    if (!text) return json({ error: "bad_messages" }, 400, origin);
    const r = await telegramSend(ch.chat, text);
    return r.ok ? json({ ok: true, channel: ch.name }, 200, origin)
      : json({ error: r.error === "no_tg_token" ? "no_tg_token" : "telegram", detail: r.error }, 502, origin);
  }
  const history = Array.isArray(body.messages) ? [...body.messages] as Msg[] : null;
  if (!history || !history.length || history.length > 400) return json({ error: "bad_messages" }, 400, origin);

  const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "full", timeStyle: "short" });
  const chs = await channels();
  const chText = chs.length ? chs.map((c) => `- ${c.name} (${c.chat})`).join("\n") : "(none added yet - tell the owner to add a channel in Journal > Admin > ATG Agent)";
  const system = { parts: [{ text: `${SYSTEM}\n\nTelegram channels:\n${chText}\n\nCurrent date and time in India: ${now}.` }] };

  // 3. Ask Gemini. web_search runs here on the server; the other tools run on the phone.
  const added: Msg[] = [];
  try {
    for (let step = 0; step < 5; step++) {
      const j = await generate(key, {
        systemInstruction: system,
        contents: toContents([...history, ...added]),
        tools: [{ functionDeclarations: FUNCTIONS }],
      });
      const cand = j.candidates?.[0];
      const raw: Record<string, unknown>[] = cand?.content?.parts || [];
      if (!raw.length) {
        const why = String(cand?.finishReason || j.promptFeedback?.blockReason || "");
        return json({ added, stop_reason: /SAFETY|BLOCK|PROHIBITED|RECITATION/i.test(why) ? "refusal" : "end_turn" }, 200, origin);
      }

      const content: Block[] = [];
      const searches: Block[] = [];
      let phoneCalls = 0;
      for (const p of raw) {
        if (typeof p.text === "string" && p.text.trim() && !p.thought) content.push({ type: "text", text: p.text.replace(/\*+/g, "") });
        const fc = p.functionCall as { name: string; args?: Record<string, unknown> } | undefined;
        if (!fc) continue;
        const blk: Block = { type: fc.name === "web_search" ? "server_tool_use" : "tool_use", id: newId(), name: fc.name, input: fc.args || {} };
        if (fc.name === "web_search") searches.push(blk); else phoneCalls++;
        content.push(blk);
      }

      if (searches.length) {
        const results = await Promise.all(searches.map((s) => webSearch(key, String((s.input as { query?: string }).query || ""))));
        searches.forEach((s, i) => { s.result = results[i]; });
      }
      added.push({ role: "assistant", content, raw });

      if (phoneCalls) return json({ added, stop_reason: "tool_use" }, 200, origin);
      if (searches.length) {
        // Only searches: answer them here and let Gemini continue.
        added.push({
          role: "user",
          content: [],
          raw: searches.map((s) => ({ functionResponse: { name: s.name, response: { result: s.result } } })),
        });
        continue;
      }
      return json({ added, stop_reason: cand.finishReason === "MAX_TOKENS" ? "max_tokens" : "end_turn" }, 200, origin);
    }
    return json({ added, stop_reason: "end_turn" }, 200, origin);
  } catch (e) {
    console.error("agent failed", String(e));
    if (e instanceof HttpErr) return json({ error: e.code, detail: e.message }, e.status, origin);
    return json({ error: "server", detail: String(e).slice(0, 300) }, 500, origin);
  }
});
