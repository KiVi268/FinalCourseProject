# Manual Test Checklist — InnovatEPAM Portal Phase 1

**Last updated**: 2026-05-14  
**Branch**: `001-phase1-core-portal`

Each scenario is independently runnable in under 30 seconds. Run against a locally running dev server (`npm run dev`) with a freshly seeded database (`npm run db:seed`).

**Legend**: ☐ = not yet run | ✅ = passed | ❌ = failed

---

## Setup Checklist (run once before testing)

- ☐ `npm install` completes without errors
- ☐ `.env` file exists with `NEXTAUTH_SECRET` and `DATABASE_URL` set
- ☐ `npm run db:migrate` completes and creates `prisma/dev.db`
- ☐ `npm run db:seed` completes without errors
- ☐ `npm run dev` starts and [http://localhost:3000](http://localhost:3000) is reachable
- ☐ Browser opens to `http://localhost:3000` and redirects to `/login`

---

## US-1 — Submitter Registration

### TC-1.1: Successful registration auto-logs-in and redirects

**Steps**: Navigate to `/register` → Enter full name "Test User", email "testuser@test.com", password "Password1!" → Click **Register**  
**Expected**: Browser redirects to `/ideas`; navigation shows "Test User"  
☐ Pass / ❌ Fail

### TC-1.2: Duplicate email shows error, no new account created

**Steps**: Navigate to `/register` → Enter email "demo@innovatepam.local" (already seeded) with any valid name/password → Click **Register**  
**Expected**: Error "Email already in use" shown; still on `/register`  
☐ Pass / ❌ Fail

### TC-1.3: Invalid email format shows inline error

**Steps**: Navigate to `/register` → Enter email "not-an-email" → Tab out or submit  
**Expected**: Inline error "Invalid email" appears next to the email field  
☐ Pass / ❌ Fail

### TC-1.4: Password shorter than 8 characters shows inline error

**Steps**: Navigate to `/register` → Enter password "short" → Tab out or submit  
**Expected**: Inline error about minimum password length next to the password field  
☐ Pass / ❌ Fail

### TC-1.5: Password stored as bcrypt hash (no plaintext)

**Steps**: Register a new account → Open `prisma/dev.db` via `npm run db:studio` → Navigate to User table → Find the new user  
**Expected**: `password` column contains a bcrypt hash starting with `$2b$` or `$2a$`; no plaintext password visible  
☐ Pass / ❌ Fail

---

## US-2 — Login and Logout

### TC-2.1: Submitter login redirects to /ideas

**Steps**: Navigate to `/login` → Enter `demo@innovatepam.local` / `Demo1234!` → Click **Login**  
**Expected**: Redirects to `/ideas`  
☐ Pass / ❌ Fail

### TC-2.2: Admin login redirects to /admin/ideas

**Steps**: Navigate to `/login` → Enter `admin@innovatepam.local` / `Admin123!` → Click **Login**  
**Expected**: Redirects to `/admin/ideas`  
☐ Pass / ❌ Fail

### TC-2.3: Wrong password shows generic error (no email leak)

**Steps**: Navigate to `/login` → Enter `demo@innovatepam.local` / `WrongPassword!` → Click **Login**  
**Expected**: Error message "Invalid email or password" shown; no indication whether the email exists  
☐ Pass / ❌ Fail

### TC-2.4: Logout clears session and redirects to /login

**Steps**: Log in as demo submitter → Click **Logout** in navigation  
**Expected**: Browser redirects to `/login`; navigating back to `/ideas` redirects to `/login` again  
☐ Pass / ❌ Fail

### TC-2.5: Session cookie is HttpOnly (not readable by JavaScript)

**Steps**: Log in as any user → Open browser DevTools → Console → Run `document.cookie`  
**Expected**: The Auth.js session cookie (`next-auth.session-token` or similar) does NOT appear in the output  
☐ Pass / ❌ Fail

---

## US-3 — Submit an Idea

### TC-3.1: Valid idea with attachment saves and redirects to detail page

**Steps**: Log in as demo submitter → Navigate to `/ideas/new` → Enter title "My Great Idea", description (≥20 chars), select category "TECHNICAL", attach a valid PDF ≤10 MB → Click **Submit**  
**Expected**: Browser redirects to `/ideas/<new-id>`; idea detail page shows status "SUBMITTED" and a download link for the attachment  
☐ Pass / ❌ Fail

### TC-3.2: Title shorter than 5 characters shows inline error

**Steps**: On `/ideas/new` → Enter title "Hi" (2 chars) → Submit  
**Expected**: Inline error next to title field; idea is not saved  
☐ Pass / ❌ Fail

### TC-3.3: File exceeding 10 MB is rejected server-side

**Steps**: On `/ideas/new` → Fill all valid fields → Attach a file >10 MB → Submit  
**Expected**: Error returned from server about file size; idea is not saved  
☐ Pass / ❌ Fail

### TC-3.4: Unsupported MIME type rejected server-side

**Steps**: On `/ideas/new` → Attach a `.exe` or `.zip` file → Submit  
**Expected**: Server-side error about unsupported file type  
☐ Pass / ❌ Fail

### TC-3.5: Idea saves without attachment when none provided

**Steps**: On `/ideas/new` → Fill all fields except file → Submit  
**Expected**: Redirects to idea detail page; no attachment section visible (or "No attachment")  
☐ Pass / ❌ Fail

### TC-3.6: Multiple field errors shown simultaneously, values preserved

**Steps**: On `/ideas/new` → Enter title "Hi" (too short), description "too short" (too short), click **Submit**  
**Expected**: Both title and description show inline errors; the values entered remain in the form fields  
☐ Pass / ❌ Fail

---

## US-4 — View My Ideas (Submitter)

### TC-4.1: Submitter sees their ideas, newest first

**Steps**: Log in as `demo@innovatepam.local` → Navigate to `/ideas`  
**Expected**: All 4 seeded ideas for the demo user visible; each shows title, category, status, and submission date; newest idea appears first  
☐ Pass / ❌ Fail

### TC-4.2: Empty state shown when no ideas exist

**Steps**: Register a new account (no ideas yet) → Navigate to `/ideas`  
**Expected**: Empty state message and a "Submit your first idea" call-to-action  
☐ Pass / ❌ Fail

### TC-4.3: Submitter cannot see another submitter's ideas

**Steps**: Register second account "user2@test.com" → Submit one idea as user2 → Log in as `demo@innovatepam.local` → Navigate to `/ideas`  
**Expected**: user2's idea does NOT appear in the demo user's list  
☐ Pass / ❌ Fail

---

## US-5 — View Idea Details (Submitter)

### TC-5.1: Idea detail shows all fields and download link

**Steps**: Log in as demo submitter → Click on the seeded ACCEPTED idea  
**Expected**: Title, description, category, status, submission date, evaluation history entries, and a download link (if attachment exists) all visible  
☐ Pass / ❌ Fail

### TC-5.2: Accessing another user's idea returns 404

**Steps**: Log in as a second submitter → Manually navigate to `/ideas/<id-of-demo-user-idea>`  
**Expected**: 404 page shown (not 403, not redirected to login)  
☐ Pass / ❌ Fail

### TC-5.3: Full history shown in chronological order; evaluator email not shown

**Steps**: Log in as demo submitter → Open the seeded idea with two history entries  
**Expected**: Both entries visible in chronological order; each shows timestamp, evaluator full name, new status, and feedback; evaluator email is NOT shown  
☐ Pass / ❌ Fail

### TC-5.4: Attachment download works with correct filename and content type

**Steps**: Log in as demo submitter → Open an idea with an attachment → Click the download link  
**Expected**: File downloads with original filename in the `Content-Disposition` header; opens correctly (PDF opens as PDF, etc.)  
☐ Pass / ❌ Fail

---

## US-6 — Admin Lists All Ideas

### TC-6.1: Admin sees all ideas with "Status: All" default

**Steps**: Log in as admin → Navigate to `/admin/ideas`  
**Expected**: All seeded ideas from all submitters listed; filter control shows "Status: All"; each row shows title, author full name, category, status, submission date  
☐ Pass / ❌ Fail

### TC-6.2: Status filter narrows results

**Steps**: On `/admin/ideas` → Select filter "SUBMITTED"  
**Expected**: Only ideas with status SUBMITTED displayed  
☐ Pass / ❌ Fail

### TC-6.3: Submitter redirected away from /admin/ideas

**Steps**: Log in as demo submitter → Navigate to `/admin/ideas`  
**Expected**: Redirected to `/ideas`  
☐ Pass / ❌ Fail

### TC-6.4: Anonymous user redirected to /login

**Steps**: Ensure no session (log out) → Navigate to `/admin/ideas`  
**Expected**: Redirected to `/login`  
☐ Pass / ❌ Fail

---

## US-7 — Admin Views Idea Details

### TC-7.1: Admin sees full idea detail including submitter identity

**Steps**: Log in as admin → Navigate to `/admin/ideas` → Click on any idea  
**Expected**: Title, description, category, status, submission date, submitter's full name AND email, evaluation history all visible  
☐ Pass / ❌ Fail

### TC-7.2: Admin sees evaluation history entries in chronological order

**Steps**: Log in as admin → Open the seeded idea with evaluation history  
**Expected**: All history entries visible in chronological order; each shows timestamp, evaluator full name, new status, feedback text  
☐ Pass / ❌ Fail

### TC-7.3: Submitter redirected away from /admin/ideas/[id]

**Steps**: Log in as demo submitter → Navigate to `/admin/ideas/<any-id>`  
**Expected**: Redirected to `/ideas`  
☐ Pass / ❌ Fail

---

## US-8 — Admin Changes Idea Status

### TC-8.1: SUBMITTED → UNDER_REVIEW (feedback optional, transition succeeds)

**Steps**: Log in as admin → Open a SUBMITTED idea → Click **Change Status** → Select "UNDER_REVIEW" → Leave feedback blank → Confirm  
**Expected**: Idea status updates to UNDER_REVIEW; new history entry shows "(none) → UNDER_REVIEW by Admin on <date>"; no error for missing feedback  
☐ Pass / ❌ Fail

### TC-8.2: UNDER_REVIEW → ACCEPTED requires feedback

**Steps**: Log in as admin → Open an UNDER_REVIEW idea → Select "ACCEPTED" → Leave feedback blank → Confirm  
**Expected**: Transition blocked; error "Feedback is required"; status remains UNDER_REVIEW  
☐ Pass / ❌ Fail

### TC-8.3: UNDER_REVIEW → ACCEPTED with feedback succeeds

**Steps**: Same as TC-8.2 but enter feedback "Excellent idea, approved!" → Confirm  
**Expected**: Status updates to ACCEPTED; new history entry visible with feedback text  
☐ Pass / ❌ Fail

### TC-8.4: SUBMITTED → REJECTED with feedback succeeds

**Steps**: Open a SUBMITTED idea → Select "REJECTED" → Enter feedback "Not aligned with current strategy" → Confirm  
**Expected**: Status updates to REJECTED; history entry created  
☐ Pass / ❌ Fail

### TC-8.5: Terminal state cannot be further transitioned

**Steps**: Open an ACCEPTED idea → Attempt to change status  
**Expected**: The status-change UI is disabled or absent; if attempted via direct action, server returns an error; status does not change  
☐ Pass / ❌ Fail

### TC-8.6: Status and history update immediately on page reload

**Steps**: After any successful transition → Reload the page (F5 or Cmd+R)  
**Expected**: New status reflected in the badge; new history entry visible  
☐ Pass / ❌ Fail

---

## US-9 — Protected File Download

### TC-9.1: Anonymous request to file endpoint returns 401

**Steps**: Log out → Paste `/api/files/<any-valid-attachment-id>` in browser address bar  
**Expected**: HTTP 401 response (or a redirect that resolves to a 401 JSON body)  
☐ Pass / ❌ Fail

### TC-9.2: Non-owning submitter gets 404

**Steps**: Log in as a second submitter (not the demo user) → Navigate to `/api/files/<attachment-id-from-demo-user-idea>` directly  
**Expected**: HTTP 404 response  
☐ Pass / ❌ Fail

### TC-9.3: Author downloads file successfully

**Steps**: Log in as demo submitter → Navigate to an idea with attachment → Click the download link  
**Expected**: File downloads; `Content-Disposition` header includes the original filename  
☐ Pass / ❌ Fail

### TC-9.4: Admin downloads any file

**Steps**: Log in as admin → Open any idea with an attachment → Click the download link  
**Expected**: File downloads correctly regardless of who submitted the idea  
☐ Pass / ❌ Fail

---

## US-10 — Theme Switching

### TC-10.1: Theme toggle cycles through light, dark, system

**Steps**: Click the theme toggle button in the navigation bar three times  
**Expected**: Cycles through all three modes (light → dark → system or equivalent order); UI visually changes on each click  
☐ Pass / ❌ Fail

### TC-10.2: Dark mode preference persists across page reload

**Steps**: Set theme to dark → Reload the page (F5)  
**Expected**: Page renders in dark mode immediately; no flash of light theme before settling  
☐ Pass / ❌ Fail

### TC-10.3: System mode follows OS dark preference

**Steps**: Set OS to dark mode → Set portal theme to system → Reload  
**Expected**: Portal renders in dark mode  
☐ Pass / ❌ Fail

---

## Accessibility Spot-Check

### TC-A.1: All interactive elements keyboard-reachable

**Steps**: On any page, press Tab repeatedly  
**Expected**: Every button, link, input, and select receives visible focus; no element is skipped  
☐ Pass / ❌ Fail

### TC-A.2: All form inputs have labels

**Steps**: Open browser DevTools → Accessibility tab → Inspect any form input  
**Expected**: Each input is associated with a visible `<label>` element  
☐ Pass / ❌ Fail

### TC-A.3: Status badges communicate status via text, not only colour

**Steps**: Look at the status badge on any idea  
**Expected**: The badge text (e.g., "SUBMITTED", "ACCEPTED") is readable; status is not conveyed only by badge color  
☐ Pass / ❌ Fail

---

## Keyboard Accessibility (FR-018 / SC-006)

One item per interactive surface — verifies Tab / Enter / Space operability.

### TC-KA.1: Registration form

**Steps**: Navigate to `/register` → Tab through fields in sequence  
**Expected**: Full Name → Email → Password → Create Account button each receive visible focus; pressing Enter on the button submits the form  
☐ Pass / ❌ Fail

### TC-KA.2: Login form

**Steps**: Navigate to `/login` → Tab through fields  
**Expected**: Email → Password → Sign In button each receive focus; Enter submits the form  
☐ Pass / ❌ Fail

### TC-KA.3: Idea submission form

**Steps**: Navigate to `/ideas/new` → Tab through all fields  
**Expected**: Title → Description → Category (Space opens, arrow keys select, Enter closes) → Attachment → Submit button all reachable; Enter on Submit button submits the form  
☐ Pass / ❌ Fail

### TC-KA.4: Idea filter dropdown (admin)

**Steps**: Navigate to `/admin/ideas` → Tab to the Status filter select  
**Expected**: Select receives focus; Space opens it; arrow keys navigate options; Enter or click selects; Escape closes without selecting  
☐ Pass / ❌ Fail

### TC-KA.5: Evaluation dialog

**Steps**: Tab to and activate the "Evaluate" button with Enter → Tab through dialog  
**Expected**: Status select → Feedback textarea → Save → Cancel all reachable via Tab; Enter on Save submits; Escape closes the dialog  
☐ Pass / ❌ Fail

### TC-KA.6: Theme toggle

**Steps**: Tab to the theme toggle button in the nav bar  
**Expected**: Button receives visible focus; Enter or Space activates the toggle and cycles the theme  
☐ Pass / ❌ Fail

### TC-KA.7: Logout button

**Steps**: Tab to the "Log Out" button in the nav bar  
**Expected**: Button receives visible focus; Enter activates it and ends the session  
☐ Pass / ❌ Fail

---

## Edge Cases

### TC-EC.1: Invalid MIME type — extension/content mismatch

**Steps**: Rename a `.txt` or `.exe` file to `evil.pdf` → Attempt to upload it on `/ideas/new`  
**Expected**: Server validates the browser-declared `file.type`; the file is rejected with an error message; idea is not saved  
☐ Pass / ❌ Fail

### TC-EC.2: Terminal-state transition guard

**Steps**: Log in as admin → Open the ACCEPTED (or REJECTED) seeded idea → Attempt to trigger a status transition  
**Expected**: The Evaluate button is absent; if a POST is forced (via devtools/curl), the server returns `"Cannot transition a terminal idea"` and the status does not change  
☐ Pass / ❌ Fail

### TC-EC.3: Missing file on disk

**Steps**: Log in as demo submitter → Submit an idea with a valid PDF attachment → Manually delete the file from `./uploads/` → Click the download link  
**Expected**: HTTP 404 is returned with a user-friendly error; the server does not crash or return a 500  
☐ Pass / ❌ Fail

### TC-EC.4: Expired session mid-navigation

**Steps**: Log in as any user → Open DevTools → Application → Cookies → Delete the session cookie → Navigate to `/ideas`  
**Expected**: Middleware intercepts the request and redirects to `/login`; no data loss or error page  
☐ Pass / ❌ Fail

### TC-EC.5: Repeated seed run (idempotency)

**Steps**: With the database seeded → Run `npm run db:seed` a second time  
**Expected**: Command completes without errors; no duplicate users or ideas are created; counts remain the same (2 users, 4 ideas)  
☐ Pass / ❌ Fail

---

## Seed Smoke Test

**Steps**: From the project root, run:
```sh
npm run db:reset && npm run dev
```

- [ ] `npm run db:reset` completes without errors and "Seed completed successfully." is printed.
- [ ] Navigate to `http://localhost:3000` — redirected to `/login`.
- [ ] Log in as `admin@innovatepam.local` / `Admin123!` — redirected to `/admin/ideas`.
- [ ] Four ideas are listed, one in each status: SUBMITTED, UNDER_REVIEW, ACCEPTED, REJECTED.
- [ ] The ACCEPTED idea has two evaluation history entries; REJECTED idea has one entry showing "(none) → REJECTED — Out of scope for this quarter."
- [ ] Log out; log in as `demo@innovatepam.local` / `Demo1234!` — redirected to `/ideas`.
- [ ] The same four ideas are listed under the demo submitter's dashboard.

---

## SC-001: Fresh-clone Setup Under 5 Minutes

**Steps**: On a machine with only Node.js 20 installed:
1. `git clone <repo>` + `cd`
2. `npm install`
3. `cp .env.example .env` + add secret
4. `npm run db:migrate` (enter "init" when prompted)
5. `npm run db:seed`
6. `npm run dev`
7. Open browser to http://localhost:3000

**Expected**: All steps complete and portal is accessible in under 5 minutes  
☐ Pass / ❌ Fail

---

*This checklist is updated by `/speckit.tasks` and should be kept in sync with the spec's acceptance criteria.*
