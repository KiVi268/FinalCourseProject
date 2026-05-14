# Research Notes — InnovatEPAM Portal Phase 1

**Date**: 2026-05-14  
**Branch**: `001-phase1-core-portal`  
**Status**: Complete — all NEEDS CLARIFICATION resolved

---

## Topic 1 — Auth.js v5 + Next.js 15 App Router: Credentials Provider with JWT Session Strategy

**Decision**: Use `next-auth@beta` (Auth.js v5) with the Credentials Provider; JWT strategy; export `auth`, `signIn`, `signOut`, and `handlers` from `src/lib/auth.ts`; re-export `handlers` as `{ GET, POST }` from `src/app/api/auth/[...nextauth]/route.ts`.

**Rationale**:
- Auth.js v5 is the App Router–native release. The v4 API (`getServerSession`, wrapping `NextAuth(…)` in the route handler) is replaced by a single `NextAuth(config)` call that returns `{ handlers, auth, signIn, signOut }`.
- `auth()` is a universal session accessor: it works in Server Components, Route Handlers, and Server Actions without any additional wrapper.
- The Credentials Provider `authorize` function signature in v5:
  ```ts
  authorize(credentials: Record<string, unknown>): Promise<User | null>
  ```
  Return a typed user object `{ id, email, fullName, role }` on success or `null` on failure.
- JWT callback augments the token:
  ```ts
  jwt({ token, user }) {
    if (user) { token.id = user.id; token.role = user.role; }
    return token;
  }
  ```
- Session callback surfaces token fields to the session:
  ```ts
  session({ session, token }) {
    session.user.id = token.id as string;
    session.user.role = token.role as Role;
    return session;
  }
  ```
- Session types must be extended via module augmentation in `src/lib/auth.ts`:
  ```ts
  declare module "next-auth" {
    interface User { fullName: string; role: Role; }
    interface Session { user: { id: string; role: Role; fullName: string; email: string; } }
  }
  declare module "next-auth/jwt" {
    interface JWT { id: string; role: Role; }
  }
  ```
- Calling `await auth()` returns `Session | null`. In middleware use `auth` as a middleware wrapper: `export default auth(middleware)`.
- `NEXTAUTH_SECRET` env var is required; generate with `openssl rand -base64 32`.
- HttpOnly cookie is the default for JWT strategy — no additional config needed.

**Alternatives considered**:
- Auth.js v4: rejected — uses `getServerSession` which requires the full config object at every call site; does not integrate cleanly with App Router middleware.
- Iron Session / custom JWT: rejected — locked stack specifies Auth.js v5.

---

## Topic 2 — Tailwind CSS v4 `@theme` Syntax

**Decision**: Use CSS-first Tailwind v4 with the `@import "tailwindcss"` directive and `@theme` block in `src/app/globals.css`. No `tailwind.config.js` file.

**Rationale**:
- Tailwind v4 removes `tailwind.config.js` as the primary configuration surface. All design tokens are defined in CSS via `@theme { … }`.
- `@import "tailwindcss"` replaces the old `@tailwind base/components/utilities` directives.
- Custom CSS variables for status badge colours are declared as theme tokens so they're available as utility classes:
  ```css
  @import "tailwindcss";

  @theme {
    --color-status-submitted: oklch(0.7 0.15 260);
    --color-status-under-review: oklch(0.75 0.18 80);
    --color-status-accepted: oklch(0.65 0.17 145);
    --color-status-rejected: oklch(0.6 0.2 25);
  }
  ```
  This generates utility classes like `bg-status-submitted`, `text-status-submitted`, etc.
- shadcn/ui v2+ ships CSS variable–based theming that aligns directly with the `@theme` approach — no manual bridging needed.
- The `next.config.ts` PostCSS setup for v4 uses `@tailwindcss/postcss` (not the old `tailwindcss` PostCSS plugin).
- Dark mode via `next-themes` uses `class` strategy; Tailwind v4 respects `dark:` variants when `darkMode: 'class'` is enabled via `@variant dark (.dark &)` or the default class strategy.

**Alternatives considered**:
- Keeping `tailwind.config.js`: rejected — v4 deprecates it; the `@theme` approach is idiomatic for v4 and matches the locked stack.
- CSS custom properties without `@theme`: rejected — `@theme` auto-generates utility classes, reducing boilerplate.

---

## Topic 3 — shadcn/ui Compatibility with Tailwind v4 and React 19

**Decision**: Use `npx shadcn@latest init` with the `--style default` flag and select the CSS variables theme. This installs the v4-compatible shadcn/ui configuration. Use the `new-york` or `default` style — both work with React 19.

**Rationale**:
- shadcn/ui 2.x supports Tailwind v4 natively. The CLI detects the Tailwind version and writes the correct imports (`@import "tailwindcss"` rather than the old directives).
- React 19 removed some deprecated APIs but shadcn/ui 2.x was updated for React 19 compatibility.
- The correct init sequence:
  ```sh
  npx shadcn@latest init
  # Select: Default style, CSS variables for colors, no tailwind.config.js
  npx shadcn@latest add button input label textarea select card badge dialog dropdown-menu sonner form separator table
  ```
- shadcn components are copied into `src/components/ui/` — they are NOT installed as a package dependency, so there's no version lock issue.
- `components.json` is created at repo root; it references `src/components/ui` as the output directory.
- Ensure `tailwind-merge` and `clsx` are installed (they are in the locked stack) for the `cn()` utility in `src/lib/utils.ts`.

**Alternatives considered**:
- Using shadcn/ui v1 with Tailwind v3: rejected — locked stack specifies Tailwind v4.
- Manual component implementation: rejected — shadcn/ui provides accessible primitives aligned with Principle VI.

---

## Topic 4 — FormData with File in a Next.js Server Action

**Decision**: Accept `FormData` directly in the Server Action; extract the `File` object from it; validate with `z.instanceof(File)` plus size/type checks; save to `./uploads/<uuid>.<ext>`; return typed `{ fieldErrors: Record<string, string[]> }` errors via `useActionState` (React 19) so the form renders server-side validation errors next to each field without any client state library.

**Rationale**:
- Server Actions receive `FormData` directly via the native `<form action={serverAction}>` binding. No JavaScript interceptor is needed; the browser serialises the form and posts it.
- Zod file schema:
  ```ts
  const ALLOWED_TYPES = ["application/pdf", "image/png", "image/jpeg",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation"];

  const attachmentSchema = z.object({
    file: z.instanceof(File)
      .refine(f => f.size <= 10 * 1024 * 1024, "File must be ≤ 10 MB")
      .refine(f => ALLOWED_TYPES.includes(f.type), "Unsupported file type")
      .optional(),
  });
  ```
- `z.instanceof(File)` works in Node.js 20+ since `File` is a global (no import needed). On older Node.js, import `File` from `"buffer"`.
- Saving to disk:
  ```ts
  const id = crypto.randomUUID();
  const ext = path.extname(file.name);
  const storedName = `${id}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(UPLOADS_DIR, storedName), buffer);
  ```
- Return validation errors using `useActionState` pattern (React 19 / Next.js 15):
  ```ts
  // Server Action signature:
  export async function createIdea(
    prevState: ActionState,
    formData: FormData
  ): Promise<ActionState>
  ```
  The client component calls `useActionState(createIdea, initialState)` and threads `state.fieldErrors` down to each field for inline error display. Server-side validation is the authoritative check; any client-side hints (e.g., `required` attributes) are UX aids only.

**Alternatives considered**:
- Separate REST endpoint for file upload: rejected — Principle III requires Server Actions for mutations; file save + idea metadata must be transactional.
- Base64 encoding in JSON body: rejected — violates Principle VII (unnecessary complexity); breaks streaming; size limit handling is harder.

---

## Topic 5 — Prisma + SQLite: Connection URL, `dev.db` Location, Idempotent Seed

**Decision**: Use `provider = "sqlite"` with `url = env("DATABASE_URL")` pointing to `"file:./dev.db"` (relative to `prisma/`). The file resolves to `prisma/dev.db`. Run migrations with `prisma migrate dev --name init`. Use Prisma `upsert` in `prisma/seed.ts` for idempotency.

**Rationale**:
- SQLite provider in Prisma requires `provider = "sqlite"` in `datasource db { … }`.
- The `url` value `"file:./dev.db"` is relative to the `prisma/` directory, so the file lives at `prisma/dev.db`. Add `prisma/dev.db` to `.gitignore`.
- `DATABASE_URL="file:./dev.db"` goes in `.env` (gitignored). `.env.example` documents the var with the default value.
- Prisma singleton pattern (dev HMR safe):
  ```ts
  // src/lib/prisma.ts
  import { PrismaClient } from "@prisma/client";
  const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
  export const prisma = globalForPrisma.prisma ?? new PrismaClient();
  if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
  ```
- Idempotent seed using `upsert`:
  ```ts
  await prisma.user.upsert({
    where: { email: "admin@innovatepam.local" },
    update: {},
    create: { email: "admin@innovatepam.local", fullName: "Admin", role: "ADMIN",
               password: await bcrypt.hash("Admin123!", 10) }
  });
  ```
- The `prisma` field in `package.json` points to the seed:
  ```json
  "prisma": { "seed": "tsx prisma/seed.ts" }
  ```
  Run with `npx prisma db seed` or `npm run db:seed`.
- Enable Prisma `relationMode = "prisma"` only if needed for edge runtimes — not needed here since we run on Node.js 20+.

**Alternatives considered**:
- `ts-node` for running seed: rejected — `tsx` is faster, handles ESM/CJS automatically, and is lighter (no type-checking overhead during seed execution).
- Absolute path for `dev.db`: rejected — relative path is more portable and the standard Prisma SQLite convention.

---

## Topic 6 — next-themes with React 19 + App Router: Avoiding Hydration Mismatch

**Decision**: Wrap `app/layout.tsx` children with `<ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>`. Add `suppressHydrationWarning` to the `<html>` tag. Export `ThemeProvider` as a `"use client"` component from `src/components/theme-provider.tsx`.

**Rationale**:
- `next-themes` works by injecting a `class` on `<html>` during SSR and hydration. React 19 strict mode will warn about the mismatch between server-rendered HTML (no `dark` class) and client-hydrated HTML (with `dark` class). `suppressHydrationWarning` silences this expected, intentional mismatch.
- `ThemeProvider` must be a Client Component because it uses `useEffect` and `localStorage` internally. Extract it to avoid making the entire layout a Client Component:
  ```tsx
  // src/components/theme-provider.tsx
  "use client";
  import { ThemeProvider as NextThemesProvider } from "next-themes";
  export function ThemeProvider({ children, ...props }: React.ComponentProps<typeof NextThemesProvider>) {
    return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
  }
  ```
- `disableTransitionOnChange` prevents a CSS transition flash when toggling themes.
- `useTheme()` is used in the `ThemeToggle` component (Client Component) to read and set the current theme.
- `defaultTheme="system"` means no class is set server-side; the client resolves the OS preference. This is the safest SSR strategy.
- Verify `next-themes` is ≥ 0.3.0 for React 19 + App Router compatibility.

**Alternatives considered**:
- Setting a cookie-based theme to eliminate the hydration mismatch entirely: rejected — adds complexity; cookie-based approach requires a custom server-side read; `suppressHydrationWarning` is the idiomatic next-themes solution and is documented as the recommended approach.
- `attribute="data-theme"` instead of `attribute="class"`: rejected — Tailwind's `dark:` variants depend on the `dark` class on `<html>`; the `class` strategy is required.
