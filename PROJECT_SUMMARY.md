# InnovatEPAM Portal — Project Summary

**Course**: EPAM A201 · Module 08 Project Sprint  
**Phase completed**: Phase 1 — Core Portal  
**Date**: 2026-05-14

---

## 1. Project Overview

InnovatEPAM Portal is a full-stack web application that lets EPAM employees submit innovation ideas and track them through an admin-driven review lifecycle. Two roles exist: **Submitters** (self-registered employees) who create and monitor their own proposals, and **Admins** (seeded accounts) who evaluate ideas, leave feedback, and move each idea through the states SUBMITTED → UNDER_REVIEW → ACCEPTED | REJECTED. Phase 1 delivers the complete end-to-end flow from self-registration to a final evaluation decision, including a protected file-attachment system and a light/dark/system theme toggle. The application runs as a Next.js 15 monolith backed by SQLite and is intended for local demonstration; no production deployment or external network exposure is in scope.

### Phase 1 — Delivered Features

| # | User Story | Priority | Status |
|---|---|---|---|
| US-1 | Submitter self-registration (full name, email, password; bcrypt hash; auto-login) | P1 | ✓ Done |
| US-2 | Login and logout (role-based redirect; HttpOnly cookie; no email enumeration) | P1 | ✓ Done |
| US-3 | Submit an idea (title, description, category, optional file attachment ≤10 MB) | P1 | ✓ Done |
| US-4 | View my ideas (submitter sees own ideas only, newest-first, with status badges) | P2 | ✓ Done |
| US-5 | View idea detail — submitter (full history; evaluator email hidden) | P2 | ✓ Done |
| US-6 | Admin lists all ideas (status filter; "Status: All" default) | P2 | ✓ Done |
| US-7 | Admin views idea detail (submitter email visible to admin only) | P2 | ✓ Done |
| US-8 | Admin changes idea status (state machine; feedback required for ACCEPTED/REJECTED) | P1 | ✓ Done |
| US-9 | Protected file download (401 unauth; 404 wrong submitter; 200 author/admin) | P2 | ✓ Done |
| US-10 | Theme switching (light / dark / system; persisted without FOUC) | P3 | ✓ Done |

All 18 functional requirements (FR-001 – FR-018) and all 6 success criteria (SC-001 – SC-006) are satisfied.

---

## 2. Tech Stack

Copied verbatim from `.specify/memory/constitution.md` (version 1.0.0, ratified 2026-05-14).

| Concern | Technology | Rationale |
|---|---|---|
| Runtime | Node.js 20+ | LTS baseline matching EPAM workstations |
| Framework | Next.js 15 with App Router | Full-stack RSC + Server Actions in one process |
| Language | TypeScript (strict mode) | Compiler-enforced type safety end-to-end |
| UI runtime | React 19 | `useActionState` for form state without extra libraries |
| Styling | Tailwind CSS v4 (`@theme` directive; no `tailwind.config.js`) | CSS-first tokens; auto-generated utility classes |
| Components | shadcn/ui (copy-paste into `src/components/ui`) | Accessible primitives; no version-lock dependency |
| Icons | lucide-react | Consistent icon set aligned with shadcn/ui |
| Theme switching | next-themes (light / dark / system) | Persisted preference; no FOUC on reload |
| Authentication | Auth.js v5 (NextAuth), Credentials Provider only, JWT in HttpOnly cookies | App Router–native; `auth()` works in RSC, actions, and middleware |
| Password hashing | bcryptjs | Industry-standard bcrypt; no native bindings required |
| Database | SQLite via Prisma ORM with migrations | Zero-setup local persistence; type-safe generated client |
| Validation | Zod (one schema shared between client and server) | Single source of truth; no duplication between form and action |
| File storage | Local filesystem under `./uploads/`; UUID-based filenames; downloads via protected Route Handler verifying ownership or admin role; MIME type and size validated server-side | Route Handler is the only technically justified REST endpoint (Server Actions cannot stream binary) |
| Date formatting | date-fns | Lightweight; no locale bundle unless imported |
| Utilities | uuid, clsx, tailwind-merge | Standard composition helpers for the shadcn/ui pattern |

---

## 3. SpecKit Workflow — How SDD Was Applied

### Phase 0 — `/speckit.constitution`
**Artifact**: `.specify/memory/constitution.md` (9 principles, version 1.0.0)

Before a single line of code or spec text was written, the project constitution locked the technical stack, architectural principles (server-first, Zod at every boundary, no global state), and scope guardrails for all seven phases. This gate prevented stack drift and made the later `/speckit.analyze` checks mechanical rather than judgement calls.

---

### Phase 1 — `/speckit.specify`
**Artifact**: `specs/001-phase1-core-portal/spec.md` (10 user stories, 18 FRs, 6 success criteria)

The spec captured every user story in Given/When/Then format with explicit priority labels (P1–P3) and independent test procedures. Writing acceptance scenarios before any design work forced the team to decide ambiguous behaviour (e.g., "should US-5 detail page show only the latest feedback or full history?") as a specification choice, not a coding choice.

---

### Phase 2 — `/speckit.clarify`
**Artifact**: 5 clarification questions answered, encoded in `spec.md §Clarifications`

Five underspecified areas were surfaced and resolved:
1. Evaluation history display: full chronological list, not just the most recent entry.
2. Rate limiting: explicitly deferred — local-demo only.
3. Default status filter on `/admin/ideas`: "Status: All" (no pre-selection).
4. Admin notes without a status transition: out of scope for Phase 1.
5. `previousStatus` field: add it (nullable for first entry); render as `(none) → STATUS`.

Clarification 5 directly shaped the Prisma schema, the `EvaluationHistory` model, and the `EvaluationHistoryList` component — three artefacts that would have been wrong without it.

---

### Phase 3 — `/speckit.plan`
**Artifacts**: `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `contracts/server-actions.md`, `contracts/route-handlers.md`

The plan phase produced the full constitution compliance gate (all 9 principles verified), a data model with correct nullable `previousStatus`, four research topics (Auth.js v5 JWT strategy, Tailwind v4 `@theme`, shadcn/ui + React 19, FormData file handling), typed Server Action contracts, and a five-minute setup guide. Resolving the Auth.js v5 session-type augmentation path (`@auth/core/jwt`, not `next-auth/jwt`) at research time prevented a TypeScript error that would have surfaced mid-implementation.

---

### Phase 4 — `/speckit.tasks`
**Artifact**: `specs/001-phase1-core-portal/tasks.md` (45 tasks across 13 phases)

Tasks were ordered by dependency and annotated with `[P]` (parallel-safe) and `[Story]` labels so that implementation could proceed without accidental sequencing gaps. Every task included the exact file path of the output, turning the task list into a checklist rather than a to-do prose list.

---

### Phase 5 — `/speckit.analyze`
**Ran 3 times across the planning cycle. Resolved 2 HIGH, 4 MEDIUM, 4 LOW findings before any implementation began.**

**Run 1** surfaced 2 HIGH, 3 MEDIUM, 3 LOW findings:

- **H1 — Silent admin-redirect trap**: The draft `login` Server Action description allowed an implementer to pass `redirectTo: "/ideas"` to `signIn`, which would have silently sent admin accounts to the submitter dashboard. The login succeeds, the redirect fires, and the admin is dropped into the wrong route group with no error. **Resolution**: T023 was rewritten to explicitly state "do NOT pass `redirectTo`". After `signIn` resolves, Auth.js redirects to `/`, and the role-based redirect at `src/app/page.tsx` (T022) reads the session and routes SUBMITTER → `/ideas` or ADMIN → `/admin/ideas`. The contrast with T019 (`register` action), which DOES pass `redirectTo: "/ideas"` safely because registration always creates a SUBMITTER, is now documented in T019.

- **H2 — Spec/task drift on MIME content sniffing**: The Edge Cases section of `spec.md` originally promised that the server would detect MIME mismatches via "content sniffing", but the locked stack contains no magic-byte detection library and all tasks validated only the browser-declared `file.type`. The contradiction would have surfaced during manual testing as a failed acceptance scenario. **Resolution** (per Principle VII — Minimal Dependencies): the spec Edge Case was downgraded to honestly describe declared-MIME-only validation, and a corresponding assumption was added stating that content sniffing is out of scope for Phase 1 and deferred to a future production-hardening phase.

- **M1 — Middleware matcher unspecified**: T016 described middleware behavior but said only "export `config.matcher` to protect all relevant routes" without an explicit pattern. The matcher determines whether `/` is covered, which in turn determines whether T022's unauthenticated-user branch is reachable code or dead code. **Resolution**: matcher fixed to `['/((?!_next/static|_next/image|favicon.ico|api/auth).*)']` — protects every dynamic route while excluding Next.js internals AND Auth.js endpoints (without excluding `api/auth`, the middleware would trigger on Auth.js callbacks and cause redirect loops). T022 was updated to note that the unauthenticated case is handled by middleware and cannot occur in `src/app/page.tsx`.

- **M2 — Seed idempotency required deterministic UUIDs**: `prisma.idea.upsert` requires the same `where` value across runs. Without pre-defined UUIDs, every `npm run db:seed` would generate fresh IDs and insert duplicate rows, violating the Edge Case "seed script must be idempotent". **Resolution**: four constant UUIDs (`11111111-…`, `22222222-…`, `33333333-…`, `44444444-…`) were added to the top of `prisma/seed.ts`; each is passed in both `where: { id }` and `create: { id }`.

- **M3 — Missing REJECTED seed idea**: The seed originally included only three ideas (SUBMITTED, UNDER_REVIEW, ACCEPTED). Without a REJECTED idea, the manual test checklist could not exercise the terminal-state guard without first executing a full ACCEPTED or REJECTED transition by hand. **Resolution**: a fourth seed idea in REJECTED state with one EvaluationHistory entry ("Out of scope for this quarter.") was added; FR-017 and the plan's Scale/Scope note were updated to "4 seed ideas".

- **L1, L2, L3**: T006 missing prerequisite annotation on T001; T024 described a logout button on the login form that middleware (T016) makes structurally unreachable; T030 referenced "allowed next states" without citing the state machine in `data-model.md`. All three resolved as task-text clarifications.

**Run 2** (post-remediation) caught **1 remaining MEDIUM** plus **3 new LOW**:

- **M1 (new) — Unvalidated searchParams.status**: T037 admin list page passed `searchParams.status` directly into `prisma.idea.findMany({ where: { status } })`. An invalid value (e.g., `/admin/ideas?status=HACK`) would throw a Prisma runtime error rather than degrade to "show all ideas". **Resolution**: T037 amended to validate `status` against the `IdeaStatus` enum before the query; unrecognised values yield the same result as no filter, never a 500 error.

- **L1, L2, L3**: explanation of why T019 passes `redirectTo` but T023 does not; explicit `select` clause on T033's `findMany` for consistency with T035/T037/T038; structured outline for the manual test checklist (T045) covering per-user-story sections, a dedicated keyboard accessibility section validating FR-018 and SC-006, an edge-cases section, and a seed smoke-test section.

**Run 3** (final) caught **1 MEDIUM that the previous remediation introduced** and auto-fixed it:

- **M1 — `(none)→` notation in seed history**: The M3 remediation in Run 1 added a REJECTED seed entry but described its first EvaluationHistory as `"SUBMITTED → REJECTED"`. By `data-model.md`, the first history entry on an idea has `previousStatus = null` and is rendered as `"(none) → STATUS"`. Using `"SUBMITTED → "` would mean the seed never exercises the `(none) →` rendering branch in `EvaluationHistoryList` — silently coding-around the very feature added by clarification 5. **Resolution**: seed history descriptions corrected to use `(none) → UNDER_REVIEW` and `(none) → REJECTED` for first transitions. The second history entry on the ACCEPTED idea correctly retains a non-null previous status (`UNDER_REVIEW → ACCEPTED`).

**Final analyze state**: 0 critical, 0 HIGH, 0 MEDIUM, 0 LOW, 0 constitution violations. Artifact set declared clean for `/speckit.implement`.

---

### Phase 6 — `/speckit.implement`
**All 45 tasks executed in dependency order; all marked `[X]` in `tasks.md`**

Implementation followed the task plan without deviation. TypeScript strict mode produced zero errors (`tsc --noEmit` clean). Production build compiled 11 routes. One post-implementation fix was required: a Node.js 22+ `--localstorage-file` environment interaction with Next.js's DevOverlay, resolved by `src/instrumentation.ts` polyfilling a safe in-memory `localStorage` at server startup.

---

## 4. Architecture Highlights

### Data Model

Four models, four enums; no many-to-many join tables.

```
User          id (UUID PK), email (unique), fullName, passwordHash, role (SUBMITTER|ADMIN)
Idea          id (UUID PK), title, description, category, status, authorId → User
Attachment    id, ideaId → Idea (@unique — one attachment per idea), originalName,
              storedName, mimeType, size
EvaluationHistory  id, ideaId → Idea, evaluatorId → User, previousStatus (nullable),
                   newStatus, feedback (optional), createdAt
```

`Attachment.ideaId` carries a `@unique` constraint enforcing the one-attachment-per-idea rule at the database layer, not just application logic. `EvaluationHistory.previousStatus` is nullable to represent the first transition on a never-reviewed idea; the UI renders it as `(none) → NEW_STATUS`.

### Request Lifecycle

```
Browser → middleware.ts (auth check + role redirect)
       → RSC page (await auth(); await prisma.…; render HTML)
       → <form action={serverAction}> (FormData POST)
       → Server Action (Zod parse → DB write → return ActionState)
       → useActionState (client re-renders errors or success)
```

No client-side data fetching, no `fetch()` calls from components, no global state store.

- **Server-first by default**: Every data fetch is a `await prisma.…` call inside a React Server Component. The three Server Actions (`auth.ts`, `ideas.ts`, `evaluations.ts`) are the only mutation surfaces. `"use client"` is applied to exactly four components: `LoginForm`, `RegisterForm`, `IdeaForm`, and `EvaluationDialog` — the only components that genuinely need browser state or event handlers.

- **Role-based middleware with no duplicated guards**: `src/middleware.ts` is the single location where session and role checks live. It redirects SUBMITTER away from `/admin/*`, ADMIN away from `/ideas/*`, and unauthenticated users to `/login` before any page component runs. No page component needs to re-check authentication.

- **Protected file download via Route Handler**: `src/app/api/files/[id]/route.ts` returns 401 for unauthenticated requests, 404 for unauthorized submitters (no 403 to avoid leaking idea existence), and streams the file with the original filename in `Content-Disposition` for authorized callers. This is the only REST endpoint in the codebase — its existence is justified because Server Actions cannot stream binary responses.

- **Structurally impossible evaluator email leak**: `EvaluationHistoryList` is shared by both the submitter detail page (`/ideas/[id]`) and the admin detail page (`/admin/ideas/[id]`). The component receives `evaluatorName: string` — the server components never pass `evaluatorEmail` to it, so the evaluator email cannot appear on the submitter view regardless of future edits to the component.

- **Deterministic seed UUIDs for idempotency**: `prisma/seed.ts` defines four constant UUIDs (`11111111-…`, `22222222-…`, `33333333-…`, `44444444-…`) as the primary keys of the seed ideas. Re-running `npm run db:seed` or `npm run db:reset` always produces exactly the same four rows with the same IDs, making demo state reproducible.

---

## 5. Demo Script

The SC-002 success criteria sequence from `spec.md`, formatted as a numbered walkthrough.

1. Open `http://localhost:3000`. Confirm redirect to `/login` (unauthenticated middleware gate).
2. Log in as **submitter** (`demo@innovatepam.local` / `Demo1234!`). Confirm redirect to `/ideas` showing four seeded ideas with distinct status badges.
3. Click **Submit New Idea**. Fill in title, description, category. Attach a PDF. Submit. Confirm redirect to the new idea's detail page showing status **SUBMITTED**.
4. Navigate back to `/ideas`. Confirm the new idea appears at the top of the list, newest-first.
5. Open the seeded **ACCEPTED** idea. Confirm the evaluation history shows two entries rendered as `(none) → UNDER_REVIEW` and `UNDER_REVIEW → ACCEPTED` with feedback text.
6. Log out. Confirm redirect to `/login` with session cleared.
7. Log in as **admin** (`admin@innovatepam.local` / `Admin123!`). Confirm redirect to `/admin/ideas` showing all ideas from all submitters.
8. Apply the **SUBMITTED** status filter. Confirm only SUBMITTED ideas are visible. Clear the filter.
9. Open the idea submitted in step 3. Click **Evaluate**. Transition to **UNDER_REVIEW** (feedback optional). Confirm the status badge updates and a history entry appears. Evaluate again: transition to **ACCEPTED** with feedback (required). Confirm the terminal state is reflected.
10. Toggle the theme control in the navigation bar (light → dark → system). Reload the page. Confirm the last-selected preference is retained without a flash of unstyled content.

**Verifying security properties during the demo (optional, ~60 additional seconds)**

- While logged in as the submitter, manually enter `/admin/ideas` in the address bar. Confirm redirect to `/ideas`.
- Copy the file download URL from the submitter's idea detail page. Log out. Paste the URL. Confirm HTTP 401.
- Log in as a second incognito submitter (register a new account). Navigate directly to the first submitter's idea URL (`/ideas/<id>`). Confirm 404.
- While logged in as admin, attempt to click **Evaluate** on an ACCEPTED idea. Confirm the action is blocked (no transition available) and the UI reflects the terminal state.

---

## 6. Key Learnings

- **SpecKit caught the silent admin-redirect bug before any code existed.** The `/speckit.analyze` H1 finding identified that hardcoding `redirectTo: "/ideas"` in the login action would make admin accounts always land on the submitter dashboard. This class of bug — a role assumption baked into a shared action — is invisible in ad-hoc development until a tester logs in as admin.

- **Clarification 5 changed three artefacts simultaneously.** Adding `previousStatus` (nullable) to `EvaluationHistory` during `/speckit.clarify` cascaded into the Prisma schema, the seed script (which had to produce a `null → REJECTED` entry and a `null → UNDER_REVIEW` entry to exercise the rendering branch), and the `EvaluationHistoryList` component. Without the clarify phase, the schema would have been designed without this field and retrofitting it mid-implementation would have required a new migration and a UI change.

- **The seed idempotency gap (M2) would have broken every CI reset.** Using `prisma.idea.create` in the seed script looks correct but fails on the second run. The analyzer flagged this because the spec explicitly requires "idempotent upsert semantics" (edge case 5 in `spec.md`). The fix — four constant UUID constants in `seed.ts` — is two lines of code, but it is easy to miss when writing the seed in isolation.

- **Research-phase API decisions eliminate mid-sprint blockers.** Discovering during `/speckit.plan` research that `declare module "next-auth/jwt"` is unresolvable under `moduleResolution: "bundler"` (the correct path is `@auth/core/jwt`) meant the Auth.js type augmentation worked from the first commit. Without the research phase, this TypeScript error would have appeared during T014 implementation with no clear fix path.

### Challenges Encountered and Resolved

| Challenge | Root Cause | Resolution |
|---|---|---|
| `localStorage.getItem is not a function` on all pages at startup | Node.js 22+ exposes a broken `localStorage` global via `--localstorage-file` without a path; Next.js DevOverlay calls it during SSR | `src/instrumentation.ts` polyfills a safe in-memory `localStorage` at server startup before any request is served |
| `Button` component has no `asChild` prop | shadcn/ui on this project uses Base UI primitives, not Radix UI; Base UI `Button` does not implement the `asChild` pattern | Replaced with `buttonVariants()` CSS class applied directly to `<Link>` elements |
| `declare module "next-auth/jwt"` TypeScript error (TS2664) | Under `moduleResolution: "bundler"`, `next-auth/jwt` is not a resolvable path | Switched augmentation to `declare module "@auth/core/jwt"` which resolves correctly |

---

## 7. Out of Scope (Phase 2–7 Preview)

| Phase | Scope | Status |
|---|---|---|
| Phase 2 — Smart Submission Forms | Dynamic form fields by category; category-specific guidance text | Deferred — not implemented in this sprint |
| Phase 3 — Multi-Media Support | Multiple file attachments per idea; in-browser file preview | Deferred — not implemented in this sprint |
| Phase 4 — Draft Management | Save ideas as drafts; edit drafts before final submission | Deferred — not implemented in this sprint |
| Phase 5 — Multi-Stage Review | Configurable evaluation stages; stage-specific admin actions | Deferred — not implemented in this sprint |
| Phase 6 — Blind / Anonymous Review | Anonymous evaluation mode; evaluator identity revealed only after final decision | Deferred — not implemented in this sprint |
| Phase 7 — Scoring and Ranking | Multi-dimension scoring rubrics; score aggregation; idea ranking dashboard | Deferred — not implemented in this sprint |

---

## 8. Repository Map

```text
.
├── src/                        Application source (TypeScript strict mode)
│   ├── actions/                Server Actions — auth, ideas, evaluations
│   ├── app/                    Next.js App Router pages and layouts
│   │   ├── (auth)/             /login and /register (unauthenticated route group)
│   │   ├── (submitter)/        /ideas and /ideas/[id] (submitter route group)
│   │   ├── (admin)/            /admin/ideas and /admin/ideas/[id] (admin route group)
│   │   └── api/                auth catch-all and protected file download Route Handler
│   ├── components/
│   │   ├── admin/              EvaluationDialog, IdeaFilters
│   │   ├── auth/               LoginForm, RegisterForm
│   │   ├── ideas/              IdeaCard, IdeaForm, StatusBadge, EvaluationHistoryList
│   │   └── ui/                 shadcn/ui copy-pasted primitives
│   ├── lib/                    auth.ts, prisma.ts, schemas.ts, files.ts, utils.ts
│   ├── middleware.ts            Route protection and role-based redirects (single location)
│   └── instrumentation.ts      Server-startup polyfill for Node.js 22+ localStorage global
├── prisma/
│   ├── schema.prisma           4 enums, 4 models (User, Idea, Attachment, EvaluationHistory)
│   ├── seed.ts                 Idempotent seed — 2 users, 4 ideas with constant UUIDs
│   └── migrations/             Prisma migration history (20260514004722_init)
├── specs/
│   └── 001-phase1-core-portal/ All SDD artefacts: spec, plan, data-model, research,
│                               quickstart, contracts/, tasks.md, checklists/
├── docs/
│   └── manual-test-checklist.md  Human-executable test cases for all 10 user stories
├── .specify/
│   ├── memory/constitution.md  9-principle governance document (version 1.0.0)
│   ├── templates/              SpecKit phase templates
│   └── scripts/                PowerShell / Bash helper scripts
├── .env                        NEXTAUTH_SECRET + DATABASE_URL (gitignored)
├── next.config.ts              Minimal Next.js config
├── postcss.config.mjs          @tailwindcss/postcss plugin (Tailwind v4)
└── package.json                Scripts: dev, build, db:migrate, db:seed, db:reset
```

---

## 9. AI Collaboration

**Tool**: GitHub Copilot (Claude Sonnet 4.6, High reasoning effort) via VS Code agent mode (`speckit.implement`)

Every SpecKit phase was driven by the agent in the VS Code Copilot Chat panel. The agent read specification artefacts, proposed file contents, ran terminal commands, fixed TypeScript errors, and marked tasks complete in `tasks.md` — all within the same session.

**What worked well**:

- The agent respected the task ordering in `tasks.md` and the constitutional constraints without needing reminders. When a task description referenced a specific Zod schema or a specific Prisma field, the generated code matched those references exactly.
- Iterating on TypeScript errors was fast: the agent ran `tsc --noEmit`, read the error output, identified the root cause (e.g., wrong module augmentation path for Auth.js), and applied the fix in one edit without human intervention.
- The instrumentation-based `localStorage` polyfill was diagnosed and resolved autonomously: the agent read the server log, identified the Node.js 22+ `--localstorage-file` interaction, and created `src/instrumentation.ts` as a targeted, reversible fix.

**Limitations observed**:

- The VS Code integrated terminal on Windows did not echo output for some synchronous PowerShell commands, requiring the agent to fall back to writing results to temp files. This is an environment-specific limitation, not a limitation of the AI model itself.
- The agent occasionally started writing a component before reading the corresponding contract in `contracts/server-actions.md`. Prompt instructions that explicitly referenced "read contracts/ first" prevented this.

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment file and fill in NEXTAUTH_SECRET
# Windows (PowerShell)
copy .env.example .env

# macOS / Linux
cp .env.example .env

# 3. Run database migration and seed
npm run db:reset

# 4. Start development server
npm run dev
# → http://localhost:3000
```

Seed credentials:  
- Submitter: `demo@innovatepam.local` / `Demo1234!`  
- Admin: `admin@innovatepam.local` / `Admin123!`
