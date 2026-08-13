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

### Checkpoint: Complete
- End-to-end: create pool → add recipes → spin → see result → open recipe
- `npm run test:run`, `npx tsc --noEmit`, `npm run lint` all green
- Ready for review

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