# Server Actions Contracts — InnovatEPAM Portal Phase 1

**Date**: 2026-05-14  
**Branch**: `001-phase1-core-portal`

All mutations in Phase 1 go through Next.js Server Actions. No REST endpoints are used for mutations (file downloads are the sole exception — see `route-handlers.md`).

---

## Action: `register` — `src/actions/auth.ts`

**Purpose**: Create a new SUBMITTER account and sign the user in automatically.

### Input

```ts
// Derived from FormData via z.object(registerSchema)
{
  fullName: string;   // 2–100 chars
  email:    string;   // valid email format; stored lowercased
  password: string;   // min 8 chars
}
```

### Processing

1. Parse and validate `FormData` with `registerSchema` (Zod).
2. Check `prisma.user.findUnique({ where: { email: input.email.toLowerCase() } })`.
3. If found → return `{ errors: { email: ["Email already in use"] } }`.
4. Hash password with `bcrypt.hash(input.password, 10)`.
5. Create user: `prisma.user.create({ … role: "SUBMITTER" })`.
6. Call `signIn("credentials", { email, password, redirectTo: "/ideas" })` — auto-login after registration.

### Output (ActionState)

```ts
type ActionState =
  | { success: true }
  | { success: false; errors: Record<string, string[]> }
```

On success, `signIn` performs the redirect internally — no explicit `redirect()` call needed.  
On failure, return `{ success: false, errors: { fieldName: ["message"] } }` read from `useActionState` to render inline field errors.

### Side Effects

- New `User` row in SQLite.
- Auth.js JWT cookie issued.

### Access Control

- Public (no session required).
- If already authenticated, middleware redirects away from `/register` before the action runs.

---

## Action: `createIdea` — `src/actions/ideas.ts`

**Purpose**: Save a new idea (with optional file attachment) authored by the current session user.

### Input

```ts
// Derived from FormData
{
  title:       string;    // 5–120 chars
  description: string;    // 20–5000 chars
  category:    Category;  // TECHNICAL | PROCESS_IMPROVEMENT | CLIENT_SOLUTION | OTHER
  file?:       File;      // optional; ≤10 MB; pdf/png/jpeg/docx/pptx only
}
```

### Processing

1. Authenticate — call `await auth()`; if `session` is null → throw `new Error("Unauthorized")`.
2. Parse and validate non-file fields with `createIdeaSchema` (Zod).
3. If `file` is present and non-empty: validate with `attachmentSchema` (Zod).
4. Create `Idea` record with `status: "SUBMITTED"` and `authorId: session.user.id`.
5. If file valid: generate `uuid`, save to `./uploads/<uuid>.<ext>`, create `Attachment` record linked to the idea.
6. Return the new idea's `id` for redirect.

### Output

```ts
type ActionState =
  | { success: true;  ideaId: string }
  | { success: false; errors: Record<string, string[]> }
```

After `success: true`, the client redirects to `/ideas/${ideaId}`.

### Side Effects

- New `Idea` row.
- Optional: new `Attachment` row + file written to `./uploads/`.

### Access Control

- Requires authenticated session with `role === "SUBMITTER"`.
- Middleware blocks non-submitters before the action runs.

---

## Action: `transitionStatus` — `src/actions/evaluations.ts`

**Purpose**: Transition an idea's status and create an immutable `EvaluationHistory` record.

### Input

```ts
{
  ideaId:     string;      // UUID of the idea to transition
  newStatus:  IdeaStatus;  // UNDER_REVIEW | ACCEPTED | REJECTED
  feedback?:  string;      // Required for ACCEPTED/REJECTED; optional for UNDER_REVIEW
}
```

### Processing

1. Authenticate — `await auth()`; if null or `role !== "ADMIN"` → throw `new Error("Forbidden")`.
2. Parse input with `transitionStatusSchema` (Zod). Schema uses `z.superRefine` to enforce feedback requirement:
   ```ts
   .superRefine((val, ctx) => {
     if (["ACCEPTED", "REJECTED"].includes(val.newStatus) && !val.feedback?.trim()) {
       ctx.addIssue({ code: "custom", path: ["feedback"], message: "Feedback is required" });
     }
   })
   ```
3. Load the current idea: `prisma.idea.findUnique({ where: { id: ideaId }, select: { status: true } })`.
4. If `idea.status` is `ACCEPTED` or `REJECTED` → return `{ success: false, errors: { newStatus: ["Cannot transition a terminal idea"] } }`.
5. In a `prisma.$transaction`:
   - Update `Idea.status` to `newStatus`.
   - Create `EvaluationHistory` with `previousStatus: idea.status`, `newStatus`, `feedback`, `evaluatorId: session.user.id`.
6. Return `{ success: true }`.

### Output

```ts
type ActionState =
  | { success: true }
  | { success: false; errors: Record<string, string[]> }
```

After `success: true`, the client refreshes the page (Server Component re-render via `router.refresh()`).

### Side Effects

- `Idea.status` updated.
- New `EvaluationHistory` row created.
- Both operations wrapped in a single SQLite transaction.

### Access Control

- Requires authenticated session with `role === "ADMIN"`.
- Middleware blocks non-admins before the action runs.

---

## Shared Types

```ts
// ActionState used by all Server Actions
export type ActionState<T = undefined> =
  | { success: true; data?: T }
  | { success: false; errors: Record<string, string[]> }
```

All three action files re-use this type from a shared location (e.g., `src/lib/types.ts` or inline per file if only one consumer — following Principle VIII, extract on third occurrence).
