// Ansh Trader G voice agent - server side.
// The phone app (/agent/) sends the conversation here; this function calls Claude
// and returns Claude's reply. The Claude API key stays here as a Supabase secret
// (ANTHROPIC_API_KEY) and never reaches the browser. Only logged-in admins may use it.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@1.20.0";
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGINS = ["https://anshtraderg.online", "https://www.anshtraderg.online"];
const MODEL = "claude-opus-5-5";

const SYSTEM = `You are "ATG Agent", the personal voice assistant of the owner of Ansh Trader G (a trading education brand: Telegram channel, YouTube, Instagram, trading journal at anshtraderg.online/journal).
The owner talks to you by voice on an Android phone, in Hindi, Hinglish or English.

How to reply:
- Your reply is read aloud. Keep it short: 1-3 sentences unless asked for detail. No markdown, no tables, no emojis, no URLs read out.
- Reply in the same language mix the owner used (Hinglish in Latin script if they spoke Hinglish; Hindi words in Devanagari only if they spoke pure Hindi).
- For news, prices, market moves or anything current, use web_search, then answer briefly.
- To do something on the phone (call, WhatsApp, SMS, email, alarm, reminder, open an app or site, maps, YouTube), use the phone_action tool. The phone shows a button the owner taps, so say in one short line what you prepared.
- For phone numbers: if the owner gives a name but no number, ask for the number. Indian numbers: add 91 in front of a 10-digit number.
- To remember something, use save_note; to recall, use list_notes.
- Never give a guaranteed-profit claim or tell the owner to take a specific trade; you may explain, summarise and research.`;

const TOOLS = [
  { type: "web_search_20260318", name: "web_search", max_uses: 3, user_location: { type: "approximate", country: "IN", timezone: "Asia/Kolkata" } },
  {
    name: "phone_action",
    description: "Prepare an action on the owner's Android phone. It appears as a button the owner taps. Use for calls, WhatsApp, SMS, email, alarms, calendar reminders, opening websites, Google Maps search and YouTube search.",
    input_schema: {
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
      additionalProperties: false,
    },
  },
  {
    name: "save_note",
    description: "Save a short note on the owner's phone so it can be recalled later.",
    input_schema: { type: "object", properties: { text: { type: "string" } }, required: ["text"], additionalProperties: false },
  },
  {
    name: "list_notes",
    description: "Read back the owner's saved notes (newest first).",
    input_schema: { type: "object", properties: {}, additionalProperties: false },
  },
];

let anthropic: Anthropic | null = null; // created on first use; reads ANTHROPIC_API_KEY
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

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

  if (!Deno.env.get("ANTHROPIC_API_KEY")) return json({ error: "no_key" }, 500, origin);
  anthropic ??= new Anthropic();

  // 2. Conversation from the phone (append-only history kept on the phone).
  let body: { messages?: unknown };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400, origin); }
  const messages = Array.isArray(body.messages) ? [...body.messages] : null;
  if (!messages || !messages.length || messages.length > 400) return json({ error: "bad_messages" }, 400, origin);

  const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "full", timeStyle: "short" });
  const system = [
    { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
    { type: "text", text: `Current date and time in India: ${now}.` },
  ];

  // 3. Ask Claude. Server tools (web search) may pause; resume up to 5 times.
  const added: unknown[] = [];
  try {
    let res;
    let container: string | undefined; // web search runs code in a container; keep it across resumes
    for (let i = 0; i < 6; i++) {
      // deno-lint-ignore no-explicit-any
      res = await (anthropic!.beta.messages.create as any)({
        model: MODEL,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        system,
        tools: TOOLS,
        messages,
        ...(container ? { container } : {}),
      });
      if (res.container?.id) container = res.container.id;
      const msg = { role: "assistant", content: res.content };
      messages.push(msg);
      added.push(msg);
      if (res.stop_reason !== "pause_turn") break;
    }
    return json({ added, stop_reason: res.stop_reason }, 200, origin);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "rate_limit" }, 429, origin);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "bad_key" }, 500, origin);
    if (e instanceof Anthropic.BadRequestError) return json({ error: "bad_request", detail: String(e.message).slice(0, 300) }, 400, origin);
    if (e instanceof Anthropic.APIError) return json({ error: "api", detail: String(e.message).slice(0, 300) }, 502, origin);
    return json({ error: "server", detail: String(e).slice(0, 300) }, 500, origin);
  }
});
