# Campus Circle — Private College Marketplace

A dark-mode-first, invite-only campus marketplace designed exclusively for your college group. All listings, seller contacts, and price negotiations are protected behind private group authentication.

## 1. Configure your private college group
Copy `.env.example` to `.env` in the repository root and customize:

```env
COLLEGE_NAME=Your College Name
PRIVATE_INVITE_CODE=YOUR-SECRET-CODE
ALLOWED_EMAIL_DOMAINS=          # optional, e.g. mycollege.edu.in
PRIVATE_MODE=true
AUTH_SECRET=replace-with-a-long-random-secret
```

- Leave `ALLOWED_EMAIL_DOMAINS` empty if classmates use Gmail — they still **must** enter `PRIVATE_INVITE_CODE` to join.
- Set `ALLOWED_EMAIL_DOMAINS=mycollege.edu.in` to require **both** a verified college email domain and the invite code.
- Once logged in as **Admin** (`aarav@gmail.com` / `campus1234` in local seed mode), click **Group Admin** in the header to edit the group name, copy/regenerate the invite code, share a one-click invite link (`?invite=CODE`), or remove members.

## 2. Run locally (private PC only)
```bash
npm run dev
```
- Binds strictly to `127.0.0.1` (not exposed on the network).
- Frontend: `http://localhost:5173`
- Private Core API: `http://localhost:8080`
- Search Engine (FastAPI + optional C library): `http://localhost:8000`

## 3. Run for your college Wi-Fi / Hotspot group only (LAN mode)
```bash
npm run dev:lan
```
Shares the app only with devices connected to the same college Wi-Fi or mobile hotspot, while still requiring the invite code to sign up.

## 4. Deploy privately to Vercel + Supabase
1. Create a project on [Supabase](https://supabase.com) and run `supabase/schema.sql` in the SQL Editor.
2. Add these environment variables in Vercel Project Settings:
   - `COLLEGE_NAME`
   - `PRIVATE_INVITE_CODE`
   - `ALLOWED_EMAIL_DOMAINS` (optional)
   - `PRIVATE_MODE=true`
   - `AUTH_SECRET`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Deploy with `vercel --prod` from the repository root (`vercel.json` builds `frontend/dist` and exposes serverless `/api/*` endpoints).
