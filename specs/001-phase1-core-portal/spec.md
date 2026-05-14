# Feature Specification: InnovatEPAM Portal — Phase 1 (Core Portal)

**Feature Branch**: `001-phase1-core-portal`

**Created**: 2026-05-14

**Status**: Draft

## Clarifications

### Session 2026-05-14

- Q: Should the submitter detail page (`/ideas/[id]`) show only the most recent feedback or the full chronological evaluation history? → A: Full chronological history — same entries as admin view, but displaying evaluator full name only (no email).
- Q: Should Phase 1 include rate limiting or account lockout on failed login attempts? → A: No — the portal is local-demo only with no public network exposure; rate limiting and account lockout are deferred to a future production-hardening phase (not Phase 2–7).
- Q: What is the default status filter on `/admin/ideas`? → A: All ideas — no filter pre-selected on first load; the filter control MUST display "Status: All" so the admin always knows the active filter state.
- Q: Can an admin add a note to an idea without transitioning its status? → A: No — notes-only entries are out of scope for Phase 1. The UNDER_REVIEW transition with optional feedback covers the "holding" signal. A Comment model may be introduced in a future phase but MUST NOT be retrofitted into EvaluationHistory.
- Q: Should EvaluationHistory store the previous status in addition to the new status? → A: Yes — add a `previousStatus` field (nullable for the first entry on an idea); render history entries as "PREVIOUS_STATUS → NEW_STATUS by EvaluatorName on Date".

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Submitter Registration (Priority: P1)

A new EPAM employee opens the portal for the first time, fills in their full name, email address, and a password, and gains immediate access to their personal idea dashboard without any additional steps.

**Why this priority**: Registration is the entry gate to every other submitter feature. Without it, no other user story for a submitter can be exercised.

**Independent Test**: Navigate to `/register`, complete the form with valid data, and verify the browser lands on `/ideas` while the nav shows the user's name.

**Acceptance Scenarios**:

1. **Given** an unregistered email address, **When** the user submits the registration form with a valid full name, email, and password (≥8 chars), **Then** the account is created, the user is auto-logged-in, and redirected to `/ideas`.
2. **Given** an email already in use, **When** the user submits the registration form, **Then** a clear error message is shown and the account is not duplicated.
3. **Given** an invalid email format, **When** the form is submitted, **Then** an inline validation error appears next to the email field.
4. **Given** a password shorter than 8 characters, **When** the form is submitted, **Then** an inline validation error appears next to the password field.
5. **Given** a successful registration, **When** the database is inspected, **Then** no plain-text password is stored; only a bcrypt hash is present.

---

### User Story 2 — Login and Logout (Priority: P1)

A registered user enters their email and password to access the portal, and can later end their session with a single action.

**Why this priority**: All authenticated features depend on a working session. Login and logout must work before any role-specific flows can be validated.

**Independent Test**: Navigate to `/login`, enter valid credentials, confirm redirect to the role-appropriate dashboard, then click logout and confirm redirect to `/login` with session cleared.

**Acceptance Scenarios**:

1. **Given** a valid submitter account, **When** the user logs in, **Then** they are redirected to `/ideas`.
2. **Given** a valid admin account, **When** the user logs in, **Then** they are redirected to `/admin/ideas`.
3. **Given** an incorrect password, **When** the user attempts login, **Then** the error message is "Invalid email or password" (no indication of whether the email exists).
4. **Given** a logged-in user, **When** the user logs out, **Then** the session cookie is cleared and the browser is redirected to `/login`.
5. **Given** a session held in an HttpOnly cookie, **When** JavaScript attempts to read it, **Then** the cookie is inaccessible from client-side code.

---

### User Story 3 — Submit an Idea (Priority: P1)

A logged-in submitter fills in a title, description, and category, optionally attaches a single supported file, and submits the idea for jury evaluation.

**Why this priority**: Idea submission is the primary value action for submitters. Without it, there is nothing for admins to evaluate.

**Independent Test**: Log in as a submitter, navigate to `/ideas/new`, complete the form with valid inputs and a PDF attachment, submit, and verify the browser redirects to the new idea's detail page showing status SUBMITTED.

**Acceptance Scenarios**:

1. **Given** valid inputs (title 5–120 chars, description 20–5000 chars, a recognised category), **When** the form is submitted, **Then** the idea is saved with status SUBMITTED and the user lands on the idea detail page.
2. **Given** a title shorter than 5 characters, **When** the form is submitted, **Then** an inline error appears next to the title field and the idea is not saved.
3. **Given** an attached file exceeding 10 MB, **When** the form is submitted, **Then** a server-side error is returned; the client-side check is a UX aid only and is not trusted.
4. **Given** an attached file with an unsupported MIME type, **When** the form is submitted, **Then** the server rejects the upload with a clear error message.
5. **Given** no file attached, **When** the form is submitted with otherwise valid data, **Then** the idea is saved without an attachment (attachment is optional).
6. **Given** validation errors on multiple fields, **When** the form is submitted, **Then** errors appear next to each invalid field and previously entered values are preserved.

---

### User Story 4 — View My Ideas (Submitter) (Priority: P2)

A logged-in submitter sees a list of all their own submitted ideas with their current status, so they can track progress at a glance.

**Why this priority**: Submitters need feedback on their submissions. This is the primary tracking surface but requires US-3 to have ideas to show.

**Independent Test**: Log in as the seeded demo submitter, navigate to `/ideas`, and verify the seeded sample ideas appear; then verify that no other submitter's ideas are visible.

**Acceptance Scenarios**:

1. **Given** a submitter with multiple ideas, **When** they navigate to `/ideas`, **Then** all their ideas are listed newest-first, each showing title, category, status, and submission date.
2. **Given** a submitter with no ideas, **When** they navigate to `/ideas`, **Then** an empty state with a "Submit your first idea" call-to-action is shown.
3. **Given** two different submitter accounts each with their own ideas, **When** either submitter views `/ideas`, **Then** they only see their own ideas, never the other's.

---

### User Story 5 — View Idea Details (Submitter) (Priority: P2)

A logged-in submitter opens one of their ideas to read its full content, current status, and any jury feedback.

**Why this priority**: Without detail visibility, submitters cannot read feedback when their idea is accepted or rejected.

**Independent Test**: Log in as the demo submitter, open an idea that has been evaluated, and verify the feedback text, status, and attachment download link are all present.

**Acceptance Scenarios**:

1. **Given** the idea's author, **When** they navigate to `/ideas/[id]`, **Then** they see title, description, category, status, submission date, and attachment download link.
2. **Given** a different submitter, **When** they navigate to `/ideas/[id]` for another user's idea, **Then** they receive a 404 (not 403).
3. **Given** an idea with one or more evaluation history entries, **When** the author views the detail page, **Then** all history entries are displayed in chronological order, each showing timestamp, evaluator full name, new status, and feedback text (if any). Evaluator email is not shown to submitters.
4. **Given** an attachment on the idea, **When** the author clicks the download link, **Then** the file is served with the correct content type and the original filename in the Content-Disposition header.

---

### User Story 6 — Admin Lists All Ideas (Priority: P2)

An admin navigates to the admin dashboard and sees all ideas from all submitters, with the ability to filter by status.

**Why this priority**: Admins cannot evaluate ideas without a consolidated view. This is the entry point to the entire admin workflow.

**Independent Test**: Log in as the seeded admin, navigate to `/admin/ideas`, verify all seeded ideas appear; apply a status filter and verify only ideas matching that status are shown.

**Acceptance Scenarios**:

1. **Given** a logged-in admin with no filter applied, **When** they navigate to `/admin/ideas`, **Then** all ideas across all submitters are listed newest-first, each showing title, author full name, category, status, and submission date; the filter control displays "Status: All".
2. **Given** a status filter applied, **When** the admin selects a specific status, **Then** only ideas with that status are displayed.
3. **Given** a logged-in submitter, **When** they navigate to `/admin/ideas`, **Then** they are redirected to `/ideas`.
4. **Given** an unauthenticated user, **When** they navigate to `/admin/ideas`, **Then** they are redirected to `/login`.

---

### User Story 7 — Admin Views Idea Details (Priority: P2)

An admin opens a specific idea to see all of its content, the submitter's identity, and the full evaluation history.

**Why this priority**: Admins need the full context of an idea and its history before making an evaluation decision.

**Independent Test**: Log in as admin, open the seeded idea that has an evaluation history entry, and verify the history entry shows timestamp, evaluator name, new status, and feedback.

**Acceptance Scenarios**:

1. **Given** a logged-in admin, **When** they navigate to `/admin/ideas/[id]`, **Then** they see title, description, category, attachment download, the submitter's full name and email, current status, and submission date.
2. **Given** an idea with evaluation history, **When** the admin views it, **Then** all history entries are displayed chronologically, each showing timestamp, evaluator full name, new status, and feedback text (if any).
3. **Given** a logged-in submitter, **When** they navigate to `/admin/ideas/[id]`, **Then** they are redirected to `/ideas`.

---

### User Story 8 — Admin Changes Idea Status (Priority: P1)

An admin transitions an idea through its lifecycle states and leaves feedback, moving the idea toward a final decision.

**Why this priority**: This is the core admin action. Without it, ideas stay permanently in SUBMITTED with no response to submitters.

**Independent Test**: Log in as admin, open an idea in SUBMITTED status, transition it to UNDER_REVIEW (optional feedback), then transition to ACCEPTED with required feedback, and verify the idea's status and history update immediately.

**Acceptance Scenarios**:

1. **Given** an idea in SUBMITTED status, **When** the admin transitions to UNDER_REVIEW, **Then** the status updates and a history entry is created; feedback is optional.
2. **Given** an idea in UNDER_REVIEW status, **When** the admin transitions to ACCEPTED or REJECTED, **Then** feedback is required; the transition is blocked if feedback is empty.
3. **Given** an idea in SUBMITTED status, **When** the admin transitions directly to ACCEPTED or REJECTED, **Then** feedback is required; the transition is blocked if feedback is empty.
4. **Given** an idea in ACCEPTED or REJECTED status, **When** the admin attempts any further transition, **Then** the server rejects the request with a clear error; the status does not change.
5. **Given** a successful status transition, **When** the page reloads, **Then** the new status is reflected in the UI and the new evaluation history entry is visible.

---

### User Story 9 — Protected File Download (Priority: P2)

Any authorized user can download an attachment only if they are permitted to see the idea it belongs to.

**Why this priority**: File access control is a security requirement. Without it, sensitive attachments could be accessed by unauthorized users.

**Independent Test**: Attempt to download the attachment URL as (a) anonymous, (b) a different submitter, (c) the idea's author, and (d) an admin; verify the expected HTTP response in each case.

**Acceptance Scenarios**:

1. **Given** an unauthenticated request to the file download endpoint, **When** the request is processed, **Then** HTTP 401 is returned.
2. **Given** a logged-in submitter who is NOT the idea's author, **When** they request the file, **Then** HTTP 404 is returned.
3. **Given** the idea's author, **When** they download the file, **Then** the file is served with the original filename in Content-Disposition and the correct Content-Type.
4. **Given** a logged-in admin, **When** they download any idea's file, **Then** the file is served correctly regardless of authorship.

---

### User Story 10 — Theme Switching (Priority: P3)

Any logged-in (or anonymous) user can switch between light, dark, and system themes to suit their visual preference.

**Why this priority**: Accessibility and comfort feature; low risk, low coupling. Implemented last as an enhancement.

**Independent Test**: Toggle the theme control in the navigation bar between light, dark, and system; reload the page and verify the last-selected preference is retained.

**Acceptance Scenarios**:

1. **Given** the navigation bar, **When** the user clicks the theme toggle, **Then** they can cycle through light, dark, and system modes.
2. **Given** a theme preference set to dark, **When** the user reloads the page, **Then** dark mode is applied without a flash of the light theme.
3. **Given** system mode selected, **When** the OS preference is dark, **Then** the portal renders in dark mode.

---

### Edge Cases

- What happens when a submitter uploads a file whose extension does not match its declared MIME type? → The server re-validates the browser-declared MIME (`file.type`) against the allowlist; this catches any client-side bypass attempt that does not also fake the MIME. True magic-byte content sniffing (e.g., a `file-type` library) is out of scope for Phase 1 — the portal is a local-demo application with no public network exposure (see Assumptions). Hardening with content sniffing is deferred to a future production-hardening phase.
- What happens when an admin tries to transition an already-terminal idea (ACCEPTED/REJECTED)? → Server returns an error; no state change occurs; UI should make terminal state obvious.
- What happens if the uploaded file on disk is missing when a download is requested? → Route Handler returns 404 with a user-friendly error; no server crash.
- What happens when the session cookie expires mid-session? → Middleware redirects the user to `/login`; no data loss on the server side.
- What happens when the seed script is run more than once? → It should be idempotent (upsert semantics) to avoid duplicate seed data.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow new users to self-register with email, full name, and password; passwords MUST be stored only as bcrypt hashes.
- **FR-002**: The system MUST authenticate users via email and password; sessions MUST be held in HttpOnly cookies issued by Auth.js v5.
- **FR-003**: The system MUST enforce two roles — SUBMITTER (default) and ADMIN (seed-only) — and route each role to their respective dashboard on login.
- **FR-004**: Submitters MUST be able to create ideas with a title (5–120 chars), description (20–5000 chars), category (TECHNICAL | PROCESS_IMPROVEMENT | CLIENT_SOLUTION | OTHER), and an optional single file attachment.
- **FR-005**: The file attachment MUST be validated server-side for MIME type (pdf, png, jpeg, docx, pptx) and size (≤10 MB); client-side validation is for UX only.
- **FR-006**: The system MUST store uploaded files on the local filesystem under `./uploads/` with UUID-based filenames.
- **FR-007**: Submitters MUST be able to view only their own ideas, sorted newest-first, with title, category, status, and submission date.
- **FR-008**: Submitters MUST be able to view the full detail of any one of their own ideas, including the full chronological evaluation history (timestamp, evaluator full name, new status, and feedback text); evaluator email MUST NOT be exposed to submitters. Other submitters' ideas MUST return 404.
- **FR-009**: Admins MUST be able to view all ideas across all submitters with filtering by status. The default state MUST show all ideas (no filter); the filter control MUST label the active selection (e.g., "Status: All", "Status: SUBMITTED").
- **FR-010**: Admins MUST be able to view the full detail of any idea, including submitter identity and the complete evaluation history.
- **FR-011**: Admins MUST be able to transition ideas through the defined lifecycle: SUBMITTED → UNDER_REVIEW → ACCEPTED | REJECTED (and SUBMITTED → ACCEPTED | REJECTED directly). Terminal states MUST NOT be further transitioned.
- **FR-012**: Feedback MUST be required when transitioning to ACCEPTED or REJECTED; feedback MUST be optional when transitioning to UNDER_REVIEW.
- **FR-013**: Every status transition MUST create an immutable evaluation history record containing: timestamp, evaluator User ID, previous status (nullable — null for the first transition on an idea), new status, and feedback text. History entries MUST be rendered as "PREVIOUS_STATUS → NEW_STATUS by EvaluatorName on Date".
- **FR-014**: File downloads MUST be served through a protected Route Handler that verifies caller identity and idea ownership before serving; unauthenticated callers receive 401; unauthorized submitters receive 404.
- **FR-015**: The UI MUST provide a theme toggle (light / dark / system) that persists across page reloads without a flash of unstyled content.
- **FR-016**: All input crossing a network boundary MUST be validated with Zod; the same Zod schema MUST be shared between the client form and the Server Action handling it.
- **FR-017**: A database seed script MUST create one admin user, one demo submitter, and four sample ideas, one per IdeaStatus value (SUBMITTED, UNDER_REVIEW, ACCEPTED, REJECTED).
- **FR-018**: All interactive UI elements MUST be keyboard-reachable; all form inputs MUST have associated labels.

### Key Entities

- **User**: Represents a registered portal account. Has an ID, full name, unique email, hashed password, role (SUBMITTER | ADMIN), and creation timestamp.
- **Idea**: An innovation proposal authored by a User with role SUBMITTER. Has an ID, title, description, category, status (SUBMITTED | UNDER_REVIEW | ACCEPTED | REJECTED), optional attachment metadata (filename, stored path, MIME type), and creation timestamp.
- **EvaluationHistory**: An immutable record of a single status transition on an Idea. Has an ID, reference to the Idea, the evaluator's User ID, the previous status (nullable — null only on the very first entry where no prior state exists), the new status applied, optional feedback text, and a timestamp. Multiple entries per idea are allowed. History entries are displayed in the format "PREVIOUS_STATUS → NEW_STATUS by EvaluatorName on Date".

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A fresh clone can be installed, migrated, seeded, and started in under five minutes following the README setup instructions.
- **SC-002**: The full end-to-end demo script (10 steps: submitter login → idea submission → status tracking → admin login → status transitions → submitter sees feedback → dark mode toggle) completes in under three minutes.
- **SC-003**: All 10 user stories are independently testable by a human following the manual test checklist in under 30 seconds per story.
- **SC-004**: An unauthenticated or unauthorized file download request never returns the file content; it always returns the appropriate HTTP error code (401 or 404).
- **SC-005**: No idea authored by one submitter is ever visible to another submitter at any route.
- **SC-006**: All interactive elements on every page are reachable and operable using only the keyboard (Tab / Enter / Space).

## Assumptions

- The portal is deployed locally for development and demo; production deployment and scalability are out of scope.
- SQLite is sufficient for the single-developer demo context; no concurrent write contention is anticipated.
- Only the latest stable versions of Chrome, Firefox, and Edge need to be supported; no mobile browser support is required.
- Admins are never created through the UI; all admin accounts are managed via the seed script.
- "Newest first" ordering uses the idea's creation timestamp with no secondary sort key needed.
- The `./uploads/` directory is created automatically by the application at first run if it does not exist.
- Phase 1 has no pagination; it is assumed that the seed data plus any manually entered demo data will not exceed a single reasonable page of results.
- Email verification after registration is out of scope for Phase 1.
- Rate limiting on login attempts and account lockout are explicitly deferred to a future production-hardening phase. They are out of scope for Phases 1–7. The portal is a local-demo application with no public network exposure.
- Admin notes on an idea without a status transition are out of scope for Phase 1. If a comment thread is needed in a later phase it MUST be implemented as a separate model, not retrofitted into EvaluationHistory.
- True content sniffing (magic-byte detection) of uploaded files is out of scope for Phase 1; server-side validation uses the browser-declared MIME type (`file.type`) compared against the allowlist.
