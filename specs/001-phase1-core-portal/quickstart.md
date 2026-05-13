# Quickstart Guide — InnovatEPAM Portal

**Branch**: `001-phase1-core-portal`  
**Last updated**: 2026-05-14

---

## Prerequisites

| Requirement | Version | Check |
|---|---|---|
| Node.js | 20+ | `node --version` |
| npm | 10+ | `npm --version` |
| Git | any recent | `git --version` |

No Docker, no cloud accounts, no external services required.

---

## 1. Clone and Install

```sh
git clone <repo-url>
cd CourseProject-EPAM
npm install
```

---

## 2. Configure Environment

Copy the example env file and fill in the required secret:

```sh
cp .env.example .env
```

Edit `.env`:

```dotenv
# Required — generate with: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
NEXTAUTH_SECRET=<your-32-byte-base64-secret>

# SQLite database location — do not change unless you know what you're doing
DATABASE_URL="file:./dev.db"
```

> `NEXTAUTH_URL` is not required in development — Next.js infers the base URL from the request.

---

## 3. Set Up the Database

Run the initial Prisma migration to create the SQLite schema:

```sh
npm run db:migrate
# Prisma will prompt for a migration name — enter: init
```

Seed the database with demo accounts and sample ideas:

```sh
npm run db:seed
```

**Seed accounts created:**

| Role | Email | Password |
|---|---|---|
| Admin | `admin@innovatepam.local` | `Admin123!` |
| Submitter | `demo@innovatepam.local` | `Demo1234!` |

---

## 4. Start the Development Server

```sh
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

The `./uploads/` directory is created automatically on first file upload.

---

## 5. Explore the Application

### As a Submitter

1. Go to [http://localhost:3000/register](http://localhost:3000/register) to create a new account, **or**
2. Log in at [http://localhost:3000/login](http://localhost:3000/login) with `demo@innovatepam.local` / `Demo1234!`
3. Navigate to `/ideas` to see your submitted ideas
4. Click **Submit New Idea** to create an idea (optional file attachment)

### As an Admin

1. Log in at [http://localhost:3000/login](http://localhost:3000/login) with `admin@innovatepam.local` / `Admin123!`
2. Navigate to `/admin/ideas` to see all submitted ideas
3. Open any idea to transition its status and add feedback

---

## Available npm Scripts

| Script | Command | Purpose |
|---|---|---|
| `npm run dev` | `next dev` | Start development server with hot reload |
| `npm run build` | `next build` | Production build |
| `npm start` | `next start` | Start production server (after build) |
| `npm run lint` | `next lint` | Run ESLint |
| `npm run db:migrate` | `prisma migrate dev` | Run pending migrations |
| `npm run db:seed` | `tsx prisma/seed.ts` | Seed demo data (idempotent) |
| `npm run db:studio` | `prisma studio` | Open Prisma Studio GUI |
| `npm run db:reset` | `prisma migrate reset --force && npm run db:seed` | Drop DB, re-migrate, re-seed |

---

## Troubleshooting

### `NEXTAUTH_SECRET` error on startup
Generate and set a secret in `.env`:
```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Database file missing / migration errors
Reset from scratch:
```sh
npm run db:reset
```

### `./uploads/` permission errors
The directory is created automatically, but if you encounter permission errors:
```sh
mkdir uploads
```

### Port 3000 already in use
```sh
npm run dev -- -p 3001
```

---

## Project Layout (key files)

```
src/
├── actions/          # Server Actions (auth, ideas, evaluations)
├── app/              # Next.js App Router pages and layouts
│   ├── (auth)/       # /login, /register
│   ├── (submitter)/  # /ideas, /ideas/new, /ideas/[id]
│   ├── (admin)/      # /admin/ideas, /admin/ideas/[id]
│   └── api/          # Auth.js handler, file download handler
├── components/       # UI components (ui/, ideas/, admin/, auth/)
├── lib/              # Auth config, Prisma singleton, Zod schemas, file utils
└── middleware.ts     # Route guards

prisma/
├── schema.prisma     # Database schema
├── seed.ts           # Demo data seed
└── dev.db            # SQLite database (gitignored)

uploads/              # Uploaded files (gitignored, created at runtime)
docs/
└── manual-test-checklist.md
```
