# Cooking Roulette — Project Status

Updated: 2026-10-21 · Source of truth for build order: `tasks/plan.md` / `tasks/todo.md`

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Supabase Auth · Prisma v7 (PostgreSQL) · Tailwind v4 · shadcn/ui (`@base-ui/react`) · React Query · Zustand · Framer Motion · Vitest + Playwright

## Current Phase: Phase 5 — Production Database Deployment & Platform Features

### Done (Phases 1, 2, 3, 4)

- **Prisma runtime client**: Canonical adapter client at `src/lib/prisma.ts` (`PrismaPg` + `DATABASE_URL`). Externalized in `next.config.ts`.
- **App Providers**: Root layout mounts `ThemeProvider`, `QueryClientProvider`, and `Toaster`.
- **Session proxy & Memoization**: `src/proxy.ts` handles active session refreshes; `src/lib/auth/session.ts` memoized with React `cache()`.
- **Auth views**: `/login` and `/signup` routes aligned with `/recipes` redirects.
- **Recipe Catalog (`/recipes` & `/recipes/[id]`)**:
  - RSC catalog grid fetching published recipes with debounced search and cuisine/difficulty filter pills.
  - Recipe detail page with joined ingredients, instruction steps, and custom `notFound()` 404 handler.
  - Presentational components: `RecipeCard`, `IngredientList`, `RecipeFilters`.
- **Roulette Engine (`/roulette`)**:
  - Auth-gated route shell redirecting unauthenticated users to `/login`.
  - Pure cumulative weighted selection algorithm (`src/lib/roulette/weighted-random.ts`) with 100% Vitest coverage.
  - Server Actions in `src/actions/roulette.ts`: `createPool`, `addRecipeToPool`, `removeRecipeFromPool`, `updateRecipeWeight`, `deletePool`, `spinPool`.
  - Radial SVG wheel with cubic-bezier deceleration, native Web Audio API boundary ticks, mute button, and `prefers-reduced-motion` safety.
  - Interactive components: `PoolManager` with in-place odds % and steppers, `RecipePickerDialog`, `SpinWheel`, `SpinResultCard`, `SpinHistoryList`.
- **Global Header**: Persistent `NavHeader` with dark/light mode toggle.
- **Relational Schema**: `RouletteSpin.recipeId` has foreign key `@relation` to `Recipe` with cascading delete and composite indices.
- **CI/CD Pipeline**: GitHub Actions workflow at `.github/workflows/ci.yml` running lint, typecheck, Vitest, and production build with prerender fallbacks.
- **Linear Project & Tracking**: Project `Cooking Roulette Core Platform` (`P-CR-4`) configured in Linear with 16 linked issues (15 completed, 1 in progress awaiting remote `.env.local` DB credentials).
- **Platform Extensions (Phase 5 Shipped)**:
  - `CR-53`: Playwright E2E suite (`e2e/catalog.spec.ts`, `e2e/auth.spec.ts`, `e2e/roulette.spec.ts`, `e2e/fixtures/auth.ts`) across Desktop Chrome & Mobile Chrome + GitHub Actions `e2e` job.
  - `CR-54`: Recipe Authoring & Admin CRUD (`/recipes/new`, `/recipes/[id]/edit`, `src/actions/recipes.ts`, `RecipeForm` with Zod validation and Supabase Storage upload).
  - `CR-55`: User Bookmarking & Custom Recipe Collections (`/collections`, `src/actions/collections.ts`, `BookmarkButton`, 1-click convert collection to roulette pool).
  - `CR-56`: Dynamic Ingredient Scaler & Nutritional Serving Multiplier (`ServingsScaler`, `quantity-parser.ts`).
  - `CR-57`: Pool Deep-Linking, Social Sharing & Export (`/roulette/share/[shareCode]`, `pool-share.ts`, SVG QR modal, JSON import/export, 1-click `cloneSharedPool`).
  - `CR-58`: Distributed Redis Rate Limiting & Edge Session Caching (`src/lib/rate-limit.ts` with Upstash REST + fail-open fallback wired into `spinPool`).

### In Progress / Blocked (Phase 5)

- **Remote Database Migration & Seed (`CR-52`)**: Seed script (`prisma/seed.ts`) and `.env.example` implemented; waiting for valid Supabase credentials in `.env.local` to run `npx prisma migrate dev` and `npm run db:seed`.

### Known Issues & Mitigations

- **Windows Turbopack SWC**: Native binary mismatch on Windows x64 requires `next build --webpack`.
- **Prerender env check**: Supabase SSR requires placeholder strings during static build collection if env vars are missing.
- **`RouletteSpin.recipeId` FK**: Schema lacks relation; application joins manually until migration is applied.