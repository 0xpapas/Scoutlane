# Engineering conventions (for Claude and human contributors)

## Commands
- `npm run dev` — dev server on :3000
- `npm run check` — lint + typecheck + tests. Must pass before every commit.
- `npm test` — vitest: domain unit tests + database security tests (PGlite, no Docker)

## Stack
Next.js 16 (App Router, Cache Components enabled), React 19, TypeScript strict, Tailwind v4, shadcn/ui conventions, Supabase (Postgres, Auth, Storage), zod, vitest. Read `node_modules/next/dist/docs/` for Next 16 APIs before using unfamiliar ones; `middleware` is now `proxy`.

## Rules
1. **Money is integer cents.** Never floats. Use `computeSplit` / `formatMoney` from `src/lib/domain/money.ts`.
2. **Pages get data only from `src/server/queries.ts`** and write only through `src/server/actions.ts` (both server-only). Never import fixtures, the demo store or a DB client in a page.
3. **Business rules live in `src/lib/domain/` AND in SQL.** The lifecycle rules exist in both `introduction-status.ts` and `introduction_transition_allowed()` / `deal_transition_allowed()`; a test compares them. Change both together. The demo store imports the TypeScript rules, so it stays in step automatically.
4. **Status, verification, fees and ledger are never written directly by clients.** Use the SECURITY DEFINER functions (`transition_introduction`, `set_deal_stage`, `record_prospect_consent`, `review_campaign`, `set_verification`). Guard triggers enforce this.
5. **Every new table gets RLS enabled + policies + a test in `supabase/tests/`.** Cross-table checks in policies go through SECURITY DEFINER helpers to avoid recursion.
6. **Migrations are append-only.** Never edit a migration that has been applied to a shared database; add a new one. (The initial migration has not been applied anywhere shared yet.)
7. **Validate all input with zod** schemas in `src/lib/validation/` on the server, even if the client validated.
8. **Never use real people's data.** Prospects, Scouts and companies in fixtures must be obviously fictional (`.example` domains, invented names and companies). Never display a prospect's contact details publicly, or to a company before consent.
9. **No secrets in code or in `NEXT_PUBLIC_*` vars.** The repository is public. The service key is server-only.
10. **No live payments.** `PAYMENTS_MODE` accepts only `simulated` until the founder approves Stripe Connect.
11. **Dynamic route params** must be awaited inside a `<Suspense>` boundary (Cache Components requirement).
12. **Brand is configuration.** Use `brand.name` / `brand.scoutTerm` from `src/config/brand.ts` in UI copy, never a hard-coded product name.
13. Keep docs in sync: update DATABASE_SCHEMA.md with any migration, CHANGELOG.md with any user-visible change.
14. No new dependency without noting why in the PR and CHANGELOG.

## Design system
Light and premium: off-white canvas (`bg-bg`), white cards with thin borders and rounded corners (cards `rounded-2xl`, chips `rounded-full`), near-black type, generous whitespace. Color is restrained and means something: green = active / verified / money, blue = a company's own sector, violet = target industries, amber/red = warnings. Dark mode is opt-in from the footer. Tokens in `src/app/globals.css` (OKLCH); use semantic classes, never raw palette colors. The marketplace (`BountyBrowser`, `BountyCard`) is the homepage. Public listings are called "bounties" (`brand.listingTerm`); companies manage them as campaigns. No gradients, no decorative animation, no oversized illustrations.
