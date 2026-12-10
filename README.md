# shoot ur shot 💘

Make a cute interactive invite and ask someone out. Spec and build plan: [`CLAUDE.md`](./CLAUDE.md).

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in the values (never commit this file)
npm run dev
```

## Setup checklist

1. **Supabase**: run [`supabase/schema.sql`](./supabase/schema.sql) in SQL Editor.
2. **Vercel → Settings → Environment Variables** (Production + Preview + Development):
   `NEXT_PUBLIC_SUPABASE_URL` (Project URL, `https://xxxx.supabase.co`),
   `SUPABASE_SERVICE_ROLE_KEY` (secret / service_role key),
   `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` (Turnstile widget),
   `NEXT_PUBLIC_APP_URL` (live site URL, no trailing slash).
3. Redeploy after changing env vars.
