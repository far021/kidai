# KidAI Security Audit — apps/web

Generated: 2026-06-08

---

## POST /api/auth/register

| Severity | Finding | Mitigation |
|----------|---------|-----------|
| INFO | Password hashed with bcrypt 12 rounds | ✅ Implemented |
| INFO | Zod schema validates email + password length before touching DB | ✅ Implemented |
| INFO | Duplicate email check uses constant-time fake hash to prevent timing attacks | ✅ Implemented |
| WARNING | `familyId` is derived from DB, never from request body | ✅ JWT payload comes from DB-inserted row |
| INFO | JWT stored in httpOnly, Secure, SameSite=Strict cookie | ✅ Implemented |

---

## POST /api/auth/login?role=parent

| Severity | Finding | Mitigation |
|----------|---------|-----------|
| CRITICAL | Timing attack: attacker could enumerate valid emails by measuring response time | ✅ Always run bcrypt even when user not found (FAKE_HASH) |
| INFO | Invalid role param returns 400, not 500 | ✅ Handled |
| INFO | Role is re-verified from DB, not taken from request | ✅ `user.role !== "PARENT"` check prevents child token upgrade |

---

## POST /api/auth/login?role=child

| Severity | Finding | Mitigation |
|----------|---------|-----------|
| CRITICAL | Timing attack via email → child lookup chain | ✅ FAKE_HASH used when parent or child not found |
| INFO | PIN validated as exactly 4 digits (Zod regex) | ✅ Implemented |
| WARNING | Child's internal email contains familyId — never exposed to client | ✅ Only `id`, `name`, `dailyMessageLimit` returned to client |

---

## POST /api/auth/create-child

| Severity | Finding | Mitigation |
|----------|---------|-----------|
| CRITICAL | Parent must only create children in their own family | ✅ `familyId` taken from JWT, never from request |
| INFO | PIN hashed with bcrypt 12 rounds | ✅ Implemented |
| INFO | Duplicate child name within family returns 409 | ✅ Implemented |

---

## POST /api/chat

| Severity | Finding | Mitigation |
|----------|---------|-----------|
| CRITICAL | Must be called by CHILD role only | ✅ `session.role !== "CHILD"` → 403 |
| CRITICAL | Child's familyId must match JWT | ✅ `child.familyId !== session.familyId` → 403 |
| CRITICAL | Anthropic API key must never reach client | ✅ `"server-only"` import + server-side only call |
| WARNING | Rate limit enforced atomically via Redis INCR | ✅ Prevents TOCTOU race |
| INFO | Content pre-screened before DB write or AI call | ✅ `screenMessage()` called first |
| INFO | SSE stream: personal data / harmful → canned response, not Claude | ✅ `screen.blocked` check |
| INFO | Distress messages: flagged, NOT blocked — Claude responds with care | ✅ Implemented |
| WARNING | `void notifyNewMessage(...)` — fire-and-forget; email failure does not crash chat | ✅ Intentional; alerting is best-effort |

---

## GET /api/messages

| Severity | Finding | Mitigation |
|----------|---------|-----------|
| CRITICAL | Parent may only view messages for children in their family | ✅ `child.familyId !== session.familyId` → 404 |
| WARNING | Cursor-based pagination uses `id: { lt: cursor }` (UUID) — not guessable but not cryptographically secret | INFO: acceptable for internal dashboard |
| INFO | `flaggedOnly`, `from`, `to` filters validated by Zod | ✅ Implemented |

---

## PATCH /api/children/[childId]

| Severity | Finding | Mitigation |
|----------|---------|-----------|
| CRITICAL | Parent may only edit their own family's children | ✅ `child.familyId !== session.familyId` → 404 |
| INFO | New PIN hashed before storage | ✅ Implemented |
| INFO | Only `name`, `dailyMessageLimit`, `newPin` are writable — role and familyId cannot be changed | ✅ Whitelist approach via explicit `updates` object |

---

## DELETE /api/children/[childId]

| Severity | Finding | Mitigation |
|----------|---------|-----------|
| CRITICAL | Cross-family delete prevention | ✅ Same `familyId` check as PATCH |
| WARNING | Cascade deletes messages — irreversible | INFO: acceptable; parents own their data |

---

## GET /api/cron/weekly-digest

| Severity | Finding | Mitigation |
|----------|---------|-----------|
| CRITICAL | Route must only be callable by the cron scheduler | ✅ `Authorization: Bearer {CRON_SECRET}` checked |
| INFO | Families with zero messages in past 7 days are skipped | ✅ Reduces email noise |

---

## Middleware (all routes)

| Severity | Finding | Mitigation |
|----------|---------|-----------|
| CRITICAL | JWT verified in Edge Runtime using `jose` (not `jsonwebtoken`) | ✅ Edge-compatible |
| CRITICAL | Role-based path enforcement: CHILD cannot access parent paths | ✅ CHILD_PATHS / PARENT_PATHS lists enforced |
| INFO | Public paths bypass auth check: `/login`, `/api/auth` | ✅ Intentional |
| WARNING | Socket.io `server.ts` bypasses Next.js middleware (custom server) | INFO: socket auth should be enforced in the `join-family` event handler if needed |

---

## General

| Severity | Finding | Mitigation |
|----------|---------|-----------|
| CRITICAL | JWT_SECRET must be a strong random secret — never a dictionary word | Responsibility of deployer; enforced by `.env.example` comments |
| WARNING | `INTERNAL_API_SECRET` no longer required (apps merged) — removed from env | ✅ Simplified architecture |
| INFO | `server-only` import guard prevents lib functions from being bundled into client JS | ✅ Used in all sensitive libs |
| INFO | XSS protection in email templates via `escHtml()` | ✅ Implemented |
| INFO | No `familyId` trusted from request body anywhere | ✅ Always derived from JWT |
