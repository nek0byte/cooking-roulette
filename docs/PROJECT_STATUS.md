# Cooking Roulette — Project Status

Updated: 2026-08-13 · Source of truth for build order: `tasks/plan.md` / `tasks/todo.md`

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Supabase Auth · Prisma v7 (PostgreSQL) · Tailwind v4 · shadcn/ui (base-ui) · React Query · Zustand · framer-motion · Vitest + Playwright

## Done

- **Prisma runtime client**: single canonical adapter-based client at `src/lib/prisma.ts` (`PrismaPg` + `DATABASE_URL`). `src/lib/db.ts` was deleted. `next.config.ts` sets `serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg"]`.
- **Providers**: `src/components/providers.tsx` (`"use client"`) mounts `ThemeProvider` (next-themes) + `QueryClientProvider` + `Toaster` in `src/app/layout.tsx`.
- **Session refresh**: `src/proxy.ts` (Next 16 renamed the `middleware` convention → `proxy`; do not create `middleware.ts`).
- **Auth pages fixed**: login/signup redirect to `/recipes`; `text-2xl`; signup copy ("Sign up"), `SignupPage`, `setPassword`.
- Verified: `npx tsc --noEmit`, `npm run lint`, `npm run test:run`, `npm run build` all pass.

## Not yet implemented

`/recipes` list, `/recipes/[id]` detail, `/roulette` pools + weighted spin, `prisma/seed.ts`, `RouletteSpin.recipeId` FK. (Tasks 3/5/6/7/8/9.)

## Blocked

DB credentials in `.env.local` are invalid — the Supabase pooler rejects the tenant:
`ENOTFOUND tenant/user postgres.qclviyhylulyvvfuzsss not found` for both `DATABASE_URL` (:6543) and `DIRECT_URL` (:5432). Every DB task (seed, recipe reads, migration) waits on valid credentials.

## Known issues

- `RouletteSpin.recipeId` in `prisma/schema.prisma` has no `@relation` to `Recipe` — missing FK (Task 7).
- `.env*` is gitignored; real secrets live in `.env.local`.