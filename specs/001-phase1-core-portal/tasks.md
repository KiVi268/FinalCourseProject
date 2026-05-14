---
description: "Task list for InnovatEPAM Portal — Phase 1 (Core Portal)"
---

# Tasks: InnovatEPAM Portal — Phase 1 (Core Portal)

**Input**: Design documents from `specs/001-phase1-core-portal/`

**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅

**Tests**: None — Phase 1 uses a manual test checklist only (`docs/manual-test-checklist.md`); no automated tests per plan.md.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story?] Description — file path`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label — required for user story phase tasks (e.g., [US1], [US8])
- Setup and Foundational phases have no story label
- Exact file paths are included in every task description

---

## Phase 1: Setup (Project Initialization)

**Purpose**: Scaffold the Next.js 15 monolith, install all locked dependencies, and configure tooling.

- [X] T001 Initialize Next.js 15 App Router project with TypeScript strict mode; add all locked runtime dependencies (`next@15`, `react@19`, `@prisma/client`, `next-auth@beta`, `zod`, `bcryptjs`, `next-themes`, `date-fns`, `uuid`, `lucide-react`, `clsx`, `tailwind-merge`) and dev dependencies (`prisma`, `tsx`, `@types/*`, `tailwindcss@4`, `@tailwindcss/postcss`) in `package.json`
- [X] T002 Configure Tailwind CSS v4: add `@import "tailwindcss"` directive and `@theme` block with status-badge color tokens (`--color-status-submitted`, `--color-status-under-review`, `--color-status-accepted`, `--color-status-rejected`) in `src/app/globals.css`; add `@tailwindcss/postcss` plugin in `postcss.config.mjs`
- [X] T003 [P] Enable TypeScript strict mode (`"strict": true`) and add `@` path alias (`"@/*": ["./src/*"]`) in `tsconfig.json`
- [X] T004 [P] Initialize shadcn/ui with `npx shadcn@latest init` (default style, CSS variables theme, no `tailwind.config.js`); add required primitives (`button`, `input`, `label`, `textarea`, `select`, `card`, `badge`, `dialog`, `dropdown-menu`, `sonner`, `separator`) to `src/components/ui/`
- [X] T005 [P] Create `.env.example` documenting `NEXTAUTH_SECRET` and `DATABASE_URL="file:./dev.db"`; add `prisma/dev.db`, `uploads/`, and `.env` to `.gitignore`; create baseline `next.config.ts`
- [X] T006 [P] Add npm script aliases to `package.json`: `db:migrate` → `prisma migrate dev`, `db:seed` → `tsx prisma/seed.ts`, `db:studio` → `prisma studio`, `db:reset` → `prisma migrate reset --force && npm run db:seed`; add `"prisma": { "seed": "tsx prisma/seed.ts" }` field; this task can only run after T001 (package.json must exist) but is parallel-safe with T003, T004, T005

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure — DB schema, auth config, Zod schemas, file utilities, and middleware — that MUST be complete before any user story implementation begins.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T007 Write Prisma schema in `prisma/schema.prisma`: `Role`, `Category`, `IdeaStatus` enums; `User`, `Idea`, `Attachment` (`@unique` on `ideaId`), `EvaluationHistory` (`previousStatus` nullable) models with all fields, relations, `@default`, `@unique`, and `@@index` constraints per data-model.md; set `datasource db { provider = "sqlite"; url = env("DATABASE_URL") }`
- [X] T008 Run `npx prisma migrate dev --name init` to create `prisma/migrations/<timestamp>_init/migration.sql` and generate the Prisma client; commit the migration file
- [X] T009 [P] Create HMR-safe Prisma singleton in `src/lib/prisma.ts` using the `globalThis` pattern (`globalForPrisma.prisma ?? new PrismaClient()`)
- [X] T010 [P] Create idempotent seed script in `prisma/seed.ts`: upsert 1 ADMIN (`admin@innovatepam.local` / `Admin123!`), 1 SUBMITTER (`demo@innovatepam.local` / `Demo1234!`), and 4 sample ideas, one in each lifecycle status: SUBMITTED (no history), UNDER_REVIEW (one EvaluationHistory entry, optional feedback), ACCEPTED (two EvaluationHistory entries — first: previousStatus=null, newStatus=UNDER_REVIEW, optional feedback, displayed as "(none)→UNDER_REVIEW"; second: previousStatus=UNDER_REVIEW, newStatus=ACCEPTED, feedback "Approved, great fit."), REJECTED (one EvaluationHistory entry — previousStatus=null, newStatus=REJECTED, feedback "Out of scope for this quarter.", displayed as "(none)→REJECTED"). The null previousStatus on first transitions is required by data-model.md and exercises the "(none)→STATUS" rendering branch in T034. To make `prisma.idea.upsert` idempotent, define four constant UUIDs at the top of `seed.ts` (e.g., `const SEED_IDEA_SUBMITTED_ID = '11111111-1111-1111-1111-111111111111';` and similarly for the other three ideas); pass each constant in both `where: { id }` and `create: { id }` so re-running the seed does not create duplicate rows. The seed admin and submitter users use email as the unique key for their upserts — no UUID constants needed for them; using `prisma.user.upsert` and `prisma.idea.upsert`
- [X] T011 [P] Define all Zod schemas in `src/lib/schemas.ts`: `registerSchema` (fullName, email, password ≥8), `loginSchema` (email, password), `createIdeaSchema` (title 5–120, description 20–5000, category enum), `attachmentSchema` (`z.instanceof(File)` with size ≤10 MB and MIME allowlist refinements), `transitionStatusSchema` with `z.superRefine` enforcing non-empty feedback when `newStatus` is ACCEPTED or REJECTED
- [X] T012 [P] Create `src/lib/utils.ts` with `cn()` helper combining `clsx` and `tailwind-merge`
- [X] T013 [P] Create `src/lib/files.ts`: export `ALLOWED_MIME_TYPES` constant (pdf, png, jpeg, docx, pptx), `saveUploadedFile(file: File): Promise<{ storedName: string; uuid: string }>` (generates UUID filename, writes buffer to `./uploads/`), `getFilePath(storedName: string): string` (joins `./uploads/` with stored name)
- [X] T014 Configure Auth.js v5 in `src/lib/auth.ts`: call `NextAuth(config)` and export `{ auth, handlers, signIn, signOut }`; Credentials Provider with `authorize` returning `{ id, email, fullName, role }` or `null`; `jwt` callback embedding `token.id` and `token.role`; `session` callback surfacing them; module augmentation for `next-auth` `User` and `Session` and `next-auth/jwt` `JWT` interfaces
- [X] T015 [P] Create Auth.js catch-all route handler in `src/app/api/auth/[...nextauth]/route.ts` re-exporting `{ GET, POST }` from `src/lib/auth.ts`
- [X] T016 Implement `src/middleware.ts`: wrap with `auth()` as the middleware function; redirect unauthenticated requests to `/login`; redirect ADMIN away from `/ideas/*` to `/admin/ideas`; redirect SUBMITTER away from `/admin/*` to `/ideas`; redirect authenticated users away from `/login` and `/register` to their dashboard; export an explicit `config.matcher = ['/((?!_next/static|_next/image|favicon.ico|api/auth).*)']` to protect every dynamic route while excluding Next.js internals and Auth.js endpoints (without this exclusion the middleware triggers on Auth.js callbacks and causes redirect loops). Because the matcher covers `/`, the unauthenticated-user branch in T022 (`src/app/page.tsx`) is structurally unreachable — T022's sole responsibility is the role-based redirect for already-authenticated users
- [X] T017 Create `src/components/theme-provider.tsx` as a `"use client"` re-export wrapping `ThemeProvider` from `next-themes`
- [X] T018 Create `src/app/layout.tsx`: add `suppressHydrationWarning` to `<html>`; wrap body in `<ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>`; include `<Toaster>` from `sonner`; apply global font (e.g., Geist or Inter via `next/font`)

**Checkpoint**: Foundation complete — Prisma client generated, Auth.js configured, all schemas defined, middleware active. All user story phases can now proceed.

---

## Phase 3: User Story 1 — Submitter Registration (Priority: P1) 🎯 MVP Start

**Goal**: Allow a new EPAM employee to self-register and land on their idea dashboard with no additional steps.

**Independent Test**: Navigate to `/register`, submit a valid form (fullName, email, password ≥8 chars), and verify the browser lands on `/ideas` with the nav showing the user's name.

- [X] T019 [US1] Implement `register` Server Action in `src/actions/auth.ts`: parse `FormData` with `registerSchema`; check `prisma.user.findUnique` for duplicate email and return `{ success: false, errors: { email: ["Email already in use"] } }` if found; call `bcrypt.hash(password, 10)`; create `User` with `role: "SUBMITTER"` and lowercased email; call `signIn("credentials", { email, password, redirectTo: "/ideas" })` for auto-login. Passing `redirectTo: "/ideas"` is safe here because `register` always creates a SUBMITTER and the destination is known; this differs from the `login` action (T023) which never passes `redirectTo` because the role is unknown until after the session is established
- [X] T020 [P] [US1] Create `RegisterForm` client component in `src/components/auth/RegisterForm.tsx`: `"use client"`, `useActionState(register, initialState)`, fields for `fullName`, `email`, `password`, inline `fieldErrors` rendering below each field, submit button with pending state
- [X] T021 [US1] Build `/register` page at `src/app/(auth)/register/page.tsx`: render page heading, `<RegisterForm>`, and a "Already have an account? Log in" link to `/login`
- [X] T022 [US1] Create role-based redirect in `src/app/page.tsx`: call `await auth()`; redirect SUBMITTER → `/ideas`, ADMIN → `/admin/ideas` using `redirect()`; the unauthenticated case is already handled by middleware (T016) and cannot occur here — do not add a redundant `/login` redirect branch

**Checkpoint**: User Story 1 complete — self-registration, bcrypt storage, auto-login, and redirect to `/ideas` verified.

---

## Phase 4: User Story 2 — Login and Logout (Priority: P1)

**Goal**: Allow registered users to authenticate and end their session securely.

**Independent Test**: Navigate to `/login`, enter valid credentials, confirm redirect to the role-appropriate dashboard, click logout, and confirm redirect to `/login` with session cleared.

- [X] T023 [US2] Add `login` and `logout` Server Actions to `src/actions/auth.ts`: `login` parses `FormData` with `loginSchema`, calls `signIn("credentials", { email, password })` — do NOT pass `redirectTo`; after signIn resolves, Auth.js redirects to `/`, and the role-based redirect chain at `src/app/page.tsx` (T022) reads the session role and redirects SUBMITTER → `/ideas`, ADMIN → `/admin/ideas`; adding a hard-coded `redirectTo` here would silently break admin login or cause an extra redirect round-trip; catches `CredentialsSignin` and returns `{ success: false, errors: { credentials: ["Invalid email or password"] } }`; `logout` calls `signOut({ redirectTo: "/login" })`
- [X] T024 [P] [US2] Create `LoginForm` client component in `src/components/auth/LoginForm.tsx`: `"use client"`, `useActionState(login, initialState)`, fields for `email` and `password`, inline credential-level error display, submit button with pending state
- [X] T025 [US2] Build `/login` page at `src/app/(auth)/login/page.tsx`: render page heading, `<LoginForm>`, and a "No account yet? Register" link to `/register`

**Checkpoint**: User Story 2 complete — login with role-based redirect, "Invalid email or password" error (no email enumeration), logout, and HttpOnly cookie verified.

---

## Phase 5: User Story 3 — Submit an Idea (Priority: P1)

**Goal**: Allow a logged-in submitter to submit an innovation idea with an optional file attachment.

**Independent Test**: Log in as submitter, navigate to `/ideas/new`, submit a form with valid title, description, category, and a PDF attachment, and verify redirect to the new idea's detail page showing status SUBMITTED.

- [X] T026 [US3] Implement `createIdea` Server Action in `src/actions/ideas.ts`: call `await auth()` and throw if session is null or role is not SUBMITTER; parse non-file fields with `createIdeaSchema`; if a non-empty `File` is present, validate with `attachmentSchema`; create `Idea` record with `status: "SUBMITTED"` and `authorId: session.user.id`; if file valid, call `saveUploadedFile`, create `Attachment` record with `originalName`, `storedName`, `mimeType`, `size`; return `{ success: true, data: { ideaId } }` or `{ success: false, errors }`
- [X] T027 [P] [US3] Create `IdeaForm` client component in `src/components/ideas/IdeaForm.tsx`: `"use client"`, `useActionState(createIdea, initialState)`, fields for `title`, `description`, `category` (shadcn `<Select>` with all `Category` enum values), optional `file` (`<Input type="file">`), inline `fieldErrors` per field; call `router.push(`/ideas/${state.data.ideaId}`)` on success
- [X] T028 [US3] Build `/ideas/new` page at `src/app/(submitter)/ideas/new/page.tsx`: render page heading ("Submit New Idea") and `<IdeaForm>`

**Checkpoint**: User Story 3 complete — idea creation with optional file upload, server-side MIME/size validation, and redirect to detail page verified.

---

## Phase 6: User Story 8 — Admin Changes Idea Status (Priority: P1)

**Goal**: Allow an admin to transition an idea through its lifecycle and record immutable evaluation history.

**Independent Test**: Log in as admin, open a SUBMITTED idea, transition to UNDER_REVIEW (optional feedback), then ACCEPTED (required feedback); verify status and history update immediately.

**Note**: `EvaluationDialog` is wired into the admin detail page in Phase 10 (US7). The server action and component are delivered here as P1.

- [X] T029 [US8] Implement `transitionStatus` Server Action in `src/actions/evaluations.ts`: call `await auth()` and throw if null or role is not ADMIN; parse input with `transitionStatusSchema`; load `idea.status` via `prisma.idea.findUnique`; return `{ success: false, errors: { newStatus: ["Cannot transition a terminal idea"] } }` if current status is ACCEPTED or REJECTED; run `prisma.$transaction([prisma.idea.update({ status: newStatus }), prisma.evaluationHistory.create({ previousStatus: idea.status, newStatus, feedback, evaluatorId })])`; return `{ success: true }`
- [X] T030 [P] [US8] Create `EvaluationDialog` client component in `src/components/admin/EvaluationDialog.tsx`: `"use client"`, shadcn `<Dialog>` trigger with "Evaluate" button; status `<Select>` showing only allowed next states per the state machine in data-model.md §Valid Status Transitions (UNDER_REVIEW, ACCEPTED, REJECTED filtered against current status — terminal states have no allowed transitions); `<Textarea>` for feedback marked required when next status is ACCEPTED or REJECTED; `useActionState(transitionStatus, initialState)`; call `router.refresh()` on success; display `fieldErrors` inline

**Checkpoint**: User Story 8 server action and dialog component ready — final wiring into admin detail page occurs in Phase 10.

---

## Phase 7: User Story 4 — View My Ideas (Submitter) (Priority: P2)

**Goal**: Allow a logged-in submitter to see all their own ideas newest-first with current status.

**Independent Test**: Log in as the seeded demo submitter, navigate to `/ideas`, verify seeded ideas appear; verify that no other submitter's ideas are visible.

- [X] T031 [P] [US4] Create `StatusBadge` component in `src/components/ideas/StatusBadge.tsx`: map each `IdeaStatus` value to a `bg-status-*` Tailwind utility class from `@theme`; always include a text label (never colour-only) for accessibility; accept `status: IdeaStatus` prop
- [X] T032 [P] [US4] Create `IdeaCard` component in `src/components/ideas/IdeaCard.tsx`: display title, category, `<StatusBadge>`, and formatted submission date (using `date-fns`); wrap in a link to `/ideas/[id]`; accept `idea: { id, title, category, status, createdAt }` prop
- [X] T033 [US4] Build submitter ideas list page at `src/app/(submitter)/ideas/page.tsx`: call `await auth()`, query `prisma.idea.findMany({ where: { authorId: session.user.id }, select: { id: true, title: true, category: true, status: true, createdAt: true }, orderBy: { createdAt: "desc" } })` — the explicit `select` matches the pattern of T035/T037/T038 and avoids accidentally streaming description or other large fields to the list view; render list of `<IdeaCard>`; render empty state with "Submit your first idea" CTA linking to `/ideas/new` when list is empty

**Checkpoint**: User Story 4 complete — per-submitter idea isolation, newest-first ordering, and empty state verified.

---

## Phase 8: User Story 5 — View Idea Details (Submitter) (Priority: P2)

**Goal**: Allow a submitter to read full idea content, current status, evaluation history, and download any attachment.

**Independent Test**: Log in as demo submitter, open an evaluated idea, verify feedback text, status, chronological history entries, and attachment download link are all present.

- [X] T034 [P] [US5] Create `EvaluationHistoryList` component in `src/components/ideas/EvaluationHistoryList.tsx`: accept `entries: (EvaluationHistory & { evaluator: { fullName: string } })[]` prop — the `evaluator` select MUST include only `fullName`, never `email`, so evaluator email is structurally impossible to render regardless of viewer role; render each entry as `"(none) → NEW_STATUS by FullName on Date"` when `previousStatus` is null, or `"PREV → NEW by FullName on Date"` otherwise; order chronologically (ascending `createdAt`); this is the single shared component used by both the submitter detail page (T035) and the admin detail page (T038) — no role-specific variants
- [X] T035 [US5] Build submitter idea detail page at `src/app/(submitter)/ideas/[id]/page.tsx`: query `prisma.idea.findUnique({ where: { id }, include: { attachment: true, history: { include: { evaluator: { select: { fullName: true } } }, orderBy: { createdAt: "asc" } } } })`; call `notFound()` if idea is not found or `idea.authorId !== session.user.id`; render title, description, category, `<StatusBadge>`, formatted submission date, `<EvaluationHistoryList>`, and attachment download link to `/api/files/[attachment.id]` with `attachment.originalName` as link text

**Checkpoint**: User Story 5 complete — detail view with history, 404 guard, and attachment download link verified.

---

## Phase 9: User Story 6 — Admin Lists All Ideas (Priority: P2)

**Goal**: Allow an admin to view all ideas across all submitters and filter by status.

**Independent Test**: Log in as admin, navigate to `/admin/ideas`, verify all seeded ideas appear with author names; apply a status filter and verify only matching ideas are shown.

- [X] T036 [P] [US6] Create `IdeaFilters` client component in `src/components/admin/IdeaFilters.tsx`: `"use client"`, shadcn `<Select>` with options for each `IdeaStatus` plus an "All" option (value `""`); reads current `status` search param via `useSearchParams()`; calls `router.replace` with updated `?status=` param on change; displays "Status: All" when no filter is active
- [X] T037 [US6] Build admin ideas list page at `src/app/(admin)/admin/ideas/page.tsx`: read `status` search param from `searchParams`; validate it against the `IdeaStatus` enum (e.g., `const validStatus = (typeof rawStatus === 'string' && (Object.values(IdeaStatus) as string[]).includes(rawStatus)) ? rawStatus as IdeaStatus : undefined;`) before passing to the Prisma where clause — an unrecognised value MUST yield the same result as no filter (show all ideas), never a 500 error; query `prisma.idea.findMany({ where: validStatus ? { status: validStatus } : {}, include: { author: { select: { fullName: true } } }, orderBy: { createdAt: "desc" } })`; render `<IdeaFilters>` and a table/list with title, author full name, category, `<StatusBadge>`, and submission date per row; link rows to `/admin/ideas/[id]`

**Checkpoint**: User Story 6 complete — full idea list with status filter and author visibility verified.

---

## Phase 10: User Story 7 — Admin Views Idea Details (Priority: P2)

**Goal**: Allow an admin to view full idea content, the submitter's identity, complete evaluation history, and trigger a status transition.

**Independent Test**: Log in as admin, open the seeded evaluated idea, verify the history entry shows timestamp, evaluator name, new status, and feedback; trigger a transition and verify the UI reflects it immediately.

- [X] T038 [US7] Build admin idea detail page at `src/app/(admin)/admin/ideas/[id]/page.tsx`: query `prisma.idea.findUnique({ where: { id }, include: { author: true, attachment: true, history: { include: { evaluator: { select: { fullName: true } } }, orderBy: { createdAt: "asc" } } } })` — the `evaluator` select includes only `fullName` (not `email`), matching the T034 prop contract; call `notFound()` if not found; render title, description, category, `<StatusBadge>`, submitter full name and email (page header field per US-7 AC-1, separate from history), submission date, attachment download link; render the shared `<EvaluationHistoryList>` component from T034 without modification — evaluator email is never shown to any viewer; render `<EvaluationDialog>` passing `ideaId` and current `status`, wired to the `transitionStatus` Server Action from Phase 6

**Checkpoint**: User Stories 7 and 8 fully integrated — admin detail view, evaluation history, and live status transitions with history recording verified.

---

## Phase 11: User Story 9 — Protected File Download (Priority: P2)

**Goal**: Serve uploaded files only to authorized users (idea author or any admin).

**Independent Test**: Request the attachment URL as (a) anonymous → 401, (b) a different submitter → 404, (c) the idea's author → 200 with correct headers, (d) an admin → 200.

- [X] T039 [US9] Implement protected file download Route Handler in `src/app/api/files/[id]/route.ts`: call `await auth()` → return `NextResponse.json({ error: "Unauthorized" }, { status: 401 })` if no session; query `prisma.attachment.findUnique({ where: { id }, include: { idea: { select: { authorId: true } } } })`; return 404 if not found; authorize: pass if `session.user.role === "ADMIN"` or `session.user.id === attachment.idea.authorId`, else return 404; check file exists with `fs.access(filePath)`; return 404 if missing; return `new NextResponse(buffer, { headers: { "Content-Type": mimeType, "Content-Disposition": `attachment; filename="${encodeURIComponent(originalName)}"`, "Content-Length": String(size) } })`

**Checkpoint**: User Story 9 complete — authorization matrix for file download (401/404/200) verified.

---

## Phase 12: User Story 10 — Theme Switching (Priority: P3)

**Goal**: Allow any user to switch between light, dark, and system themes with preference persisted across reloads.

**Independent Test**: Toggle the theme control through light → dark → system modes, reload the page, verify the last-selected theme is applied without a flash of the wrong theme.

- [X] T040 [US10] Create `ThemeToggle` client component in `src/components/theme-toggle.tsx`: `"use client"`, use `useTheme()` from `next-themes` to cycle through `"light"`, `"dark"`, `"system"`; render a `lucide-react` icon appropriate to the current resolved theme (`Sun`, `Moon`, `Monitor`); expose as a button
- [X] T041 [US10] Add `<ThemeToggle>` to the navigation in `src/app/layout.tsx` (or a shared nav component); confirm `suppressHydrationWarning` is set on `<html>` and `disableTransitionOnChange` is present on `<ThemeProvider>` (both set in T018)

**Checkpoint**: User Story 10 complete — theme cycling and persistence across reloads without flash verified.

---

## Phase 13: Polish & Cross-Cutting Concerns

**Purpose**: Route group layouts, navigation bars, and manual test checklist finalization.

- [X] T042 [P] Create `src/app/(auth)/layout.tsx`: minimal centered-card layout wrapping children in a full-height centered column for the login and register pages
- [X] T043 [P] Create `src/app/(submitter)/layout.tsx`: navigation bar with user full name (from `auth()` session), "My Ideas" link to `/ideas`, "Submit Idea" link to `/ideas/new`, and a logout button wired to the `logout` Server Action; render `{children}` below the nav
- [X] T044 [P] Create `src/app/(admin)/layout.tsx`: navigation bar with user full name, "All Ideas" link to `/admin/ideas`, and a logout button wired to the `logout` Server Action; render `{children}` below the nav
- [X] T045 Complete `docs/manual-test-checklist.md` with the following structure: (1) one section per user story (US-1 through US-10) listing each acceptance scenario from spec.md as a step-by-step check item runnable in under 30 seconds; (2) a dedicated cross-cutting section "Keyboard Accessibility" with one item per interactive surface (registration form, login form, idea submission form, idea filter dropdown, evaluation dialog, theme toggle, logout button) verifying Tab/Enter/Space operability — directly validates FR-018 and SC-006; (3) a dedicated "Edge Cases" section walking through every edge case from spec.md §Edge Cases (invalid MIME, terminal-state transition guard, missing file on disk, expired session, repeated seed run); (4) a "Seed Smoke Test" section verifying that `npm run db:reset && npm run dev` produces the four seeded ideas in the expected statuses (SUBMITTED, UNDER_REVIEW, ACCEPTED, REJECTED)

**Final Checkpoint**: All phases complete — run `npm run db:reset && npm run dev` from a clean clone, execute the manual test checklist, and verify all 10 user stories pass.

---

## Implementation Strategy

### MVP Scope (Minimum Viable Demo)

Complete **Phases 1–5** (Setup → Foundation → US1 → US2 → US3) to deliver a working registration → login → idea submission flow. This validates the full server-side architecture and the Auth.js + Prisma + Server Action stack before building the admin evaluation loop.

### Suggested Delivery Order

| Phase | Stories | Priority |
|---|---|---|
| Phase 1–2 | Setup + Foundation | Prerequisite |
| Phase 3–5 | US1, US2, US3 | P1 — MVP |
| Phase 6 | US8 (action + dialog) | P1 — but UI wired in Phase 10 |
| Phase 7–9 | US4, US5, US6 | P2 |
| Phase 10 | US7 + US8 wiring | P2 |
| Phase 11 | US9 | P2 |
| Phase 12 | US10 | P3 |
| Phase 13 | Polish | Last |

### Phase Dependencies

```
Phase 1 (Setup)
  └── Phase 2 (Foundation)
        ├── Phase 3 (US1: Register) → Phase 4 (US2: Login) → Phase 5 (US3: Submit)
        ├── Phase 6 (US8: Action + Dialog) [server action independent; dialog wired in Phase 10]
        ├── Phase 7 (US4: View My Ideas) [requires US3 ideas in DB]
        ├── Phase 8 (US5: Idea Detail Submitter) [requires US4 components]
        ├── Phase 9 (US6: Admin List) [requires Foundation + seeded data]
        ├── Phase 10 (US7: Admin Detail + US8 Dialog wiring) [requires US6 + Phase 6 components]
        ├── Phase 11 (US9: File Download) [requires US3 file upload path]
        ├── Phase 12 (US10: Theme) [independent after Foundation]
        └── Phase 13 (Polish) [requires all phases]
```

### Parallel Execution Opportunities

Within a phase, all `[P]`-marked tasks can be worked simultaneously:

| Phase | Parallel Batch |
|---|---|
| Phase 1 | T003, T004, T005, T006 in parallel after T001+T002 |
| Phase 2 | T009–T013 in parallel after T007+T008; T015 after T014 |
| Phase 3 | T020 (RegisterForm) in parallel with T019 (Server Action) |
| Phase 5 | T027 (IdeaForm) in parallel with T026 (createIdea action) |
| Phase 6 | T030 (EvaluationDialog) in parallel with T029 (transitionStatus action) |
| Phase 7 | T031 (StatusBadge) and T032 (IdeaCard) in parallel before T033 (page) |
| Phase 8 | T034 (EvaluationHistoryList) in parallel with T035 (detail page) |
| Phase 9 | T036 (IdeaFilters) in parallel with T037 (admin list page) |
| Phase 13 | T042, T043, T044 in parallel |

---

## Dependencies Summary

| User Story | Depends On | Blocks |
|---|---|---|
| US1 Register | Foundation | US2, US3, US4, US5 |
| US2 Login/Logout | Foundation, US1 | US3, US4, US5, US6, US7, US8, US9 |
| US3 Submit Idea | US2 | US4, US5, US9 |
| US8 Status Change | Foundation (action); Phase 10 for UI wiring | — |
| US4 View My Ideas | US3 (ideas in DB) | US5 |
| US5 Idea Detail (Submitter) | US4 components | — |
| US6 Admin List | Foundation, seed data | US7 |
| US7 Admin Detail + US8 wiring | US6, Phase 6 components | — |
| US9 File Download | US3 (file upload infrastructure) | — |
| US10 Theme | Foundation (ThemeProvider in layout) | — |
