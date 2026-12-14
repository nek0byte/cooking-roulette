# Cooking Roulette

A full-stack meal decision and recipe discovery platform built with Next.js 16 (App Router), React 19, Prisma v7 (PostgreSQL), and Supabase. Browse and search published recipes, scale servings dynamically, curate personal collections, author recipes with image uploads, and spin an interactive weighted roulette wheel—or share pools via public link, QR code, and JSON.

---

## Tech Stack

- **Framework**: Next.js 16.2.10 (App Router, `src/proxy.ts` session proxy) · React 19.2.4 · TypeScript 5
- **Database & ORM**: PostgreSQL (Supabase / Prisma Postgres) · Prisma v7 (`@prisma/adapter-pg` runtime adapter)
- **Authentication & Storage**: Supabase Auth (`@supabase/ssr`) · Supabase Storage (`recipe-images` bucket)
- **UI & Motion**: Tailwind CSS v4 · shadcn/ui (`@base-ui/react`) · Framer Motion · Lucide Icons · Sonner
- **Forms & State**: `react-hook-form` · Zod v4 · TanStack React Query · Zustand · `next-themes`
- **Rate Limiting & Caching**: Upstash Redis REST API (native `fetch`, fail-open) · React `cache()` per-request auth memoization
- **Audio**: Native Web Audio API triangle oscillator synthesis (zero audio file assets)
- **Testing & CI**: Vitest · Playwright (Desktop Chrome & Mobile Chrome) · ESLint 9 · GitHub Actions

---

## Features

### 1. Public Recipe Catalog & Detail (`/recipes`, `/recipes/[id]`)
- **Search & Filters (`src/components/recipes/recipe-filters.tsx`)**: Debounced text search across title/description plus cuisine and difficulty pills synced to URL query parameters (`?q=&cuisine=&difficulty=`).
- **Draft Isolation & 404 Boundaries**: Only `status: "published"` recipes appear in the catalog; draft or nonexistent IDs trigger Next.js `notFound()`.
- **Dynamic Servings Scaler (`src/components/recipes/servings-scaler.tsx`, `src/lib/recipes/quantity-parser.ts`)**: Client-side stepper (1–20 servings) that parses integers, decimals, fractions (`1/2 cup`), mixed numbers (`1 1/2 tbsp`), and attached units (`400g`), preserves non-numeric text (`salt to taste`), and recalculates calories proportionally.

### 2. Recipe Authoring & Admin CRUD (`/recipes/new`, `/recipes/[id]/edit`)
- **Auth-Gated Wizard (`src/components/recipes/recipe-form.tsx`, `src/actions/recipes.ts`)**: Zod-validated form with dynamic ingredient rows, reorderable instruction steps, tags, and `draft` / `published` status toggle.
- **Image Uploads**: Client-side validation (PNG/JPEG/WebP, max 5 MB) and direct upload to Supabase Storage `recipe-images` bucket.
- **Author Isolation**: Only `recipe.authorId === user.id` can edit, publish/unpublish, or delete a recipe.

### 3. Bookmarks & Custom Collections (`/collections`)
- **Quick Bookmarking (`src/components/recipes/bookmark-button.tsx`)**: Add/remove any published recipe across collections or create a new collection inline from `/recipes/[id]`.
- **1-Click Roulette Conversion (`src/actions/collections.ts`)**: `convertCollectionToPool` clones a collection's recipes into a new `RoulettePool` with 1x default weights.

### 4. Weighted Roulette Engine (`/roulette`, `/roulette/share/[shareCode]`)
- **Pure Weighted Selection (`src/lib/roulette/weighted-random.ts`)**: O(N) prefix-sum weighted selection verified across 10,000-iteration distribution tests.
- **Radial SVG Wheel (`src/components/roulette/spin-wheel.tsx`, `src/lib/roulette/wheel-math.ts`)**: Sector arc angles proportional to recipe weights (`1x`–`5x`), Framer Motion cubic-bezier deceleration, Web Audio boundary ticks with mute toggle, and `prefers-reduced-motion` bypass.
- **In-Place Pool Management (`src/components/roulette/pool-manager.tsx`)**: Create/delete pools, add/remove published recipes, adjust weights (`+`/`-` `1x`–`5x`) with live odds `%` badges, and inspect spin history.
- **Pool Sharing & Export (`src/components/roulette/pool-share-dialog.tsx`, `src/lib/roulette/pool-share.ts`)**: Toggle public visibility to generate a `shareCode` URL (`/roulette/share/[shareCode]`), preview SVG QR code, clone shared pools to your account (`cloneSharedPool`), and export/import pools as JSON.
- **Distributed Rate Limiting (`src/lib/rate-limit.ts`)**: Sliding-window limit (`10` spins per `60s` per user) on `spinPool` via Upstash Redis REST with in-memory fallback and fail-open resilience.

---

## Project Structure

```text
.
├── .github/workflows/ci.yml        # Automated CI (lint, tsc, vitest, build, playwright e2e)
├── docs/
│   ├── LINEAR_SETUP.md             # Linear team (CR) taxonomy, cycles, MCP & GitHub sync guide
│   └── PROJECT_STATUS.md           # Current milestone & blocker status
├── e2e/                            # Playwright E2E specs (auth, catalog, roulette) & fixtures
├── prisma/
│   ├── migrations/                 # PostgreSQL schema migrations
│   ├── schema.prisma               # Prisma v7 models (no datasource url here)
│   └── seed.ts                     # Idempotent seed (demo author, 7 published + 1 draft recipes, pool, collection)
├── prisma.config.ts                # Prisma CLI datasource config (DIRECT_URL)
├── src/
│   ├── actions/                    # "use server" mutations: recipes.ts, roulette.ts, collections.ts
│   ├── app/
│   │   ├── collections/page.tsx    # Auth-gated user collections manager
│   │   ├── login/ & signup/        # Supabase Auth pages
│   │   ├── recipes/                # Catalog, detail, new, and [id]/edit routes
│   │   ├── roulette/               # Auth-gated roulette workspace & public share/[shareCode]
│   │   └── layout.tsx              # Root layout with Providers + sticky NavHeader
│   ├── auth/callback/route.ts      # Supabase OAuth/code exchange + User profile sync
│   ├── components/
│   │   ├── collections/            # CollectionsClientView
│   │   ├── recipes/                # RecipeCard, RecipeFilters, IngredientList, ServingsScaler, RecipeForm, BookmarkButton
│   │   ├── roulette/               # PoolManager, SpinWheel, SpinResultCard, SpinHistoryList, PoolShareDialog, SharedPoolView
│   │   └── ui/                     # shadcn/ui components built on @base-ui/react
│   ├── lib/
│   │   ├── auth/                   # session.ts (React cache()), ensure-profile.ts
│   │   ├── recipes/                # quantity-parser.ts (+ tests)
│   │   ├── roulette/               # weighted-random.ts, wheel-math.ts, pool-share.ts (+ tests)
│   │   ├── supabase/               # server.ts (async) & client.ts (browser)
│   │   ├── types/                  # Zod schemas & ActionResponse<T> contracts
│   │   ├── prisma.ts               # Canonical PrismaPg runtime client
│   │   └── rate-limit.ts           # Upstash Redis REST rate limiter + session cache
│   └── proxy.ts                    # Next.js 16 session refresh proxy (replaces middleware.ts)
└── tasks/
    ├── plan.md                     # Phased execution plan
    └── todo.md                     # Task checklist
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- npm 10+
- Supabase project (for Auth + PostgreSQL + Storage) or local `prisma dev` server for offline DB testing

### 1. Install Dependencies

```bash
git clone https://github.com/nek0byte/cooking-roulette.git
cd cooking-roulette
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env.local` and fill in your credentials (`.env*` except `.env.example` is gitignored):

```bash
cp .env.example .env.local
```

Required variables in `.env.local`:

```bash
# Runtime pooled PostgreSQL connection (Supabase Transaction Pooler, port 6543)
DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"

# Direct PostgreSQL connection for Prisma CLI migrations & seeding (port 5432)
DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"

# Supabase Auth & Storage
NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT-REF].supabase.co"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."

# Optional: Distributed Redis rate limiting (falls back to in-memory if omitted)
UPSTASH_REDIS_REST_URL=""
UPSTASH_REDIS_REST_TOKEN=""
```

> Both `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`) and legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` are supported by `src/lib/supabase/*` and `src/proxy.ts`.

### 3. Database Setup & Seed

Generate the Prisma Client, apply migrations, and seed sample data:

```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

To run against an ephemeral local Prisma Postgres instance instead of remote Supabase DB:

```bash
npx prisma dev -d -n cooking-roulette -P 54321
# Point DATABASE_URL & DIRECT_URL in .env.local to the printed localhost connection string, then:
npx prisma migrate deploy
npm run db:seed
```

The seed script (`prisma/seed.ts`) populates 1 demo author (`demo@cooking-roulette.local`), 7 published recipes across 7 cuisines, 1 draft recipe (for 404 verification), 1 public shared pool (`DEMO2026CR`), and 1 demo collection (`Chef Favorites`).

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts & Quality Gates

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js 16 dev server (`--webpack` for Windows SWC compatibility) |
| `npm run build` | Production build (`next build --webpack`) |
| `npm run start` | Start production server |
| `npm run lint` | ESLint 9 validation |
| `npx tsc --noEmit` | TypeScript strict typecheck |
| `npm run test:run` | Run Vitest unit/integration suite |
| `npm run test:e2e` | Run Playwright E2E suite (Desktop Chrome + Mobile Chrome) |
| `npx prisma generate` | Regenerate Prisma Client into `node_modules/@prisma/client` |
| `npx prisma migrate deploy` | Apply SQL migrations in `prisma/migrations/` |
| `npm run db:seed` | Seed demo author, recipes, shared pool, and collection |

---

## Architecture & Security Conventions

- **RSC by Default**: Data reads run in React Server Components; `"use client"` is pushed to interactive leaf components.
- **Typed Server Actions**: Mutations live in `src/actions/*` and return `ActionResponse<T>` (`{ success: true, data } | { success: false, error }`) rather than throwing raw stack traces to the client.
- **Auth & Multi-Tenant Isolation**: `getAuthUser()` in `src/lib/auth/session.ts` uses React `cache()` to deduplicate Supabase Auth checks per request. Private queries and mutations scope strictly by `userId: user.id` (or `authorId: user.id` for recipe edits).
- **Prisma v7 Packaging**: `schema.prisma` omits datasource URLs (configured in `prisma.config.ts`), runtime queries use `PrismaPg` in `src/lib/prisma.ts`, and `next.config.ts` keeps `serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg"]`.

---

## CI/CD & Project Management

- **GitHub Actions (`.github/workflows/ci.yml`)**:
  - `validate` job: `npm ci`, `prisma generate`, `npm run lint`, `npx tsc --noEmit`, `npm run test:run` (with JUnit artifact), and `npm run build` using dummy prerender env placeholders.
  - `e2e` job: runs `npm run test:e2e` against Chromium after `validate` passes and uploads Playwright traces on failure.
- **Linear (`CR` / Project `P-CR-4`)**: See `docs/LINEAR_SETUP.md` for team workflow states, branch naming (`feat/cr-<id>-<slug>`), and Linear MCP setup.
