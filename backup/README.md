# Weekly database backup

GitHub makes a backup of the journal database every Monday 02:07 IST
(`.github/workflows/db-backup.yml`). The file is locked with your backup password (AES-256),
because this repository is public. Each backup is kept for 90 days.

## One-time setup (2 secrets)

1. **Database connection string**
   Supabase → project → **Connect** (top) → **Session pooler** → copy the URI. It looks like
   `postgresql://postgres.zwnqdyvwyqixmyhejxdo:[YOUR-PASSWORD]@aws-....pooler.supabase.com:5432/postgres`.
   Replace `[YOUR-PASSWORD]` with the database password
   (Project Settings → Database → **Reset database password** if you do not know it).
   Use the *Session pooler* one, not "Direct connection" (GitHub cannot reach that).
2. GitHub → repository → **Settings → Secrets and variables → Actions → New repository secret**:
   - `SUPABASE_DB_URL` = the connection string from step 1
   - `BACKUP_PASSWORD` = a new long password you choose. **Write it down safely.**
     Without it the backups cannot be opened.
3. GitHub → **Actions → Weekly database backup → Run workflow** once to test. A green tick means it works.

Never paste these two values in chat, code or screenshots.

## Download a backup

GitHub → **Actions → Weekly database backup** → open a run → **Artifacts** → download
`atg-backup-YYYY-MM-DD` (a zip containing `atg-backup-YYYY-MM-DD.tar.gz.gpg`).

## Open (decrypt) a backup

On a computer or in Termux (`pkg install gnupg`):

```bash
unzip atg-backup-YYYY-MM-DD.zip
gpg -d atg-backup-YYYY-MM-DD.tar.gz.gpg | tar xzf -
```

It asks for `BACKUP_PASSWORD` and gives two files:

- `public.sql`: all journal tables and data (trades, notes, rules, challenges, signals, settings …)
- `auth_users.sql`: member accounts (emails, password hashes)

## Restore (only if data is lost)

Ask for help before doing this; it writes into the database.

```bash
psql "$SUPABASE_DB_URL" -f auth_users.sql   # only into a NEW, empty project
psql "$SUPABASE_DB_URL" -f public.sql
```
