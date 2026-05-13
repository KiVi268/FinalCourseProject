# Route Handler Contracts — InnovatEPAM Portal Phase 1

**Date**: 2026-05-14  
**Branch**: `001-phase1-core-portal`

File downloads are the single REST endpoint in Phase 1. This is justified because Next.js Server Actions cannot stream binary responses (they always resolve to a serialized JSON-like return value). See Research Topic 4.

---

## Route Handler: `GET /api/files/[id]`

**File**: `src/app/api/files/[id]/route.ts`

**Purpose**: Stream an uploaded file attachment to an authorized caller with correct HTTP headers.

### Request

| Property | Value |
|---|---|
| Method | `GET` |
| Path | `/api/files/:id` |
| Path parameter `id` | The `Attachment.id` UUID |
| Auth | Session cookie (HttpOnly JWT managed by Auth.js) |
| Body | None |

### Authorization Matrix

| Caller | Result |
|---|---|
| Anonymous (no session) | `401 Unauthorized` |
| Authenticated submitter who IS the idea's author | `200 OK` — file streamed |
| Authenticated submitter who is NOT the idea's author | `404 Not Found` (no information disclosure) |
| Authenticated admin | `200 OK` — file streamed regardless of authorship |

### Processing

1. Call `await auth()` — if `session` is null → return `NextResponse.json({ error: "Unauthorized" }, { status: 401 })`.
2. Look up `Attachment` by `id` with `prisma.attachment.findUnique({ where: { id }, include: { idea: { select: { authorId: true } } } })`.
3. If not found → `404`.
4. Authorization check:
   - If `session.user.role === "ADMIN"` → pass.
   - If `session.user.id === attachment.idea.authorId` → pass.
   - Otherwise → `404` (not `403`, per FR-014 and US-9 acceptance scenario 2).
5. Build the file path: `path.join(UPLOADS_DIR, attachment.storedName)`.
6. Check file existence on disk: `fs.access(filePath)`. If missing → `404`.
7. Read file as `Buffer`: `fs.readFile(filePath)`.
8. Return:
   ```ts
   return new NextResponse(buffer, {
     status: 200,
     headers: {
       "Content-Type": attachment.mimeType,
       "Content-Disposition": `attachment; filename="${encodeURIComponent(attachment.originalName)}"`,
       "Content-Length": String(attachment.size),
     },
   });
   ```

### Response Headers

| Header | Value |
|---|---|
| `Content-Type` | Stored `mimeType` (e.g., `application/pdf`) |
| `Content-Disposition` | `attachment; filename="<originalName>"` (URI-encoded) |
| `Content-Length` | File size in bytes |

### Error Responses

| Status | Condition |
|---|---|
| `401` | No valid session cookie |
| `404` | Attachment record not found, file missing on disk, or caller is a non-owning submitter |
| `500` | Unexpected server error (unhandled) |

---

## Route Handler: `GET /api/auth/[...nextauth]` and `POST /api/auth/[...nextauth]`

**File**: `src/app/api/auth/[...nextauth]/route.ts`

**Purpose**: Auth.js v5 endpoint; handles all Auth.js protocol requests (sign-in, sign-out, session, CSRF token, callbacks).

```ts
// src/app/api/auth/[...nextauth]/route.ts
import { handlers } from "@/lib/auth";
export const { GET, POST } = handlers;
```

This is a pass-through — no custom logic lives here. All Auth.js configuration is in `src/lib/auth.ts`.

### Auth.js Endpoints Exposed

| Path | Method | Purpose |
|---|---|---|
| `/api/auth/signin` | GET | Sign-in page redirect (unused — we have custom `/login`) |
| `/api/auth/signin/credentials` | POST | Processes Credentials Provider form submission |
| `/api/auth/signout` | POST | Clears the session cookie |
| `/api/auth/session` | GET | Returns current session JSON (used internally by Auth.js) |
| `/api/auth/csrf` | GET | Returns CSRF token |
| `/api/auth/callback/credentials` | POST | Credentials callback (internal) |
