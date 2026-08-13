# Cooking Roulette — Implementation Tasks

Status legend: [ ] pending · [~] in progress · [x] done

## Phase 1: Foundation
- [x] Task 2: Providers (`QueryClientProvider` + `Toaster`) mounted in `layout.tsx`
- [ ] Task 3: `prisma/seed.ts` + `db:seed` script (demo user + ~6 published recipes) — **blocked: DB**
- [x] Task 4: Fix auth redirects (`/recipes`), `text-2xl`, signup copy/naming
- [x] Extra: rename deprecated `middleware.ts` → `proxy.ts` (Next 16)

### Checkpoint: Foundation
- [x] `npx tsc --noEmit`, `npm run lint`, `npm run test:run` green
- [x] `npm run build` clean (4 static routes)
- [ ] `npm run dev` boots; `/login` + `/signup` render; seed ran — seed **blocked: DB**

## Phase 2: Recipe Catalog
- [ ] Task 5: `/recipes` list page (RSC + cards, published only)
- [ ] Task 6: `/recipes/[id]` detail (ingredients + steps, 404 on missing)

### Checkpoint: Catalog
- [ ] Browse flow (list → detail) works end-to-end in dev

## Phase 3: Roulette
- [ ] Task 7: `RouletteSpin.recipeId` FK + migration
- [ ] Task 8: `/roulette` pool management (create pool, add recipes, auth-gated)
- [ ] Task 9: Weighted spin + result (unit-tested selection, records `RouletteSpin`)

### Checkpoint: Complete
- [ ] Create pool → add recipes → spin → see result → open recipe
- [ ] `test:run`, `tsc --noEmit`, `lint` all green
- [ ] Ready for review