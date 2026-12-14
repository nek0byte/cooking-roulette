# Architecture Specification: Recipe Catalog & Roulette Engine

## 1. System Components & Directory Layout

### 1.1 Directory Structure
```
src/
├── app/
│   ├── recipes/
│   │   ├── page.tsx                       # RSC: Published recipe catalog grid
│   │   └── [id]/
│   │       ├── page.tsx                   # RSC: Recipe detail view with notFound()
│   │       └── not-found.tsx              # UI: 404 handler for invalid/unpublished recipe
│   ├── roulette/
│   │   ├── page.tsx                       # RSC: Auth-gated shell, loads user pools & catalog
│   │   └── not-found.tsx                  # UI: 404 handler
│   └── layout.tsx
├── actions/
│   └── roulette.ts                        # "use server": createPool, addRecipe, removeRecipe, spinPool
├── components/
│   ├── recipes/
│   │   ├── recipe-card.tsx                # Client/Server presentational card with badges
│   │   └── ingredient-list.tsx            # Presentational ingredient renderer
│   └── roulette/
│       ├── pool-manager.tsx               # Client: Pool selection & create dialog
│       ├── recipe-picker-dialog.tsx       # Client: Dialog to add catalog recipes with weight
│       ├── spin-wheel.tsx                 # Client: Framer-motion animated spin trigger & reveal
│       ├── spin-result-card.tsx           # Client: Display winning recipe + recipe link
│       └── spin-history-list.tsx          # Client: Spin audit log per pool
├── lib/
│   ├── auth/
│   │   ├── ensure-profile.ts              # Existing helper
│   │   └── session.ts                     # Auth helper: requireAuth(), getAuthUser()
│   ├── prisma.ts                          # Canonical Prisma v7 client with PrismaPg adapter
│   ├── roulette/
│   │   ├── weighted-random.ts             # Pure weighted random selection algorithm
│   │   └── weighted-random.test.ts        # Vitest test suite for roulette engine
│   └── types/
│       └── roulette.ts                    # Action input/output types and view model interfaces
```

### 1.2 Component Responsibilities

1. **Recipe Catalog (`/recipes` - RSC)**
   - Responsibility: Fetch and stream list of published recipes (`status = 'published'`).
   - Query: `prisma.recipe.findMany({ where: { status: 'published' }, orderBy: { createdAt: 'desc' } })`.
   - Rendering: Server-rendered responsive grid of `RecipeCard` components.

2. **Recipe Detail (`/recipes/[id]` - RSC)**
   - Responsibility: Fetch deep recipe data including joined ingredients.
   - Query: `prisma.recipe.findUnique({ where: { id }, include: { ingredients: { include: { ingredient: true } } } })`.
   - Boundary Check: If null or `status !== 'published'`, triggers Next.js `notFound()`.
   - Data Parsing: Instructions JSON parsed into structured step list `string[]`.

3. **Roulette Route Shell (`/roulette` - RSC)**
   - Responsibility: Auth-gate route via `createServerClient()`. Redirect unauthenticated users to `/login`.
   - Initial Hydration: Fetches active user's pools (`RoulettePool` with recipes & recent spins) and published recipes list for picker. Passes to client container.

4. **Server Actions (`src/actions/roulette.ts` - "use server")**
   - `createPool(input: CreatePoolInput)`: Creates `RoulettePool` record for authenticated user.
   - `addRecipeToPool(input: AddRecipeToPoolInput)`: Adds `RoulettePoolRecipe` with positive weight.
   - `removeRecipeFromPool(input: RemoveRecipeFromPoolInput)`: Unlinks recipe from pool.
   - `spinPool(input: SpinPoolInput)`: Validates ownership, runs `selectRecipeByWeight`, writes `RouletteSpin` record, returns winner recipe.

5. **Weighted Random Engine (`src/lib/roulette/weighted-random.ts`)**
   - Responsibility: Zero-dependency pure function calculating weighted selection.
   - Signature: `selectRecipeByWeight(items: Array<{ recipeId: string; weight: number }>, randomFn?: () => number): string`.

---

## 2. Interfaces, Types & Data Models

### 2.1 Domain Types (`src/lib/types/roulette.ts`)

```typescript
export interface WeightedItem {
  recipeId: string;
  weight: number;
}

export interface CreatePoolInput {
  name: string;
}

export interface AddRecipeToPoolInput {
  poolId: string;
  recipeId: string;
  weight?: number; // Defaults to 1; must be >= 1
}

export interface RemoveRecipeFromPoolInput {
  poolId: string;
  recipeId: string;
}

export interface SpinPoolInput {
  poolId: string;
}

export interface SpinResult {
  spinId: string;
  recipe: {
    id: string;
    title: string;
    description: string;
    imageUrl: string | null;
    cuisine: string;
    difficulty: string;
    prepTimeMin: number;
    cookTimeMin: number;
  };
  spunAt: Date;
}

export type ActionResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string; code?: "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND" | "VALIDATION_ERROR" | "EMPTY_POOL" };
```

### 2.2 Database Schema Alignment

Existing models in `prisma/schema.prisma` satisfy all requirements:
- `Recipe`: Contains `status`, `cuisine`, `difficulty`, `prepTimeMin`, `cookTimeMin`, `servings`, `calories`, `instructions` (JSON).
- `RecipeIngredient` & `Ingredient`: Unique index on `[recipeId, ingredientId]`, `quantity`, `optional`.
- `RoulettePool`: Associated with `User (userId)`, has cascading relations to `RoulettePoolRecipe` and `RouletteSpin`.
- `RoulettePoolRecipe`: Composite primary key `@@id([poolId, recipeId])`, `weight Int @default(1)`.
- `RouletteSpin`: Stores `id`, `poolId`, `recipeId`, `spunAt`.

*Note on FK Constraint:* In current `schema.prisma`, `RouletteSpin.recipeId` has no direct `@relation` to `Recipe`. The server action queries `prisma.recipe.findUnique` using `recipeId` to populate winner details safely at application layer.

---

## 3. Data Flow Diagrams

### 3.1 Recipe Catalog Browse Flow
```
User (Browser)
   │
   ▼ GET /recipes
Next.js RSC (src/app/recipes/page.tsx)
   │
   ├──> prisma.recipe.findMany({ where: { status: "published" }, orderBy: { createdAt: "desc" } })
   │       └──> PostgreSQL (via @prisma/adapter-pg)
   │
   ▼ Renders Server HTML + Streamed Grid
User receives pure SSR response
```

### 3.2 Recipe Detail Flow
```
User (Browser)
   │
   ▼ GET /recipes/[id]
Next.js RSC (src/app/recipes/[id]/page.tsx)
   │
   ├──> prisma.recipe.findUnique({ where: { id }, include: { ingredients: { include: { ingredient: true } } } })
   │
   ├──> Check: recipe == null || recipe.status !== "published"
   │       ├─ TRUE  ──> notFound() (Renders src/app/recipes/[id]/not-found.tsx)
   │       └─ FALSE ──> Parse instructions JSON array & Render detail view
   │
   ▼ Complete Server Component Render
```

### 3.3 Pool Spin & History Tracking Flow
```
User (Client) Click "Spin Wheel"
   │
   ▼ Invokes Server Action: spinPool({ poolId }) (src/actions/roulette.ts)
Server Action
   │
   ├── 1. Verify Auth: supabase.auth.getUser() -> (If null: return UNAUTHORIZED)
   │
   ├── 2. Query Pool: prisma.roulettePool.findUnique({
   │         where: { id: poolId, userId: user.id },
   │         include: { recipes: { include: { recipe: true } } }
   │      })
   │      -> (If null: return FORBIDDEN / NOT_FOUND)
   │      -> (If recipes.length === 0: return EMPTY_POOL)
   │
   ├── 3. Execute Weighted Selection:
   │      winnerId = selectRecipeByWeight(pool.recipes.map(r => ({ recipeId: r.recipeId, weight: r.weight })))
   │
   ├── 4. Transaction / Write Spin:
   │      spin = prisma.rouletteSpin.create({
   │         data: { poolId, recipeId: winnerId }
   │      })
   │
   ├── 5. Fetch Winner Recipe Details
   │
   ▼ Return ActionResponse<SpinResult>
Client UI:
   ├── Framer-motion roulette wheel / slot animation runs for 2.5s
   ├── Reveals winning recipe in SpinResultCard with link to /recipes/[winnerId]
   └── Prepend new spin entry to local SpinHistoryList state
```

---

## 4. Security Boundaries & Authorization Rules

1. **Authentication Verification**:
   - Every Server Action in `src/actions/roulette.ts` instantiates server client `await createClient()` from `src/lib/supabase/server.ts` and calls `await supabase.auth.getUser()`.
   - Never trust client-supplied `userId`. All operations bind directly to `auth.getUser().data.user.id`.

2. **Data Isolation (Multi-tenant Ownership)**:
   - Queries modifying or accessing pools enforce `where: { id: poolId, userId: user.id }`.
   - Adding a recipe to a pool checks that the recipe is `status: 'published'`.

3. **Input Validation**:
   - All server action inputs validate types and boundaries using Zod schemas:
     - `name`: string, min 1, max 100 characters.
     - `weight`: integer $\ge 1$ (defaults to 1).
     - `poolId`, `recipeId`: valid UUID strings.

4. **Rate Limiting & Concurrency**:
   - Single spin execution per request. Client disables spin button while action is pending (`isPending` state).

---

## 5. Rollback Strategy & Failure Modes

| Failure Mode | Impact | Recovery / Handling |
|---|---|---|
| Unauthenticated access to `/roulette` | Unauthorized view | `redirect('/login')` at RSC root boundary. |
| User attempts action on pool owned by another user | Authorization breach attempt | Server action returns `{ success: false, code: "FORBIDDEN" }`. DB remains untouched. |
| Spin triggered on empty pool | Algorithm cannot select | Returns `{ success: false, code: "EMPTY_POOL", error: "Please add recipes to the pool before spinning" }`. Displayed via `toast.error()`. |
| DB write fails during `spinPool` | Spin record lost | Server action catches error, logs incident, returns `{ success: false, error: "Failed to record spin" }`. No corrupt client state. |
| Recipe not found or unpublished on `/recipes/[id]` | Stale or broken URL | Invokes `notFound()`, cleanly rendering custom 404 view. |
| DB connectivity / Pool connection failure | Runtime exception | Error boundary displays fallback with retry trigger. |

---

## 6. Phase 4 Architecture Upgrades

### 6.1 Radial SVG Wheel & Physics Model (`src/lib/roulette/wheel-math.ts`)
- **Proportional Arcs**: Computes sweep angles proportional to `weight / totalWeight * 360deg`.
- **Target Rotation Calculation**: Computes deceleration angle targeting winning slice at top-center (270° offset).
- **Audio Feedback**: Native Web Audio API oscillator synthesis generating dynamic boundary-crossing clicks (`440Hz -> 110Hz` exponential drop, 20ms duration) without external asset dependencies.
- **Vestibular Safety**: Honors `prefers-reduced-motion` media query by bypassing spin physics and displaying immediate result banner.

### 6.2 Session Caching & Request Memoization
- Utilizes React `cache()` stdlib in `src/lib/auth/session.ts` to deduplicate `supabase.auth.getUser()` HTTP calls across nested RSCs and Server Actions within a single request lifecycle.

### 6.3 Relational Schema Hardening
- Adds explicit foreign key `@relation` on `RouletteSpin.recipeId` to `Recipe` with cascading delete and composite indices `[recipeId]` and `[poolId, spunAt(sort: Desc)]`.
- Enables single-query join during spin creation, dropping redundant `findUnique` query.

### 6.4 Automated CI/CD Pipeline
- Single-job workflow at `.github/workflows/ci.yml` running lint, typecheck, Vitest junit reporter, Next.js build cache, and failure artifact uploads. Dummy Supabase credentials allow clean static prerendering in headless CI.
