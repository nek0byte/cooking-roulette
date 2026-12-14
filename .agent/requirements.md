# Requirements Specification: Recipe Catalog & Roulette Engine

## Objective
Deliver next two functional slices for Cooking Roulette:
1. Public Recipe Catalog (`/recipes` list, `/recipes/[id]` detail).
2. Auth-gated Roulette Engine & Pool Management (`/roulette`, pure weighted selection helper, server actions, spin history tracking).

---

## Scope

### In-Scope
- **Recipe Catalog (`/recipes`)**:
  - RSC fetching published recipes (`status: "published"`) ordered by `createdAt: "desc"`.
  - Responsive Card grid displaying recipe image/placeholder, title, description, badges (`cuisine`, `difficulty`, prep/cook time).
  - Navigation links to recipe detail page `/recipes/[id]`.
- **Recipe Detail (`/recipes/[id]`)**:
  - RSC fetching single recipe with `RecipeIngredient` + `Ingredient` relation.
  - Render metadata badges, servings, prep/cook time, calories.
  - Render ingredient list with `quantity` and optional tag.
  - Render ordered instruction steps parsed from `instructions` JSON array.
  - Trigger `notFound()` (404) for nonexistent IDs or `status !== "published"`.
- **Weighted Selection Engine (`src/lib/roulette/weighted-random.ts`)**:
  - Pure function `selectRecipeByWeight(items: Array<{ recipeId: string; weight: number }>, randomFn?: () => number): string`.
  - Validates positive weights, handles single-item and multi-item pools.
  - Throws or returns null for empty pools.
  - 100% unit test coverage via Vitest (`src/lib/roulette/weighted-random.test.ts`).
- **Roulette Pool Management & Spin Flow (`/roulette`)**:
  - Auth validation: unauthenticated users redirected to `/login`.
  - Server actions (`src/actions/roulette.ts`):
    - `createPool(formData | input)`: create `RoulettePool` for current user.
    - `addRecipeToPool({ poolId, recipeId, weight })`: link recipe to pool.
    - `removeRecipeFromPool({ poolId, recipeId })`: unlink recipe.
    - `spinPool({ poolId })`: execute weighted selection, write `RouletteSpin` record, return winning recipe.
  - UI (`src/app/roulette/page.tsx` + client components):
    - Pool selector / pool creation dialog (shadcn/base-ui).
    - Recipe picker dialog from published catalog.
    - Animated spin trigger & reveal (framer-motion).
    - Result card displaying selected recipe with link to `/recipes/[id]`.
    - Recent spin history list for active pool.

### Non-Goals (Out-of-Scope)
- Recipe creation / editing / deletion (Admin/Author CRUD deferred).
- User collection management (`Collection` / `CollectionRecipe` models).
- Complex physics-based canvas roulette wheel (stick to lightweight framer-motion reveal).
- Social sharing or public pool sharing.
- Complex ingredient scaling or unit conversion.

---

## Acceptance Criteria

### AC-1: Recipe Catalog List Page (`/recipes`)
- **AC-1.1**: Visiting `/recipes` queries `prisma.recipe.findMany` where `status: "published"`.
- **AC-1.2**: Unpublished / draft recipes do not appear in catalog.
- **AC-1.3**: Each card displays `title`, `description` (truncated), `cuisine` badge, `difficulty` badge, total time (`prepTimeMin + cookTimeMin`).
- **AC-1.4**: Clicking card navigates to `/recipes/[id]`.
- **AC-1.5**: Empty state renders when zero published recipes exist.

### AC-2: Recipe Detail Page (`/recipes/[id]`)
- **AC-2.1**: Queries `prisma.recipe.findUnique` matching `id` with `ingredients.ingredient` included.
- **AC-2.2**: If recipe ID not found OR `recipe.status !== "published"`, invokes Next.js `notFound()`.
- **AC-2.3**: Displays title, description, cuisine, difficulty, servings, prep time, cook time, calories.
- **AC-2.4**: Renders full ingredient list showing ingredient name, quantity, and `(optional)` badge if `optional === true`.
- **AC-2.5**: Renders instructions as numbered step-by-step list from `instructions` JSON array.

### AC-3: Weighted Selection Algorithm (`selectRecipeByWeight`)
- **AC-3.1**: Accepts array of items with `recipeId` and integer `weight` ($\ge 1$).
- **AC-3.2**: Returns recipe ID chosen proportionally to weight over total weight.
- **AC-3.3**: Given mocked deterministic random values, verifies boundary conditions:
  - Single item returns that item ID.
  - Zero total weight or empty array throws explicit error.
  - Items with weight 0 are never selected when positive weights exist.
- **AC-3.4**: Vitest unit test suite passes with statistical distribution validation across iterations.

### AC-4: Roulette Pool Management & Server Actions
- **AC-4.1**: `createPool` requires active Supabase session. Unauthorized calls reject with error or redirect to `/login`.
- **AC-4.2**: `createPool` inserts `RoulettePool` record tied to authenticated `userId`.
- **AC-4.3**: `addRecipeToPool` inserts `RoulettePoolRecipe` with specified `weight` (defaults to 1). Prevents duplicate entry.
- **AC-4.4**: `spinPool` validates pool ownership, fetches pool recipes with weights, selects winner using `selectRecipeByWeight`, creates `RouletteSpin` row, and returns winner recipe object.
- **AC-4.5**: Spin UI animates result reveal using framer-motion and updates spin history list without full page reload.

---

## Constraints

1. **Next.js 16 App Router**:
   - Proxy handler lives in `src/proxy.ts` (not `middleware.ts`).
   - Server Actions require `"use server"`.
   - Async cookie / header access (`await cookies()`).
2. **Prisma v7 Runtime**:
   - Must use canonical client `src/lib/prisma.ts` with `PrismaPg` adapter and runtime `DATABASE_URL`.
   - Never import from legacy `src/lib/db.ts` or instantiate un-adaptered `new PrismaClient()`.
   - Schema datasource contains no hardcoded URL.
   - `next.config.ts` must maintain `serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg"]`.
3. **UI / Styling**:
   - Tailwind CSS v4 CSS-based tokens in `src/app/globals.css`.
   - UI components use `@base-ui/react` primitives via existing `src/components/ui/` components (`Button`, `Card`, `Badge`, `Dialog`, `Input`, `Label`, `Select`, `Sonner`).
   - Use `cn()` from `@/lib/utils` for class merging.
4. **Auth & Data Isolation**:
   - Server client from `src/lib/supabase/server.ts` must verify session before any pool mutation.
   - Users must only view, mutate, or spin pools where `pool.userId === session.user.id`.

---

## Risk Tier & Classification
- **Risk Tier**: **Medium**
- **Risk Factors**:
  - Database writes & relational data (`RoulettePool`, `RoulettePoolRecipe`, `RouletteSpin`).
  - Authentication boundary enforcement in Server Actions.
  - Schema relationship constraint: `RouletteSpin.recipeId` lacks explicit foreign key `@relation` to `Recipe` in current schema.

---

## Verification Requirements
1. **Unit Tests**:
   - Run `npm run test:run` on `src/lib/roulette/weighted-random.test.ts`.
2. **Type Checking & Linting**:
   - `npx tsc --noEmit` must pass with 0 errors.
   - `npm run lint` must pass with 0 warnings.
3. **Build Verification**:
   - `npm run build` must succeed with static and dynamic routes.

---

## Phase 4 Requirements Specification

### AC-5: Radial SVG Wheel & Audio Deceleration
- **AC-5.1**: Replace text flip box with dynamic SVG circle whose sector arc angles match `weight / totalWeight * 360deg`.
- **AC-5.2**: Framer Motion animation rotates wheel with momentum (min 5 rotations) and cubic-bezier deceleration, landing on the winning slice at top-center.
- **AC-5.3**: Native Web Audio API generates synthetic ticks on boundary crossing with mute toggle and local storage persistence.
- **AC-5.4**: If `prefers-reduced-motion` is active, skip spin animation and immediately display result card.

### AC-6: In-Place Pool Management & Odds
- **AC-6.1**: Each item in `PoolManager` displays real odds percentage: `(weight / totalWeight) * 100%`.
- **AC-6.2**: Inline `+` and `-` steppers allow adjusting recipe weight between 1x and 5x via `updateRecipeWeight` Server Action.
- **AC-6.3**: `deletePool` Server Action allows deleting user-owned pools with confirmation.

### AC-7: Recipe Catalog Search & Filters
- **AC-7.1**: Catalog search bar debounces text input and filters by `title` and `description`.
- **AC-7.2**: Filter pills for `cuisine` (Italian, Asian, Mexican, etc.) and `difficulty` (`easy`, `medium`, `hard`) update catalog dynamically.
- **AC-7.3**: Active filters sync cleanly to URL query parameters (`/recipes?q=...&cuisine=...`).

### AC-8: CI/CD Pipeline & Linear Project Management
- **AC-8.1**: GitHub Actions workflow at `.github/workflows/ci.yml` passes on pushes and PRs to `main`.
- **AC-8.2**: Linear team `CR` established with project board stages and GitHub integration conventions.
