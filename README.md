# ANSHTRADERG

- `/` – Ansh Trader G official fraud notice page
- `/agent/` – ATG Agent, a voice assistant for the owner (Android Chrome, installable). Speak in Hindi/Hinglish/English; it answers aloud, searches the web, saves notes, and prepares phone actions (call, WhatsApp, SMS, email, alarm, calendar reminder, maps, YouTube) as buttons to tap, and drafts Telegram channel posts that it reads aloud and posts when you say "haan" or tap Send (channels + bot token are set in Journal → Admin → ATG Agent). **Hands-free** (👂 button): while the page is open and the screen is on, it keeps listening and acts only on speech that contains "ATG agent" (e.g. "ATG agent, aaj ki news batao"). Browsers stop the mic when the screen is off or the app is in the background, so true 24-hour listening would need a native Android app.
  - Only journal admins can use it (log in at `/journal/` first).
  - Server: Supabase Edge Function `agent` (`supabase/functions/agent/index.ts`) calls the Google Gemini API (newest Flash model the key can use; web search via Google Search grounding). The Gemini API key is saved from the journal Admin page ("ATG Agent" box, stored in Supabase Vault); a `GEMINI_API_KEY` function secret also works. Optional `GEMINI_MODEL` pins a model.
- `/journal/` – Free Quotex trading journal.
  - Login / sign up with Supabase Auth (email + password). Each user's trades, notes and rules are stored in Supabase Postgres with row-level security (users can only read their own rows). P&L is computed by a database trigger.
  - Guest mode: works without login, data kept in the browser (localStorage).
  - Dashboard, quick trade, trade history, calendar, reports, money management calculator, leaderboard (ROI %, Live trades, opt-out in Settings), rules tracker, CSV/JSON import & export.
  - `journal/vendor/supabase-2.119.2.js` is the official supabase-js browser build (vendored, no CDN needed).
  - The journal never asks for a Quotex/broker password.
