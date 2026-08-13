# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Cooking Roulette

Stack: Next.js 16 (App Router), Supabase Auth, Prisma v7, Tailwind v4, shadcn/ui (base-ui primitives).

## Commands

| Command | Action |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Typecheck |
| `npm run test:run` | Vitest (single run) |
| `npm run test:e2e` | Playwright |
| `npx prisma generate` | Regenerate client |
| `npx prisma migrate dev` | Apply pending migrations |

## Prisma v7 — breaking changes from v6

- `schema.prisma` datasource must NOT contain `url`, `directUrl`, or `shadowDatabaseUrl`. These go in `prisma.config.ts` only.
- `prisma.config.ts` uses `DIRECT_URL` (port 5432) for the CLI (migrations/generate). The `DATABASE_URL` (pooled, port 6543) is only used at runtime via the adapter.
- Single canonical client: `src/lib/prisma.ts` (adapter-based, `PrismaPg` + `DATABASE_URL` at runtime). Runtime client MUST use the adapter — the schema datasource has no `url`. (`db.ts` was removed.)
- Prisma is externalized from the server bundle: `serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg"]` in `next.config.ts`.
- Generator is `prisma-client-js` (outputs to `node_modules/@prisma/client`).

## Supabase Auth

- Server client: `src/lib/supabase/server.ts` — `createClient()` is async, uses `next/headers`.
- Browser client: `src/lib/supabase/client.ts` — `createClient()` is synchronous.
- Auth callback: `src/auth/callback/route.ts` — handles code exchange + profile creation.
- Proxy at `src/proxy.ts` refreshes session on every request. (Next 16 renamed the `middleware` file convention → `proxy`; do not create `middleware.ts`.)

## UI / Style

- Tailwind v4: CSS-based config via `@import "tailwindcss"` in `globals.css`. No `tailwind.config.ts`.
- shadcn/ui uses `@base-ui/react` (not Radix). Component sources are in `src/components/ui/`.
- `cn()` utility in `src/lib/utils.ts` (clsx + tailwind-merge).

## Known issues

- `RouletteSpin.recipeId` in `prisma/schema.prisma` has no `@relation` to `Recipe` — missing FK constraint.
- `.env*` is gitignored. Real Supabase/DB secrets live in `.env.local`.

## Project status

See `docs/PROJECT_STATUS.md` for what is implemented, what is blocked (invalid DB credentials in `.env.local`), and where the build plan lives (`tasks/plan.md` / `tasks/todo.md`).
