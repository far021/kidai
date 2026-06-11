# scaffold-route

Generates a Next.js App Router API route file with a full JWT auth guard.

## Usage

```
/scaffold-route <path> <role> [methods]
```

- `path`    — route path relative to `app/`, e.g. `api/children/[id]`
- `role`    — required role: `parent` | `child` | `any`
- `methods` — comma-separated HTTP verbs to scaffold, default `GET,POST`

## Example

```
/scaffold-route api/children/[id] parent GET,PATCH,DELETE
```

## What to generate

Create `apps/<app>/app/<path>/route.ts` with:

1. Import `verifyAuth` from `@/lib/auth` — call it first in every handler.
2. If `role` is `parent`: assert `session.role === "PARENT"`.
3. If `role` is `child`: assert `session.role === "CHILD"` AND that the requested
   resource's `familyId` matches `session.familyId`.
4. Parse and validate the request body with Zod (`z.object({...})`).
5. Wrap the DB call in a `try/catch`; return structured JSON errors.
6. Use named exports: `export async function GET(...)`, `export async function POST(...)`, etc.
7. Never use `any`. Never expose raw Prisma errors to the client.

## Template

```typescript
import { type NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { prisma } from "@kidai/db";
import { z } from "zod";

export async function GET(req: NextRequest) {
  const session = await verifyAuth(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // TODO: implement
}
```
