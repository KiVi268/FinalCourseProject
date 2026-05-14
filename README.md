# InnovatEPAM Portal

A full-stack web application where EPAM employees submit innovation ideas and track them through an admin-driven review lifecycle (SUBMITTED → UNDER_REVIEW → ACCEPTED | REJECTED). Two roles exist: Submitters (self-registered) who create and monitor proposals, and Admins who evaluate ideas, leave feedback, and drive status transitions. This is Phase 1 of an EPAM A201 course project — see [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) for the full methodology and SDD write-up.

## Tech Stack

Next.js 15 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4 · shadcn/ui · Auth.js v5 · Prisma + SQLite · Zod

## Prerequisites

- Node.js 20+
- npm 10+
- Git
- Windows / macOS / Linux (developed and tested on Windows 11 with PowerShell)

## Setup

1. **Clone the repository**

   ```bash
   git clone <repo-url>
   cd CourseProject-EPAM
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Create the environment file and set `NEXTAUTH_SECRET`**

   ```powershell
   # Windows (PowerShell)
   copy .env.example .env
   ```

   ```bash
   # macOS / Linux
   cp .env.example .env
   ```

   Open `.env` and fill in a random secret for `NEXTAUTH_SECRET` (e.g. `openssl rand -base64 32`).

4. **Run the database migration and seed**

   ```bash
   npm run db:reset
   ```

   This creates `prisma/dev.db`, applies migrations, and inserts two seed accounts plus four sample ideas.

5. **Start the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). The page redirects to `/login`.

**Seed credentials**

| Role | Email | Password |
|------|-------|----------|
| Submitter | `demo@innovatepam.local` | `Demo1234!` |
| Admin | `admin@innovatepam.local` | `Admin123!` |
