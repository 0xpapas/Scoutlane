# Architecture

## In plain English
The app is one Next.js web application talking to one Supabase project (a hosted Postgres database plus login and file storage). **The database itself enforces who can see and change what.** Even if a page has a bug, a Scout's query physically cannot return another Scout's prospects, a company cannot see a prospect's identity before the prospect consents, and nobody but operations can mark a reward as paid. The web app adds a second layer of checks, but it is not the only line of defense.

Money, introduction status and account verification are never edited directly. They change only through a small set of database functions that check permissions, write a history record and write an audit log entry, all in one step.

## Components

```
Browser ──► Next.js on Vercel ─────────────► Supabase
            ├─ Server Components (pages)       ├─ Postgres + row-level security
            ├─ Server Actions (writes)         ├─ Auth (email magic link, later SSO)
            ├─ proxy.ts (session refresh, M2)  ├─ Storage (public company logos)
            ├─ src/server/queries.ts (reads)   └─ SQL functions: transition_introduction,
            └─ src/server/actions.ts (writes)     set_deal_stage, record_prospect_consent,
                                                  review_campaign, set_verification
Later: Resend (email) · Stripe Connect (payouts) · CRM sync (Salesforce, HubSpot)
```

## Layers

| Layer | Location | Rule |
| --- | --- | --- |
| Pages and UI | `src/app`, `src/components` | Presentation only; no business logic |
| Data access | `src/server/queries.ts`, `src/server/actions.ts` | `server-only`; the only door to data |
| Demo backend | `src/server/demo-store.ts` | In-memory stand-in for the database until M2; mirrors the SQL rules |
| Domain rules | `src/lib/domain` | Pure functions, unit-tested, no I/O |
| Validation | `src/lib/validation` | zod schemas reused on client and server |
| Database | `supabase/migrations` | Source of truth for authorization |

## Key decisions

1. **Row-level security as the primary authorization layer.** *Why:* one mistake in app code shouldn't leak prospect data. *Tradeoff:* policies are harder to write, so every policy has an automated test (`supabase/tests/rls.test.ts`).
2. **Privileged SQL functions for state changes** (`transition_introduction`, etc.) plus guard triggers that reject direct edits. *Why:* status, ledger and audit stay consistent and atomic.
3. **Business rules in TypeScript and SQL.** The UI needs them (to show only valid buttons) and the database needs them (to enforce). *Risk:* drift. *Mitigation:* a test compares every (from status, to status, actor) combination, plus every deal-stage move and domain normalization.
4. **Simulated double-entry ledger.** Each verified meeting (and each closed-deal bonus) writes three lines (company −, Scout +, platform +) that sum to zero. Switching to Stripe later means attaching transfer ids to these lines, not redesigning.
5. **Hashed identifiers for duplicate detection.** Detection works across Scouts without anyone seeing anyone else's prospects.
6. **In-memory demo backend first.** The whole journey is clickable without a cloud account: `demo-store.ts` holds fictional data in server memory and applies the same lifecycle rules (imported from `src/lib/domain`). `queries.ts` and `actions.ts` keep their signatures when they switch to Supabase in Milestone 2. Each workspace acts as one fixed demo identity; there is no sign-in yet (see SECURITY.md).
9. **Two tracks per introduction.** Introduction status (did the meeting happen and get paid) and deal stage (did it become revenue) are separate, so Scouts are paid on meetings without waiting months for sales cycles.
10. **Brand is configuration.** Name, tagline and the word "Scout" come from `src/config/brand.ts`; colors are tokens in `globals.css`.
7. **shadcn/ui conventions without the bulk.** Components are hand-written in shadcn style (cva + tailwind-merge, `components.json` present) with no Radix dependency yet. Add Radix-based shadcn components (dialog, dropdown) via the CLI when needed.
8. **Monolith.** One Next.js app and one database. No microservices, queues or separate API until load or team size requires them.

## Folder structure

```
scoutline/
├─ src/
│  ├─ app/                    # public pages, campaigns/, consent/, scout/, company/, admin/, (auth)/
│  ├─ components/
│  │  ├─ ui/                  # design-system primitives
│  │  ├─ layout/              # header, footer, dashboard shell, logo, theme
│  │  ├─ public/              # marketing sections
│  │  ├─ marketplace/         # campaign list, introduction form, save button
│  │  └─ dashboard/           # transition panel, timeline, campaign form, tables
│  ├─ config/brand.ts         # configurable brand
│  ├─ lib/
│  │  ├─ domain/              # money, introduction-status, campaign, attribution, industries (+ tests)
│  │  ├─ validation/          # zod schemas
│  │  ├─ supabase/            # server/browser clients (used from M2)
│  │  └─ env.ts               # validated environment
│  ├─ server/                 # queries.ts, actions.ts, demo-store.ts
│  └─ data/fixtures.ts        # fictional data (becomes seed.sql in M2)
├─ supabase/
│  ├─ migrations/             # timestamped SQL, append-only once shared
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
| Stripe Connect | Phase 5 | Per-transaction fees plus per-active-account fees for Express accounts |
| Domain | before launch | ~$15–60/yr |
