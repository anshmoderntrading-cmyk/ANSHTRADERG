# Signal bot → website (Live Signals page)

This patch makes the Quotex signal bot (`signal_bot` repo) also post every signal and its
WIN/LOSS result to the journal's **Live Signals** page. Telegram keeps working exactly as before.
If the website settings are missing or the website is down, the bot simply continues on Telegram.

## 1. Apply the patch (on the server, inside the bot folder)

```bash
cd ~/signal_bot
curl -sL https://raw.githubusercontent.com/anshmoderntrading-cmyk/ANSHTRADERG/main/bot-patch/signal_bot_website.patch | git apply
```

It adds `website.py` and 4 small hooks in `bot.py`.

## 2. Get the bot key

On the website, log in with the admin account → **Admin** → **Signal bot connection** →
**Generate bot key**. Copy the 3 lines it shows (it is shown only once).

## 3. Put the 3 lines in the bot's `.env`

```
SITE_URL=...
SITE_ANON_KEY=...
SITE_BOT_KEY=...
```

Never commit `.env` to GitHub (it is already in `.gitignore`).

## 4. Restart the bot

```bash
python bot.py
```

Signals now appear on the website under **Live Signals**, with live accuracy for today, 7 days,
30 days and all time.

Generating a new key on the website disables the old one immediately.

## Update: live Quotex assets and payouts (for the "Select trade pair" list)

If you already applied the first patch, apply only this update:

```bash
cd ~/signal_bot
curl -sL https://raw.githubusercontent.com/anshmoderntrading-cmyk/ANSHTRADERG/main/bot-patch/signal_bot_assets_update.patch | git apply
```

Then restart the bot. Every 5 minutes it sends Quotex's asset list with live payouts to the website
(Termux shows `website: N Quotex assets/payouts updated`). New installs can use
`signal_bot_website.patch`, which now includes this update.

## Update: smart filter (better accuracy)

If you already applied the earlier patches, apply only this update:

```bash
cd ~/signal_bot
curl -sL https://raw.githubusercontent.com/anshmoderntrading-cmyk/ANSHTRADERG/main/bot-patch/signal_bot_filter_update.patch | git apply
```

Then restart the bot. Every 10 minutes it asks the website which IST hours and pairs lost too often
in the recent window (Admin → **Bot smart filter**), and it skips them. Termux shows
`11:00 IST paused (...)` during a paused hour. Paused hours and pairs come back on their own when
their results improve. New installs can use `signal_bot_website.patch`, which includes this update.
