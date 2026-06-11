# KidAI Launch Checklist

## 1. Local setup

- [ ] Clone repo and `cd kidai`
- [ ] Install pnpm globally: `npm install -g pnpm`
- [ ] Install dependencies: `pnpm install`
- [ ] Copy env file: `cp .env.example apps/web/.env.local`
- [ ] Fill in every value in `apps/web/.env.local` (see section below)

## 2. Database

- [ ] Create a Supabase project at supabase.com
- [ ] Copy the **Connection String** from Project Settings → Database → Connection string (URI mode)
- [ ] Set `DATABASE_URL` in `.env.local`
- [ ] Generate Prisma client: `pnpm db:generate`
- [ ] Push schema to database: `pnpm db:push`

## 3. Redis (rate limiting)

- [ ] Create an Upstash Redis database at upstash.com
- [ ] Copy **UPSTASH_REDIS_REST_URL** → set as `REDIS_URL`
- [ ] Copy **UPSTASH_REDIS_REST_TOKEN** → set as `REDIS_TOKEN`

## 4. Anthropic API

- [ ] Create an API key at console.anthropic.com
- [ ] Set `ANTHROPIC_API_KEY` — this must NEVER be exposed to the browser

## 5. Email (Resend)

- [ ] Create account at resend.com
- [ ] Verify a sender domain
- [ ] Create API key → set `RESEND_API_KEY`
- [ ] Set `EMAIL_FROM` to a verified address (e.g. `KidAI <noreply@yourdomain.com>`)

## 6. Secrets

- [ ] Generate `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- [ ] Generate `CRON_SECRET`: same command

## 7. Run locally

```bash
cd kidai
pnpm install
pnpm db:generate && pnpm db:push
cd apps/web
npx tsx server.ts     # starts Next.js + Socket.io on port 3000
```

Open http://localhost:3000 — click "Register" to create your parent account, then add children from the dashboard.

## 8. Run tests

```bash
pnpm test
```

## 9. Vercel deployment

- [ ] Install Vercel CLI: `npm i -g vercel`
- [ ] `cd apps/web && vercel` — link to your Vercel project
- [ ] Add all environment variables in Vercel Dashboard → Settings → Environment Variables
- [ ] Set `NEXT_PUBLIC_APP_URL` to your production URL (e.g. `https://kidai.vercel.app`)
- [ ] Add GitHub Secrets for CI/CD:
  - `VERCEL_TOKEN` — from Vercel account settings
  - `VERCEL_ORG_ID` — from `.vercel/project.json` after linking
  - `VERCEL_PROJECT_ID` — from `.vercel/project.json` after linking

> **Note on Socket.io + Vercel**: Vercel serverless functions do not support persistent WebSocket connections. The custom `server.ts` works on any Node.js VPS (Railway, Render, Fly.io). For Vercel specifically, replace Socket.io with Pusher or Ably for real-time push.

## 10. Configure Vercel Cron

`vercel.json` at the root of `apps/web` already defines:
```json
{ "crons": [{ "path": "/api/cron/weekly-digest", "schedule": "0 8 * * 0" }] }
```
This runs every Sunday at 08:00 UTC. Vercel will send `Authorization: Bearer {CRON_SECRET}`.

## Environment variable reference

| Variable | Where to get it | Required |
|----------|----------------|----------|
| `DATABASE_URL` | Supabase → Project Settings → Database | ✅ |
| `REDIS_URL` | Upstash Console → REST API | ✅ |
| `REDIS_TOKEN` | Upstash Console → REST API | ✅ |
| `JWT_SECRET` | Generate with crypto.randomBytes | ✅ |
| `ANTHROPIC_API_KEY` | console.anthropic.com | ✅ |
| `RESEND_API_KEY` | resend.com → API Keys | ✅ |
| `EMAIL_FROM` | Verified Resend sender | ✅ |
| `NEXT_PUBLIC_APP_URL` | Your production URL | ✅ |
| `CRON_SECRET` | Generate with crypto.randomBytes | ✅ |
