# Architecture

## In plain English
The app is one Next.js web application talking to one Supabase project (a hosted Postgres database plus login and file storage). **The database itself enforces who can see and change what.** Even if a page has a bug, a scout's query physically cannot return another scout's candidates, and an employer cannot mark a bounty as paid. The web app adds a second layer of checks, but it is not the only line of defense.

Money, candidate status and account verification are never edited directly. They change only through a small set of database functions that check permissions, write a history record and write an audit log entry, all in one step.

## Components

```
Browser ──► Next.js on Vercel ─────────────► Supabase
            ├─ Server Components (pages)       ├─ Postgres + row-level security
            ├─ Server Actions (writes)         ├─ Auth (email magic link, later SSO)
            ├─ proxy.ts (session refresh)      ├─ Storage (private résumés bucket)
            └─ src/server/queries.ts           └─ SQL functions: transition_submission,
                                                  review_bounty, set_verification
Later: Resend (email) · Stripe Connect (payouts) · ATS webhooks (Greenhouse, Lever, Ashby)
```

## Layers

| Layer | Location | Rule |
| --- | --- | --- |
| Pages and UI | `src/app`, `src/components` | Presentation only; no business logic |
| Data access | `src/server/queries.ts` (+ actions in M2) | `server-only`; the only door to data |
| Domain rules | `src/lib/domain` | Pure functions, unit-tested, no I/O |
| Validation | `src/lib/validation` | zod schemas reused on client and server |
| Database | `supabase/migrations` | Source of truth for authorization |

## Key decisions

1. **Row-level security as the primary authorization layer.** *Why:* one mistake in app code shouldn't leak candidate data. *Tradeoff:* policies are harder to write, so every policy has an automated test (`supabase/tests/rls.test.ts`).
2. **Privileged SQL functions for state changes** (`transition_submission`, etc.) plus guard triggers that reject direct edits. *Why:* status, ledger and audit stay consistent and atomic.
3. **Business rules in TypeScript and SQL.** The UI needs them (to show only valid buttons) and the database needs them (to enforce). *Risk:* drift. *Mitigation:* a test compares all 507 combinations of (from status, to status, actor).
4. **Simulated double-entry ledger.** Each hire writes three lines (employer −, scout +, platform +) that sum to zero. Switching to Stripe later means attaching transfer ids to these lines, not redesigning.
5. **Hashed identifiers for duplicate detection.** Detection works across scouts without anyone seeing anyone else's candidates.
6. **Fixture-backed data layer first.** Milestone 1 ships the UI and schema without requiring a cloud account. `queries.ts` keeps its function signatures when it switches to Supabase in Milestone 2.
7. **shadcn/ui conventions without the bulk.** Components are hand-written in shadcn style (cva + tailwind-merge, `components.json` present) with no Radix dependency yet. Add Radix-based shadcn components (dialog, dropdown) via the CLI when needed.
8. **Monolith.** One Next.js app and one database. No microservices, queues or separate API until load or team size requires them.

## Folder structure

```
scoutline/
├─ src/
│  ├─ app/                    # routes: (auth)/, bounties/, employer/, scout/, scouts/, companies/, admin/
│  ├─ components/
│  │  ├─ ui/                  # design-system primitives
│  │  ├─ layout/              # header, theme, logo
│  │  ├─ marketplace/         # bounty list, submission form
│  │  └─ dashboard/           # pipeline board, timeline, bounty form
│  ├─ lib/
│  │  ├─ domain/              # money, submission-status, attribution, sectors (+ tests)
│  │  ├─ validation/          # zod schemas
│  │  ├─ supabase/            # server/browser clients
│  │  └─ env.ts               # validated environment
│  ├─ server/queries.ts       # data access layer
│  └─ data/fixtures.ts        # fictional data (removed from runtime in M2, becomes seed.sql)
├─ supabase/
│  ├─ migrations/             # timestamped SQL, append-only
│  └─ tests/                  # PGlite harness + RLS tests
└─ *.md                       # docs
```

## Environments

| Env | Database | Payments | Notes |
| --- | --- | --- | --- |
| Local | PGlite (tests) / Supabase local or dev project | simulated | `.env.local` |
| Preview | Supabase "staging" project | simulated | Vercel preview per PR |
| Production | Supabase "prod" project | simulated until approved | Requires founder approval to deploy |

## Third-party costs (estimates, Dec 2026 list prices; verify before purchase)

| Service | When | Cost |
| --- | --- | --- |
| GitHub | now | Free for public repos |
| Supabase | M2 | Free tier for dev; Pro ~$25/mo per production project |
| Vercel | first deploy | Hobby is free but **non-commercial only**; Pro ~$20/user/mo for a business |
| Resend (email) | M2/M3 | Free to ~3k emails/mo, then ~$20/mo |
| Stripe Connect | Phase 4 | Per-transaction fees plus per-active-account fees for Express accounts |
| Domain | before launch | ~$15–60/yr |
