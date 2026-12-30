# Campus Circle — Dedicated Private College Marketplace

A dark-mode-first, invite-only campus marketplace built to run as a **dedicated server for ONE college only** — no other colleges can join, sign in, or place listings on your instance.

## 1. Create your own dedicated college server

Copy `.env.example` to `.env` in the repository root and set your college's identity:

```env
COLLEGE_NAME=Your College Name
COLLEGE_ID=your-college-slug         # auto-derived from COLLEGE_NAME if empty
PRIVATE_INVITE_CODE=YOUR-SECRET-CODE
ALLOWED_EMAIL_DOMAINS=               # optional, e.g. mycollege.edu.in
PRIVATE_MODE=true
AUTH_SECRET=replace-with-a-long-random-secret
```

Every account, session token, and listing is stamped and verified against your single `COLLEGE_ID`. Even uploaded photos are saved directly inside your own server's `data/uploads/` folder (served at `/api/media/files/<filename>`).

### Option A — One-Click Windows Launcher (College Wi-Fi / Hotspot LAN)
```powershell
.\start-private-server.ps1
```
Builds the frontend if needed and serves both the website and private API from **one port** (`3000`) to classmates on the same Wi-Fi/hotspot.

### Option B — Manual Dedicated Server Commands
```bash
npm run build        # build React app into frontend/dist
npm start            # private PC only (http://localhost:3000)
npm run start:lan    # college Wi-Fi / hotspot LAN (prints your LAN URL)
```

### Option C — Always-On Self-Hosted Server (VPS / Raspberry Pi / Railway / Fly.io)
A [`Dockerfile`](./Dockerfile) is included with a persistent `/app/data` volume storing `college-db.json` and `uploads/`:
```bash
docker build -t my-college-market .
docker run -d -p 3000:3000 \
  -e COLLEGE_NAME="Your College" \
  -e PRIVATE_INVITE_CODE="SECRET-2026" \
  -e AUTH_SECRET="long-random-secret" \
  -v $(pwd)/data:/app/data \
  my-college-market
```

## 2. Development mode (hot reload)
```bash
npm run dev       # private localhost dev (Vite :5173 + Private Core API :8080)
npm run dev:lan   # hot-reload dev on college Wi-Fi
```

## 3. Optional Vercel + Supabase cloud deploy
1. Run `supabase/schema.sql` in Supabase SQL Editor.
2. Set `COLLEGE_NAME`, `COLLEGE_ID`, `PRIVATE_INVITE_CODE`, `ALLOWED_EMAIL_DOMAINS`, `PRIVATE_MODE=true`, `AUTH_SECRET`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`.
3. Run `vercel login` then `vercel --prod`.

Default demo admin (local seed only): `aarav@gmail.com` / `campus1234` (click **Server Admin** in the header to change the group name, rotate the invite code, share invite links, or remove members).
