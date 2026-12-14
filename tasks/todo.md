# Cooking Roulette — Implementation Tasks

Status legend: [ ] pending · [~] in progress · [x] done

## Phase 1: Foundation
- [x] Task 1: Canonical Prisma adapter runtime client (`src/lib/prisma.ts`)
- [x] Task 2: Providers (`QueryClientProvider` + `Toaster`) mounted in `layout.tsx`
- [ ] Task 3: `prisma/seed.ts` + `db:seed` script (demo user + ~6 published recipes) — **blocked: live DB connection**
- [x] Task 4: Fix auth redirects (`/recipes`), `text-2xl`, signup copy/naming
- [x] Extra: rename deprecated `middleware.ts` → `proxy.ts` (Next 16)

### Checkpoint: Foundation
- [x] `npx tsc --noEmit`, `npm run lint`, `npm run test:run` green
- [x] `npm run build` verified

## Phase 2: Recipe Catalog
- [x] Task 5: `/recipes` list page (RSC + cards, published only)
- [x] Task 6: `/recipes/[id]` detail (ingredients + steps, 404 on missing)
- [x] Presentational components: `RecipeCard`, `IngredientList`

### Checkpoint: Catalog
- [x] Browse flow (list → detail) implemented with 404 boundary

## Phase 3: Roulette Engine (MVP)
- [x] Task 7: Weighted random engine (`src/lib/roulette/weighted-random.ts`) with 100% Vitest coverage
- [x] Task 8: `/roulette` pool management (create pool, add/remove recipes, auth-gated Server Actions)
- [x] Task 9: Spin execution & history tracking (`spinPool` Server Action, history list, result card)

### Checkpoint: MVP Roulette
- [x] Create pool → add recipes → spin → see result flow verified
- [x] `npm run test:run` (7/7 tests pass)
- [x] `npx tsc --noEmit` & `npm run lint` green

## Phase 4: Production Hardening, UI/UX Polish & Infrastructure
- [x] Task 10: GitHub Actions CI development pipeline (`.github/workflows/ci.yml`)
- [x] Task 11: Build & prerender resilience (`next build --webpack` in `package.json`, Supabase SSR fallback)
- [x] Task 12: DB Schema migration (`RouletteSpin.recipeId` FK relation to `Recipe` with cascading delete and composite index)
- [x] Task 13: Request memoization (`cache()` for `getAuthUser` in `src/lib/auth/session.ts`)
- [x] Task 14: Radial SVG roulette wheel with Framer Motion deceleration curve & Web Audio tick clicks
- [x] Task 15: In-place weight controls (`+` / `-` 1x–5x) and delete pool action in `PoolManager`
- [x] Task 16: Catalog search bar & filtering (cuisine, difficulty, prep time) via URL search params
- [x] Task 17: Global app navigation header shell with theme toggle and warm culinary tokens
- [x] Task 18: Linear workspace configuration (Team `CR`, project boards, taxonomy labels, GitHub sync guide)

### Checkpoint: Phase 4
- [x] `npm run build` succeeds cleanly locally (6/6 static & dynamic pages) and on GitHub CI
- [x] Interactive SVG wheel spins smoothly with audio ticks and reduced-motion fallback
- [x] Linear workspace configured in `docs/LINEAR_SETUP.md` and linked to PR workflow

## Phase 5: Production Deployment & Platform Backlog (Linear Project: P-CR-4)
- [~] CR-52: Production Remote Database Connection & Recipe Seeding (Supabase pooled/direct URLs in `.env.local`, remote migration, `prisma/seed.ts`) [In Progress — awaiting `.env.local` credentials]
- [x] CR-53: Playwright Automated End-to-End (E2E) Test Suite (`e2e/catalog.spec.ts`, `e2e/auth.spec.ts`, `e2e/roulette.spec.ts`) [Done]
- [x] CR-54: Authoring & Admin CRUD: Recipe Creation, Image Upload & Edit Interface (`/recipes/new`, Supabase Storage) [Done]
- [x] CR-55: User Bookmarking & Custom Recipe Collections (`Collection` & `CollectionRecipe` models) [Done]
- [x] CR-56: Dynamic Ingredient Scaler & Nutritional Serving Multiplier (Client-side servings ratio scaler) [Done]
- [x] CR-57: Pool Deep-Linking, Social Sharing & Export (QR / JSON) (`/roulette/share/[shareCode]`) [Done]
- [x] CR-58: Distributed Redis Rate Limiting & Edge Session Caching (Upstash Redis REST rate limiting on `spinPool`) [Done]