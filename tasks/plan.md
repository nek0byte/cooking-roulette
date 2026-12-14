# Implementation Plan: Cooking Roulette — Foundation + Recipe Catalog + Roulette

## Overview

The app is a scaffold: auth exists but the foundation is broken (Prisma runtime client has no adapter, no React Query/Toaster providers, dead post-auth redirects), and the core product doesn't exist. This plan fixes the foundation, then ships the recipe catalog (`/recipes`, `/recipes/[id]`) and the roulette flow (pools → weighted spin → result) as vertical slices.

## Architecture Decisions

- **Single canonical Prisma client.** Merge the adapter version (`src/lib/db.ts`, `PrismaPg` + `DATABASE_URL`) into `src/lib/prisma.ts` and delete `db.ts`. Prisma v7 requires an adapter at runtime (schema has no datasource url), and `ensure-profile.ts` already imports from `@/lib/prisma`.
- **Externalize Prisma from the server bundle** via `serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg"]` in `next.config.ts` (correct key for Next 16).
- **Reads = RSC server components; mutations = Server Actions.** Recipe pages fetch via Prisma in server components; pool/spin mutations are `"use server"` actions (Next 16 single-roundtrip model).
- **Canonical post-auth route = `/recipes`** (matches the auth callback default). Fix login/signup redirects to it.
- **Providers in root layout:** a `"use client"` `Providers` component mounting `QueryClientProvider` + `Toaster`, unblocking `use-user.ts`.
- **Roulette requires a session** (server action reads Supabase session, redirects to `/login`); `/recipes` stays public for MVP.
- **Seed data** (`prisma/seed.ts`) so catalog/roulette pages are verifiable against real rows.

## Task List

### Phase 1: Foundation

**Task 1 — Canonical Prisma runtime client** *(S, 2-3 files)*
Make `src/lib/prisma.ts` adapter-based (port `PrismaPg` logic from `db.ts`), delete `src/lib/db.ts`, add `serverExternalPackages` to `next.config.ts`.
- **AC:** `grep` shows zero imports of `@/lib/db` or `src/generated`; a one-off node script can `prisma.recipe.count()` from `src/lib/prisma.ts`.
- **Verify:** `npx tsc --noEmit`; `npm run lint`; manual query against `DATABASE_URL`.
- **Depends:** None.

**Task 2 — App providers (React Query + Toaster)** *(S, 2 files)*
Create `src/components/providers.tsx` (`"use client"`, `QueryClientProvider` + `Toaster`); mount in `layout.tsx`.
- **AC:** `useUser()` renders without "no QueryClient" error.
- **Verify:** `npx tsc --noEmit`; `npm run test:run`; mount a test using the hook.
- **Depends:** None.

**Task 3 — Seed data** *(S, 3 files)*
`prisma/seed.ts` + `"db:seed"` script; create a demo author user + ~6 published recipes across cuisines (with `RecipeIngredient` + `Ingredient` rows, `instructions` JSON).
- **AC:** `npm run db:seed` exits 0; seeded recipes are `status: "published"` and queryable.
- **Depends:** 1.

**Task 4 — Fix auth pages & redirects** *(S, 2 files)*
Login/signup push `/recipe` → `/recipes`; `text-2x1` → `text-2xl`; signup: heading "Sign up", rename `SingupPage` → `SignupPage`, `setpassword` → `setPassword`.
- **AC:** no `text-2x1`, `/recipe` (singular), or "Log in" heading in `src/app/signup/`.
- **Depends:** None.

### Checkpoint: Foundation
- `npx tsc --noEmit`, `npm run lint`, `npm run test:run` all green
- `npm run dev` boots; `/login` + `/signup` render; `npm run db:seed` succeeded
- Review with human before proceeding

### Phase 2: Recipe Catalog

**Task 5 — Recipe list `/recipes`** *(M, 2-3 files)*
RSC page: `prisma.recipe.findMany({ where: { status: "published" }, orderBy: { createdAt: "desc" } })`; render Card grid with `Badge` (cuisine/difficulty) + meta; card links to `/recipes/[id]`.
- **AC:** only published recipes render; each card links to its detail page.
- **Depends:** 1, 3.

**Task 6 — Recipe detail `/recipes/[id]`** *(M, 2 files)*
RSC page with `include: { ingredients: { include: { ingredient: true } } }`; render ingredients w/ quantity + ordered instruction steps; `notFound()` for missing/unpublished.
- **AC:** `/recipes/<id>` shows ingredients + steps; bad id → 404.
- **Depends:** 5.

### Checkpoint: Catalog
- Browse flow works end-to-end in dev with seeded data (list → detail)

### Phase 3: Roulette

**Task 7 — `RouletteSpin` FK + migration** *(S, 2 files)*
Add `@relation` on `RouletteSpin.recipeId` → `Recipe` (+ back-relation); `npx prisma migrate dev --name roulette_spin_recipe`; `prisma generate`.
- **AC:** migration applied; `spin.recipe` typed on Prisma client.
- **Depends:** 1. *(Requires reachable `DIRECT_URL` DB — confirm before starting.)*

**Task 8 — Pool management `/roulette`** *(M, 3-4 files)*
Client page listing the current user's pools (server fetch via session); Server Actions: `createPool`, `addRecipeToPool`; recipe picker from published catalog. Unauthenticated action → redirect `/login`.
- **AC:** signed-in user creates a pool and adds recipes; signed-out user is redirected.
- **Depends:** 1, 2, 5, 7.

**Task 9 — Weighted spin + result** *(M, 3-4 files)*
Pure `selectRecipeByWeight(poolRecipes)` helper + Vitest unit test; `spinPool` Server Action picks a recipe (weighted) and inserts a `RouletteSpin`; client reveals result (framer-motion) with a link to the recipe.
- **AC:** spin respects `weight`; a `RouletteSpin` row is recorded; unit test passes.
- **Depends:** 8.

### Checkpoint: Complete (Phase 1–3 Core MVP)
- End-to-end: create pool → add recipes → spin → see result → open recipe (Shipped)
- `npm run test:run`, `npx tsc --noEmit`, `npm run lint` all green (Verified)

---

### Phase 4: Production Hardening, UI/UX Polish & Infrastructure

**Task 10 — GitHub Actions CI/CD Pipeline** *(S, 1 file)*
Deploy `.github/workflows/ci.yml` running lint, typecheck, Vitest junit reporter, Next.js build cache, and failure artifact uploads.
- **AC:** Push and PR triggers run automatically on GitHub with dummy prerender env vars.
- **Assigned Role:** DevOps Engineer Agent.

**Task 11 — Build & Prerender Resilience** *(S, 2 files)*
Update `package.json` `"build": "next build --webpack"` to bypass Windows SWC Turbopack mismatch; add fallback string placeholders in `src/lib/supabase/client.ts` to prevent static generation crash when Supabase env vars are absent.
- **AC:** `npm run build` exits 0 on all platforms without requiring remote credentials.
- **Assigned Role:** Infrastructure Engineer Agent.

**Task 12 — DB Schema & Foreign Key Migration** *(S, 2 files)*
Add explicit `@relation` on `RouletteSpin.recipeId` to `Recipe` with `onDelete: Cascade` and composite indexes (`[recipeId]`, `[poolId, spunAt(sort: Desc)]`). Single-query join in `spinPool`.
- **AC:** `npx prisma generate` typed with relation; `spinPool` returns recipe in single DB operation.
- **Assigned Role:** Database Architect Agent.

**Task 13 — Request Memoization & Auth Performance** *(S, 1 file)*
Wrap `getAuthUser()` in `src/lib/auth/session.ts` with React `cache()` stdlib to eliminate duplicate HTTP lookups to Supabase Auth within a single RSC render lifecycle.
- **AC:** Repeated calls to `getAuthUser()` in one request make exactly 1 network call.
- **Assigned Role:** Backend Performance Agent.

**Task 14 — Radial SVG Roulette Wheel & Audio Feedback** *(M, 3 files)*
Implement pure slice geometry (`src/lib/roulette/wheel-math.ts`) with proportional sector arcs. Upgrade `spin-wheel.tsx` to dynamic SVG wheel with Framer Motion cubic-bezier deceleration easing, Web Audio synthesis tick sounds, and `prefers-reduced-motion` safety.
- **AC:** Wheel segments reflect item weights; spins decelerate naturally; audio ticks trigger on boundary crossing; reduced-motion skips rotation.
- **Assigned Role:** UI/UX & Motion Engineer Agent.

**Task 15 — In-Place Pool Management & Weight Controls** *(M, 2 files)*
Add `updateRecipeWeight` and `deletePool` Server Actions in `src/actions/roulette.ts`. Add inline `+` / `-` 1x–5x stepper and odds percentage badge directly in `PoolManager`.
- **AC:** User can adjust weights in place without re-adding recipes; pool deletion supported.
- **Assigned Role:** Fullstack Engineer Agent.

**Task 16 — Recipe Catalog Search & Filter Bar** *(M, 2 files)*
Implement `RecipeFilters` component syncing debounced search query (`q`), cuisine, and difficulty to URL search params. Update `src/app/recipes/page.tsx` to filter Prisma query dynamically.
- **AC:** Filter pills and search input update catalog grid without full page reload; URL query string reflects active filters.
- **Assigned Role:** Frontend Engineer Agent.

**Task 17 — Global App Header & Design Tokens** *(S, 2 files)*
Create persistent navigation header (`src/components/nav-header.tsx`) with catalog/roulette links and theme mode toggle. Add warm culinary design tokens (saffron, paprika, terracotta) to `src/app/globals.css`.
- **AC:** Sticky header visible across all routes; theme toggle switches dark/light cleanly.
- **Assigned Role:** Design System Agent.

**Task 18 — Linear Workspace & Issue Taxonomy** *(S, 1 guide/setup)*
Configure Linear team (`CR`), 2-week cycle sprints, issue state taxonomy (Triage -> Backlog -> Todo -> In Progress -> In Review -> Done), and GitHub PR automation. Provide MCP integration instructions.
- **AC:** Project board structured; issue keys match git branch naming convention.
- **Assigned Role:** Product Operations Agent.

### Checkpoint: Phase 4
- Local & CI builds exit 0.
- Interactive radial wheel spins with sound and responsive physics.
- Recipe catalog filterable by text, cuisine, and difficulty.
- Linear workspace configured and linked to repository.

---

### Phase 5: Production Deployment & Platform Backlog (Linear Project: P-CR-4)

**Task 19 — Production Remote Database Connection & Recipe Seeding (`CR-52`)** *(S, 2 files)*
Provide valid Supabase connection strings in `.env.local`, execute `npx prisma migrate dev --name add_roulette_spin_recipe_relation`, and run `prisma/seed.ts`.
- **AC:** Live database populated with demo author and 6 published recipes; `/recipes` renders rows from remote DB.
- **Assigned Role:** Database Administrator Agent.

**Task 20 — Playwright Automated End-to-End Test Suite (`CR-53`)** *(M, 4 files)*
Implement browser-level journey tests in `e2e/catalog.spec.ts`, `e2e/auth.spec.ts`, and `e2e/roulette.spec.ts`.
- **AC:** `npm run test:e2e` executes in Chromium and Mobile viewports without flakes; added to CI workflow.
- **Assigned Role:** QA Automation Engineer Agent.

**Task 21 — Authoring & Admin Recipe CRUD Interface (`CR-54`)** *(L, 5 files)*
Build `/recipes/new` and `/recipes/[id]/edit` forms with dynamic ingredient rows, instruction reordering, and Supabase Storage image uploads.
- **AC:** Authors can create and publish recipes; non-authors cannot edit; images upload to bucket.
- **Assigned Role:** Fullstack Engineer Agent.

**Task 22 — User Bookmarking & Custom Recipe Collections (`CR-55`)** *(M, 4 files)*
Activate `Collection` and `CollectionRecipe` models. Add bookmarking heart icon and one-click "Convert Collection to Roulette Pool" Server Action.
- **AC:** Users create custom collections and clone them directly into spin wheels.
- **Assigned Role:** Frontend Feature Agent.

**Task 23 — Dynamic Ingredient Scaler & Nutritional Serving Multiplier (`CR-56`)** *(S, 3 files)*
Implement servings adjustment stepper on `/recipes/[id]` that parses fractions/units and scales ingredient quantities and calories dynamically.
- **AC:** Servings adjust between 1 and 20; zero page reload; fractions handled accurately.
- **Assigned Role:** Frontend UI Agent.

**Task 24 — Pool Deep-Linking, Social Sharing & Export (`CR-57`)** *(M, 3 files)*
Add `shareCode` to `RoulettePool`, create `/roulette/share/[code]` preview route, QR code modal, and JSON import/export.
- **AC:** Public wheels shareable via URL/QR; visitors can clone to their account.
- **Assigned Role:** Growth & Platform Agent.

**Task 25 — Distributed Redis Rate Limiting & Edge Session Caching (`CR-58`)** *(M, 3 files)*
Add Upstash Redis sliding-window rate limit (10 spins/min) on `spinPool` Server Action and edge token verification caching.
- **AC:** Spin hammering throttled with 429 status; fails open gracefully if Redis unavailable.
- **Assigned Role:** Backend Security Agent.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Prisma v7 adapter import/usage shape differs from expectation | Med | Verify with a one-off query at the end of Task 1; AGENTS.md + `db.ts` are the reference |
| Migration needs reachable dev DB (`DIRECT_URL`) | Med | Confirm DB connectivity before Task 7; if unavailable, defer schema task and build roulette reads only |
| framer-motion v12 wheel-animation API | Med | Keep reveal simple (scale/rotate in), no physics dependency |
| Next 16 breaking changes (actions, config keys) | Low | Consult `node_modules/next/dist/docs/` (per AGENTS.md) before writing actions/handlers |
| Async `createClient()`/`cookies()` in actions | Low | Already handled by existing `src/lib/supabase/server.ts` pattern |

## Open Questions (defaults assumed)

- **`/recipes` access:** public catalog for MVP (auth gating deferred) — OK?
- **Pool creation:** user must create a pool explicitly (no auto "My recipes" pool) — OK?
- **Seed author:** one demo user with a known email for seeded recipes — OK?