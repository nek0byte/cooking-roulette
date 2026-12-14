# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Cooking Roulette

Stack: Next.js 16 (App Router), React 19, Supabase Auth, Prisma v7 (PostgreSQL), Tailwind CSS v4, shadcn/ui (`@base-ui/react` primitives), React Query, Zustand, Framer Motion, Vitest, Playwright.

## Commands

| Command | Action |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Next.js production build (`next build --webpack` on Windows) |
| `npm run start` | Start production build |
| `npm run lint` | ESLint 9 validation |
| `npx tsc --noEmit` | TypeScript typecheck |
| `npm run test:run` | Vitest (single run) |
| `npm run test:e2e` | Playwright E2E suite |
| `npx prisma generate` | Regenerate client |
| `npx prisma migrate dev` | Apply pending migrations |
| `npm run db:seed` | Seed database (when configured) |

## Project Architecture & Directory Layout

- `.github/workflows/ci.yml`: GitHub Actions automated CI pipeline (Lint, Typecheck, Test, Build)
- `src/app/`: Next.js 16 App Router pages and route handlers
  - `src/app/recipes/`: Public recipe catalog (`/recipes` grid, `/recipes/[id]` detail view)
  - `src/app/roulette/`: Auth-gated roulette engine & pool management
  - `src/app/login/` & `src/app/signup/`: Supabase Auth views
  - `src/auth/callback/route.ts`: Auth code exchange and profile sync
  - `src/proxy.ts`: Session refresh proxy (replaces legacy `middleware.ts` in Next 16)
- `src/actions/`: `"use server"` Server Actions for mutations (roulette pool CRUD, spin triggers)
- `src/components/`:
  - `src/components/ui/`: shadcn/ui components built on `@base-ui/react`
  - `src/components/recipes/`: Recipe presentational components (`RecipeCard`, `IngredientList`, `RecipeFilters`)
  - `src/components/roulette/`: Interactive roulette components (`PoolManager`, `SpinWheel`, `SpinResultCard`, `SpinHistoryList`)
- `src/lib/`:
  - `src/lib/auth/`: Session authentication helpers (`session.ts` with React `cache()`)
  - `src/lib/prisma.ts`: Canonical runtime adapter client (`PrismaPg`)
  - `src/lib/supabase/`: Server (async `createClient()`) and browser Supabase clients
  - `src/lib/roulette/`: Pure weighted selection algorithms, slice math, and unit tests
  - `src/lib/types/`: Domain interfaces and Server Action response contracts
  - `src/lib/utils.ts`: `cn()` class merging utility

## Prisma v7 Rules & Conventions

- `schema.prisma` datasource must NOT contain `url`, `directUrl`, or `shadowDatabaseUrl`. These go in `prisma.config.ts` only.
- `prisma.config.ts` uses `DIRECT_URL` (port 5432) for CLI commands (`prisma migrate`, `prisma generate`).
- `DATABASE_URL` (pooled, port 6543) is used at runtime via `PrismaPg` adapter in `src/lib/prisma.ts`.
- Prisma must remain externalized in `next.config.ts`:
  `serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg"]`.
- Generator is `prisma-client-js` (outputs to `node_modules/@prisma/client`).
- Single canonical client: import exclusively from `@/lib/prisma`. Do NOT create or import from `db.ts`.

## Supabase Auth & Session Handling

- Server client: `src/lib/supabase/server.ts` — `createClient()` is async, uses `next/headers`. Always await `createClient()`.
- Browser client: `src/lib/supabase/client.ts` — `createClient()` is synchronous.
- Server Actions & RSC: Always verify authentication on the server before mutating or reading private resources:
  ```typescript
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { /* reject or redirect */ }
  ```
- Proxy at `src/proxy.ts` refreshes session on every request. (Next 16 renamed the `middleware` file convention → `proxy`; do not create `middleware.ts`.)

## UI & Styling Conventions

- Tailwind v4: CSS-based tokens via `@import "tailwindcss"` in `src/app/globals.css`. No `tailwind.config.ts`.
- UI components use `@base-ui/react` primitives (not Radix UI).
- Class merging: always use `cn(...)` from `@/lib/utils` (clsx + tailwind-merge).
- Interactive animations: use `framer-motion` for wheel spin and result reveals.
- Toast notifications: use `sonner` (`toast.success`, `toast.error`).

## Engineering Guidelines & Rules

- **RSC by Default**: Use Server Components for all data fetching and layout structure. Use `"use client"` only at the leaf level for user interaction, local state, or animation hooks.
- **Server Actions for Mutations**: All database writes and session-bound operations must go through Server Actions (`src/actions/*`) with typed responses (`ActionResponse<T>`).
- **Data Isolation**: Always scope user data queries by `userId: session.user.id`.
- **Error Boundaries**: Handle missing or unpublished entities with Next.js `notFound()`.
- **Deterministic Quality**: Run `npm run test:run`, `npx tsc --noEmit`, and `npm run lint` before committing any changes.

## Known issues

- `RouletteSpin.recipeId` in `prisma/schema.prisma` has no `@relation` to `Recipe` — missing FK constraint. Queries join at application level.
- `.env*` is gitignored. Real Supabase/DB secrets live in `.env.local`.

## Project status & Roadmap

See `docs/PROJECT_STATUS.md` for current implementation state and `tasks/plan.md` / `tasks/todo.md` for execution tasks.
