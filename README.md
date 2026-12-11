# Scoutline

> Working name. A recruiting bounty marketplace: companies post fixed hiring bounties for technical roles; vetted scouts introduce consenting candidates and are paid after a successful hire and guarantee period.

**Status:** Milestone 1 (foundation). The UI runs on fictional seed data; the database schema, security policies and business rules are implemented and tested. Authentication and persistence connect in Milestone 2. **Payments are simulated. No real money moves.**

## Quick start

Requirements: Node 22+.

```bash
npm install
npm run dev          # http://localhost:3000
npm run check        # lint + typecheck + all tests
```

No accounts or API keys are needed for Milestone 1. The database tests run the real migrations in an in-process Postgres (PGlite), so Docker is not required.

## What's here

| Path | Purpose |
| --- | --- |
| `src/app/` | Pages (Next.js App Router) |
| `src/components/ui/` | Design-system primitives (shadcn/ui conventions) |
| `src/lib/domain/` | Business rules: fees, submission lifecycle, attribution |
| `src/lib/validation/` | Input validation (zod), shared by client and server |
| `src/server/queries.ts` | Data access layer: the only place pages get data from |
| `src/data/fixtures.ts` | Fictional development data |
| `supabase/migrations/` | Database schema, row-level security, privileged functions |
| `supabase/tests/` | Security tests run against the real schema |

## Pages

`/` landing · `/bounties` marketplace · `/bounties/[id]` detail · `/bounties/[id]/submit` submission portal · `/employer` dashboard + pipeline · `/employer/bounties/new` · `/scout` tracking · `/scout/earnings` · `/scouts/[handle]` · `/companies/[slug]` · `/admin` · `/sign-in` · `/sign-up`

## Documentation

[PRODUCT_SPEC](PRODUCT_SPEC.md) · [ARCHITECTURE](ARCHITECTURE.md) · [DATABASE_SCHEMA](DATABASE_SCHEMA.md) · [ROADMAP](ROADMAP.md) · [SECURITY](SECURITY.md) · [CHANGELOG](CHANGELOG.md) · [CLAUDE.md](CLAUDE.md) (engineering conventions)

## License

Not yet chosen (see open decisions in PRODUCT_SPEC.md). Until a license is added, all rights are reserved.
