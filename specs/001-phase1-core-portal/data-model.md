# Data Model — InnovatEPAM Portal Phase 1

**Date**: 2026-05-14  
**Branch**: `001-phase1-core-portal`  
**Source**: `specs/001-phase1-core-portal/spec.md` + architecture arguments

---

## Enums

### `Role`
| Value | Description |
|---|---|
| `SUBMITTER` | Default role for self-registered portal users |
| `ADMIN` | Jury/evaluator role; only assignable via seed script |

### `Category`
| Value | Description |
|---|---|
| `TECHNICAL` | Technology or engineering improvement |
| `PROCESS_IMPROVEMENT` | Internal process or efficiency improvement |
| `CLIENT_SOLUTION` | Client-facing product or service idea |
| `OTHER` | Ideas that do not fit the above categories |

### `IdeaStatus`
| Value | Description | Terminal? |
|---|---|---|
| `SUBMITTED` | Initial state on idea creation | No |
| `UNDER_REVIEW` | Admin has begun evaluation | No |
| `ACCEPTED` | Idea approved; requires feedback | Yes |
| `REJECTED` | Idea declined; requires feedback | Yes |

#### Valid Status Transitions

```
SUBMITTED    ──────► UNDER_REVIEW ──► ACCEPTED
     │                                  ▲
     └──────────────────────────────────┘
     │
     └──► REJECTED (from SUBMITTED or UNDER_REVIEW)
```

- `ACCEPTED → *`: forbidden  
- `REJECTED → *`: forbidden  
- Feedback is **required** for ACCEPTED and REJECTED transitions  
- Feedback is **optional** for the UNDER_REVIEW transition

---

## Models

### `User`

Represents a registered portal account.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(uuid())` | UUID primary key |
| `email` | `String` | `@unique` | Stored lowercased; used for auth lookup |
| `fullName` | `String` | required | Displayed in idea lists and history entries |
| `passwordHash` | `String` | required | bcryptjs hash of the user's password (cost 10); never returned to the client; never serialized in API responses |
| `role` | `Role` | `@default(SUBMITTER)` | ADMIN assignable via seed only |
| `createdAt` | `DateTime` | `@default(now())` | Registration timestamp |
| `ideas` | `Idea[]` | relation | Ideas authored by this user |
| `evaluations` | `EvaluationHistory[]` | relation | History entries where this user is the evaluator |

**Indexes**: `@@index([email])` (covered by `@unique`, no extra index needed)

---

### `Idea`

An innovation proposal authored by a SUBMITTER.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(uuid())` | UUID primary key |
| `title` | `String` | required | 5–120 characters (enforced by Zod, not DB) |
| `description` | `String` | required | 20–5000 characters (enforced by Zod, not DB) |
| `category` | `Category` | required | Enum value |
| `status` | `IdeaStatus` | `@default(SUBMITTED)` | Lifecycle state |
| `authorId` | `String` | required | FK → `User.id` |
| `author` | `User` | relation | `@relation(fields: [authorId], references: [id])` |
| `attachment` | `Attachment?` | relation | Optional; single attachment in Phase 1 |
| `history` | `EvaluationHistory[]` | relation | Chronological evaluation history |
| `createdAt` | `DateTime` | `@default(now())` | Submission timestamp; used for "newest-first" ordering |
| `updatedAt` | `DateTime` | `@updatedAt` | Auto-updated on any field change |

**Indexes**: `@@index([authorId])`, `@@index([status])`

---

### `Attachment`

Metadata for a file uploaded with an idea. The file itself is stored on disk.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(uuid())` | UUID primary key; used as the segment in `/api/files/[id]` |
| `ideaId` | `String` | `@unique` | FK → `Idea.id`; `@unique` enforces single attachment per idea in Phase 1 |
| `idea` | `Idea` | relation | `@relation(fields: [ideaId], references: [id])` |
| `originalName` | `String` | required | Original filename as uploaded by the user |
| `storedName` | `String` | required | `<uuid>.<ext>` — the name of the file on disk under `./uploads/` |
| `mimeType` | `String` | required | MIME type validated server-side (e.g., `application/pdf`) |
| `size` | `Int` | required | File size in bytes |
| `createdAt` | `DateTime` | `@default(now())` | Upload timestamp |

> **Phase 3 note**: `@unique` on `ideaId` will be relaxed to allow multiple attachments per idea. The `storedName` column will remain; a new `displayOrder` column will be added.

---

### `EvaluationHistory`

An **immutable** record of a single status transition on an idea.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `String` | `@id @default(uuid())` | UUID primary key |
| `ideaId` | `String` | required | FK → `Idea.id` |
| `idea` | `Idea` | relation | `@relation(fields: [ideaId], references: [id])` |
| `evaluatorId` | `String` | required | FK → `User.id` (the admin who made the transition) |
| `evaluator` | `User` | relation | `@relation(fields: [evaluatorId], references: [id])` |
| `previousStatus` | `IdeaStatus?` | nullable | `null` on the first transition of an idea (no prior state exists) |
| `newStatus` | `IdeaStatus` | required | The status applied by this transition |
| `feedback` | `String?` | nullable | Required when `newStatus` is ACCEPTED or REJECTED; optional for UNDER_REVIEW (enforced by Server Action, not DB) |
| `createdAt` | `DateTime` | `@default(now())` | Transition timestamp; displayed in UI |

**Indexes**: `@@index([ideaId])`, `@@index([evaluatorId])`

**Render format**: `"PREVIOUS_STATUS → NEW_STATUS by EvaluatorName on Date"`  
When `previousStatus` is `null` (first entry), render as `"(none) → NEW_STATUS by EvaluatorName on Date"`.

---

## Relationships Diagram

```
User (1) ──── (N) Idea
User (1) ──── (N) EvaluationHistory  [as evaluator]

Idea (1) ──── (0..1) Attachment       [@unique on Attachment.ideaId]
Idea (1) ──── (N) EvaluationHistory
```

---

## Validation Rules (Zod — `src/lib/schemas.ts`)

All constraints below are enforced by Zod schemas and re-checked in the Server Action. Database constraints enforce referential integrity only.

| Entity | Field | Rule |
|---|---|---|
| User | `email` | `z.string().email()` |
| User | `fullName` | `z.string().min(2).max(100)` |
| User | `password` *(registration form field, not DB column)* | `z.string().min(8)` — validates the plaintext input before hashing; the DB column is `passwordHash` |
| Idea | `title` | `z.string().min(5).max(120)` |
| Idea | `description` | `z.string().min(20).max(5000)` |
| Idea | `category` | `z.nativeEnum(Category)` |
| Attachment | `file` | `z.instanceof(File).refine(size ≤ 10 MB).refine(type in allowlist)` |
| EvaluationHistory | `feedback` | `z.string().min(1)` when `newStatus` is ACCEPTED or REJECTED |

---

## Prisma Schema Reference

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

enum Role {
  SUBMITTER
  ADMIN
}

enum Category {
  TECHNICAL
  PROCESS_IMPROVEMENT
  CLIENT_SOLUTION
  OTHER
}

enum IdeaStatus {
  SUBMITTED
  UNDER_REVIEW
  ACCEPTED
  REJECTED
}

model User {
  id          String             @id @default(uuid())
  email       String             @unique
  fullName      String
  passwordHash  String
  role          Role               @default(SUBMITTER)
  createdAt   DateTime           @default(now())
  ideas       Idea[]
  evaluations EvaluationHistory[]
}

model Idea {
  id          String             @id @default(uuid())
  title       String
  description String
  category    Category
  status      IdeaStatus         @default(SUBMITTED)
  authorId    String
  author      User               @relation(fields: [authorId], references: [id])
  attachment  Attachment?
  history     EvaluationHistory[]
  createdAt   DateTime           @default(now())
  updatedAt   DateTime           @updatedAt

  @@index([authorId])
  @@index([status])
}

model Attachment {
  id           String   @id @default(uuid())
  ideaId       String   @unique
  idea         Idea     @relation(fields: [ideaId], references: [id])
  originalName String
  storedName   String
  mimeType     String
  size         Int
  createdAt    DateTime @default(now())
}

model EvaluationHistory {
  id             String      @id @default(uuid())
  ideaId         String
  idea           Idea        @relation(fields: [ideaId], references: [id])
  evaluatorId    String
  evaluator      User        @relation(fields: [evaluatorId], references: [id])
  previousStatus IdeaStatus?
  newStatus      IdeaStatus
  feedback       String?
  createdAt      DateTime    @default(now())

  @@index([ideaId])
  @@index([evaluatorId])
}
```

> **Note on SQLite and enums**: Prisma maps enums to `TEXT` columns in SQLite. The enum values are stored as strings. This is handled automatically by Prisma Client — no manual mapping needed.
