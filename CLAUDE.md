# Engineering conventions (for Claude and human contributors)

## Commands
- `npm run dev` — dev server on :3000
- `npm run check` — lint + typecheck + tests. Must pass before every commit.
- `npm test` — vitest: domain unit tests + database security tests (PGlite, no Docker)

## Stack
Next.js 16 (App Router, Cache Components enabled), React 19, TypeScript strict, Tailwind v4, shadcn/ui conventions, Supabase (Postgres, Auth, Storage), zod, vitest. Read `node_modules/next/dist/docs/` for Next 16 APIs before using unfamiliar ones; `middleware` is now `proxy`.

## Rules
1. **Money is integer cents.** Never floats. Use `computeSplit` / `formatMoney` from `src/lib/domain/money.ts`.
2. **Pages get data only from `src/server/queries.ts`** (server-only). Never import fixtures or a DB client in a page.
3. **Business rules live in `src/lib/domain/` AND in SQL.** The lifecycle rules exist in both `submission-status.ts` and `submission_transition_allowed()`; a test compares them. Change both together.
4. **Status, verification, fees and ledger are never written directly by clients.** Use the SECURITY DEFINER functions (`transition_submission`, `review_bounty`, `set_verification`). Guard triggers enforce this.
5. **Every new table gets RLS enabled + policies + a test in `supabase/tests/`.** Cross-table checks in policies go through SECURITY DEFINER helpers to avoid recursion.
6. **Migrations are append-only.** Never edit a migration that has been applied to a shared database; add a new one.
7. **Validate all input with zod** schemas in `src/lib/validation/` on the server, even if the client validated.
8. **Never use real candidate data.** Fixtures must be obviously fictional (`example` domains, invented companies).
9. **No secrets in code or in `NEXT_PUBLIC_*` vars.** The repository is public. The service key is server-only.
10. **No live payments.** `PAYMENTS_MODE` accepts only `simulated` until the founder approves Stripe Connect.
11. **Dynamic route params** must be awaited inside a `<Suspense>` boundary (Cache Components requirement).
12. Keep docs in sync: update DATABASE_SCHEMA.md with any migration, CHANGELOG.md with any user-visible change.
13. No new dependency without noting why in the PR and CHANGELOG.

## Design system
Tokens in `src/app/globals.css` (OKLCH; light + `.dark`). Use semantic classes (`bg-surface`, `text-fg-muted`, `text-accent`, `bg-warning-soft`), never raw palette colors. Base text 13–14px, dense tables, money in `font-mono tabular`. Jade accent = money / positive outcome only. No gradients, no decorative animation.
