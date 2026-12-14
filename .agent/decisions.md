# Architecture Decision Records (ADRs)

## ADR-001: Server Components (RSC) vs Client Components Architecture

- **Status**: Accepted
- **Context**: Need high-performance rendering for public recipe catalog while supporting dynamic animations for roulette spinning.
- **Decision**:
  - `/recipes` and `/recipes/[id]` are pure React Server Components (RSC).
  - `/roulette` uses an RSC page wrapper for authentication checking and initial data loading, passing server data to Client Component leaves (`PoolManager`, `SpinWheel`, `SpinHistoryList`).
- **Reason**:
  - Public recipe catalog benefits from zero client JS overhead, fast TTFB, and SEO indexing.
  - Roulette requires interactive client state (`framer-motion`, dialogs, optimistic UI updates, form handling).
- **Alternatives Considered**:
  - *Full Client-Side SPA (`"use client"` at root page)*: Rejected due to slower initial load, layout shift, and unnecessary client-side DB fetching via route handlers.
- **Consequences**:
  - Data fetching logic for catalog remains server-only.
  - Interactive state isolated in leaf components under `src/components/roulette/`.

---

## ADR-002: Server Actions vs Route Handlers for Pool & Spin Mutations

- **Status**: Accepted
- **Context**: Need to execute pool CRUD operations and spin calculations securely.
- **Decision**:
  - Use Next.js Server Actions in `src/actions/roulette.ts` instead of REST Route Handlers (`/api/roulette/*`).
- **Reason**:
  - Type-safe remote procedure calls directly callable from React components without boilerplate `fetch()` calls.
  - Direct integration with `useActionState` and `useTransition` for loading indicators.
  - Built-in cookie forwarding for Supabase session verification.
- **Alternatives Considered**:
  - *REST Route Handlers (`src/app/api/roulette/route.ts`)*: Rejected. Adds redundant serialization, manual fetch hooks, and route boilerplate.
- **Consequences**:
  - All mutations in `src/actions/roulette.ts` must maintain strict auth checks and return consistent `ActionResponse<T>` shapes.

---

## ADR-003: Pure Weighted Random Selection Algorithm

- **Status**: Accepted
- **Context**: Roulette spin requires selecting recipes based on user-defined integer weights with predictable probability distribution.
- **Decision**:
  - Implement cumulative weight prefix-sum selection in `src/lib/roulette/weighted-random.ts`:
    $$\text{TotalWeight} = \sum_{i=1}^n \text{weight}_i$$
    Select threshold $r = \text{random}() \times \text{TotalWeight}$, iterate through items accumulating weight until sum $> r$.
  - Accept optional deterministic `randomFn: () => number` for unit testing.
- **Reason**:
  - $O(N)$ time complexity and $O(1)$ auxiliary space. $N \le 100$ recipes per pool makes this compute in $<0.01\text{ms}$.
  - Dependency-free pure function easily tested with 100% Vitest coverage.
- **Alternatives Considered**:
  - *Array expansion (repeating IDs proportional to weight)*: Rejected due to $O(\sum W)$ memory consumption.
  - *Database `ORDER BY RANDOM() * weight`*: Rejected because weighted logic should execute in application memory and decouple from DB dialect.
- **Consequences**:
  - Requires weights to be positive integers ($\ge 1$).

---

## ADR-004: Error Handling, Authorization and 404 Boundaries

- **Status**: Accepted
- **Context**: Consistent error UX across missing recipes, unauthenticated users, and action failures.
- **Decision**:
  - **404 Handling**: Recipe catalog detail `/recipes/[id]` calls `notFound()` if recipe is missing or `status !== 'published'`. Custom `src/app/recipes/[id]/not-found.tsx` renders user-friendly 404 screen.
  - **Auth Redirects**: Unauthenticated access to `/roulette` redirects to `/login` via server client session check in RSC page.
  - **Action Errors**: Server Actions never throw unhandled exceptions to client; they return `{ success: false, error: string, code: string }`. Client surfaces error messages via `sonner` toast notifications.
- **Reason**:
  - Prevents leaking server stack traces or crashing the React tree.
  - Standardizes error presentation across UI.
- **Alternatives Considered**:
  - *Throwing errors inside Server Actions*: Rejected because it triggers generic Next.js server component error boundaries instead of granular feedback.
- **Consequences**:
  - Client components must check `res.success` and handle error states gracefully.

---

## ADR-005: Retaining Prisma v7 vs Migrating to Drizzle/Kysely

- **Status**: Accepted
- **Context**: Evaluated whether to replace Prisma v7 with lighter ORMs (Drizzle or Kysely).
- **Decision**: Retain Prisma v7 with `@prisma/adapter-pg` runtime adapter and `serverExternalPackages`.
- **Reason**:
  - Prisma schema, migrations, relations, and unit tests are already written and passing.
  - Migrating to Drizzle/Kysely would require rewriting schema, migrations, seed, queries, and mocks for negligible performance gain in a food decision app.
  - Violates YAGNI and the lazy senior developer directive (minimal diff, boring tech).
- **Alternatives Considered**: Drizzle ORM (rejected due to complete rewrite cost), Kysely (rejected due to manual migrations).
- **Consequences**: Must keep `DATABASE_URL` (pooled, 6543) and `DIRECT_URL` (5432) split in `prisma.config.ts`.

---

## ADR-006: Radial SVG Roulette Wheel & Native Web Audio Synthesis

- **Status**: Accepted
- **Context**: Current text-flip box lacks visual feedback on selection odds and momentum.
- **Decision**:
  - Build dynamic SVG pie wheel with slice geometry proportional to recipe weight.
  - Use Framer Motion cubic-bezier deceleration easing (`[0.15, 0.9, 0.2, 1]`).
  - Synthesize boundary tick sounds via native Web Audio API oscillator (`440Hz -> 110Hz` drop).
  - Add `prefers-reduced-motion` detection to instantly display results without animation.
- **Reason**:
  - Zero external npm audio dependencies (no mp3 downloads, no asset latency).
  - Accurate odds representation.
  - Accessible and motion-safe.
- **Alternatives Considered**: Canvas 2D physics engine (rejected as bloated), third-party wheel libraries (rejected due to bundle size).

---

## ADR-007: Webpack Compiler Flag for Windows Host & CI Build Resilience

- **Status**: Accepted
- **Context**: Next.js 16 native Turbopack SWC binary (`@next/swc-win32-x64-msvc.node`) fails on Windows x64 host with "not a valid Win32 application".
- **Decision**: Update build script to `next build --webpack` on affected environments.
- **Reason**: Webpack build compiles 100% reliably and TypeScript checking passes cleanly.

---

## ADR-008: React cache() Memoization for Auth Session Lookups

- **Status**: Accepted
- **Context**: `getAuthUser()` triggers an HTTP roundtrip to Supabase Auth on every invocation, causing redundant calls during RSC renders and Server Actions.
- **Decision**: Wrap `getAuthUser()` with React `cache()`.
- **Reason**: Deduplicates network requests per request lifecycle with zero additional infrastructure or external cache dependencies.

---

## ADR-009: GitHub Actions Automated CI Pipeline with Prerender Fallbacks

- **Status**: Accepted
- **Context**: Need automated verification on commit and pull request without exposing production secrets.
- **Decision**: Single-job GitHub Actions workflow (`.github/workflows/ci.yml`) with dummy Supabase URL/key and Postgres connection strings.
- **Reason**: Allows static page collection during `next build` to complete in CI without requiring live Supabase credentials.
