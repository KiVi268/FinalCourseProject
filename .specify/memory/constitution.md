<!--
SYNC IMPACT REPORT
==================
Version change: (none → 1.0.0) — Initial ratification
Added sections:
  - Core Principles (9 principles)
  - Locked Technical Stack
  - Project Structure
  - Testing Policy
  - Documentation Requirements
  - Commit Discipline
  - Scope Guardrails
  - Governance
Removed sections: n/a (initial version)
Templates reviewed:
  - .specify/templates/plan-template.md  ✅ reviewed; Constitution Check section aligns
  - .specify/templates/spec-template.md  ✅ reviewed; no mandatory section conflicts
  - .specify/templates/tasks-template.md ✅ reviewed; no automated test tasks required
Deferred items: none
-->

# InnovatEPAM Portal Constitution

## Core Principles

### I. Spec-Driven Development (NON-NEGOTIABLE)

Every feature MUST flow through the full SpecKit cycle in order:
`specify → clarify → plan → tasks → analyze → implement`.
No code is written without a corresponding task recorded in `tasks.md`.
Specs are never edited manually outside of SpecKit commands.
Ad-hoc changes to `spec.md`, `plan.md`, or `tasks.md` are forbidden.

### II. Type-Safety End-to-End

TypeScript strict mode is mandatory across the entire codebase.
`any` is forbidden. `@ts-ignore` MUST be accompanied by an explanatory comment.
Database types MUST originate from Prisma-generated types.
Validation types MUST originate from Zod schemas.
Prisma types and Zod schemas MUST agree at every network boundary.

### III. Server-First Architecture

React Server Components are the default. A component MUST NOT be marked
`"use client"` unless it genuinely requires browser-side state, event handlers,
or effects. All mutations go through Next.js Server Actions. REST endpoints are
only permitted when there is a concrete technical reason (e.g., file downloads).

### IV. Minimal Client JavaScript

Global client-side state libraries (Redux, Zustand, Jotai, or equivalents) are
forbidden. Form state uses `react-hook-form` only where necessary.
Server data is fetched inside Server Components and passed down as props.
No client-side data fetching layers (SWR, React Query, etc.) are permitted.

### V. Single Source of Validation Truth

Every value that crosses a network boundary MUST be validated by a Zod schema.
The same Zod schema MUST be shared between the client-side form and the Server
Action that handles it. Duplication of validation logic is forbidden.

### VI. Accessibility is a Requirement

Every interactive element MUST be keyboard-reachable.
Every form input MUST have an associated `<label>`.
`shadcn/ui` components are the default UI primitives because they ship with
accessible semantics. Custom interactive elements MUST meet WCAG 2.1 AA.

### VII. Minimal Dependencies

A new npm dependency MUST NOT be added when twenty lines of code would suffice.
The locked technical stack defined in this constitution is sufficient for all
seven phases of this project. Any deviation requires an ADR justifying it.

### VIII. Clean Code Defaults

Each function and component MUST have a single responsibility.
Names MUST be descriptive; abbreviations like `ev`, `usr`, `tmp` are forbidden.
Abstraction is premature until the same logic appears in three distinct places.
Extract a helper only on the third occurrence.

### IX. Principle of Least Surprise

When two valid approaches exist, prefer the one matching existing patterns in
this codebase. When no pattern exists, prefer the simplest approach a senior
Next.js developer would write in 2026. Clever code requires a comment explaining
why it is necessary.

## Locked Technical Stack

The following stack is fixed for all phases. Deviations require an ADR.

| Concern | Technology |
|---|---|
| Runtime | Node.js 20+ |
| Framework | Next.js 15 with App Router |
| Language | TypeScript (strict mode) |
| UI runtime | React 19 |
| Styling | Tailwind CSS v4 (`@theme` directive; no `tailwind.config.js`) |
| Components | shadcn/ui (copy-paste into `src/components/ui`) |
| Icons | lucide-react |
| Theme switching | next-themes (light / dark / system) |
| Authentication | Auth.js v5 (NextAuth), Credentials Provider only, JWT in HttpOnly cookies |
| Password hashing | bcryptjs |
| Database | SQLite via Prisma ORM with migrations |
| Validation | Zod (one schema shared between client and server) |
| File storage | Local filesystem under `./uploads/`; UUID-based filenames; downloads via protected Route Handler verifying ownership or admin role; MIME type and size validated server-side |
| Date formatting | date-fns |
| Utilities | uuid, clsx, tailwind-merge |

No OAuth providers. No REST mutation endpoints unless technically required.

## Project Structure

All application code lives under `src/`. The layout below is enforced:

```text
src/
├── actions/          # Server Actions grouped by domain
│   ├── auth.ts
│   ├── ideas.ts
│   └── evaluations.ts
├── app/
│   ├── (auth)/       # /login, /register
│   ├── (submitter)/  # /ideas and related submitter routes
│   └── (admin)/      # /admin and related admin routes
├── components/
│   └── ui/           # shadcn/ui copy-pasted components
├── lib/
│   ├── auth.ts       # Auth.js configuration
│   ├── prisma.ts     # Prisma singleton
│   └── schemas.ts    # All Zod schemas
└── middleware.ts     # Route guards by session and role
```

Route groups separate concerns strictly. The `middleware.ts` at `src/` root is
the sole place where session and role checks for route protection live.

## Testing Policy

No automated unit, integration, or end-to-end tests are required for the MVP.
A manual test checklist MUST be maintained at `docs/manual-test-checklist.md`.
The checklist MUST be updated whenever a new feature is added.
Every checklist item MUST be executable in under 30 seconds by a human following
the written steps.

## Documentation Requirements

Every non-trivial architectural decision MUST be recorded as an ADR in
`docs/adr/` using the **Context / Decision / Consequences** template.
`README.md` MUST always contain working setup instructions matching the current
codebase state.
`PROJECT_SUMMARY.md` is the final deliverable and MUST be updated at the end of
each phase.

## Commit Discipline

Conventional Commits prefixes are required: `feat`, `fix`, `docs`, `chore`,
`refactor`, `style`, `test`.
Every commit message MUST be self-explanatory without reading the diff.
Commits with messages such as "wip" or "updates" are forbidden on the main
branch.

## Scope Guardrails

This constitution governs Phase 1 (core portal) only.
The following features are explicitly **OUT OF SCOPE** for Phase 1 and MUST NOT
be implemented or scaffolded until a separate spec branch is created:
- Smart/dynamic submission forms (Phase 2)
- Multi-media attachment support (Phase 3)
- Draft management (Phase 4)
- Multi-stage review workflow (Phase 5)
- Blind/anonymous review (Phase 6)
- Scoring and ranking (Phase 7)

## Governance

This constitution supersedes all other practices and conventions.
Any amendment MUST increment the version following semantic versioning:
- **MAJOR**: Backward-incompatible governance or principle removal/redefinition
- **MINOR**: New principle or section added, or materially expanded guidance
- **PATCH**: Clarifications, wording fixes, non-semantic refinements

All SpecKit phases (specify, plan, tasks, implement) MUST verify compliance with
this constitution before proceeding. The `/speckit.plan` Constitution Check gate
MUST pass before Phase 0 research begins.

**Version**: 1.0.0 | **Ratified**: 2026-05-14 | **Last Amended**: 2026-05-14
