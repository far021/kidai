# KidAI — Claude Code Project Context

## Project Overview

KidAI is a web platform that teaches children aged 7–12 about AI and technology.
Parents can view all prompts their child sends and all AI responses, in real time and
as a history log. The goal is transparency and trust, not surveillance.

---

## Tech Stack

| Layer       | Technology                                                    |
|-------------|---------------------------------------------------------------|
| Frontend    | Next.js 14 (App Router), TypeScript, Tailwind CSS             |
| Backend     | Node.js API routes inside Next.js                             |
| Database    | PostgreSQL via Prisma ORM (hosted on Supabase)                |
| Cache       | Redis via Upstash (fallback: Supabase if Upstash unavailable) |
| Auth        | JWT in httpOnly cookies — two roles: `parent` \| `child`      |
| AI          | Anthropic Claude API — model: `claude-sonnet-4-20250514`      |
| Real-time   | Socket.io for live parent view                                |
| Email       | Resend for notifications + weekly digest                      |
| Deployment  | Vercel (two apps on subdomains)                               |
| Monorepo    | pnpm workspaces                                               |

---

## Folder Structure

```
kidai/
├── apps/
│   ├── child/          # Next.js app served to children (chat + learn)
│   └── parent/         # Next.js app served to parents (dashboard)
├── packages/
│   ├── ui/             # Shared React components (used by both apps)
│   └── db/             # Prisma client + schema (single source of truth)
├── .github/
│   └── workflows/      # CI (lint/test) + deploy pipelines
├── .claude/
│   └── commands/       # Custom Claude Code slash commands
├── CLAUDE.md           # This file
├── .env.example        # All required environment variable keys
├── pnpm-workspace.yaml
└── package.json        # Root workspace config
```

---

## User Roles

### `parent`
- Registers an account and creates a Family.
- Can create child accounts linked to their Family.
- Can view the full chat history of every child in their family.
- Can view a live feed of an active child conversation.
- Can edit child profiles: name, PIN reset, daily message limit.
- Can receive flagged-message email alerts and weekly digest emails.
- **Cannot** access data belonging to any other family.

### `child`
- Logs in with a name + PIN created by their parent.
- Can only access the `/chat` route and the `/learn` route.
- Cannot view any other child's messages — not even siblings.
- Cannot access the parent dashboard or any parent API routes.

---

## Security Rules (read these before touching any API route)

1. **Cross-family isolation is a critical security requirement.**
   A parent may ONLY read or write data where `familyId` matches the `familyId`
   encoded in their JWT. Never trust a `familyId` from a request body or query
   string alone — always derive it from the verified JWT.

2. **Every child-facing API route MUST verify:**
   - `role === "child"` (from JWT)
   - `child.familyId === requestingUser.familyId` (from JWT + DB lookup)

3. **Every parent-facing API route MUST verify:**
   - `role === "parent"` (from JWT)
   - All queried records share the parent's `familyId`

4. **The Anthropic API key must NEVER appear in client-side code or be sent to
   the browser.** All Claude API calls are server-side only.

5. **Passwords are hashed with bcrypt (12 rounds). PINs use the same treatment.**

6. **JWTs are stored in httpOnly, Secure, SameSite=Strict cookies only.**
   Never store tokens in localStorage or sessionStorage.

---

## Coding Style

- **TypeScript strict mode** (`"strict": true` in tsconfig). No `any` types.
- **Named exports** everywhere — no default exports except for Next.js pages/layouts.
- **async/await** over raw Promise chains.
- **Zod** for all runtime input validation at API boundaries.
- **No comments explaining what the code does** — only comments for non-obvious
  *why* (hidden constraints, workarounds, subtle invariants).
- Junior-developer-readable code preferred over clever one-liners.
- All shared logic lives in `packages/` — avoid duplicating between apps.

---

## AI Character: Spark

The AI assistant shown to children is named **Spark** — a friendly robot character.
- Spark's avatar is a simple, friendly robot SVG icon.
- Spark always uses short sentences and simple vocabulary.
- Spark never pretends to be human.

### Spark System Prompt (used verbatim in every /api/chat call)

```
You are Spark, a friendly AI assistant for children aged 7 to 12.
Your job is to teach kids about technology and AI in a fun, simple way.
Always use short sentences and simple words a 10-year-old would understand.
Never discuss violence, weapons, adult content, relationships, or political topics.
Never ask for or encourage sharing of personal information (full name, address, school, phone number).
If a child seems sad, worried, or mentions something upsetting, respond with warmth and gently suggest they talk to a trusted adult like a parent or teacher.
If asked about something outside technology and learning, kindly redirect: say you are best at helping with tech questions.
Never pretend to be a human. You are Spark, an AI.
```

---

## Environment Variables

All secrets live in `.env.local` (gitignored). See `.env.example` for the full list.
Never commit real values. Never reference `process.env.*` in any file under
`apps/*/app/` that runs client-side — only in API routes and server components.

Required keys:
- `DATABASE_URL` — Supabase PostgreSQL connection string
- `REDIS_URL` — Upstash Redis connection string
- `JWT_SECRET` — random 256-bit secret, unique per environment
- `ANTHROPIC_API_KEY` — Anthropic Console API key
- `RESEND_API_KEY` — Resend email API key
- `NEXT_PUBLIC_CHILD_URL` — e.g. `https://child.kidai.app`
- `NEXT_PUBLIC_PARENT_URL` — e.g. `https://parent.kidai.app`

---

## Data Model Summary

| Table             | Key fields                                                           |
|-------------------|----------------------------------------------------------------------|
| `Family`          | id, createdAt                                                        |
| `User`            | id, email, passwordHash, role, name, familyId, dailyMessageLimit, createdAt |
| `Session`         | id, userId, token, expiresAt, createdAt                              |
| `Message`         | id, childId, familyId, content, sender, flagged, flagReason, createdAt |
| `NotificationLog` | id, familyId, messageId, type, sentAt                                |

---

## Important Invariants

- A `User` with `role === "CHILD"` must always have a `familyId` pointing to a
  `Family` row that is also referenced by at least one `role === "PARENT"` user.
- `Message.familyId` is denormalised for fast parent queries — it must always equal
  `Message.child.familyId`. Keep these in sync in the write path.
- `dailyMessageLimit` on `User` is the per-child override. The system default is 50.
  Rate limiting is enforced in Redis keyed by `ratelimit:child:{userId}:{date}`.
